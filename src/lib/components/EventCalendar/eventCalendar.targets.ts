import type { EventCalendarDateOnly as D, EventCalendarView as V } from './eventCalendar.types.js';

type Res = Readonly<{ id?: string }>;
export type DropTarget =
	| { key: string; resource?: Res; kind: 'date'; date: D }
	| { key: string; resource?: Res; kind: 'all-day'; day: D }
	| { key: string; resource?: Res; kind: 'instant'; start: Date; end: Date };
export type ResolvedTarget = (
	{ kind: 'date'; date: D } | { kind: 'all-day'; day: D } | { kind: 'instant'; instant: Date }
) & { resource?: Res };

const res = (v: V, id?: string) =>
	v === 'resource' ? { resource: id === undefined ? {} : { id } } : {};

export const monthDayTarget = (date: D): Extract<DropTarget, { kind: 'date' }> => ({
	key: `month:${date}`,
	kind: 'date',
	date
});
export const timedColTarget = (
	v: V,
	g: { key: string; windowStart: Date; windowEnd: Date; resourceId?: string }
): Extract<DropTarget, { kind: 'instant' }> => ({
	key: `${v}:timed-column:${g.key}`,
	kind: 'instant',
	start: new Date(g.windowStart),
	end: new Date(g.windowEnd),
	...res(v, g.resourceId)
});
export const timedSlotTarget = (
	v: V,
	s: { key: string; start: Date; end: Date },
	resId?: string
): Extract<DropTarget, { kind: 'instant' }> => ({
	key: `${v}:timed:${s.key}`,
	kind: 'instant',
	start: new Date(s.start),
	end: new Date(s.end),
	...res(v, resId)
});
export const allDayTarget = (
	v: V,
	g: { key: string; day: D; resourceId?: string }
): Extract<DropTarget, { kind: 'all-day' }> => ({
	key: `${v}:all-day:${g.key}`,
	kind: 'all-day',
	day: g.day,
	...res(v, g.resourceId)
});
