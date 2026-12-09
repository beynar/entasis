import type { Density } from '$lib/types/theme.js';
import * as D from './eventCalendar.date.js';
import type { AllDayInsertion } from './eventCalendar.interactions.svelte.js';
import type { EventCalendarState } from './eventCalendar.state.svelte.js';
import { allDayPreviewLayout } from './eventCalendar.timeGrid.js';
import type { EventCalendarDateOnly as DateOnly } from './eventCalendar.types.js';

type MonthRow = {
	days: readonly DateOnly[];
	leadingEmptyCells: number;
	trailingEmptyCells: number;
};

export function monthSurface<T extends object, R extends object>(cal: EventCalendarState<T, R>) {
	const p = cal.dateProfile;
	const hidden = D.getHiddenWeekdays(cal);
	const tz = cal.timeZone;
	const renderDays = D.generateVisibleDays(
		D.getZonedDay(p.renderRange.start, tz),
		D.getZonedDay(p.renderRange.end, tz),
		hidden
	);
	const columnCount = 7 - hidden.size;
	const byWd = new Map(renderDays.map((d) => [D.getCivilWeekday(d), d]));
	const si = D.ALL_WEEKDAYS.indexOf(cal.weekStartsOn);
	const weekdayHeaderDays = [...D.ALL_WEEKDAYS.slice(si), ...D.ALL_WEEKDAYS.slice(0, si)].flatMap(
		(w) => {
			const d = !hidden.has(w) ? byWd.get(w) : undefined;
			return d ? [d] : [];
		}
	);
	const lead = renderDays.length
		? weekdayHeaderDays.findIndex((d) => D.getCivilWeekday(d) === D.getCivilWeekday(renderDays[0]))
		: 0;
	const cells: (DateOnly | null)[] = [...Array<null>(lead).fill(null), ...renderDays];
	while (cells.length % columnCount !== 0) cells.push(null);
	const weeks: MonthRow[] = [];
	for (let i = 0; i < cells.length; i += columnCount) {
		const row = cells.slice(i, i + columnCount);
		const [first, last] = [row.findIndex((d) => d !== null), row.findLastIndex((d) => d !== null)];
		weeks.push({
			days: row.filter((d): d is DateOnly => d !== null),
			leadingEmptyCells: first < 0 ? columnCount : first,
			trailingEmptyCells: last < 0 ? 0 : columnCount - last - 1
		});
	}
	const visibleDaySet = new Set(p.visibleDays);
	const enabledDays = new Set<DateOnly>(
		cal.disabled
			? []
			: renderDays.filter(
					(d) =>
						visibleDaySet.has(d) &&
						D.startOfZonedDay(d, tz) < p.activeRange.end &&
						D.startOfZonedDay(D.addCivilDays(d, 1), tz) > p.activeRange.start
				)
	);
	return {
		renderDays,
		columnCount,
		weekdayHeaderDays,
		weeks,
		visibleDaySet,
		currentStartDay: D.getZonedDay(p.currentRange.start, tz),
		currentEndDay: D.getZonedDay(p.currentRange.end, tz),
		enabledDays
	};
}

export function monthAutoSlots(h: number, weeks: number, d: Density) {
	if (h <= 0 || weeks <= 0) return 3;
	const [hdr, it, chr] =
		d === 'compact' ? [24, 20, 30] : d === 'comfortable' ? [36, 28, 42] : [30, 24, 36];
	return Math.max(1, Math.floor(((h - hdr) / weeks - chr) / it));
}

export function monthWeekLayout<T extends object, R extends object>(
	week: MonthRow,
	cal: EventCalendarState<T, R>,
	ins: AllDayInsertion | null,
	autoSlots: number
) {
	const pv = allDayPreviewLayout(
		week.days.flatMap((d) => cal.itemIndex.segmentsByDay.get(d)?.foreground ?? []),
		week.days,
		ins
	);
	const maxItems = cal.maxItemsPerCell;
	const base =
		maxItems === 'auto'
			? pv.layout.laneCount > autoSlots
				? Math.max(0, autoSlots - 1)
				: autoSlots
			: maxItems;
	const ri = pv.insertion;
	const req = ri
		? Math.max(
				ri.lane,
				...pv.layout.placements
					.filter((p) => p.startIndex < ri.endIndex && ri.startIndex < p.endIndex)
					.map((p) => p.lane)
			) + 1
		: 0;
	return {
		...week,
		layout: pv.layout,
		visibleLaneCount: Math.max(base, Math.min(base + 1, req)),
		insertion: ri
	};
}
