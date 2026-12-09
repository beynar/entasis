import { describe, expect, it } from 'vitest';
import { formatDateCached, getDateTimeFormat } from './intl.js';

describe('intl cached formatters', () => {
	it('distinguishes formatters with different options even without an explicit cache key', () => {
		const d = new Date(Date.UTC(2026, 4, 15, 14, 30, 0));
		const shortDate = formatDateCached(d, 'en-US', { dateStyle: 'short', timeZone: 'UTC' });
		const longDate = formatDateCached(d, 'en-US', { dateStyle: 'long', timeZone: 'UTC' });
		expect(shortDate).not.toBe(longDate);
		expect(longDate).toContain('May');

		const f1 = getDateTimeFormat('en-US', { year: 'numeric', timeZone: 'UTC' });
		const f2 = getDateTimeFormat('en-US', { year: '2-digit', timeZone: 'UTC' });
		const f1Reordered = getDateTimeFormat('en-US', { timeZone: 'UTC', year: 'numeric' });
		expect(f1).not.toBe(f2);
		expect(f1).toBe(f1Reordered);
		expect(f1.format(d)).toBe('2026');
		expect(f2.format(d)).toBe('26');
	});

	it('handles Invalid Date without throwing RangeError', () => {
		expect(() =>
			formatDateCached(new Date('not-a-date'), 'en-US', { dateStyle: 'short' })
		).not.toThrow();
		expect(formatDateCached(new Date(NaN), 'en-US', { dateStyle: 'short' })).toBe('Invalid Date');
	});
});
