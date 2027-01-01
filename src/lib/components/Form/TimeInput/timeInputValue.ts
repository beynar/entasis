import { joinSegments, PERIOD_SPACE, splitSegments, type Segment } from '$lib/utils/segmentMask.js';

/** Which parts of an hour a field shows; `AA` is AM or PM. */
export type TimeFormat =
	| 'HH AA'
	| 'HH:MM AA'
	| 'HH:MM:SS AA'
	| 'HH:MM:SS.MSS AA'
	| 'HH:MM:SS.MSS'
	| 'HH:MM:SS'
	| 'HH:MM'
	| 'HH'
	| 'MM:SS.MSS'
	| 'MM:SS'
	| 'SS.MSS';

export type TimeUnit = 'hours' | 'minutes' | 'seconds' | 'milliseconds';
export type TimeBounds = Partial<Record<TimeUnit, number>>;

const UNITS = {
	HH: { unit: 'hours', max: 23, size: 3_600_000 },
	MM: { unit: 'minutes', max: 59, size: 60_000 },
	SS: { unit: 'seconds', max: 59, size: 1000 },
	MSS: { unit: 'milliseconds', max: 999, size: 1 }
} as const;

export const hasPeriod = (format: TimeFormat) => format.endsWith('AA');

/** What the mask of an hour lets one type. */
export const timeSegments = (
	format: TimeFormat,
	options: { min?: TimeBounds; max?: TimeBounds; separator?: string } = {}
): (Segment & { unit: TimeUnit; size: number })[] =>
	[...format.matchAll(/([:.]?)(HH|MM|MSS|SS)/g)].map(([, separator, token], index) => {
		const { unit, max, size } = UNITS[token as keyof typeof UNITS];
		const twelve = unit === 'hours' && hasPeriod(format);
		return {
			unit,
			size,
			length: token.length,
			min: Math.trunc(options.min?.[unit] ?? (twelve ? 1 : 0)),
			max: Math.trunc(options.max?.[unit] ?? (twelve ? 12 : max)),
			separator: index ? separator : (options.separator ?? '')
		};
	});

/** The text of a number of milliseconds since midnight. */
export function stringifyTime(milliseconds: number, format: TimeFormat): string {
	const segments = timeSegments(format);
	let rest = milliseconds;
	let suffix = '';
	const take = (size: number) => {
		const count = Math.trunc(rest / size);
		rest -= count * size;
		return count;
	};
	const counts = Object.fromEntries(
		Object.values(UNITS).map(({ unit, size }) => [unit, take(size)])
	) as Record<TimeUnit, number>;
	if (hasPeriod(format)) {
		suffix = PERIOD_SPACE + (counts.hours >= 12 ? 'PM' : 'AM');
		counts.hours = counts.hours % 12 || 12;
	}
	const values = segments.map(({ unit, length }) => String(counts[unit]).padStart(length, '0'));
	return joinSegments(values, segments) + suffix;
}

/** The milliseconds since midnight of a text, whole or being typed. */
export function parseTime(text: string, format: TimeFormat): number {
	const segments = timeSegments(format);
	return splitSegments(text, segments).reduce((total, digits, index) => {
		let count = Number(digits);
		if (hasPeriod(format) && segments[index].unit === 'hours')
			count = (count === 12 ? 0 : count) + (text.includes('PM') && count <= 12 ? 12 : 0);
		return total + count * segments[index].size;
	}, 0);
}

export type TimeInputValueUnit =
	'minuteSinceMidnight' | 'secondSinceMidnight' | 'millisecondSinceMidnight';

export const normalizeTimeValue = (value: number, unit: TimeInputValueUnit) => {
	return unit === 'minuteSinceMidnight'
		? value * 60000
		: unit === 'secondSinceMidnight'
			? value * 1000
			: value;
};

export const denormalizeTimeValue = (value: number, unit: TimeInputValueUnit) => {
	return unit === 'minuteSinceMidnight'
		? value / 60000
		: unit === 'secondSinceMidnight'
			? value / 1000
			: value;
};
