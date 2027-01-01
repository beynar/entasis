// The mask of a date, an hour, or both: digits in fixed segments that never hold an impossible value.
import type { MaskitoOptions } from '@maskito/core';

export type SegmentUnit =
	'day' | 'month' | 'year' | 'hours' | 'minutes' | 'seconds' | 'milliseconds';

export type Segment = {
	unit: SegmentUnit;
	length: number;
	min: number;
	max: number;
	/** What is written before it. */
	separator: string;
};

type Selection = readonly [from: number, to: number];

/** Before AM and PM. */
export const PERIOD_SPACE = '\u00a0';
const PERIOD = /\u00a0[ap]m$/i;
const PERIOD_CHARS = /[\u00a0amp]+$/i;

const isDate = ({ unit }: Segment) => unit === 'day' || unit === 'month' || unit === 'year';
const isZero = (value: string) => /^0+$/.test(value);
const digitsIn = (text: string) => text.replace(/\D/g, '');
/** Full-width digits and colon, as Japanese keyboards type them. */
const halfWidth = (text: string) =>
	text.replace(/[０-９：]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0xfee0));

/** The digits of a text, by segment. */
export function splitSegments(text: string, segments: readonly Segment[]): string[] {
	const digits = digitsIn(text);
	let from = 0;
	return segments.map(({ length }) => digits.slice(from, (from += length)));
}

/** The text of values, up to the first one missing. */
export function joinSegments(values: readonly string[], segments: readonly Segment[]): string {
	let text = '';
	for (const [index, value] of values.entries()) {
		if (!value) break;
		text += (index ? segments[index].separator : '') + value;
	}
	return text;
}

/** `9` typed as minutes is `09`; `29` as hours, where `2` replaced the `1` of `19`, is `20`. */
function fit(value: string, max: string): { value: string; zeros: number } {
	if (value.padEnd(max.length, '0') <= max) return { value, zeros: 0 };
	if (value.padEnd(max.length, '0').endsWith('0')) {
		const padded = fit(`0${value.slice(0, max.length - 1)}`, max);
		return { value: padded.value, zeros: padded.zeros + 1 };
	}
	const start = value.slice(0, max.length - 1);
	return isZero(start) ? { value: '', zeros: 0 } : fit(`${start}0`, max);
}

/** The day a whole date falls on: February 31 is in March. */
function settle(values: string[], segments: readonly Segment[]) {
	const read = (unit: SegmentUnit, fallback: number) => {
		const index = segments.findIndex((segment) => segment.unit === unit);
		return index < 0 ? fallback : Number(values[index]);
	};
	const year = read('year', 1972);
	const date = new Date(0, 0);
	const short = segments.some(({ unit, length }) => unit === 'year' && length === 2);
	date.setFullYear(short ? 2000 + year : year, read('month', 1) - 1, read('day', 1));
	if (date.getFullYear() > 9999) date.setFullYear(9999, 11, 31);
	const written = {
		day: date.getDate(),
		month: date.getMonth() + 1,
		year: date.getFullYear()
	} as Record<SegmentUnit, number>;
	segments.forEach((segment, index) => {
		if (isDate(segment))
			values[index] = String(written[segment.unit]).padStart(4, '0').slice(-segment.length);
	});
}

export function segmentMask(segments: readonly Segment[], period = false): MaskitoOptions {
	const dates = segments.filter(isDate);
	const largest = segments.map(({ max, length }) => String(max).padStart(length, '0'));
	/** Where each segment ends in the text. */
	const ends: number[] = [];
	for (const [index, { length, separator }] of segments.entries())
		ends.push((ends[index - 1] ?? 0) + (index ? separator.length : 0) + length);

	/** What fits of a text: up to its last digit that has a place. */
	const digits = segments.reduce((sum, { length }) => sum + length, 0);
	const room = new RegExp(`^(?:\\D*\\d){0,${digits}}`);

	/** A digit is never typed on a separator: it goes to the segment behind it. */
	const skip = (text: string, [from, to]: Selection): Selection => {
		let start = from;
		while (start < text.length && /\D/.test(text[start])) start++;
		return start < text.length ? [start, Math.max(start, to)] : [from, to];
	};

	/** A digit that makes its segment impossible goes to the next one, or is refused. */
	function insert(text: string, selection: Selection, data: string) {
		const [from, rawTo] = dates.length ? skip(text, selection) : selection;
		let to = rawTo + data.length;
		const raw = text.slice(0, from) + data + text.slice(to);
		const values = splitSegments(raw, segments);
		for (const [index, segment] of segments.entries()) {
			const value = values[index];
			const typed = ends[index] >= from && ends[index] <= to;
			if (!value || !isDate(segment)) {
				if (value && typed && (+value < segment.min || +value > segment.max)) return null;
				continue;
			}
			if (!typed || ends[index] !== to) continue;
			if (+value < segment.min) return null;
			if (+value <= segment.max) continue;
			const next = segments[index + 1];
			if (!next || next.unit === 'year') return null;
			values[index] = `0${value.slice(0, -1)}`;
			values[index + 1] = value.slice(-1) + values[index + 1].slice(1);
		}
		const next = joinSegments(values, segments);
		to += next.length - room.exec(raw)![0].length;
		return { next, from, rawTo, to };
	}

	return {
		mask: [
			...segments.flatMap(({ length, separator }, index) => [
				...(index ? separator : ''),
				...Array.from({ length }, () => /\d/)
			]),
			...(period ? [PERIOD_SPACE, /[ap]/i, /m/i] : [])
		],
		overwriteMode: 'replace',
		preprocessors: [
			({ elementState, data }, action) => {
				let { value, selection } = elementState;
				value = halfWidth(value);
				data = halfWidth(data);
				const [from, to] = selection;
				const chosen = value.slice(from, to);
				// What is removed before other digits leaves zeros, so that they stay in their segment.
				if (to < value.length && /\d/.test(chosen)) {
					value = value.slice(0, from) + chosen.replace(/\d/g, '0') + value.slice(to);
					if (action !== 'validation')
						selection = action === 'deleteForward' ? [to, to] : [from, from];
				}
				if (period && PERIOD.test(value) && /^[ap]$/i.test(data)) {
					value = value.replace(PERIOD, '');
					data = /p/i.test(data) ? 'PM' : 'AM';
				}
				if (action !== 'insert') return { elementState: { value, selection }, data };

				if (dates.length) {
					const { separator } = segments[1] ?? { separator: '/' };
					if (data === separator) {
						if (selection[0] !== value.length)
							return { elementState: { value, selection }, data: '' };
						// `1/` is `01/`.
						const values = splitSegments(value, segments);
						const last = values.findIndex(
							(digits, index) => digits.length < segments[index].length
						);
						if (
							dates[last]?.length === 2 &&
							dates[last].unit !== 'year' &&
							/^[1-9]$/.test(values[last])
						) {
							value = `${value.slice(0, -1)}0${values[last]}`;
							selection = [selection[0] + 1, selection[1] + 1];
						}
						return { elementState: { value, selection }, data };
					}
					// A whole date pasted, maybe without its zeros, takes the place of the one there.
					const [date, ...rest] = data.split(' ');
					const pasted = date.split(/\D/).filter(Boolean);
					if (pasted.length === dates.length) {
						// A year that comes last may still be short: `26` waits for its other digits.
						const written = pasted.map((digits, index) =>
							index < dates.length - 1 || dates[index].unit !== 'year'
								? digits.padStart(dates[index].length, '0')
								: digits
						);
						if (pasted.length > 1) {
							selection = [0, 0];
							// Nothing of the date that was there fills the place left.
							if (written.at(-1)!.length < dates.at(-1)!.length) value = '';
						}
						data = [
							written.join(separator),
							...rest.map((part) => part.replace(/\b\d\b/g, '0$&'))
						].join(' ');
					}
				}
				if (dates.length && !digitsIn(data)) return { elementState: { value, selection }, data };
				const result = insert(value, selection, data);
				if (!result) return { elementState: { value, selection }, data: '' };
				if (!dates.length) return { elementState: { value, selection }, data };
				const typed = result.next.slice(result.from, result.to);
				return {
					elementState: {
						value:
							result.next.slice(0, result.from) +
							typed.replace(/\d/g, '0') +
							result.next.slice(result.to),
						selection: [result.from, result.rawTo]
					},
					data: digitsIn(typed)
				};
			}
		],
		postprocessors: [
			({ value, selection: [from, to] }, initial) => {
				if (period && PERIOD_CHARS.test(value) && !/AM|PM/.test(value)) {
					if (PERIOD.test(initial.value)) {
						value = value.replace(PERIOD_CHARS, '');
						from = Math.min(from, value.length);
						to = Math.min(to, value.length);
					} else {
						const full = PERIOD_SPACE + (/p/i.test(value) ? 'PM' : 'AM');
						value = value.replace(PERIOD_CHARS, (chars) => (chars === PERIOD_SPACE ? chars : full));
						if (to >= value.indexOf(full)) from = to = value.length;
					}
				}
				const values = splitSegments(value, segments);
				let zeros = 0;
				values.forEach((digits, index) => {
					const fitted = fit(digits, largest[index]);
					zeros += fitted.zeros;
					values[index] = fitted.value;
				});
				const whole = dates.length > 0 && values[dates.length - 1].length === dates.at(-1)!.length;
				let empty = false;
				dates.forEach(({ length }, index) => {
					if (values[index].length !== length || !isZero(values[index])) return;
					empty = true;
					values[index] = '1'.padStart(length, '0');
				});
				if (whole && !empty) settle(values, segments);
				const text = joinSegments(values, segments) + (/\D+$/.exec(value)?.[0] ?? '');
				if (zeros) {
					const separator = segments.find((_, index) => ends[index - 1] === to + zeros)?.separator;
					if (separator && text.startsWith(separator, to + zeros)) zeros += separator.length;
				}
				return { value: text, selection: [from + zeros, to + zeros] };
			}
		]
	};
}
