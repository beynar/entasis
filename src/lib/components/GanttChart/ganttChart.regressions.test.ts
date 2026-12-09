import { describe, expect, it } from 'vitest';
import { zonedParts } from './ganttChart.intl.js';
import { getInstantZonedParts } from '$lib/scheduling/zonedTime.js';

describe('GanttChart timezone regressions', () => {
	it('matches exact Intl parts across non-30-min offsets and DST boundaries', () => {
		const cases: [string, string][] = [
			['Australia/Eucla', '2026-06-15T12:15:00.000Z'],
			['Australia/Eucla', '2026-06-15T12:45:00.000Z'],
			['America/St_Johns', '2026-03-08T05:29:00.000Z'],
			['America/St_Johns', '2026-03-08T05:31:00.000Z'],
			['America/St_Johns', '2026-11-01T04:29:00.000Z'],
			['America/St_Johns', '2026-11-01T04:31:00.000Z'],
			['Antarctica/Casey', '2026-03-15T12:00:00.000Z']
		];
		for (const [tz, iso] of cases) {
			const d = new Date(iso);
			expect(zonedParts(d, tz)).toEqual(getInstantZonedParts(d, tz));
		}
	});

	it('preserves years 0-99 without 1900-epoch shifting and preserves LMT seconds', () => {
		const year50 = new Date('0050-06-15T12:00:00.000Z');
		expect(zonedParts(year50, 'UTC')).toEqual(getInstantZonedParts(year50, 'UTC'));
		expect(zonedParts(year50, 'UTC').year).toBe(50);

		const lmt = new Date('1880-01-01T12:00:00.000Z');
		expect(zonedParts(lmt, 'America/New_York')).toEqual(
			getInstantZonedParts(lmt, 'America/New_York')
		);
	});
});
