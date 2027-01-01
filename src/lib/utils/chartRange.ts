import type { Colors } from '$lib/types/theme.js';

import type { Messages } from '../i18n/en.js';
import * as en from '../i18n/en.messages.js';
import { clampRange, toPercent } from './range.js';

/** The English words this module shows; a component spreads them into its own. */
export const CHART_RANGE_I18N = { chartAbove: en.chartAbove, chartBelow: en.chartBelow };

export type ChartRangeMessages = Pick<Messages, keyof typeof CHART_RANGE_I18N>;

type ColorStop = { value: number; color: Colors; label?: string };

/** Keep the measurement independent of its position on a bounded scale. */
export function chartReading(input: number | null, min: number, max: number) {
	const value = input !== null && Number.isFinite(input) ? input : null;
	const bounded = value === null ? undefined : clampRange(value, min, max);
	const overflow =
		value === null ? undefined : value > max ? 'above' : value < min ? 'below' : undefined;
	return {
		value,
		bounded,
		overflow,
		position: bounded === undefined ? 0 : toPercent(bounded, min, max),
		share: value === null ? null : (value - min) / (max - min),
		limitText(t: ChartRangeMessages, format: (n: number) => string) {
			return overflow === 'above'
				? t.chartAbove(format(max))
				: overflow === 'below'
					? t.chartBelow(format(min))
					: '';
		}
	};
}

export function chartRange(lower = 0, upper = 100) {
	const min = Number.isFinite(lower) ? lower : 0;
	const max = Number.isFinite(upper) && upper > min ? upper : Math.max(100, min + 1);
	return { min, max };
}

// Sort a copy. At coincident boundaries the last supplied color wins.
export function colorStops(
	thresholds: readonly ColorStop[],
	min: number,
	max: number,
	baseColor: Colors
) {
	const result: ColorStop[] = [{ value: min, color: baseColor }];
	for (const stop of thresholds
		.filter((s) => Number.isFinite(s.value) && s.value <= max)
		.sort((a, b) => a.value - b.value)) {
		if (stop.value <= min || stop.value === result[result.length - 1].value)
			result[result.length - 1] = { ...stop, value: Math.max(min, stop.value) };
		else result.push(stop);
	}
	return result;
}
