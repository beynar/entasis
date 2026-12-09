import { compareScheduleValues } from '$lib/scheduling/scheduleOrder.js';
import * as D from './eventCalendar.date.js';
import { EventCalendarError, fail } from './eventCalendar.error.js';
import {
	canonicalEventCalendarRecurrenceOrigin as canonOrig,
	expandEventCalendarRecurrence,
	validateRecurrence
} from './eventCalendar.recurrence.js';
import type * as C from './eventCalendar.types.js';

type DateOnly = C.EventCalendarDateOnly;
type Item<T extends object> = C.EventCalendarItem<T>;
type Occ<T extends object> = C.EventCalendarOccurrence<T>;
type Seg<T extends object> = C.EventCalendarSegment<T>;
type Range = C.EventCalendarRange;
type SchedVal = Date | DateOnly;
type SchedPatch = { allDay: boolean; start: SchedVal; end: SchedVal };
type ResSrc = { resourceId?: string; resourceIds?: readonly string[] };

export type DayBucket<T extends object> = {
	all: readonly Seg<T>[];
	foreground: readonly Seg<T>[];
	background: readonly Seg<T>[];
	allDay: readonly Seg<T>[];
	timed: readonly Seg<T>[];
};
export type ItemIndex<T extends object> = {
	occurrences: readonly Occ<T>[];
	segmentsByDay: ReadonlyMap<DateOnly, DayBucket<T>>;
	getOccurrence(key: string): Occ<T> | null;
};

export const cloneVal = <V extends SchedVal>(v: V): V => (v instanceof Date ? new Date(v) : v) as V;
export function cloneRule<D extends SchedVal>(
	r: C.EventCalendarRecurrenceRule<D>
): C.EventCalendarRecurrenceRule<D> {
	const c: C.EventCalendarRecurrenceRule<D> = { ...r };
	if (r.until !== undefined) c.until = cloneVal(r.until);
	if (r.byWeekday) c.byWeekday = r.byWeekday.map((w) => (typeof w === 'string' ? w : { ...w }));
	if (r.byMonthDay) c.byMonthDay = [...r.byMonthDay];
	if (r.byMonth) c.byMonth = [...r.byMonth];
	if (r.exDates) c.exDates = r.exDates.map(cloneVal);
	if (r.rDates) c.rDates = r.rDates.map(cloneVal);
	return c;
}

export function cloneItem<T extends object>(it: Item<T>): Item<T> {
	const c: Record<string, unknown> = { ...it, start: cloneVal(it.start), end: cloneVal(it.end) };
	if (it.originalStart !== undefined) c.originalStart = cloneVal(it.originalStart);
	if (it.resourceIds) c.resourceIds = [...it.resourceIds];
	if (it.recurrence && typeof it.recurrence === 'object')
		c.recurrence = cloneRule(it.recurrence as C.EventCalendarRecurrenceRule);
	return c as Item<T>;
}

function patchItem<T extends object>(it: Item<T>, s: SchedPatch, stripRec: boolean, res?: ResSrc) {
	const t: Record<string, unknown> = { ...it, start: cloneVal(s.start), end: cloneVal(s.end) };
	if (stripRec)
		for (const k of ['recurrence', 'recurrenceTimeZone', 'recurringItemId', 'originalStart'])
			delete t[k];
	if (s.allDay) t.allDay = true;
	else delete t.allDay;
	if (res) {
		delete t.resourceId;
		delete t.resourceIds;
		if (res.resourceIds !== undefined) t.resourceIds = [...res.resourceIds];
		else if (res.resourceId !== undefined) t.resourceId = res.resourceId;
	}
	return t as Item<T>;
}
export const replaceSched = <T extends object>(it: Item<T>, s: SchedPatch, res?: ResSrc) =>
	patchItem(it, s, true, res);
export const replacePlace = <T extends object>(it: Item<T>, s: SchedPatch, res?: ResSrc) =>
	patchItem(it, s, false, res);
export const seriesIdOf = <T extends object>(o: Occ<T>) =>
	!o.isRecurring && o.item.recurringItemId === undefined
		? undefined
		: (o.item.recurringItemId ?? o.item.id);
export const occPlaceItem = <T extends object>(o: Occ<T>, tz: string) =>
	replacePlace(o.item, {
		allDay: o.allDay,
		start: o.allDay ? D.getZonedDay(o.start, tz) : new Date(o.start),
		end: o.allDay ? D.getZonedDay(o.end, tz) : new Date(o.end)
	});

function invItem(m = 'Invalid item.'): never {
	fail('invalid-item', m);
}
function invRec(m = 'Invalid recurrence.'): never {
	fail('invalid-recurrence', m);
}
const wrapErr = <R>(fn: () => R, onErr: () => never): R => {
	try {
		return fn();
	} catch (e) {
		if (!(e instanceof EventCalendarError)) throw e;
		onErr();
	}
};
const encKey = (ns: string, parts: readonly string[]) =>
	`${ns.length}:${ns}${parts.map((p) => `${p.length}:${p}`).join('')}`;
const hits = (s: number, e: number, r: Range) =>
	s === e
		? s >= r.start.getTime() && s < r.end.getTime()
		: s < r.end.getTime() && r.start.getTime() < e;

export function createEventCalendarItemIndex<T extends object>(o: {
	items: readonly Item<T>[];
	range: Range;
	displayTimeZone: string;
	expandRecurrence?: C.EventCalendarRecurrenceExpander<T>;
}): ItemIndex<T> {
	if (!o || typeof o !== 'object') invItem();
	D.assertValidRange(o.range, 'item index range');
	D.assertValidTimeZone(o.displayTimeZone);
	return projectOccurrences(
		admitEventCalendarItems(o.items, { hasCustomExpander: o.expandRecurrence !== undefined }),
		o
	);
}

export function admitEventCalendarItems<T extends object>(
	items: readonly Item<T>[],
	o: { hasCustomExpander: boolean }
) {
	if (!Array.isArray(items as unknown)) invItem('items must be an array.');
	const byId = new Map<string, Item<T>>();
	for (const it of items) {
		if (
			!it ||
			typeof it !== 'object' ||
			typeof it.id !== 'string' ||
			!it.id ||
			typeof it.title !== 'string'
		)
			invItem();
		if (byId.has(it.id)) fail('duplicate-item-id', `Duplicate item id: ${it.id}.`);
		valFields(it);
		byId.set(it.id, it);
	}
	const origins = new Set<string>();
	const exceptions: ReturnType<typeof admitExc<T>>[] = [];
	for (const it of items) {
		if (it.recurringItemId !== undefined || it.originalStart !== undefined)
			exceptions.push(admitExc(it, byId, origins));
		else if (it.recurrence !== undefined) {
			if (o.hasCustomExpander && typeof it.recurrence === 'string') {
				if (!it.recurrence.trim()) invRec();
			} else validateRecurrence(it);
		} else if (it.recurrenceTimeZone !== undefined) invRec();
	}
	return { items, exceptions };
}

export function projectOccurrences<T extends object>(
	admitted: ReturnType<typeof admitEventCalendarItems<T>>,
	o: {
		range: Range;
		displayTimeZone: string;
		expandRecurrence?: C.EventCalendarRecurrenceExpander<T>;
	}
): ItemIndex<T> {
	const tz = o.displayTimeZone;
	const excOrigins = new Set<string>();
	for (const exc of admitted.exceptions) {
		const src = exc.source;
		const origId = canonOrig(exc.originalStart);
		const vr = wrapErr<Range>(() => {
			const s = exc.originalStart;
			return src.allDay
				? {
						start: D.startOfZonedDay(s as DateOnly, tz),
						end: D.startOfZonedDay(
							D.addCivilDays(s as DateOnly, D.civilDayDiff(src.start, src.end)),
							tz
						)
					}
				: {
						start: new Date(s as Date),
						end: new Date(
							(s as Date).getTime() + Math.max(1, src.end.getTime() - src.start.getTime())
						)
					};
		}, invRec);
		if (
			!expandEventCalendarRecurrence({
				item: src,
				range: vr,
				displayTimeZone: tz,
				expandRecurrence: o.expandRecurrence
			}).some((x) => canonOrig(x.originalStart) === origId)
		)
			invRec();
		excOrigins.add(exc.occurrenceKey);
	}
	const occs: Occ<T>[] = [];
	const pushIf = (occ: Occ<T>) => {
		if (hits(occ.start.getTime(), occ.end.getTime(), o.range)) occs.push(occ);
	};
	for (const it of admitted.items) {
		if (it.recurringItemId !== undefined) continue;
		if (it.recurrence !== undefined) {
			for (const exp of expandEventCalendarRecurrence({ item: it, ...o })) {
				const k = createRecurringOccurrenceKey(it.id, exp.originalStart);
				if (!excOrigins.has(k)) occs.push(mkOcc(it, k, exp.start, exp.end, exp.originalStart, tz));
			}
			continue;
		}
		pushIf(mkOcc(it, it.id, it.start, it.end, it.originalStart ?? it.start, tz));
	}
	for (const exc of admitted.exceptions)
		pushIf(mkOcc(exc.item, exc.occurrenceKey, exc.item.start, exc.item.end, exc.originalStart, tz));
	occs.sort((l, r) =>
		compareScheduleValues(
			l.start.getTime(),
			l.end.getTime(),
			l.item.priority ?? 0,
			l.key,
			r.start.getTime(),
			r.end.getTime(),
			r.item.priority ?? 0,
			r.key
		)
	);
	const byKey = new Map<string, Occ<T>>();
	for (const occ of occs) {
		if (byKey.has(occ.key))
			invItem(`Occurrence key collides with another item or occurrence: ${occ.key}.`);
		byKey.set(occ.key, occ);
	}
	return {
		occurrences: occs,
		segmentsByDay: buildSegs(occs, tz, o.range),
		getOccurrence: (k) => byKey.get(k) ?? null
	};
}

export const createRecurringOccurrenceKey = (seriesId: string, orig: SchedVal) =>
	encKey('recurring', [seriesId, canonOrig(orig)]);

export function decodeRecurringOccurrenceKey(
	key: string
): { seriesId: string; originalStart: SchedVal } | null {
	let pos = 0;
	const read = () => {
		const sep = key.indexOf(':', pos);
		if (sep < 0) return null;
		const len = Number(key.slice(pos, sep));
		if (!Number.isInteger(len) || len < 0 || sep + 1 + len > key.length) return null;
		pos = sep + 1 + len;
		return key.slice(sep + 1, pos);
	};
	if (read() !== 'recurring') return null;
	const [seriesId, enc] = [read(), read()];
	if (seriesId === null || enc === null || pos !== key.length) return null;
	if (enc.startsWith('instant:')) {
		const d = new Date(Number(enc.slice(8)));
		return Number.isFinite(d.getTime()) ? { seriesId, originalStart: d } : null;
	}
	if (!enc.startsWith('day:')) return null;
	const day = enc.slice(4);
	try {
		D.assertDateOnly(day);
		return { seriesId, originalStart: day };
	} catch (e) {
		if (e instanceof EventCalendarError) return null;
		throw e;
	}
}

function valFields<T extends object>(it: Item<T>) {
	if (
		(it.display !== undefined && it.display !== 'auto' && it.display !== 'background') ||
		(it.description !== undefined && typeof it.description !== 'string') ||
		(it.priority !== undefined && !Number.isFinite(it.priority)) ||
		(it.resourceId !== undefined && (it.resourceIds !== undefined || !it.resourceId)) ||
		(it.allDay !== undefined && typeof it.allDay !== 'boolean') ||
		(it.resourceIds !== undefined &&
			(!Array.isArray(it.resourceIds) ||
				!it.resourceIds.length ||
				new Set(it.resourceIds).size !== it.resourceIds.length ||
				it.resourceIds.some((id) => typeof id !== 'string' || !id)))
	)
		invItem();
	wrapErr(() => {
		if (it.allDay) {
			D.assertRenderableDateOnly(it.start);
			D.assertDateOnly(it.end);
		} else {
			D.assertValidInstant(it.start);
			D.assertValidInstant(it.end);
		}
	}, invItem);
	if (it.allDay ? it.end <= it.start : it.end.getTime() < it.start.getTime()) invItem();
}

function admitExc<T extends object>(
	it: Item<T>,
	byId: ReadonlyMap<string, Item<T>>,
	origins: Set<string>
) {
	if (
		typeof it.recurringItemId !== 'string' ||
		!it.recurringItemId ||
		it.originalStart === undefined ||
		it.recurrence !== undefined ||
		it.recurrenceTimeZone !== undefined
	)
		invRec();
	const src = byId.get(it.recurringItemId);
	if (!src || src === it || src.recurringItemId !== undefined || src.recurrence === undefined)
		invRec();
	wrapErr(
		() =>
			src.allDay
				? D.assertRenderableDateOnly(it.originalStart)
				: D.assertValidInstant(it.originalStart as Date),
		invRec
	);
	const orig = it.originalStart as SchedVal;
	const key = createRecurringOccurrenceKey(src.id, orig);
	if (origins.has(key)) invRec();
	origins.add(key);
	return { item: it, source: src, originalStart: orig, occurrenceKey: key };
}

const mkOcc = <T extends object>(
	item: Item<T>,
	key: string,
	start: SchedVal,
	end: SchedVal,
	orig: SchedVal,
	tz: string
): Occ<T> => {
	const allDay = typeof start === 'string';
	return {
		key,
		item,
		start: allDay ? D.startOfZonedDay(start, tz) : new Date(start.getTime()),
		end: allDay ? D.startOfZonedDay(end as DateOnly, tz) : new Date((end as Date).getTime()),
		allDay,
		isRecurring: item.recurrence !== undefined || item.recurringItemId !== undefined,
		originalStart: cloneVal(orig)
	};
};

function buildSegs<T extends object>(occs: readonly Occ<T>[], tz: string, range: Range) {
	const buckets = new Map<
		DateOnly,
		{ all: Seg<T>[]; foreground: Seg<T>[]; background: Seg<T>[]; allDay: Seg<T>[]; timed: Seg<T>[] }
	>();
	const [rS, rE] = [range.start.getTime(), range.end.getTime()];
	for (const occ of occs) {
		const [oS, oE] = [occ.start.getTime(), occ.end.getTime()];
		const [pS, pE] = [Math.max(oS, rS), Math.min(oE, rE)];
		const sDay = D.getZonedDay(new Date(pS), tz);
		const eDay = pS === pE ? sDay : D.getZonedDay(new Date(pE - 1), tz);
		let i = 0;
		for (let day = sDay; day <= eDay; day = D.addCivilDays(day, 1)) {
			const [ds, de] = [
				D.startOfZonedDay(day, tz).getTime(),
				D.startOfZonedDay(D.addCivilDays(day, 1), tz).getTime()
			];
			const seg: Seg<T> = {
				key: encKey('segment', [occ.key, day, String(i++)]),
				occurrence: occ,
				day,
				start: new Date(Math.max(oS, ds)),
				end: new Date(Math.min(oE, de)),
				isStart: oS >= ds,
				isEnd: oE <= de,
				continuesBefore: oS < ds,
				continuesAfter: oE > de
			};
			let b = buckets.get(day);
			if (!b)
				buckets.set(day, (b = { all: [], foreground: [], background: [], allDay: [], timed: [] }));
			b.all.push(seg);
			(occ.item.display === 'background' ? b.background : b.foreground).push(seg);
			(occ.allDay ? b.allDay : b.timed).push(seg);
		}
	}
	return buckets;
}
