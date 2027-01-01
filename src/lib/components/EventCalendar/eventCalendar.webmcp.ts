import { watchWebMCPTool, type WebMCPExpose } from '$lib/utils/webmcp/webmcp.exposure.svelte.js';
import { exposureOf, toolOptions } from '$lib/utils/webmcp/webmcp.registry.js';
import type { WebMCPToolProp } from '$lib/utils/webmcp/webmcp.types.js';
import { civilDayDiff, getZonedDay } from './eventCalendar.date.js';
import type {
	EventCalendarApi,
	EventCalendarDateOnly as DateOnly,
	EventCalendarOccurrence as Occ,
	EventCalendarRange as Range,
	EventCalendarUpdateAdjustment as Adj,
	EventCalendarView as View
} from './eventCalendar.types.js';

export type EventCalendarToolSource = {
	readonly tool: WebMCPToolProp | undefined;
	readonly root?: HTMLElement | null;
	readonly api: EventCalendarApi<object>;
	readonly disabled: boolean;
	readonly canDrag: boolean;
	readonly timeZone: string;
	readonly canMove: (occ: Occ<object>) => boolean;
	readonly canResize: (occ: Occ<object>) => boolean;
	readonly views: readonly View[];
};

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const parseDate = (v: unknown) => {
	if (typeof v !== 'string') return null;
	const d = new Date(v);
	return Number.isNaN(d.getTime()) ? null : d;
};
const describe = (o: Occ<object>, tz: string) => ({
	key: o.key,
	title: o.item.title,
	description: o.item.description,
	start: o.allDay ? getZonedDay(o.start, tz) : o.start.toISOString(),
	end: o.allDay ? getZonedDay(o.end, tz) : o.end.toISOString(),
	allDay: o.allDay,
	recurring: o.isRecurring
});

function moveEvent(src: EventCalendarToolSource, input: Record<string, unknown>) {
	const occ = typeof input.key === 'string' ? src.api.getOccurrence(input.key) : null;
	const { start, end } = input;
	let next: { adjustment: Adj; resized: boolean } | null = null;
	if (occ?.allDay) {
		if (
			typeof start === 'string' &&
			typeof end === 'string' &&
			DATE_ONLY.test(start) &&
			DATE_ONLY.test(end)
		) {
			const b = describe(occ, src.timeZone);
			try {
				next = {
					adjustment: { start, end } as Adj,
					resized:
						civilDayDiff(start as DateOnly, end as DateOnly) !==
						civilDayDiff(b.start as DateOnly, b.end as DateOnly)
				};
			} catch {
				next = null;
			}
		}
	} else if (occ) {
		const [ns, ne] = [parseDate(start), parseDate(end)];
		if (ns && ne)
			next = {
				adjustment: { start: ns, end: ne } as Adj,
				resized: ne.getTime() - ns.getTime() !== occ.end.getTime() - occ.start.getTime()
			};
	}
	if (!occ || !next)
		return {
			status: 'invalid',
			message: occ
				? 'This date cannot be read: send a date or date-time as read_calendar gives them.'
				: 'No such event on the calendar: call read_calendar for the current keys.'
		};
	if (!src.canMove(occ)) return { status: 'refused', message: 'This event cannot be moved.' };
	if (next.resized && !src.canResize(occ))
		return { status: 'refused', message: 'The length of this event cannot change.' };
	let moved = false;
	try {
		moved = src.api.updateOccurrence(occ.key, next.adjustment);
	} catch {
		// Refused below.
	}
	if (!moved) return { status: 'refused', message: 'This event cannot go there.' };
	return { status: 'done', key: occ.key };
}

export const expose: WebMCPExpose<EventCalendarToolSource> = (src, config) => {
	const exp = () => ({ exposedTo: exposureOf(src.tool, config), modal: config.surface });
	const dtDesc = 'A date-time, or a date for an all-day event, as read_calendar gives.';
	const obj = (properties: Record<string, unknown>, required?: string[]) => ({
		type: 'object' as const,
		properties,
		...(required ? { required } : {}),
		additionalProperties: false
	});
	const stops = [
		watchWebMCPTool(
			() => ({
				name: 'read_calendar',
				description:
					'Reads the events between two dates, or those of the period on screen without dates.',
				inputSchema: obj({
					from: { type: 'string', format: 'date-time' },
					to: { type: 'string', format: 'date-time' }
				}),
				annotations: { readOnlyHint: true, untrustedContentHint: true },
				execute: ({ from, to }: { from?: unknown; to?: unknown }) => {
					const [s, e] = [parseDate(from), parseDate(to)];
					return {
						events: src.api
							.getOccurrences(s && e ? ({ start: s, end: e } as Range) : undefined)
							.map((o) => describe(o, src.timeZone))
					};
				}
			}),
			exp
		),
		watchWebMCPTool(
			() => ({
				name: 'show_calendar',
				description: 'Shows a date, a view, or both, on the calendar.',
				inputSchema: obj({
					date: { type: 'string', format: 'date' },
					view: { type: 'string', enum: [...src.views] }
				}),
				execute: ({ date, view }: { date?: unknown; view?: unknown }) => {
					const target = typeof date === 'string' && DATE_ONLY.test(date) ? date : null;
					if (date !== undefined && !target)
						return { status: 'invalid', message: 'Send the date as YYYY-MM-DD.' };
					if (view !== undefined && !src.views.includes(view as View))
						return { status: 'invalid', message: `The views are ${src.views.join(', ')}.` };
					if (view) src.api.setView(view as View);
					if (target) {
						try {
							src.api.goTo(target as DateOnly);
						} catch {
							return { status: 'invalid', message: 'Send the date as YYYY-MM-DD.' };
						}
					}
					return { status: 'done' };
				}
			}),
			exp
		),
		watchWebMCPTool(() => {
			if (src.disabled || !src.canDrag) return null;
			const o = toolOptions(src.tool);
			return {
				name: o.name ?? 'move_event',
				title: o.title,
				description:
					o.description ?? 'Moves an event to a new start and end. Read the calendar first.',
				inputSchema: obj(
					{
						key: { type: 'string', description: 'The key read_calendar gives.' },
						start: { type: 'string', description: dtDesc },
						end: { type: 'string', description: dtDesc }
					},
					['key', 'start', 'end']
				),
				annotations: { consequentialHint: o.consequential ?? true },
				execute: (input: Record<string, unknown>) => moveEvent(src, input)
			};
		}, exp)
	];
	return () => {
		for (const s of stops) s();
	};
};
