import { describe, expect, test } from 'vitest';
import { addCalendarDays, createCalendarDate, normalizeCalendarDate } from './calendarDate.js';
import { wallMs, type CivilDate, type WallTime } from './civilDate.js';
import { isIanaTimeZone, wallToInstant, zonedParts } from './zonedTime.js';

const at = (year: number, month: number, day: number, hour = 0, minute = 0): WallTime => ({
	year,
	month,
	day,
	hour,
	minute
});
const instant = (wall: WallTime, zone: string) =>
	new Date(wallToInstant(wallMs(wall), zone)).toISOString();
const clocks = (iso: string, zone: string) =>
	new Date(wallMs(zonedParts(new Date(iso), zone))).toISOString().slice(0, 19);

describe('clock changes', () => {
	test.each([
		// A repeated hour is its first occurrence, a skipped one moves forward by the change.
		['Europe/Paris', at(2026, 10, 25, 2, 30), '2026-10-25T00:30:00.000Z', '2026-10-25T02:30:00'],
		['Europe/Paris', at(2026, 3, 29, 2, 30), '2026-03-29T01:30:00.000Z', '2026-03-29T03:30:00'],
		['Pacific/Chatham', at(2026, 4, 5, 3), '2026-04-04T13:15:00.000Z', '2026-04-05T03:00:00'],
		// Midnight itself is skipped.
		['America/Sao_Paulo', at(2018, 11, 4), '2018-11-04T03:00:00.000Z', '2018-11-04T01:00:00'],
		// A change of 30 minutes.
		[
			'Australia/Lord_Howe',
			at(2026, 10, 4, 2, 15),
			'2026-10-03T15:45:00.000Z',
			'2026-10-04T02:45:00'
		],
		[
			'Australia/Lord_Howe',
			at(2026, 4, 5, 1, 45),
			'2026-04-04T14:45:00.000Z',
			'2026-04-05T01:45:00'
		],
		// 30 December 2011 never happened in Samoa.
		['Pacific/Apia', at(2011, 12, 30, 9), '2011-12-30T19:00:00.000Z', '2011-12-31T09:00:00'],
		// Two changes in one month.
		['America/Recife', at(2000, 10, 8), '2000-10-08T03:00:00.000Z', '2000-10-08T01:00:00']
	])('%s %o', (zone, wall, iso, shown) => {
		expect(instant(wall, zone)).toBe(iso);
		expect(clocks(iso, zone)).toBe(shown);
	});

	test('the clocks change at the exact millisecond', () => {
		expect(clocks('2026-03-29T00:59:59.999Z', 'Europe/Paris')).toBe('2026-03-29T01:59:59');
		expect(clocks('2026-03-29T01:00:00.000Z', 'Europe/Paris')).toBe('2026-03-29T03:00:00');
	});
});

test('reads what Intl reads, around changes that fall off the half hour', () => {
	for (const [zone, iso] of [
		['Australia/Eucla', '2026-06-15T12:15:00Z'],
		['Australia/Eucla', '2026-06-15T12:45:00Z'],
		['America/St_Johns', '2026-03-08T05:29:00Z'],
		['America/St_Johns', '2026-03-08T05:31:00Z'],
		['America/St_Johns', '2026-11-01T04:29:00Z'],
		['America/St_Johns', '2026-11-01T04:31:00Z'],
		['Antarctica/Casey', '2026-03-15T12:00:00Z'],
		['America/New_York', '1880-01-01T12:00:00Z']
	]) {
		const intl = new Intl.DateTimeFormat('sv', {
			timeZone: zone,
			dateStyle: 'short',
			timeStyle: 'medium'
		});
		expect(clocks(iso, zone)).toBe(intl.format(new Date(iso)).replace(' ', 'T'));
	}
});

test('early years and the offsets of old, down to the second', () => {
	for (const year of [1, 50, 99, 1900, 9999])
		for (const zone of ['UTC', 'Europe/Paris', 'America/New_York', 'Asia/Kathmandu']) {
			const wall = { ...at(year, 6, 15, 9, 30), second: 0, millisecond: 0 };
			expect(zonedParts(new Date(wallToInstant(wallMs(wall), zone)), zone)).toEqual(wall);
		}
	expect(clocks('1900-01-01T00:00:00Z', 'Europe/Paris')).toBe('1900-01-01T00:09:21');
	expect(clocks('1970-01-01T00:00:00Z', 'Africa/Monrovia')).toBe('1969-12-31T23:15:30');
	expect(zonedParts(new Date('0001-01-01T00:00Z'), 'America/New_York').year).toBe(0);
});

test('a zone has a name; a fixed offset still converts', () => {
	expect(['UTC', 'Europe/Paris', '+02:00', '', 'No/Where', undefined].map(isIanaTimeZone)).toEqual([
		true,
		true,
		false,
		false,
		false,
		false
	]);
	expect(clocks('2026-01-01T00:00:00Z', '+02:00')).toBe('2026-01-01T02:00:00');
});

test('calendar dates are noon of a local day, in years 0 to 99 too', () => {
	const read = (date: Date): CivilDate & { hour: number } => ({
		year: date.getFullYear(),
		month: date.getMonth() + 1,
		day: date.getDate(),
		hour: date.getHours()
	});
	expect(read(createCalendarDate(50, 1, 28))).toEqual({ year: 50, month: 2, day: 28, hour: 12 });
	expect(read(addCalendarDays(createCalendarDate(99, 11, 31), 1))).toMatchObject({ year: 100 });
	expect(read(normalizeCalendarDate(new Date(2026, 2, 29, 23)))).toMatchObject({
		day: 29,
		hour: 12
	});
});
