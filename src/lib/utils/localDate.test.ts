import { afterEach, describe, expect, test } from 'vitest';
import { parseLocalDate } from './localDate.js';

const zone = process.env.TZ;
afterEach(() => {
	if (zone === undefined) delete process.env.TZ;
	else process.env.TZ = zone;
});

describe('parseLocalDate', () => {
	test.each(['America/New_York', 'UTC', 'Asia/Tokyo'])(
		'a bare day is that day in %s',
		(timeZone) => {
			process.env.TZ = timeZone;
			const date = parseLocalDate('2026-11-03');
			expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([
				2026, 10, 3, 0
			]);
		}
	);

	test('a day of the first century keeps its year', () => {
		expect(parseLocalDate('0050-03-15').getFullYear()).toBe(50);
	});

	test('a date-time stays the instant it says', () => {
		expect(parseLocalDate('2026-11-03T10:00:00Z').toISOString()).toBe('2026-11-03T10:00:00.000Z');
		expect(parseLocalDate('nope').getTime()).toBeNaN();
	});
});
