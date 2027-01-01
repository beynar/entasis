import {
	acceptInteraction,
	createRejectInteraction,
	pendingInteraction,
	type InteractionResolution
} from '$lib/utils/interactionResolution.js';
import {
	addCivilDays,
	civilDayDiff,
	getZonedDay,
	isDomainError,
	resolveZonedMinutes,
	snapInstant,
	wallMins
} from './eventCalendar.date.js';
import type { AssistedStep, ItemGesture, ItemOp } from './eventCalendar.interactions.svelte.js';
import { replacePlace, replaceSched } from './eventCalendar.items.js';
import { replaceRes, setResIds } from './eventCalendar.resources.js';
import type { EventCalendarState } from './eventCalendar.state.svelte.js';
import type { DropTarget, ResolvedTarget } from './eventCalendar.targets.js';
import type * as C from './eventCalendar.types.js';

type DateOnly = C.EventCalendarDateOnly;
type Item<T extends object> = C.EventCalendarItem<T>;
type Prop<T extends object> = C.EventCalendarProposedUpdate<T>;
type Slot = C.EventCalendarSlot;
type View = C.EventCalendarView;
type Reason = C.EventCalendarInteractionBlockedInfo['reason'];

export type Res<P> = InteractionResolution<P, Reason>;
export const pendingInt = pendingInteraction;
export const acceptInt = acceptInteraction;
export const rejectInt = createRejectInteraction<Reason>((r) => r);

export function deriveProposal<T extends object, R extends object>(
	c: EventCalendarState<T, R>,
	g: ItemGesture<T>,
	t: ResolvedTarget
): Prop<T> | null {
	const { occ, init } = g;
	const src = occ.item;
	const leaves = c.resourceModel.resolveItemLeafIds(src);
	const isCivil = t.kind !== 'instant';
	if (
		init !== 'move' &&
		t.resource &&
		(t.resource.id === undefined ? leaves.length !== 0 : !leaves.includes(t.resource.id))
	)
		return null;
	const base = c.getOccurrencePlacementItem(occ);
	if (g.source === 'external-drop' && src.recurrence !== undefined && isCivil !== occ.allDay)
		return null;
	const timedMonthRsz = init !== 'move' && t.kind === 'date' && !occ.allDay;
	if (init !== 'move' && isCivil !== occ.allDay && !timedMonthRsz) return null;
	const tz = c.timeZone;
	const keepDur = c.interactions.maintainDurationOnAllDayChange;
	let op = init;
	let item: Item<T>;
	try {
		if (init === 'move') {
			if (t.kind === 'date' && !occ.allDay) {
				const day = addCivilDays(t.date, -g.offDays);
				const start = resolveZonedMinutes(day, wallMins(occ.start, tz), tz);
				item = replaceSched(base, {
					allDay: false,
					start,
					end: new Date(start.getTime() + occ.end.getTime() - occ.start.getTime())
				});
			} else if (isCivil) {
				const start = addCivilDays(t.kind === 'date' ? t.date : t.day, -g.offDays);
				const days = occ.allDay
					? Math.max(
							1,
							keepDur
								? civilDayDiff(getZonedDay(occ.start, tz), getZonedDay(occ.end, tz))
								: civilDayDiff(base.start as DateOnly, base.end as DateOnly)
						)
					: keepDur
						? touchedDays(occ.start, occ.end, c.getConversionDurationTimeZone(occ) ?? tz)
						: c.defaultAllDayItemDuration;
				item = replaceSched(base, { allDay: true, start, end: addCivilDays(start, days) });
			} else {
				const start = snapInstant(new Date(t.instant.getTime() - g.offMs), tz, c.snapDuration);
				let dur = !occ.allDay
					? occ.end.getTime() - occ.start.getTime()
					: c.defaultTimedItemDuration * 60_000;
				if (occ.allDay && keepDur) {
					const ctz = c.getConversionDurationTimeZone(occ) ?? tz;
					const days = Math.max(1, civilDayDiff(base.start as DateOnly, base.end as DateOnly));
					dur =
						resolveZonedMinutes(
							addCivilDays(getZonedDay(start, ctz), days),
							wallMins(start, ctz),
							ctz
						).getTime() - start.getTime();
				}
				item = replaceSched(base, { allDay: false, start, end: new Date(start.getTime() + dur) });
			}
		} else {
			const ep = (k: 'resize-start' | 'resize-end') =>
				resolveZonedMinutes(
					(t as { date: DateOnly }).date,
					wallMins(k === 'resize-start' ? occ.start : occ.end, tz),
					tz
				);
			let r = resizeEdge(
				base,
				init,
				timedMonthRsz
					? ep(init)
					: t.kind === 'instant'
						? t.instant
						: t.kind === 'date'
							? t.date
							: t.day
			);
			if (timedMonthRsz && r.op !== init) r = resizeEdge(base, init, ep(r.op));
			op = r.op;
			item = r.item;
		}
	} catch (e) {
		if (isDomainError(e)) return null;
		throw e;
	}
	if (g.source === 'external-drop' && isCivil === occ.allDay)
		item = replacePlace(base, { allDay: item.allDay === true, start: item.start, end: item.end });
	if (init === 'move' && t.resource)
		item =
			g.source === 'external-drop'
				? setResIds(item, t.resource.id ? [t.resource.id] : [])
				: replaceRes(item, g.resId, t.resource.id);
	return {
		kind: op,
		source:
			g.source === 'external-drop' || g.mode !== 'pointer' ? g.source : op === 'move' ? 'drag' : op,
		occurrence: occ,
		previousItem: src,
		item
	};
}

function resizeEdge<T extends object>(
	item: Item<T>,
	init: Exclude<ItemOp, 'move'>,
	ep: Date | DateOnly
) {
	const isStr = typeof ep === 'string';
	if (isStr !== (item.allDay === true)) return { op: init, item };
	const cmp = isStr
		? ep < (init === 'resize-start' ? (item.end as DateOnly) : (item.start as DateOnly))
			? -1
			: 1
		: Math.sign(
				ep.getTime() -
					(init === 'resize-start' ? (item.end as Date) : (item.start as Date)).getTime()
			);
	const op: Exclude<ItemOp, 'move'> = cmp < 0 ? 'resize-start' : cmp > 0 ? 'resize-end' : init;
	return {
		op,
		item: replaceSched(item, {
			allDay: isStr,
			start: op === 'resize-start' ? ep : item.start,
			end: op === 'resize-end' ? (isStr ? addCivilDays(ep, 1) : ep) : item.end
		})
	};
}

export function applyAssistedStep<T extends object, R extends object>(
	c: EventCalendarState<T, R>,
	item: Item<T>,
	op: ItemOp,
	step: AssistedStep,
	srcResId?: string
): Item<T> {
	const [d, m, sS, sE, tz, rm] = [
		step.dayDelta ?? 0,
		step.minuteDelta ?? 0,
		op !== 'resize-end',
		op !== 'resize-start',
		c.timeZone,
		c.resourceModel
	];
	const shift = (ep: Date) => {
		const s = new Date(ep.getTime() + m * 60_000);
		return !d ? s : resolveZonedMinutes(addCivilDays(getZonedDay(s, tz), d), wallMins(s, tz), tz);
	};
	let next: Item<T>;
	if (item.allDay)
		next = replacePlace(item, {
			allDay: true,
			start: sS ? addCivilDays(item.start, d) : item.start,
			end: sE ? addCivilDays(item.end, d) : item.end
		});
	else {
		const start = sS ? shift(item.start) : item.start;
		next = replacePlace(item, {
			allDay: false,
			start,
			end:
				op === 'move'
					? new Date(start.getTime() + item.end.getTime() - item.start.getTime())
					: sE
						? shift(item.end)
						: item.end
		});
	}
	if (op !== 'move' || !step.resourceDirection) return next;
	const tgt = assistedResTarget(c, next, srcResId, step.resourceDirection);
	return tgt
		? replaceRes(next, rm.resolveLeafId(srcResId) ?? rm.resolveItemLeafIds(next)[0], tgt.resourceId)
		: next;
}

export function assistedResTarget<T extends object, R extends object>(
	c: EventCalendarState<T, R>,
	item: Item<T>,
	srcResId: string | undefined,
	dir: -1 | 1
) {
	const rm = c.resourceModel;
	const cur = rm.resolveLeafId(srcResId) ?? rm.resolveItemLeafIds(item)[0];
	const tgt = rm.columns[rm.columns.findIndex((x) => x.resourceId === cur) + dir];
	return tgt ? { resourceId: tgt.resourceId } : null;
}

export function slotFromTarget(target: DropTarget | ResolvedTarget, view: View, snap = 0): Slot {
	if (target.kind === 'instant') {
		const start = 'instant' in target ? target.instant : target.start;
		return {
			view,
			allDay: false,
			start: new Date(start),
			end: 'instant' in target ? new Date(start.getTime() + snap * 60_000) : new Date(target.end),
			resourceId: target.resource?.id
		};
	}
	const day = target.kind === 'date' ? target.date : target.day;
	return {
		view,
		allDay: true,
		start: day,
		end: addCivilDays(day, 1),
		resourceId: target.resource?.id
	};
}

export function sameLiveProposal<T extends object, R extends object>(
	c: EventCalendarState<T, R>,
	active: ItemGesture<T>,
	prop: Prop<T>,
	op: ItemOp
) {
	const cur = resProposal(active.res);
	return Boolean(
		cur &&
		active.kind === op &&
		cur.source === prop.source &&
		cur.item.id === prop.item.id &&
		samePlacement(c, cur.item, prop.item)
	);
}

export const samePlacement = <T extends object, R extends object>(
	c: EventCalendarState<T, R>,
	a: Item<T>,
	b: Item<T>
) => {
	if (
		(a.allDay === true) !== (b.allDay === true) ||
		!sameEndpoint(a.start, b.start) ||
		!sameEndpoint(a.end, b.end)
	)
		return false;
	const rm = c.resourceModel;
	const [la, lb] = [rm.resolveItemLeafIds(a), rm.resolveItemLeafIds(b)];
	return la.length === lb.length && la.every((v, i) => v === lb[i]);
};

export const resProposal = <P>(r: Res<P>): P | null => (r.state === 'pending' ? null : r.proposal);
export const sameEndpoint = (l: Date | DateOnly, r: Date | DateOnly) =>
	l instanceof Date && r instanceof Date ? l.getTime() === r.getTime() : l === r;
export const touchedDays = (s: Date, e: Date, tz: string) =>
	Math.max(
		1,
		civilDayDiff(
			getZonedDay(s, tz),
			getZonedDay(new Date(Math.max(s.getTime(), e.getTime() - 1)), tz)
		) + 1
	);
