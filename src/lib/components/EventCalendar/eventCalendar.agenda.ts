import type { ItemIndex } from './eventCalendar.items.js';
import type * as C from './eventCalendar.types.js';

export type AgendaEntry<T extends object> = Readonly<{
	occurrence: C.EventCalendarOccurrence<T>;
	segment: C.EventCalendarSegment<T>;
}>;

export function agendaGroups<T extends object>(
	days: readonly C.EventCalendarDateOnly[],
	idx: ItemIndex<T>
) {
	const groups: { day: C.EventCalendarDateOnly; entries: AgendaEntry<T>[] }[] = [];
	for (const day of days) {
		const m = new Map<string, AgendaEntry<T>>();
		for (const s of idx.segmentsByDay.get(day)?.foreground ?? []) {
			if (!m.has(s.occurrence.key))
				m.set(s.occurrence.key, { occurrence: s.occurrence, segment: s });
		}
		if (!m.size) continue;
		groups.push({
			day,
			entries: [...m.values()].sort(
				(a, b) =>
					Number(b.occurrence.allDay) - Number(a.occurrence.allDay) ||
					a.segment.start.getTime() - b.segment.start.getTime() ||
					a.segment.end.getTime() - b.segment.end.getTime() ||
					a.occurrence.key.localeCompare(b.occurrence.key)
			)
		});
	}
	return groups;
}
