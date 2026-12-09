import { packSchedulingLanes, packSchedulingOverlaps } from '$lib/utils/scheduling/index.js';
import * as D from './eventCalendar.date.js';
import { fail } from './eventCalendar.error.js';
import type { AllDayInsertion, TimeTarget } from './eventCalendar.interactions.svelte.js';
import type { DayBucket } from './eventCalendar.items.js';
import { filterBucketByRes } from './eventCalendar.resources.js';
import type { EventCalendarState } from './eventCalendar.state.svelte.js';
import { allDayTarget, timedColTarget, timedSlotTarget } from './eventCalendar.targets.js';
import type * as C from './eventCalendar.types.js';

type DateOnly = C.EventCalendarDateOnly;
type Seg<T extends object> = C.EventCalendarSegment<T>;
type Weekday = C.EventCalendarWeekday;

export const MINUTE_MS = 60_000;
export type TimeGridView = 'week' | 'day' | 'days' | 'resource';
export const timeItemKey = (kind: 'all-day' | 'timed', colKey: string, itemKey: string) =>
	`time-item:${kind}:${colKey}:${itemKey}`;
export const elapsedMins = (start: Date, inst: Date) =>
	(inst.getTime() - start.getTime()) / MINUTE_MS;

export const placementSegment = <T extends object>(segs: readonly Seg<T>[]): Seg<T> => {
	const [f, l] = [segs[0], segs[segs.length - 1]];
	return f === l ? f : { ...f, end: l.end, isEnd: l.isEnd, continuesAfter: l.continuesAfter };
};

function laneInputs<T extends object>(segs: readonly Seg<T>[], days: readonly DateOnly[]) {
	const dayIdx = new Map(days.map((d, i) => [d, i]));
	const byOcc = new Map<string, Seg<T>[]>();
	for (const s of segs) {
		const list = byOcc.get(s.occurrence.key);
		if (list) list.push(s);
		else byOcc.set(s.occurrence.key, [s]);
	}
	const bars = new Map<string, { occ: C.EventCalendarOccurrence<T>; segs: Seg<T>[] }>();
	const items = [...byOcc.values()].map((list) => {
		list.sort((a, b) => dayIdx.get(a.day)! - dayIdx.get(b.day)!);
		const occ = list[0].occurrence;
		bars.set(occ.key, { occ, segs: list });
		return {
			key: occ.key,
			start: occ.start.getTime(),
			end: occ.end.getTime(),
			priority: occ.item.priority ?? 0,
			startIndex: dayIdx.get(list[0].day)!,
			endIndex: dayIdx.get(list[list.length - 1].day)! + 1
		};
	});
	return { bars, items };
}

export const packLanes = <T extends object>(segs: readonly Seg<T>[], days: readonly DateOnly[]) =>
	allDayPreviewLayout(segs, days, null).layout;

export function allDayPreviewLayout<T extends object>(
	segs: readonly Seg<T>[],
	days: readonly DateOnly[],
	ins: AllDayInsertion | null
) {
	const { bars, items } = segs.length
		? laneInputs(segs, days)
		: { bars: new Map<string, { occ: C.EventCalendarOccurrence<T>; segs: Seg<T>[] }>(), items: [] };
	const mapP = (ps: ReturnType<typeof packSchedulingLanes>['placements']) =>
		ps.map((p) => {
			const b = bars.get(p.key)!;
			return { ...p, occurrence: b.occ, segments: b.segs };
		});
	const src = items.length ? packSchedulingLanes(items) : { placements: [], laneCount: 0 };
	const layout = { laneCount: src.laneCount, placements: mapP(src.placements) };
	const s = ins ? days.indexOf(ins.start) : -1;
	if (!ins || s < 0)
		return {
			layout,
			insertion: null as
				(AllDayInsertion & { startIndex: number; endIndex: number; lane: number }) | null,
			draggingOccurrenceKey: null as string | null
		};
	const e = Math.min(days.length, s + Math.max(1, D.civilDayDiff(ins.start, ins.end)));
	const srcP = layout.placements.find((p) => p.occurrence.key === ins.occurrenceKey);
	const packed = packSchedulingLanes([
		...items.filter((i) => i.key !== ins.occurrenceKey),
		{
			key: ins.occurrenceKey,
			startIndex: s,
			endIndex: e,
			start: ins.sortStart,
			end: ins.sortEnd,
			priority: ins.priority
		}
	]);
	let insLane = 0;
	const next = mapP(
		packed.placements.filter((p) => {
			if (p.key !== ins.occurrenceKey) return true;
			insLane = p.lane;
			return false;
		})
	);
	return {
		layout: { placements: srcP ? [...next, srcP] : next, laneCount: packed.laneCount },
		insertion: { ...ins, startIndex: s, endIndex: e, lane: insLane },
		draggingOccurrenceKey: ins.occurrenceKey
	};
}

function packTimed<T extends object>(segs: readonly Seg<T>[], visualMin = 15) {
	if (!segs.length) return [];
	const byKey = new Map(segs.map((s) => [s.key, s]));
	return packSchedulingOverlaps(
		segs.map((s) => ({
			key: s.key,
			start: s.start.getTime(),
			end: s.end.getTime(),
			priority: s.occurrence.item.priority ?? 0
		})),
		visualMin * MINUTE_MS
	).placements.map((p) => ({
		...p,
		segment: byKey.get(p.key)!,
		visualStart: new Date(p.visualStart),
		visualEnd: new Date(p.visualEnd)
	}));
}

export type DayGeom<T extends object> = ReturnType<
	typeof createEventCalendarTimeGridDayGeometry<T>
>;

export function createEventCalendarTimeGridDayGeometry<T extends object>(o: {
	columnKey?: string;
	view: TimeGridView;
	day: DateOnly;
	column: number;
	columnLabel?: string;
	offDay?: boolean;
	resourceId?: string;
	timeZone: string;
	dayStartMinutes: number;
	dayEndMinutes: number;
	interval: number;
	slotDuration: number;
	snapDuration: number;
	businessHours: readonly D.AdmittedBizHours[];
	bucket?: Pick<DayBucket<T>, 'allDay' | 'timed'>;
}) {
	const { view, day, column, columnLabel, offDay = false, resourceId, timeZone: tz } = o;
	const key = o.columnKey ?? day;
	const res = resourceId === undefined ? {} : { resourceId };
	const windowStart = D.resolveZonedMinutes(day, o.dayStartMinutes, tz);
	const windowEnd = D.resolveZonedMinutes(day, o.dayEndMinutes, tz);
	const [wsMs, weMs, slotMs] = [
		windowStart.getTime(),
		windowEnd.getTime(),
		o.slotDuration * MINUTE_MS
	];
	const step = (mins: number) => {
		const out: Date[] = [];
		for (let t = wsMs; t < weMs; t += mins * MINUTE_MS) out.push(new Date(t));
		return out;
	};
	const slots = step(o.slotDuration).map((start, i) => {
		const sl = {
			key: `time-slot:${key}:${start.getTime()}`,
			start,
			end: new Date(Math.min(start.getTime() + slotMs, weMs)),
			row: i + 2
		};
		return { ...sl, dropTarget: timedSlotTarget(view, sl, resourceId) };
	});
	const [fg, bg, allDaySegments, allDayBackgroundSegments]: Seg<T>[][] = [[], [], [], []];
	for (const s of o.bucket?.timed ?? []) {
		const [sS, sE] = [s.start.getTime(), s.end.getTime()];
		const [st, en] = [Math.max(sS, wsMs), Math.min(sE, weMs)];
		if (st > en || (st === en && sS !== sE) || st === weMs) continue;
		const c: Seg<T> = {
			...s,
			start: new Date(st),
			end: new Date(en),
			isStart: s.isStart && st === sS,
			isEnd: s.isEnd && en === sE,
			continuesBefore: s.continuesBefore || st > sS,
			continuesAfter: s.continuesAfter || en < sE
		};
		(c.occurrence.item.display === 'background' ? bg : fg).push(c);
	}
	for (const s of o.bucket?.allDay ?? [])
		(s.occurrence.item.display === 'background' ? allDayBackgroundSegments : allDaySegments).push(
			s
		);
	const wd = o.businessHours.length ? D.getCivilWeekday(day) : -1;
	const businessWindows: { key: string; start: Date; end: Date }[] = [];
	for (const e of o.businessHours) {
		if (!e.daysOfWeek.includes(wd as Weekday)) continue;
		const cs = Math.max(D.resolveZonedMinutes(day, e.startMinutes, tz).getTime(), wsMs);
		const ce = Math.min(D.resolveZonedMinutes(day, e.endMinutes, tz).getTime(), weMs);
		if (cs < ce)
			businessWindows.push({
				key: `${day}:${e.startMinutes}-${e.endMinutes}`,
				start: new Date(cs),
				end: new Date(ce)
			});
	}
	return {
		key,
		day,
		column,
		columnLabel,
		offDay,
		...res,
		timedColumnTarget: timedColTarget(view, { key, windowStart, windowEnd, ...res }),
		allDayDropTarget: allDayTarget(view, { key, day, ...res }),
		windowStart,
		windowEnd,
		minuteCount: (weMs - wsMs) / MINUTE_MS,
		slots,
		intervalInstants: step(o.interval),
		businessWindows,
		backgroundSegments: bg,
		allDaySegments,
		allDayBackgroundSegments,
		timedPlacements: packTimed(fg, o.snapDuration)
	};
}

export function timeGridSurface<T extends object, R extends object>(
	cal: EventCalendarState<T, R>,
	view: TimeGridView,
	longDayFmt: Intl.DateTimeFormat
) {
	const visibleDays = cal.dateProfile.visibleDays;
	const rm = view === 'resource' ? cal.resourceModel : undefined;
	if (view === 'resource' && (!visibleDays[0] || !rm))
		fail('invalid-resource', 'Resource view requires one visible day.');
	const dayGeometries = (
		rm
			? rm.columns.map(({ key, resourceId }, column) => ({
					key,
					day: visibleDays[0],
					column,
					resourceId
				}))
			: visibleDays.map((day, column) => ({ key: day, day, column, resourceId: undefined }))
	).map((col) => {
		const raw = cal.itemIndex.segmentsByDay.get(col.day);
		const dayLabel = longDayFmt.format(D.startOfZonedDay(col.day, cal.timeZone));
		return createEventCalendarTimeGridDayGeometry({
			columnKey: col.key,
			view,
			day: col.day,
			column: col.column,
			columnLabel: rm
				? `${rm.resolveLeaf(col.resourceId)?.title ?? cal.messages.eventCalendarUnassignedResource}, ${dayLabel}`
				: dayLabel,
			offDay: D.isOffDay(col.day, cal.offDays, cal.weekendDays),
			resourceId: col.resourceId,
			timeZone: cal.timeZone,
			dayStartMinutes: cal.dayStartHour * 60,
			dayEndMinutes: cal.dayEndHour * 60,
			interval: cal.interval,
			slotDuration: cal.slotDuration,
			snapDuration: cal.snapDuration,
			businessHours: cal.businessHours,
			bucket: rm ? filterBucketByRes(raw, rm, col.resourceId) : raw
		});
	});
	return {
		visibleDays,
		dayGeometries,
		maximumMinuteCount: Math.max(...dayGeometries.map((g) => g.minuteCount), 0),
		allDaySegments: dayGeometries.flatMap((g) => g.allDaySegments)
	};
}

function colLabels(
	insts: readonly Date[],
	tFmt: Intl.DateTimeFormat,
	aFmt: Intl.DateTimeFormat,
	steady: boolean
) {
	if (steady) return insts.map((instant) => ({ instant, defaultLabel: tFmt.format(instant) }));
	const wall = insts.map((i) => tFmt.format(i));
	const cnt = new Map<string, number>();
	for (const l of wall) cnt.set(l, (cnt.get(l) ?? 0) + 1);
	return insts.map((instant, i) => ({
		instant,
		defaultLabel: cnt.get(wall[i]) === 1 ? wall[i] : aFmt.format(instant)
	}));
}

export function timeGridLabels<T extends object>(
	geoms: readonly DayGeom<T>[],
	tFmt: Intl.DateTimeFormat,
	aFmt: Intl.DateTimeFormat,
	tz: string
) {
	const cnt = new Map<string, number>();
	const meta = geoms.map((g) => {
		const inst = g.intervalInstants;
		const n = inst.length;
		let sig = `${g.minuteCount}:`;
		let steady = true;
		if (n) {
			const p0 = D.getZonedParts(inst[0], tz);
			const pN = n === 1 ? p0 : D.getZonedParts(inst[n - 1], tz);
			const wallDelta =
				(pN.hour * 60 + pN.minute - (p0.hour * 60 + p0.minute) + (pN.day !== p0.day ? 1440 : 0)) *
				MINUTE_MS;
			steady = tz === 'UTC' || wallDelta === inst[n - 1].getTime() - inst[0].getTime();
			sig = steady
				? `s:${g.minuteCount}:${p0.hour}:${p0.minute}:${n}`
				: `d:${g.minuteCount}:${inst.map((i) => D.wallMins(i, tz)).join(',')}`;
		}
		cnt.set(sig, (cnt.get(sig) ?? 0) + 1);
		return { g, sig, steady };
	});
	const gut = meta.reduce<(typeof meta)[number] | undefined>(
		(b, m) => (!b || (cnt.get(m.sig) ?? 0) > (cnt.get(b.sig) ?? 0) ? m : b),
		undefined
	);
	const localLabelsByColumn = new Map<string, ReturnType<typeof colLabels>>();
	for (const m of meta)
		if (m.sig !== gut?.sig)
			localLabelsByColumn.set(m.g.key, colLabels(m.g.intervalInstants, tFmt, aFmt, m.steady));
	return {
		gutterLabels: gut ? colLabels(gut.g.intervalInstants, tFmt, aFmt, gut.steady) : [],
		localLabelsByColumn
	};
}

export function timeGridAllDayPreview<T extends object>(
	surface: ReturnType<typeof timeGridSurface<T, object>>,
	view: TimeGridView,
	ins: AllDayInsertion | null
) {
	if (view !== 'resource')
		return allDayPreviewLayout(surface.allDaySegments, surface.visibleDays, ins);
	const placements = surface.dayGeometries.flatMap((g) =>
		packLanes(g.allDaySegments, [g.day]).placements.map((p) => ({
			...p,
			startIndex: g.column,
			endIndex: g.column + 1
		}))
	);
	return {
		layout: { placements, laneCount: placements.reduce((n, p) => Math.max(n, p.lane + 1), 0) },
		insertion: null,
		draggingOccurrenceKey: null
	};
}

export function timeTargets<T extends object>(
	surface: ReturnType<typeof timeGridSurface<T, object>>,
	layout: ReturnType<typeof packLanes<T>>,
	slotDuration: number,
	disabled: boolean
): TimeTarget[] {
	if (disabled) return [];
	const out: TimeTarget[] = [];
	for (const g of surface.dayGeometries) {
		const pos = { day: g.day, column: g.column };
		const col: Omit<TimeTarget, 'verticalOrder'>[] = [
			{ key: `day-header:${g.key}`, ...pos, row: 0, kind: 'day-header' },
			{ key: `all-day:${g.key}`, ...pos, row: 1, kind: 'all-day', dropTarget: g.allDayDropTarget },
			...layout.placements
				.filter((c) => c.startIndex === g.column)
				.sort((a, b) => a.lane - b.lane || a.key.localeCompare(b.key))
				.map((p) => ({
					key: timeItemKey('all-day', g.key, p.key),
					...pos,
					row: 1,
					kind: 'item' as const,
					itemKey: p.occurrence.key
				})),
			...[
				...g.slots.map((s) => ({
					...pos,
					key: s.key,
					row: s.row,
					kind: 'time-slot' as const,
					dropTarget: s.dropTarget
				})),
				...g.timedPlacements.map((p) => ({
					...pos,
					key: timeItemKey('timed', g.key, p.segment.key),
					row: 2 + elapsedMins(g.windowStart, p.visualStart) / slotDuration,
					kind: 'item' as const,
					itemKey: p.segment.occurrence.key
				}))
			].sort(
				(a, b) =>
					a.row - b.row ||
					(a.kind === b.kind ? a.key.localeCompare(b.key) : a.kind === 'time-slot' ? -1 : 1)
			)
		];
		for (let i = 0; i < col.length; i++) out.push({ ...col[i], verticalOrder: i });
	}
	return out;
}
