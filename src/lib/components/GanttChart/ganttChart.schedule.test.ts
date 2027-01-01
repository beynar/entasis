import { describe, expect, test } from 'vitest';
import { resolveSchedule } from './ganttChart.schedule.js';
import type { GanttCalendar, GanttDependency } from './ganttChart.types.js';

const at = (day: number, hour: number) => new Date(Date.UTC(2026, 7, day, hour));
const office: GanttCalendar = {
	id: 'office',
	title: 'Office',
	timeZone: 'UTC',
	workingWeekdays: [1, 2, 3, 4, 5],
	workingIntervals: [{ start: '09:00', end: '17:00' }]
};
const violations = (type: GanttDependency['type'], second: { start: Date; end: Date }) =>
	resolveSchedule<object, object, object, object>({
		tasks: [
			{ id: 'a', title: 'A', start: at(3, 9), end: at(3, 17) },
			{ id: 'b', title: 'B', ...second }
		],
		dependencies: [{ id: 'd', fromTaskId: 'a', toTaskId: 'b', type }],
		calendars: [office],
		projectCalendarId: 'office',
		timeZone: 'UTC'
	}).analysis.tasks.flatMap((node) => node.violations ?? []);

describe('dependencies at closing time', () => {
	test('two tasks that finish together at 17:00 respect finish-finish', () => {
		expect(violations('finish-finish', { start: at(3, 9), end: at(3, 17) })).toEqual([]);
		expect(violations('finish-finish', { start: at(3, 9), end: at(3, 16) })).toHaveLength(1);
	});

	test('finish-start still waits for the next morning', () => {
		expect(violations('finish-start', { start: at(4, 9), end: at(4, 17) })).toEqual([]);
		expect(violations('finish-start', { start: at(3, 17), end: at(4, 17) })).toHaveLength(1);
	});
});
