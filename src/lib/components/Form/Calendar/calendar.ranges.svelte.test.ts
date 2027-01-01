import { afterEach, expect, test } from 'vitest';
import { CalendarState, type CalendarStateOptions, type Event } from './useCalendar.svelte.js';

const FOREVER = new Date(8.64e15);
let dispose: (() => void) | undefined;
afterEach(() => dispose?.());

const calendar = (options: Partial<CalendarStateOptions<Event, 'calendar'>>) => {
	let state!: CalendarState<Event, 'calendar'>;
	dispose = $effect.root(() => {
		state = new CalendarState({ type: 'calendar', today: new Date(2026, 2, 18), ...options });
	});
	return state;
};

test('a range of disabled days may have no end', () => {
	const state = calendar({
		disabledDates: [new Date(2026, 2, 3), [new Date(2026, 2, 20), FOREVER]]
	});
	const disabled = state.rows
		.flatMap((row) => row.cells)
		.filter((cell) => cell.inMonth && cell.disabled)
		.map((cell) => cell.day);
	expect(disabled).toEqual([3, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31]);
	expect(state.isDateDisabled(new Date(9000, 0, 1))).toBe(true);
	expect(state.isDateDisabled(new Date(2026, 2, 19))).toBe(false);
});

test('an event that lasts for centuries is on every day shown, and follows the month', () => {
	const long = { start: new Date(1970, 0, 1), end: FOREVER };
	const short = { start: new Date(2026, 4, 30), end: new Date(2026, 5, 2) };
	const state = calendar({ events: [long, short] });
	const eventsOf = (key: string) =>
		state.rows.flatMap((row) => row.cells).find((cell) => cell.attributes['data-date'] === key)
			?.events;
	expect(state.rows.every((row) => row.cells.every((cell) => cell.events.length === 1))).toBe(true);
	state.date = new Date(2026, 4, 1);
	expect(eventsOf('2026-05-29')).toEqual([long]);
	expect(eventsOf('2026-05-30')).toEqual([long, short]);
	// June's first days, at the end of the grid of May.
	expect(eventsOf('2026-05-31')).toEqual([long, short]);
	expect(state.nextMonthRows[0].cells.map((cell) => cell.events.length)).toEqual([
		2, 2, 1, 1, 1, 1, 1
	]);
});
