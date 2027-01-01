import { formatNumber } from './number.js';

export const clampRange = (value: number, min = 0, max = 100): number =>
	Number.isNaN(value) ? min : Math.min(Math.max(value, min), Math.max(min, max));

export const toPercent = (value: number, min = 0, max = 100): number =>
	Number.isNaN(value)
		? 0
		: max <= min
			? value >= max
				? 100
				: 0
			: Math.min(Math.max(((value - min) * 100) / (max - min), 0), 100);

export type RangeStatus = 'indeterminate' | 'progressing' | 'complete';

export type RangeValueOptions = {
	value: number | null | undefined;
	min?: number;
	max?: number;
	format?: Intl.NumberFormatOptions;
	locale?: Intl.LocalesArgument;
};

export type ResolvedRangeValue = {
	value: number | null;
	percent: number | null;
	formatted: string;
	status: RangeStatus;
};

export const resolveRangeValue = ({
	value,
	min = 0,
	max = 100,
	format,
	locale
}: RangeValueOptions): ResolvedRangeValue => {
	if (value == null || !Number.isFinite(value)) {
		return { value: null, percent: null, formatted: '', status: 'indeterminate' };
	}
	const clamped = clampRange(value, min, max);
	const percent = toPercent(clamped, min, max);
	return {
		value: clamped,
		percent,
		formatted: format
			? formatNumber(clamped, locale, format)
			: formatNumber(percent / 100, locale, { style: 'percent' }),
		status: clamped >= Math.max(min, max) ? 'complete' : 'progressing'
	};
};

export const formatRangeValue = (options: RangeValueOptions): string =>
	resolveRangeValue(options).formatted;

export type RangeAriaValueTextOptions = RangeValueOptions & {
	/** Takes the clamped value, `null` while indeterminate. */
	getAriaValueText?(payload: {
		value: number | null;
		formattedValue: string;
		min: number;
		max: number;
	}): string;
	indeterminateText?: string;
};

const ariaValueText = (resolved: ResolvedRangeValue, options: RangeAriaValueTextOptions) =>
	options.getAriaValueText
		? options.getAriaValueText({
				value: resolved.value,
				formattedValue: resolved.formatted,
				min: options.min ?? 0,
				max: options.max ?? 100
			})
		: resolved.status === 'indeterminate'
			? options.indeterminateText
			: resolved.formatted;

export type RangeAriaAttributes = {
	'aria-valuemin': number;
	'aria-valuemax': number;
	'aria-valuenow': number | undefined;
	'aria-valuetext': string | undefined;
};

export const rangeAriaAttributes = (options: RangeAriaValueTextOptions): RangeAriaAttributes => {
	const { min = 0, max = 100 } = options;
	const resolved = resolveRangeValue(options);
	return {
		'aria-valuemin': min,
		'aria-valuemax': max,
		'aria-valuenow': resolved.value ?? undefined,
		'aria-valuetext': ariaValueText(resolved, options)
	};
};
