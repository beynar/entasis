import * as CD from '$lib/scheduling/civilDate.js';
import { intersectScheduleRanges, snapScheduleInstant } from '$lib/scheduling/scheduleRange.js';
import { getDateTimeFormat } from '$lib/utils/intl.js';
import { EventCalendarError, fail } from './eventCalendar.error.js';
import type { EventCalendarState } from './eventCalendar.state.svelte.js';
import type * as C from './eventCalendar.types.js';

type DateOnly = C.EventCalendarDateOnly;
type Weekday = C.EventCalendarWeekday;
type Range = C.EventCalendarRange;
type View = C.EventCalendarView;
type WallTime = CD.CivilDate & {
	hour?: number;
	minute?: number;
	second?: number;
	millisecond?: number;
};
type FullWall = Required<WallTime>;
export type AdmittedBizHours = Readonly<{
	daysOfWeek: readonly Weekday[];
	startMinutes: number;
	endMinutes: number;
}>;
export type DateProfile = C.EventCalendarRangeChangeInfo & { locale: string; title: string };

export const ALL_WEEKDAYS: readonly Weekday[] = [0, 1, 2, 3, 4, 5, 6];
export const MIN_DAY: DateOnly = '0001-01-01';
export const MAX_DAY: DateOnly = '9999-12-30';
const MAX_BOUNDARY: DateOnly = '9999-12-31';

const MIN_MS = 60_000;
const DAY_MS = 86_400_000;
const DOMAIN_REASON = 'supported-date-domain';
const validTz = new Set<string>(['UTC']);
const locCache = new Map<string, string>([['en', 'en']]);
const wkCache = new Map<string, Weekday>();
const pFmtCache = new Map<string, Intl.DateTimeFormat>();
const dayCache = new Map<string, number>();

function invProp(m: string, d?: Record<string, unknown>): never {
	fail('invalid-prop', m, d);
}
const cloneRng = (r: Range): Range => ({ start: new Date(r.start), end: new Date(r.end) });
function domainErr(): never {
	invProp('Date exceeds domain.', { reason: DOMAIN_REASON });
}
const parseClock = (v: unknown, allowEnd: boolean, prop: string) => {
	const m = typeof v === 'string' ? /^(\d{2}):(\d{2})$/.exec(v) : null;
	if (!m) invProp(`${prop} must use HH:mm.`);
	const [h, min] = [+m[1], +m[2]];
	if (min > 59 || h > 24 || (h === 24 && (!allowEnd || min !== 0)))
		invProp(`${prop} is outside its valid wall-time range.`);
	return h * 60 + min;
};

export const isDomainError = (e: unknown): e is EventCalendarError =>
	e instanceof EventCalendarError &&
	e.code === 'invalid-prop' &&
	e.details?.reason === DOMAIN_REASON;

export function validateWeekdays(days: readonly number[], prop: string) {
	if (
		!Array.isArray(days) ||
		new Set(days).size !== days.length ||
		days.some((w) => !Number.isInteger(w) || w < 0 || w > 6)
	)
		invProp(`${prop} is invalid.`);
}

export function admitBizHours(
	entries: readonly C.EventCalendarBusinessHours[],
	allowEnd = true,
	checkDup = true
): readonly AdmittedBizHours[] {
	if (!Array.isArray(entries)) invProp('businessHours must be an array.');
	const seen = checkDup ? new Set<string>() : null;
	return entries.map((e) => {
		if (!e || typeof e !== 'object' || Array.isArray(e)) invProp('Invalid businessHours.');
		const days = e.daysOfWeek ?? ALL_WEEKDAYS;
		validateWeekdays(days, 'availability.businessHours.daysOfWeek');
		const s = parseClock(e.start, false, 'availability.businessHours.start');
		const end = parseClock(e.end, allowEnd, 'availability.businessHours.end');
		if (s >= end) invProp('Business hours must be a same-day range.');
		if (seen)
			for (const d of days) {
				const k = `${d}:${e.start}-${e.end}`;
				if (seen.has(k)) invProp('availability.businessHours contains a duplicate window.');
				seen.add(k);
			}
		return { daysOfWeek: days, startMinutes: s, endMinutes: end };
	});
}

const hostNoon = (y: number, m: number, d: number) => {
	const dt = new Date(0);
	dt.setFullYear(y, m, d);
	dt.setHours(12, 0, 0, 0);
	return dt;
};
export const toJumpDate = (day: DateOnly) => {
	const p = parseDateOnly(day);
	return hostNoon(p.year, p.month - 1, p.day);
};
export const fromJumpDate = (d: Date): DateOnly =>
	toDateOnly({ year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() });
export const jumpToday = (now: Date | null, tz: string) =>
	now ? toJumpDate(getZonedDay(now, tz)) : undefined;

export function jumpBounds(vr: Range | undefined, tz: string, maxAnchor: DateOnly) {
	parseDateOnly(maxAnchor);
	const [s, e] = [
		Math.max(vr?.start.getTime() ?? -Infinity, dayStartMs(MIN_DAY, tz)),
		Math.min(vr?.end.getTime() ?? Infinity, dayStartMs(MAX_BOUNDARY, tz))
	];
	if (s >= e) invProp('Invalid picker range.');
	const first = getZonedDay(new Date(s), tz);
	const lastR = getZonedDay(new Date(e - 1), tz);
	const last = lastR < maxAnchor ? lastR : maxAnchor;
	if (first > last) invProp('Invalid picker range.');
	return { minDate: toJumpDate(first), maxDate: toJumpDate(last) };
}

export function jumpDisabledDates(y: number, mIdx: number, hidden: ReadonlySet<Weekday>): Date[] {
	if (!hidden.size) return [];
	const ny = hostNoon(y, mIdx, 1).getFullYear();
	const ly = Math.min(9999, ny + 1);
	const end = ly === 9999 ? MAX_DAY : toDateOnly({ year: ly, month: 12, day: 31 });
	const out: Date[] = [];
	for (
		let d = toDateOnly({ year: Math.max(1, ny - 1), month: 1, day: 1 });
		;
		d = addCivilDays(d, 1)
	) {
		if (hidden.has(getCivilWeekday(d))) out.push(toJumpDate(d));
		if (d === end) return out;
	}
}

export function localeWeekStart(locale: string): Weekday {
	const norm = normalizeLocale(locale);
	const hit = wkCache.get(norm);
	if (hit !== undefined) return hit;
	const il = new Intl.Locale(norm) as Intl.Locale & {
		weekInfo?: { firstDay: number };
		getWeekInfo?: () => { firstDay: number };
	};
	const fd = (il.getWeekInfo?.() ?? il.weekInfo)?.firstDay;
	const res = (Number.isInteger(fd) && fd! >= 1 && fd! <= 7 ? fd! % 7 : 1) as Weekday;
	wkCache.set(norm, res);
	return res;
}

export function utcMs(y: number, m: number, d: number, h = 0, min = 0, s = 0, ms = 0) {
	if (y >= 100) return Date.UTC(y, m - 1, d, h, min, s, ms);
	const dt = new Date(0);
	dt.setUTCFullYear(y, m - 1, d);
	dt.setUTCHours(h, min, s, ms);
	return dt.getTime();
}
export const wallToMs = (w: FullWall) =>
	utcMs(w.year, w.month, w.day, w.hour, w.minute, w.second, w.millisecond);

function fastParts(ms: number, tz: string): FullWall {
	if (tz === 'UTC') {
		const d = new Date(ms);
		return {
			year: d.getUTCFullYear(),
			month: d.getUTCMonth() + 1,
			day: d.getUTCDate(),
			hour: d.getUTCHours(),
			minute: d.getUTCMinutes(),
			second: d.getUTCSeconds(),
			millisecond: d.getUTCMilliseconds()
		};
	}
	let f = pFmtCache.get(tz);
	if (!f) {
		f = new Intl.DateTimeFormat('en-US', {
			timeZone: tz,
			era: 'short',
			year: 'numeric',
			month: '2-digit',
			day: '2-digit',
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit',
			hourCycle: 'h23'
		});
		if (pFmtCache.size >= 128) pFmtCache.clear();
		pFmtCache.set(tz, f);
	}
	const o = {
		year: 0,
		month: 0,
		day: 0,
		hour: 0,
		minute: 0,
		second: 0,
		millisecond: CD.modulo(ms, 1000)
	};
	let bc = false;
	for (const p of f.formatToParts(ms)) {
		if (p.type === 'era') bc = p.value === 'BC' || p.value === 'BCE';
		else if (p.type in o)
			o[p.type as keyof FullWall] = p.type === 'hour' ? +p.value % 24 : +p.value;
	}
	if (bc) o.year = 1 - o.year;
	return o;
}

const offMs = (tz: string, ms: number) => (tz === 'UTC' ? 0 : wallToMs(fastParts(ms, tz)) - ms);

function wallMs(w: FullWall, tz: string) {
	const local = wallToMs(w);
	if (tz === 'UTC') return local;
	const [oB, oA] = [offMs(tz, local - DAY_MS), offMs(tz, local + DAY_MS)];
	const offs = new Set([offMs(tz, local), oB, oA]);
	if (oB !== oA) offs.add(offMs(tz, local - 10_800_000)).add(offMs(tz, local + 10_800_000));
	let best = Infinity;
	for (const off of offs) {
		const cand = local - off;
		if (Number.isFinite(off) && cand < best && wallToMs(fastParts(cand, tz)) === local) best = cand;
	}
	return Number.isFinite(best) ? best : local - oB;
}

function dayStartMs(day: DateOnly, tz: string) {
	if (tz === 'UTC') {
		const p = parseDateOnly(day);
		return utcMs(p.year, p.month, p.day);
	}
	const k = `${tz}\0${day}`;
	const hit = dayCache.get(k);
	if (hit !== undefined) return hit;
	const ms = wallMs({ ...parseDateOnly(day), hour: 0, minute: 0, second: 0, millisecond: 0 }, tz);
	if (dayCache.size >= 4096) dayCache.clear();
	dayCache.set(k, ms);
	return ms;
}

export function assertValidInstant(v: Date, prop = 'date') {
	if (!(v instanceof Date) || !Number.isFinite(v.getTime()))
		invProp(`${prop} must be a valid Date instant.`);
}

export function assertValidTimeZone(tz: string) {
	if (tz === 'UTC' || validTz.has(tz)) return;
	if (typeof tz !== 'string' || !tz)
		fail('invalid-time-zone', 'timeZone must be a non-empty string.');
	try {
		if (/^[+-]\d{2}(?::?\d{2})?$/.test(tz)) throw 0;
		new Intl.DateTimeFormat('en', { timeZone: tz }).format(0);
		validTz.add(tz);
	} catch {
		fail('invalid-time-zone', `timeZone must be a supported IANA name or UTC: ${tz}.`);
	}
}

export function normalizeLocale(locale: string) {
	if (typeof locale !== 'string' || !locale) invProp('Invalid locale.');
	const hit = locCache.get(locale);
	if (hit) return hit;
	try {
		const [norm] = Intl.getCanonicalLocales(locale);
		if (!norm) throw new RangeError();
		locCache.set(locale, norm);
		return norm;
	} catch {
		invProp(`Invalid locale: ${locale}.`);
	}
}

export function parseDateOnly(v: string, prop = 'date') {
	try {
		return CD.parseCivilDate(v);
	} catch (e) {
		if (!(e instanceof CD.CivilDateError)) throw e;
		invProp(
			e.code === 'invalid-format'
				? `${prop} must use canonical YYYY-MM-DD form.`
				: `${prop} must be a real Gregorian date.`
		);
	}
}

export function assertDateOnly(v: unknown, prop = 'date'): asserts v is DateOnly {
	if (typeof v !== 'string') invProp(`${prop} must be a YYYY-MM-DD string.`);
	parseDateOnly(v, prop);
}

export function assertRenderableDateOnly(v: unknown, name = 'date'): asserts v is DateOnly {
	assertDateOnly(v, name);
	if (v > MAX_DAY) invProp(`${name} exceeds supported date range.`);
}

export function isOffDay(
	day: DateOnly,
	off: boolean | C.EventCalendarOffDaysConfig,
	weekends: readonly Weekday[]
) {
	if (off === false) return false;
	const wd = getCivilWeekday(day);
	return off === true
		? weekends.includes(wd)
		: Boolean(off.weekdays?.includes(wd) || off.dates?.includes(day) || off.isOffDay?.(day));
}

export function toDateOnly(parts: CD.CivilDate): DateOnly {
	try {
		return CD.formatCivilDate(parts);
	} catch (e) {
		if (!(e instanceof CD.CivilDateError)) throw e;
		if (e.code === 'outside-supported-range') domainErr();
		invProp('Invalid Gregorian date.');
	}
}

export function getZonedParts(d: Date, tz: string) {
	assertValidInstant(d);
	assertValidTimeZone(tz);
	return fastParts(d.getTime(), tz);
}
export const wallMins = (d: Date, tz: string) => {
	const p = getZonedParts(d, tz);
	return p.hour * 60 + p.minute;
};
export function getZonedDay(d: Date, tz: string): DateOnly {
	return toDateOnly(getZonedParts(d, tz));
}

export function resolveZonedDateTime(w: WallTime, tz: string) {
	assertValidTimeZone(tz);
	const { hour = 0, minute = 0, second = 0, millisecond = 0 } = w;
	for (const [name, value, max] of [
		['hour', hour, 24],
		['minute', minute, 59],
		['second', second, 59],
		['millisecond', millisecond, 999]
	] as const) {
		if (!Number.isInteger(value) || value < 0 || value > max)
			invProp(`${name} is outside its valid wall-time range.`, { [name]: value });
	}
	const day = toDateOnly(w);
	if (hour === 24) {
		if (minute || second || millisecond) invProp('Invalid 24:00.');
		return new Date(dayStartMs(addCivilDays(day, 1), tz));
	}
	return new Date(wallMs({ ...w, hour, minute, second, millisecond }, tz));
}

export function startOfZonedDay(day: DateOnly, tz: string) {
	assertValidTimeZone(tz);
	return new Date(dayStartMs(day, tz));
}
const endOfDayMs = (day: DateOnly, tz: string) => dayStartMs(addCivilDays(day, 1), tz);

function addCivil(
	day: DateOnly,
	n: number,
	fn: (d: CD.CivilDate, a: number) => CD.CivilDate
): DateOnly {
	try {
		return toDateOnly(fn(parseDateOnly(day), n));
	} catch (e) {
		if (e instanceof CD.CivilDateError && e.code === 'outside-supported-range') domainErr();
		throw e;
	}
}
export const addCivilDays = (day: DateOnly, n: number) => addCivil(day, n, CD.addCivilDateDays);
export const addCivilMonths = (day: DateOnly, n: number) => addCivil(day, n, CD.addCivilDateMonths);
export const getCivilWeekday = (day: DateOnly) =>
	CD.getCivilDateWeekday(parseDateOnly(day)) as Weekday;
const startOfCivilWeek = (day: DateOnly, ws: Weekday) =>
	toDateOnly(CD.startOfCivilDateWeek(parseDateOnly(day), ws));
export const civilDayDiff = (s: DateOnly, e: DateOnly) =>
	CD.getCivilDateDifference(parseDateOnly(s), parseDateOnly(e));

export function assertValidRange(r: Range, prop = 'range') {
	if (!r || typeof r !== 'object') invProp(`${prop} must be a date range.`);
	assertValidInstant(r.start, `${prop}.start`);
	assertValidInstant(r.end, `${prop}.end`);
	if (r.end.getTime() < r.start.getTime()) invProp(`${prop}.end must not precede ${prop}.start.`);
}

export function rangesIntersect(l: Range, r: Range) {
	assertValidRange(l);
	assertValidRange(r);
	return l.start.getTime() < r.end.getTime() && r.start.getTime() < l.end.getTime();
}

function collectVisible(
	start: DateOnly,
	hidden: ReadonlySet<Weekday>,
	cont: (d: DateOnly, ds: DateOnly[]) => boolean
) {
	if (hidden.size >= 7) invProp('No visible weekday.');
	const days: DateOnly[] = [];
	for (let d = start, n = 0; cont(d, days); d = addCivilDays(d, 1)) {
		if (!hidden.has(getCivilWeekday(d))) days.push(d);
		if (++n > 100_000) invProp('Bound exceeded.');
	}
	return days;
}
export const generateVisibleDays = (s: DateOnly, e: DateOnly, h: ReadonlySet<Weekday>) =>
	collectVisible(s, h, (d) => d < e);

function stepVisible(day: DateOnly, amt: number, hidden: ReadonlySet<Weekday>, clamp: boolean) {
	if (!amt) return day;
	const dir = Math.sign(amt);
	let [rem, cur] = [Math.abs(amt), day];
	while (rem > 0) {
		if (clamp && ((dir < 0 && cur === MIN_DAY) || (dir > 0 && cur === MAX_DAY))) return null;
		cur = addCivilDays(cur, dir);
		if (!hidden.has(getCivilWeekday(cur))) rem--;
	}
	return cur;
}

export const snapInstant = (d: Date, tz: string, mins: number) =>
	snapScheduleInstant(d, startOfZonedDay(getZonedDay(d, tz), tz), mins * MIN_MS, 'round');

export function getWeekNumber(day: DateOnly, ws: Weekday = 1) {
	const { year } = parseDateOnly(day);
	const ord = civilDayDiff(MIN_DAY, day) - CD.modulo(getCivilWeekday(day) - ws, 7);
	const fw = (y: number) => {
		const a = y - 1;
		const c = a * 365 + ((a / 4) | 0) - ((a / 100) | 0) + ((a / 400) | 0) + 3;
		return c - CD.modulo(CD.modulo(1 + c, 7) - ws, 7);
	};
	const f0 = fw(year);
	return ord < f0
		? year === 1
			? 1
			: Math.floor((ord - fw(year - 1)) / 7) + 1
		: ord >= fw(year + 1)
			? 1
			: Math.floor((ord - f0) / 7) + 1;
}

export function fmtDate(locale: string, tz: string, opts: Intl.DateTimeFormatOptions = {}) {
	assertValidTimeZone(tz);
	const k = `${tz}\0${JSON.stringify(Object.entries(opts).sort(([a], [b]) => a.localeCompare(b)))}`;
	return getDateTimeFormat(normalizeLocale(locale), { ...opts, timeZone: tz }, k);
}

export function createDateProfile<T extends object, R extends object>(
	s: EventCalendarState<T, R>,
	view: View,
	date: Date,
	dayCount: number
): DateProfile {
	assertValidInstant(date);
	assertValidTimeZone(s.timeZone);
	const locale = normalizeLocale(s.locale);
	const hidden = getHiddenWeekdays(s);
	if (hidden.size >= 7) invProp('No visible weekday.');
	let pd: ReturnType<typeof profileDays>;
	try {
		pd = profileDays(s, view, dayCount, getZonedDay(date, s.timeZone), hidden);
	} catch (e) {
		if (!isDomainError(e)) throw e;
		invProp(`The ${view} date profile exceeds the supported civil-date domain.`, {
			reason: DOMAIN_REASON
		});
	}
	const rng = (a: DateOnly, b: DateOnly): Range => ({
		start: startOfZonedDay(a, s.timeZone),
		end: startOfZonedDay(b, s.timeZone)
	});
	const [currentRange, renderRange] = [rng(pd.cS, pd.cE), rng(pd.rS ?? pd.cS, pd.rE ?? pd.cE)];
	const src =
		view === 'month' && (s.monthOptions?.showOutsideDays ?? true) ? renderRange : currentRange;
	if (s.validRange) assertValidRange(s.validRange, 'validRange');
	const activeRange = s.validRange ? intersectScheduleRanges(src, s.validRange) : cloneRng(src);
	const visibleDays = collectVisible(
		pd.vS ?? pd.cS,
		hidden,
		pd.count === undefined ? (d) => d < (pd.vE ?? pd.cE) : (_d, ds) => ds.length < pd.count!
	);
	if (!visibleDays.length) invProp('No visible day.');
	const tStart = currentRange.start;
	const tEnd = startOfZonedDay(addCivilDays(pd.cE, -1), s.timeZone);
	const f = fmtDate(
		locale,
		s.timeZone,
		view === 'month'
			? { year: 'numeric', month: 'long' }
			: {
					year: 'numeric',
					month: 'short',
					day: 'numeric',
					...(view === 'day' || view === 'resource' ? { weekday: 'long' as const } : {})
				}
	);
	const title =
		view === 'month' || tStart.getTime() === tEnd.getTime()
			? f.format(tStart)
			: f.formatRange(tStart, tEnd);
	return {
		view,
		date: new Date(date),
		timeZone: s.timeZone,
		locale,
		currentRange,
		renderRange,
		activeRange,
		fetchRange: cloneRng(activeRange),
		visibleDays,
		title
	};
}

function profileDays<T extends object, R extends object>(
	s: EventCalendarState<T, R>,
	view: View,
	dayCount: number,
	anchor: DateOnly,
	hidden: ReadonlySet<Weekday>
) {
	const wk = (d: DateOnly) => {
		const diff = CD.modulo(getCivilWeekday(d) - s.weekStartsOn, 7);
		const since = civilDayDiff(MIN_DAY, d);
		return since >= diff
			? { s: addCivilDays(d, -diff), clip: 0 }
			: { s: MIN_DAY, clip: diff - since };
	};
	if (view === 'month') {
		const { year, month } = parseDateOnly(anchor);
		const mS = toDateOnly({ year, month, day: 1 });
		const mE = addCivilMonths(mS, 1);
		const rw = wk(mS);
		const rE =
			(s.monthOptions?.fixedWeeks ?? true)
				? addCivilDays(rw.s, 42 - rw.clip)
				: addCivilDays(startOfCivilWeek(addCivilDays(mE, -1), s.weekStartsOn), 7);
		const out = s.monthOptions?.showOutsideDays ?? true;
		return { cS: mS, cE: mE, rS: rw.s, rE, vS: out ? rw.s : mS, vE: out ? rE : mE };
	}
	if (view === 'week') {
		const { s: ws, clip } = wk(anchor);
		return { cS: ws, cE: addCivilDays(ws, 7 - clip) };
	}
	if (hidden.has(getCivilWeekday(anchor))) invProp('Hidden anchor.');
	const count = view === 'days' ? dayCount : view === 'agenda' ? s.agendaDayCount : 1;
	const vis = collectVisible(anchor, hidden, (_d, ds) => ds.length < count);
	return { cS: anchor, cE: addCivilDays(vis.at(-1)!, 1), count };
}

export function reconcileAnchorDay(
	day: DateOnly,
	tz: string,
	hidden: ReadonlySet<Weekday>,
	vr?: Range
): DateOnly {
	parseDateOnly(day);
	if (day > MAX_DAY) invProp('The calendar anchor exceeds the last selectable civil day.');
	assertValidTimeZone(tz);
	if (vr) assertValidRange(vr, 'validRange');
	const [vrS, vrE] = [vr?.start.getTime() ?? -Infinity, vr?.end.getTime() ?? Infinity];
	const ok = (d: DateOnly) =>
		d <= MAX_DAY &&
		!hidden.has(getCivilWeekday(d)) &&
		(!vr || (dayStartMs(d, tz) < vrE && vrS < endOfDayMs(d, tz)));
	if (ok(day)) return day;
	if (vr && vrS === vrE) invProp('No valid day.');
	const scan = (dir: 1 | -1): DateOnly | null => {
		const past = (d: DateOnly) => (dir === 1 ? dayStartMs(d, tz) >= vrE : endOfDayMs(d, tz) <= vrS);
		if ((dir === 1 && day >= MAX_DAY) || past(day)) return null;
		let cur: DateOnly;
		if (dir === 1 && endOfDayMs(day, tz) <= vrS) cur = getZonedDay(vr!.start, tz);
		else if (dir === -1 && dayStartMs(day, tz) >= vrE) {
			const d = getZonedDay(vr!.end, tz);
			cur = dayStartMs(d, tz) >= vrE ? addCivilDays(d, -1) : d;
		} else cur = addCivilDays(day, dir);
		for (let i = 0; i < 8; i++) {
			if (ok(cur)) return cur;
			if (vr && past(cur)) break;
			cur = addCivilDays(cur, dir);
		}
		return null;
	};
	return scan(1) ?? scan(-1) ?? invProp('No valid day.');
}

export function getNavigationDate<T extends object, R extends object>(
	s: EventCalendarState<T, R>,
	dir: -1 | 1
): Date | null {
	const p = s.dateProfile;
	const day = getZonedDay(p.date, p.timeZone);
	let tgt: DateOnly | null;
	if (p.view === 'month') {
		const { year, month } = parseDateOnly(day);
		const idx = (year - 1) * 12 + month - 1 + dir;
		tgt = idx < 0 || idx >= 9999 * 12 ? null : addCivilMonths(day, dir);
	} else if (p.view === 'week') {
		const amt = dir * 7;
		tgt =
			(amt < 0 && civilDayDiff(MIN_DAY, day) < -amt) ||
			(amt > 0 && civilDayDiff(day, MAX_DAY) < amt)
				? null
				: addCivilDays(day, amt);
	} else
		tgt = stepVisible(
			day,
			dir * (p.view === 'days' ? s.dayCount : p.view === 'agenda' ? s.agendaDayCount : 1),
			getHiddenWeekdays(s),
			true
		);
	return tgt ? startOfZonedDay(tgt, p.timeZone) : null;
}

export function maxProfileAnchor<T extends object, R extends object>(
	o: EventCalendarState<T, R>
): DateOnly {
	if (o.view === 'month') return '9999-11-30';
	if (o.view === 'day' || o.view === 'resource') return MAX_DAY;
	let c = MAX_DAY;
	if (o.view === 'week') {
		while (civilDayDiff(startOfCivilWeek(c, o.weekStartsOn), MAX_BOUNDARY) < 7)
			c = addCivilDays(c, -1);
		return c;
	}
	const hidden = getHiddenWeekdays(o);
	while (hidden.has(getCivilWeekday(c))) c = addCivilDays(c, -1);
	return stepVisible(c, -((o.view === 'days' ? o.dayCount : o.agendaDayCount) - 1), hidden, false)!;
}

export const getHiddenWeekdays = (o: {
	showWeekends: boolean;
	weekendDays: readonly Weekday[];
}): ReadonlySet<Weekday> => new Set(o.showWeekends ? [] : o.weekendDays);

export function resolveZonedMinutes(day: DateOnly, minutes: number, tz: string): Date {
	if (!Number.isInteger(minutes) || minutes < 0 || minutes > 1440)
		invProp('Minutes are outside the civil day.', { minutes });
	const p = parseDateOnly(day);
	assertValidTimeZone(tz);
	if (minutes === 1440) return new Date(endOfDayMs(day, tz));
	const s = dayStartMs(day, tz);
	if (!minutes || tz === 'UTC' || (day < MAX_BOUNDARY && endOfDayMs(day, tz) - s === DAY_MS))
		return new Date(s + minutes * MIN_MS);
	return new Date(
		wallMs(
			{ ...p, hour: Math.floor(minutes / 60), minute: minutes % 60, second: 0, millisecond: 0 },
			tz
		)
	);
}
