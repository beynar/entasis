import { colorStops } from '$lib/utils/chartRange.js';
import { toPercent } from '$lib/utils/range.js';
import type { Colors } from '$lib/types/theme.js';
import type { HeatMapProps } from './heatMap.props.js';

type ScaleOptions = Pick<HeatMapProps, 'min' | 'max' | 'center' | 'thresholds'> & {
	color: Colors;
	belowColor: Colors;
};

export function heatMapExtent(data: HeatMapProps['data']) {
	let low = Infinity,
		high = -Infinity,
		columns = 0;
	for (const row of data) {
		columns = Math.max(columns, row.length);
		for (const n of row) {
			if (n === null || !Number.isFinite(n)) continue;
			low = Math.min(low, n);
			high = Math.max(high, n);
		}
	}
	return { low, high, columns, empty: high === -Infinity };
}

export function heatMapScale(
	{ low, high, empty }: ReturnType<typeof heatMapExtent>,
	{ min, max, center, thresholds = [], color, belowColor }: ScaleOptions
) {
	const lower = Number.isFinite(min) ? min : undefined;
	const upper = Number.isFinite(max) ? max : undefined;
	const midpoint = !thresholds.length && Number.isFinite(center) ? center : undefined;
	// Never move an explicit upper bound to the lowest sample (or vice versa).
	const start =
		lower ?? (empty ? (upper ?? 0) : Math.min(low, upper ?? Infinity, midpoint ?? Infinity));
	const end = Math.max(start, upper ?? (empty ? start : Math.max(high, midpoint ?? -Infinity)));
	const pivot =
		midpoint !== undefined && start <= midpoint && midpoint <= end ? midpoint : undefined;
	const stops = thresholds.length ? colorStops(thresholds, start, end, color) : null;
	const stopAt = (value: number) => stops?.findLast((stop) => stop.value <= Math.max(value, start));
	const clamp = (n: number) => Math.min(end, Math.max(start, n));
	const tone = (value: number) =>
		stopAt(value)?.color ??
		(pivot === undefined || clamp(value) > pivot
			? color
			: clamp(value) < pivot
				? belowColor
				: 'neutral');
	const opacity = (value: number) => {
		if (stops) return 1;
		if (start === end && low < start && high <= start) return 0.12;
		if (pivot === undefined) return 0.12 + (0.88 * toPercent(value, start, end)) / 100;
		value = clamp(value);
		if (value === pivot) return 0.12;
		const extent = value < pivot ? pivot - start : end - pivot;
		return 0.12 + (0.88 * toPercent(Math.abs(value - pivot), 0, extent)) / 100;
	};
	const samples = (a: number, b: number) => [
		a,
		a + (b - a) / 4,
		a + (b - a) / 2,
		a + (3 * (b - a)) / 4,
		b
	];
	// For a collapsed domain, sample the actual data so the key has the same ink as the cells.
	const ramps =
		start === end
			? [[empty ? start : low]]
			: pivot !== undefined && start < pivot && pivot < end
				? [samples(start, pivot), samples(pivot, end)]
				: [samples(start, end)];
	const prefix =
		high < start ? '< ' : low > end ? '> ' : low < start ? '≤ ' : high > end ? '≥ ' : '';
	return {
		start,
		end,
		stops,
		stopAt,
		tone,
		opacity,
		ramps,
		prefix,
		clippedLow: low < start,
		clippedHigh: high > end
	};
}
