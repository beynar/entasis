import { getCivilDaysInMonth as mLen, modulo } from '$lib/scheduling/civilDate.js';
import * as D from './eventCalendar.date.js';
import { EventCalendarError, fail } from './eventCalendar.error.js';
import type * as C from './eventCalendar.types.js';

type DateOnly = C.EventCalendarDateOnly;
type Expanded = C.EventCalendarExpandedOccurrence;
type Item<T extends object> = C.EventCalendarItem<T>;
type Range = C.EventCalendarRange;
type Rule = C.EventCalendarRecurrenceRule;
type Weekday = C.EventCalendarWeekday;
export type RecVal = Date | DateOnly;
type RecWd = 'MO' | 'TU' | 'WE' | 'TH' | 'FR' | 'SA' | 'SU';
type NormWd = { day: RecWd; ordinal: number | null };
type NormRule = {
	freq: Rule['freq'];
	interval: number;
	count: number | null;
	until: RecVal | null;
	byWeekday: readonly NormWd[];
	byMonthDay: readonly number[];
	byMonth: readonly number[];
	weekStart: RecWd;
	exDates: readonly RecVal[];
	rDates: readonly RecVal[];
};

const LIMIT = 1_000;
const WD: Record<RecWd, Weekday> = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
const FREQS = ['daily', 'weekly', 'monthly', 'yearly'] as const;
const RAW_PARTS = new Set('FREQ INTERVAL COUNT UNTIL BYDAY BYMONTHDAY BYMONTH WKST'.split(' '));
const ALL_MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MAX_WORK = 250_000;

function inv(m = 'Invalid recurrence.'): never {
	fail('invalid-recurrence', m);
}
function unsup(): never {
	fail('unsupported-recurrence', 'Unsupported recurrence.');
}
function limErr(): never {
	fail('recurrence-limit', 'Recurrence limit exceeded.');
}
const wrap = <R>(fn: () => R): R => {
	try {
		return fn();
	} catch (e) {
		if (!(e instanceof EventCalendarError)) throw e;
		inv();
	}
};
const isLeap = (y: number) => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
const wkStart = (d: DateOnly, wk: Weekday) =>
	D.addCivilDays(d, -modulo(D.getCivilWeekday(d) - wk, 7));

export const canonicalEventCalendarRecurrenceOrigin = (v: RecVal) =>
	v instanceof Date ? `instant:${v.getTime()}` : `day:${v}`;
export const hasEventCalendarRecurrenceDateSelectors = (
	r: Pick<Rule, 'byWeekday' | 'byMonthDay' | 'byMonth'>
) => Boolean(r.byWeekday?.length || r.byMonthDay?.length || r.byMonth?.length);

export function expandEventCalendarRecurrence<T extends object>(o: {
	item: Item<T>;
	range: Range;
	displayTimeZone: string;
	expandRecurrence?: C.EventCalendarRecurrenceExpander<T>;
}): readonly Expanded[] {
	const { item, range, displayTimeZone: tz, expandRecurrence } = o;
	const { rec, rtz } = assertSrc(item);
	D.assertValidRange(range, 'recurrence range');
	D.assertValidTimeZone(tz);
	return expandRecurrence
		? valExpanded(
				item,
				expandRecurrence({ item, range, displayTimeZone: tz, recurrenceTimeZone: rtz }),
				range,
				tz
			)
		: expandBuiltIn(item, normRule(rec, item.allDay === true, rtz), range, tz, rtz);
}

export function validateRecurrence<T extends object>(item: Item<T>) {
	const { rec, rtz } = assertSrc(item);
	normRule(rec, item.allDay === true, rtz);
}

function assertSrc<T extends object>(item: Item<T>) {
	const raw = item as unknown as Record<string, unknown>;
	if (
		!item ||
		typeof item !== 'object' ||
		raw.recurrence === undefined ||
		raw.recurringItemId !== undefined ||
		raw.originalStart !== undefined
	)
		inv();
	if (item.allDay) {
		if (raw.recurrenceTimeZone !== undefined) inv();
		return { rec: raw.recurrence as Rule | string, rtz: null };
	}
	if (typeof raw.recurrenceTimeZone !== 'string') inv();
	wrap(() => D.assertValidTimeZone(raw.recurrenceTimeZone as string));
	return { rec: raw.recurrence as Rule | string, rtz: raw.recurrenceTimeZone };
}

function normRule(rule: Rule | string, allDay: boolean, rtz: string | null): NormRule {
	if (typeof rule === 'string') return parseRaw(rule, allDay, rtz);
	if (!rule || typeof rule !== 'object' || Array.isArray(rule) || !FREQS.includes(rule.freq)) inv();
	const interval = rule.interval ?? 1;
	assertPos(interval);
	const count = rule.count ?? null;
	if (count !== null) {
		assertPos(count);
		if (rule.until !== undefined) inv();
	}
	const byWeekday = normWds(rule.byWeekday ?? []);
	const weekStart = rule.weekStart ?? 'MO';
	assertWd(weekStart);
	if (
		(rule.freq === 'daily' || rule.freq === 'weekly') &&
		byWeekday.some((w) => w.ordinal !== null)
	)
		unsup();
	return {
		freq: rule.freq,
		interval,
		count,
		until: rule.until === undefined ? null : normVal(rule.until, allDay),
		byWeekday,
		byMonthDay: normInts(rule.byMonthDay ?? [], -31, 31, true),
		byMonth: normInts(rule.byMonth ?? [], 1, 12, false),
		weekStart,
		exDates: normDates(rule.exDates, allDay),
		rDates: normDates(rule.rDates, allDay)
	};
}

function parseRaw(raw: string, allDay: boolean, rtz: string | null): NormRule {
	const t = raw.trim();
	if (!t) inv();
	const body = t.toUpperCase().startsWith('RRULE:') ? t.slice(6) : t;
	if (/[\r\n]/.test(body)) unsup();
	const m = new Map<string, string>();
	for (const part of body.split(';')) {
		const eq = part.indexOf('=');
		if (eq <= 0 || eq === part.length - 1) inv();
		const k = part.slice(0, eq).toUpperCase();
		if (!RAW_PARTS.has(k)) unsup();
		if (m.has(k)) inv();
		m.set(k, part.slice(eq + 1).toUpperCase());
	}
	const freq = m.get('FREQ')?.toLowerCase() as Rule['freq'];
	if (!freq) inv();
	if (!FREQS.includes(freq)) unsup();
	const pPos = (k: string) => {
		const v = m.get(k);
		if (v === undefined) return undefined;
		if (!/^[1-9]\d*$/.test(v) || !Number.isSafeInteger(+v)) inv();
		return +v;
	};
	const pInts = (k: string) =>
		m
			.get(k)
			?.split(',')
			.map((e) => (/^[+-]?\d+$/.test(e) ? +e : inv()));
	return normRule(
		{
			freq,
			interval: pPos('INTERVAL'),
			count: pPos('COUNT'),
			until: m.has('UNTIL') ? parseUntil(m.get('UNTIL')!, allDay, rtz) : undefined,
			byWeekday: m
				.get('BYDAY')
				?.split(',')
				.map((tok) => {
					const r = /^([+-]?\d{1,2})?(MO|TU|WE|TH|FR|SA|SU)$/.exec(tok);
					if (!r) inv();
					return r[1] ? { day: r[2] as RecWd, ordinal: +r[1] } : (r[2] as RecWd);
				}),
			byMonthDay: pInts('BYMONTHDAY'),
			byMonth: pInts('BYMONTH'),
			weekStart: m.get('WKST') as RecWd | undefined
		},
		allDay,
		rtz
	);
}

function expandBuiltIn<T extends object>(
	item: Item<T>,
	rule: NormRule,
	range: Range,
	tz: string,
	rtz: string | null
) {
	const allDay = item.allDay === true;
	const anchor = allDay ? item.start : D.getZonedDay(item.start, rtz!);
	const dur = allDay
		? D.civilDayDiff(item.start, item.end)
		: item.end.getTime() - item.start.getTime();
	let rStart: DateOnly;
	try {
		rStart = allDay
			? D.addCivilDays(D.getZonedDay(range.start, tz), -Math.max(0, dur - 1))
			: D.getZonedDay(new Date(range.start.getTime() - dur), rtz!);
	} catch (e) {
		if (D.isDomainError(e)) rStart = D.MIN_DAY;
		else throw e;
	}
	const rEnd = D.getZonedDay(
		new Date(Math.max(range.start.getTime(), range.end.getTime() - 1)),
		rtz ?? tz
	);
	const scanStart = rStart > anchor ? rStart : anchor;
	const out: Expanded[] = [];
	const seen = new Set<string>();
	const ex = new Set(rule.exDates.map(canonicalEventCalendarRecurrenceOrigin));
	let count = rule.count === null ? 0 : countBefore(scanStart, anchor, rule);
	const wall = allDay ? null : D.getZonedParts(item.start, rtz!);
	const push = (orig: RecVal) => {
		const occ = mkExp(item, orig, dur);
		if (!occ) return;
		const id = canonicalEventCalendarRecurrenceOrigin(occ.originalStart);
		if (seen.has(id) || ex.has(id) || !hits(occ, range, tz)) return;
		seen.add(id);
		out.push(occ);
		if (out.length > LIMIT) limErr();
	};
	for (
		let d = scanStart;
		d <= rEnd && (rule.count === null || count < rule.count);
		d = D.addCivilDays(d, 1)
	) {
		if (d !== anchor && !matchesDay(d, anchor, rule)) continue;
		const orig: RecVal = allDay
			? d
			: D.resolveZonedDateTime({ ...wall!, ...D.parseDateOnly(d) }, rtz!);
		if (cmpVal(orig, item.start) < 0) continue;
		if (rule.until && cmpVal(orig, rule.until) > 0) break;
		if (rule.count !== null && ++count > rule.count) break;
		push(orig);
	}
	for (const r of rule.rDates) push(r);
	return sortExp(out);
}

const sortExp = (out: Expanded[]) =>
	out.sort((a, b) => (a.allDay !== b.allDay ? (a.allDay ? -1 : 1) : cmpVal(a.start, b.start)));

function countBefore(excl: DateOnly, anchor: DateOnly, rule: NormRule): number {
	if (excl <= anchor) return 0;
	const lim = rule.count!;
	const noM = !rule.byMonth.length && !rule.byMonthDay.length;
	const stepI = rule.interval;
	if (rule.freq === 'daily') {
		const cand = Math.floor((D.civilDayDiff(anchor, excl) - 1) / stepI);
		if (cand <= 0) return 1;
		if (noM) {
			if (!rule.byWeekday.length) return Math.min(lim, cand + 1);
			const set = new Set(rule.byWeekday.map((w) => WD[w.day]));
			const rem = stepI % 7;
			const [cyc, aw] = [rem ? 7 : 1, D.getCivilWeekday(anchor)];
			const cnt = (n: number) => {
				let c = 0;
				for (let i = 1; i <= n; i++) if (set.has(modulo(aw + i * rem, 7) as Weekday)) c++;
				return c;
			};
			return Math.min(lim, 1 + Math.floor(cand / cyc) * cnt(cyc) + cnt(cand % cyc));
		}
		let c = 1;
		for (let i = 1; i <= cand && c < lim; i++) {
			if (i > MAX_WORK) limErr();
			if (matchesDay(D.addCivilDays(anchor, i * stepI), anchor, rule)) c++;
		}
		return c;
	}
	if (rule.freq === 'weekly') {
		const wkst = WD[rule.weekStart];
		const aWk = wkStart(anchor, wkst);
		const set = new Set(
			rule.byWeekday.length ? rule.byWeekday.map((w) => WD[w.day]) : [D.getCivilWeekday(anchor)]
		);
		const step = stepI > Number.MAX_SAFE_INTEGER / 7 ? Infinity : stepI * 7;
		let c = 1;
		if (noM) {
			const [aOff, eOff] = [D.civilDayDiff(aWk, anchor), D.civilDayDiff(aWk, excl)];
			for (const wd of set) {
				const off = modulo(wd - wkst, 7);
				const l = Math.floor((eOff - 1 - off) / step);
				const f = Math.max(0, Math.ceil((aOff + 1 - off) / step));
				if (l >= f) c += l - f + 1;
			}
			return Math.min(lim, c);
		}
		const span = D.civilDayDiff(aWk, excl);
		const wks = span <= 0 ? 0 : step === Infinity ? 1 : Math.floor((span - 1) / step) + 1;
		for (let w = 0; w < wks && c < lim; w++) {
			if (w >= MAX_WORK) limErr();
			const wk = w === 0 ? aWk : D.addCivilDays(aWk, w * step);
			for (const wd of set) {
				const d = D.addCivilDays(wk, modulo(wd - wkst, 7));
				if (d > anchor && d < excl && matchesDay(d, anchor, rule) && ++c >= lim) break;
			}
		}
		return c;
	}
	const [a, e] = [D.parseDateOnly(anchor), D.parseDateOnly(excl)];
	const isM = rule.freq === 'monthly';
	const periods =
		Math.floor((isM ? (e.year - a.year) * 12 + e.month - a.month : e.year - a.year) / stepI) + 1;
	if (periods > MAX_WORK) limErr();
	const allDays = rule.byMonthDay.length > 0 || rule.byWeekday.length > 0;
	const yMs = rule.byMonth.length
		? [...rule.byMonth].sort((x, y) => x - y)
		: allDays
			? ALL_MONTHS
			: [a.month];
	let c = 1;
	for (let p = 0; p < periods && c < lim; p++) {
		const totM = a.year * 12 + a.month - 1 + p * stepI;
		const ms = isM
			? [{ year: Math.floor(totM / 12), month: modulo(totM, 12) + 1 }]
			: yMs.map((month) => ({ year: a.year + p * stepI, month }));
		for (const { year, month } of ms) {
			for (const day of periodCandidateDays(year, month, a.day, rule)) {
				const d = D.toDateOnly({ year, month, day });
				if (d > anchor && d < excl && matchesDay(d, anchor, rule) && ++c >= lim) return c;
			}
		}
	}
	return c;
}

function periodCandidateDays(
	year: number,
	month: number,
	anchorDay: number,
	rule: NormRule
): readonly number[] {
	const len = mLen(year, month);
	if (rule.byMonthDay.length) {
		return [
			...new Set(
				rule.byMonthDay
					.map((s) => (s > 0 ? s : len + s + 1))
					.filter((day) => day >= 1 && day <= len)
			)
		].sort((l, r) => l - r);
	}
	if (!rule.byWeekday.length) return anchorDay <= len ? [anchorDay] : [];
	const days = new Set<number>();
	const firstWd = D.getCivilWeekday(D.toDateOnly({ year, month, day: 1 }));
	const lastWd = D.getCivilWeekday(D.toDateOnly({ year, month, day: len }));
	for (const sel of rule.byWeekday) {
		const targetWd = WD[sel.day];
		if (rule.freq === 'yearly' && !rule.byMonth.length && sel.ordinal !== null) {
			const ord = yearlyOrdinalWeekday(year, targetWd, sel.ordinal);
			if (ord?.month === month) days.add(ord.day);
			continue;
		}
		if (sel.ordinal === null) {
			for (let day = 1 + modulo(targetWd - firstWd, 7); day <= len; day += 7) days.add(day);
			continue;
		}
		const day =
			sel.ordinal > 0
				? 1 + modulo(targetWd - firstWd, 7) + (sel.ordinal - 1) * 7
				: len - modulo(lastWd - targetWd, 7) + (sel.ordinal + 1) * 7;
		if (day >= 1 && day <= len) days.add(day);
	}
	return [...days].sort((l, r) => l - r);
}

function yearlyOrdinalWeekday(
	year: number,
	weekday: Weekday,
	ordinal: number
): { month: number; day: number } | null {
	const yearLen = isLeap(year) ? 366 : 365;
	let dayOfYear =
		ordinal > 0
			? 1 +
				modulo(weekday - D.getCivilWeekday(D.toDateOnly({ year, month: 1, day: 1 })), 7) +
				(ordinal - 1) * 7
			: yearLen -
				modulo(D.getCivilWeekday(D.toDateOnly({ year, month: 12, day: 31 })) - weekday, 7) +
				(ordinal + 1) * 7;
	if (dayOfYear < 1 || dayOfYear > yearLen) return null;
	let month = 1;
	while (dayOfYear > mLen(year, month)) {
		dayOfYear -= mLen(year, month);
		month += 1;
	}
	return { month, day: dayOfYear };
}

function matchesDay(day: DateOnly, anchor: DateOnly, rule: NormRule) {
	const [dp, ap] = [D.parseDateOnly(day), D.parseDateOnly(anchor)];
	if (rule.byMonth.length && !rule.byMonth.includes(dp.month)) return false;
	const diff =
		rule.freq === 'daily'
			? D.civilDayDiff(anchor, day)
			: rule.freq === 'weekly'
				? D.civilDayDiff(wkStart(anchor, WD[rule.weekStart]), wkStart(day, WD[rule.weekStart])) / 7
				: rule.freq === 'monthly'
					? (dp.year - ap.year) * 12 + dp.month - ap.month
					: dp.year - ap.year;
	if (diff < 0 || modulo(diff, rule.interval) !== 0) return false;
	if (rule.byMonthDay.length) {
		const len = mLen(dp.year, dp.month);
		if (!rule.byMonthDay.some((s) => (s > 0 ? s : len + s + 1) === dp.day)) return false;
	}
	if (!rule.byWeekday.length) {
		if (rule.freq === 'weekly' && D.getCivilWeekday(day) !== D.getCivilWeekday(anchor))
			return false;
		if (!rule.byMonthDay.length) {
			if (rule.freq === 'monthly') return dp.day === ap.day;
			if (rule.freq === 'yearly')
				return dp.day === ap.day && (rule.byMonth.length > 0 || dp.month === ap.month);
		}
		return true;
	}
	const wd = D.getCivilWeekday(day);
	const inM = rule.freq === 'monthly' || rule.byMonth.length > 0;
	const idx = inM
		? dp.day - 1
		: D.civilDayDiff(D.toDateOnly({ year: dp.year, month: 1, day: 1 }), day);
	const tot = inM ? mLen(dp.year, dp.month) : isLeap(dp.year) ? 366 : 365;
	return rule.byWeekday.some(
		(s) =>
			WD[s.day] === wd &&
			(s.ordinal === null ||
				s.ordinal === Math.floor(idx / 7) + 1 ||
				s.ordinal === -Math.floor((tot - idx - 1) / 7) - 1)
	);
}

function mkExp<T extends object>(item: Item<T>, orig: RecVal, dur: number): Expanded | null {
	if (item.allDay) {
		if (typeof orig !== 'string') inv();
		try {
			return { allDay: true, start: orig, end: D.addCivilDays(orig, dur), originalStart: orig };
		} catch (e) {
			if (D.isDomainError(e)) return null;
			throw e;
		}
	}
	if (!(orig instanceof Date)) inv();
	const start = new Date(orig);
	return {
		allDay: false,
		start,
		end: new Date(start.getTime() + dur),
		originalStart: new Date(start)
	};
}

function valExpanded<T extends object>(
	item: Item<T>,
	exp: readonly Expanded[],
	range: Range,
	tz: string
) {
	if (!Array.isArray(exp)) inv();
	if (exp.length > LIMIT) limErr();
	const origins = new Set<string>();
	return sortExp(
		exp.map((occ, i) => {
			if (!occ || typeof occ !== 'object' || occ.allDay !== (item.allDay === true)) inv();
			wrap(() => {
				if (occ.allDay) {
					D.assertRenderableDateOnly(occ.start);
					D.assertDateOnly(occ.end);
					D.assertRenderableDateOnly(occ.originalStart);
				} else {
					D.assertValidInstant(occ.start);
					D.assertValidInstant(occ.end);
					D.assertValidInstant(occ.originalStart);
				}
			});
			if (
				occ.allDay
					? occ.end <= occ.start || occ.start !== occ.originalStart
					: occ.end.getTime() < occ.start.getTime() ||
						occ.start.getTime() !== occ.originalStart.getTime()
			)
				inv(
					`Expanded ${occ.allDay ? 'all-day' : 'timed'} occurrence ${i} for ${item.id} has an invalid range or origin.`
				);
			const out: Expanded = occ.allDay
				? { ...occ }
				: {
						allDay: false,
						start: new Date(occ.start),
						end: new Date(occ.end),
						originalStart: new Date(occ.originalStart)
					};
			if (!hits(out, range, tz)) inv();
			const id = canonicalEventCalendarRecurrenceOrigin(out.originalStart);
			if (origins.has(id))
				inv(
					`The recurrence expander returned duplicate origin ${out.originalStart instanceof Date ? `i${out.originalStart.getTime()}` : `d${out.originalStart.length}:${out.originalStart}`}.`
				);
			origins.add(id);
			return out;
		})
	);
}

function hits(occ: Expanded, range: Range, tz: string) {
	const s = (occ.allDay ? D.startOfZonedDay(occ.start, tz) : occ.start).getTime();
	const e = (occ.allDay ? D.startOfZonedDay(occ.end, tz) : occ.end).getTime();
	return s === e
		? s >= range.start.getTime() && s < range.end.getTime()
		: s < range.end.getTime() && range.start.getTime() < e;
}

function parseUntil(v: string, allDay: boolean, rtz: string | null): RecVal {
	if (allDay) {
		const m = /^(\d{4})(\d{2})(\d{2})$/.exec(v);
		if (!m) inv();
		return wrap(() => {
			const d = D.toDateOnly({ year: +m[1], month: +m[2], day: +m[3] });
			D.assertRenderableDateOnly(d);
			return d;
		});
	}
	const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/.exec(v);
	if (!m) inv();
	const w = { year: +m[1], month: +m[2], day: +m[3], hour: +m[4], minute: +m[5], second: +m[6] };
	wrap(() => D.toDateOnly(w));
	if (w.hour > 23 || w.minute > 59 || w.second > 59) inv();
	return m[7] === 'Z'
		? new Date(D.utcMs(w.year, w.month, w.day, w.hour, w.minute, w.second))
		: D.resolveZonedDateTime(w, rtz!);
}

function normWds(vals: NonNullable<Rule['byWeekday']>) {
	if (!Array.isArray(vals)) inv();
	const wds = vals.map((v) => {
		const isStr = typeof v === 'string';
		if (!isStr && (!v || typeof v !== 'object')) inv();
		const day = isStr ? v : v.day;
		assertWd(day);
		const ord = isStr ? null : v.ordinal;
		if (ord !== null && (!Number.isInteger(ord) || ord === 0 || Math.abs(ord) > 53)) inv();
		return { day, ordinal: ord };
	});
	assertUniq(wds.map((w) => `${w.ordinal ?? ''}${w.day}`));
	return wds;
}

function normInts(vals: readonly number[], min: number, max: number, noZ: boolean) {
	if (!Array.isArray(vals)) inv();
	for (const v of vals) if (!Number.isInteger(v) || v < min || v > max || (noZ && v === 0)) inv();
	assertUniq(vals);
	return [...vals];
}

function normDates(vals: readonly RecVal[] | undefined, allDay: boolean) {
	if (vals === undefined) return [];
	if (!Array.isArray(vals)) inv();
	const out = vals.map((v) => normVal(v, allDay));
	assertUniq(out.map(canonicalEventCalendarRecurrenceOrigin));
	return out;
}

function normVal(v: unknown, allDay: boolean): RecVal {
	if (allDay)
		return wrap(() => {
			D.assertRenderableDateOnly(v);
			return v;
		});
	if (v instanceof Date && Number.isFinite(v.getTime())) return new Date(v);
	inv();
}

const assertPos = (v: number) => {
	if (!Number.isSafeInteger(v) || v <= 0) inv();
};
function assertWd(v: unknown): asserts v is RecWd {
	if (typeof v !== 'string' || !(v in WD)) inv();
}
const assertUniq = (vs: readonly (string | number)[]) => {
	if (new Set(vs).size !== vs.length) inv();
};
const cmpVal = (l: RecVal, r: RecVal): number =>
	l instanceof Date && r instanceof Date
		? l.getTime() - r.getTime()
		: typeof l === 'string' && typeof r === 'string'
			? l < r
				? -1
				: +(l > r)
			: inv();
