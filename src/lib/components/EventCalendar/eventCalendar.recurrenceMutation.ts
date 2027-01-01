import { wallMs } from '$lib/scheduling/civilDate.js';
import * as D from './eventCalendar.date.js';
import { sameEndpoint, touchedDays } from './eventCalendar.drafts.js';
import { fail } from './eventCalendar.error.js';
import * as It from './eventCalendar.items.js';
import {
	canonicalEventCalendarRecurrenceOrigin as canonOrig,
	hasEventCalendarRecurrenceDateSelectors as hasSelectors,
	type RecVal
} from './eventCalendar.recurrence.js';
import type * as C from './eventCalendar.types.js';

type DateOnly = C.EventCalendarDateOnly;
type Item<T extends object> = C.EventCalendarItem<T>;
type Occ<T extends object> = C.EventCalendarOccurrence<T>;
type Prop<T extends object> = C.EventCalendarProposedUpdate<T>;
type Rule = C.EventCalendarRecurrenceRule;
type SeriesOp = 'move' | 'resize-start' | 'resize-end' | 'convert';

export type RecMutation<T extends object> = ReturnType<
	typeof createEventCalendarRecurrenceMutation<T>
>;
export type RecMutOpts<T extends object> = {
	items: Item<T>[];
	proposal: Prop<T>;
	scope: 'occurrence' | 'series';
	displayTimeZone: string;
	maintainDurationOnAllDayChange: boolean;
	defaultTimedItemDuration: number;
	defaultAllDayItemDuration: number;
	getOccurrenceExceptionId?: (s: Item<T>, o: Occ<T>) => string;
	exceptionId?: string;
	adjustedSeriesItem?: Item<T>;
	operation?: SeriesOp;
};
type Tx = {
	op: SeriesOp;
	tgtA: boolean;
	dD: number;
	wD: number;
	eDD: number;
	eWD: number;
	oldTz: string;
	newTz: string;
	tgtM: number;
};

export function createEventCalendarRecurrenceMutation<T extends object>(o: RecMutOpts<T>) {
	const occ = o.proposal.occurrence;
	if (!occ) fail('invalid-recurrence', 'Missing occurrence.');
	const sid = occ.item.recurringItemId ?? occ.item.id;
	const src = o.items.find((i) => i.id === sid);
	if (!src || src.recurrence === undefined || src.recurringItemId !== undefined)
		fail('invalid-recurrence', 'No recurring source.');
	if (o.scope === 'occurrence') {
		const prev = occ.item.recurringItemId === sid ? occ.item : null;
		const exceptionId =
			prev?.id ??
			o.exceptionId ??
			o.getOccurrenceExceptionId?.(src, occ) ??
			`${sid}--exception--${canonOrig(occ.originalStart).replace(':', '-')}`;
		if (exceptionId === sid || !exceptionId) fail('invalid-recurrence', 'Invalid exception id.');
		if (!prev && o.items.some((i) => i.id === exceptionId))
			fail('duplicate-item-id', `Duplicate item id: ${exceptionId}.`);
		const tgt = o.proposal.item;
		const item = Object.assign(
			It.replaceSched(
				prev ?? src,
				{ allDay: tgt.allDay === true, start: tgt.start, end: tgt.end },
				tgt
			),
			{ id: exceptionId, recurringItemId: sid, originalStart: It.cloneVal(occ.originalStart) }
		) as Item<T>;
		return {
			scope: 'occurrence' as const,
			seriesItem: src,
			item,
			previousItem: prev,
			committedItems: prev ? o.items.map((c) => (c === prev ? item : c)) : [...o.items, item],
			proposal: { ...o.proposal, previousItem: prev ?? src, item },
			exceptionId
		};
	}
	const prevExcs = o.items.filter((i) => i.recurringItemId === sid);
	const tgt = o.adjustedSeriesItem ?? o.proposal.item;
	const intRef = It.occPlaceItem(occ, o.displayTimeZone);
	const ref = o.adjustedSeriesItem ? src : intRef;
	const op = o.operation ?? inferOp(o.proposal, src, ref);
	const rec = src.recurrence;
	if (typeof rec === 'string' && op !== 'resize-end')
		fail('unsupported-recurrence', 'RRULE supports end resize only.');
	const [srcA, tgtA] = [src.allDay === true, tgt.allDay === true];
	const oldTz = srcA ? o.displayTimeZone : (src.recurrenceTimeZone as string);
	const newTz = srcA && !tgtA ? o.displayTimeZone : oldTz;
	const [sd, ed] = [getDelta(ref.start, tgt.start, oldTz), getDelta(ref.end, tgt.end, oldTz)];
	const tx: Tx = {
		op,
		tgtA,
		dD: sd.d,
		wD: sd.ms,
		eDD: ed.d,
		eWD: ed.ms,
		oldTz,
		newTz,
		tgtM: tgt.start instanceof Date ? D.wallMins(tgt.start, newTz) : 0
	};
	if (
		(op === 'move' || op === 'resize-start') &&
		tx.dD &&
		typeof rec !== 'string' &&
		hasSelectors(rec)
	)
		fail('unsupported-recurrence', 'Cannot shift date selectors.');
	const nextRaw = It.replacePlace(src, txPlace(src, tx, o), tgt) as Record<string, unknown>;
	if (typeof rec !== 'string') nextRaw.recurrence = txRule(rec, tx);
	if (nextRaw.allDay) delete nextRaw.recurrenceTimeZone;
	else nextRaw.recurrenceTimeZone = newTz;
	const seriesItem = nextRaw as Item<T>;
	const placeFor = (it: Item<T>) =>
		op === 'convert' && (it.allDay === true) === tgtA
			? it.allDay
				? {
						allDay: true,
						start: D.addCivilDays(it.start, tx.dD),
						end: D.addCivilDays(it.end, tx.dD)
					}
				: {
						allDay: false,
						start: shiftWall(it.start, tx.wD, newTz),
						end: shiftWall(it.end, tx.wD, newTz)
					}
			: txPlace(it, tx, o);
	const intItem = It.replacePlace(intRef, placeFor(intRef), tgt);
	const exceptionItems = prevExcs.map(
		(exc) =>
			Object.assign(It.replaceSched(exc, placeFor(exc)), {
				recurringItemId: sid,
				originalStart: txOrig(exc.originalStart as RecVal, tx)
			}) as Item<T>
	);
	if (op === 'convert') assertUniqOrigins(src, seriesItem, prevExcs, exceptionItems);
	const repl = new Map([
		[seriesItem.id, seriesItem],
		...exceptionItems.map((i) => [i.id, i] as const)
	]);
	const invTx: Tx = {
		op,
		tgtA: srcA,
		dD: -tx.dD,
		wD: -tx.wD,
		eDD: -tx.eDD,
		eWD: -tx.eWD,
		oldTz: newTz,
		newTz: oldTz,
		tgtM: src.start instanceof Date ? D.wallMins(src.start, oldTz) : 0
	};
	return {
		scope: 'series' as const,
		operation: op,
		seriesItem,
		previousSeriesItem: src,
		exceptionItems,
		previousExceptionItems: prevExcs,
		committedItems: o.items.map((i) => repl.get(i.id) ?? i),
		proposal: { ...o.proposal, previousItem: src, item: seriesItem },
		interactedProposal: { ...o.proposal, previousItem: intRef, item: intItem },
		remapOccurrenceKey: (k: string) => remapKey(k, sid, tx),
		restoreOccurrenceKey: (k: string) => remapKey(k, sid, invTx)
	};
}

function assertUniqOrigins<T extends object>(
	ps: Item<T>,
	ns: Item<T>,
	pe: readonly Item<T>[],
	ne: readonly Item<T>[]
) {
	const pairs: [RecVal, RecVal][] = [[ps.start, ns.start]];
	const pr = ps.recurrence;
	const nr = ns.recurrence;
	if (pr && typeof pr !== 'string' && nr && typeof nr !== 'string')
		for (const k of ['exDates', 'rDates'] as const)
			if (pr[k] && nr[k]) pairs.push(...pr[k].map((x, i): [RecVal, RecVal] => [x, nr[k]![i]]));
	for (let i = 0; i < pe.length; i++)
		if (pe[i].originalStart !== undefined && ne[i].originalStart !== undefined)
			pairs.push([pe[i].originalStart!, ne[i].originalStart!]);
	const seen = new Map<string, string>();
	for (const [p, n] of pairs) {
		const src = canonOrig(p);
		const tgt = canonOrig(n);
		const prev = seen.get(tgt);
		if (prev && prev !== src)
			fail(
				'invalid-recurrence',
				'A series conversion cannot collapse distinct canonical recurrence origins.',
				{ id: ps.id, target: tgt.replace(':', '-') }
			);
		seen.set(tgt, src);
	}
}

function txPlace<T extends object>(
	it: Item<T>,
	t: Tx,
	o: RecMutOpts<T>
): { allDay: boolean; start: RecVal; end: RecVal } {
	if (t.op === 'convert') {
		if (t.tgtA) {
			const start = D.addCivilDays(D.getZonedDay(it.start as Date, t.oldTz), t.dD);
			const days = o.maintainDurationOnAllDayChange
				? touchedDays(it.start as Date, it.end as Date, t.oldTz)
				: o.defaultAllDayItemDuration;
			return { allDay: true, start, end: D.addCivilDays(start, days) };
		}
		const sDay = D.addCivilDays(it.start as DateOnly, t.dD);
		const start = D.resolveZonedMinutes(sDay, t.tgtM, t.newTz);
		const end = o.maintainDurationOnAllDayChange
			? D.resolveZonedMinutes(
					D.addCivilDays(
						sDay,
						Math.max(1, D.civilDayDiff(it.start as DateOnly, it.end as DateOnly))
					),
					t.tgtM,
					t.newTz
				)
			: new Date(start.getTime() + o.defaultTimedItemDuration * 60_000);
		return { allDay: false, start, end };
	}
	const sh = (v: RecVal, d: number, ms: number): RecVal =>
		it.allDay ? D.addCivilDays(v as DateOnly, d) : shiftWall(v as Date, ms, t.oldTz);
	const keepS = t.op === 'resize-end';
	return {
		allDay: it.allDay === true,
		start: keepS ? it.start : sh(it.start, t.dD, t.wD),
		end: t.op === 'resize-start' ? it.end : sh(it.end, keepS ? t.eDD : t.dD, keepS ? t.eWD : t.wD)
	};
}

function txRule(r: Rule, t: Tx): Rule {
	const c = It.cloneRule(r);
	if (t.op === 'resize-end') return c;
	if (c.until !== undefined) c.until = txOrig(c.until, t);
	if (c.exDates) c.exDates = c.exDates.map((x) => txOrig(x, t));
	if (c.rDates) c.rDates = c.rDates.map((x) => txOrig(x, t));
	return c;
}

function txOrig(orig: RecVal, t: Tx): RecVal {
	if (t.op === 'resize-end') return It.cloneVal(orig);
	if (t.op === 'convert')
		return t.tgtA
			? D.addCivilDays(D.getZonedDay(orig as Date, t.oldTz), t.dD)
			: D.resolveZonedMinutes(D.addCivilDays(orig as DateOnly, t.dD), t.tgtM, t.newTz);
	return typeof orig === 'string' ? D.addCivilDays(orig, t.dD) : shiftWall(orig, t.wD, t.oldTz);
}

const remapKey = (key: string, sid: string, t: Tx) => {
	const d = It.decodeRecurringOccurrenceKey(key);
	return !d || d.seriesId !== sid || t.op === 'resize-end'
		? key
		: It.createRecurringOccurrenceKey(sid, txOrig(d.originalStart, t));
};

function inferOp<T extends object>(prop: Prop<T>, series: Item<T>, ref: Item<T>): SeriesOp {
	if ((prop.item.allDay === true) !== (series.allDay === true)) return 'convert';
	if (prop.kind !== 'update') return prop.kind;
	const s = !sameEndpoint(prop.item.start, ref.start);
	const e = !sameEndpoint(prop.item.end, ref.end);
	if (s && !e) return 'resize-start';
	if (!s && e) return 'resize-end';
	if (s && e) {
		const tz = series.allDay ? 'UTC' : (series.recurrenceTimeZone as string);
		const sd = getDelta(ref.start, prop.item.start, tz);
		const ed = getDelta(ref.end, prop.item.end, tz);
		if (sd.d === ed.d && sd.ms === ed.ms) return 'move';
		fail('invalid-adjustment', 'Incoherent series move delta.', { id: series.id });
	}
	return 'move';
}

function getDelta(prev: RecVal, next: RecVal, tz: string) {
	if (prev instanceof Date && next instanceof Date) {
		const a = D.getZonedParts(prev, tz);
		const b = D.getZonedParts(next, tz);
		return {
			d: D.civilDayDiff(D.toDateOnly(a), D.toDateOnly(b)),
			ms: wallMs(b) - wallMs(a)
		};
	}
	const d = D.civilDayDiff(
		typeof prev === 'string' ? prev : D.getZonedDay(prev, tz),
		typeof next === 'string' ? next : D.getZonedDay(next, tz)
	);
	return { d, ms: d * 86_400_000 };
}

const shiftWall = (inst: Date, delta: number, tz: string) =>
	D.resolveZonedDateTime(
		D.getZonedParts(new Date(wallMs(D.getZonedParts(inst, tz)) + delta), 'UTC'),
		tz
	);
