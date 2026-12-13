import type { Colors, Sizes, Density } from '$lib/types/theme.js';
import type { WithAttachments } from '$lib/types/props.js';
import type { HeatMapThemeProps } from './heatMap.theme.js';

export type HeatMapThreshold = {
	/** Inclusive lower boundary. */
	value: number;
	/** Semantic cell color. */
	color: Colors;
	/** Meaning of this range, included with the reading. */
	label?: string;
};

export type HeatMapProps = WithAttachments<{
	/** Bindable root element. */
	ref?: HTMLDivElement | null;
	/** Additional root classes. */
	class?: string;
	/** Accessible name of the visualization. */
	label: string;

	/** Row-major matrix. Missing or non-finite values are gaps, distinct from zero. */
	data: readonly (readonly (number | null)[])[];
	/** Row names in data order. */
	rowLabels?: readonly string[];
	/** Column names in data order. */
	columnLabels?: readonly string[];
	/** Cell shape. Defaults to square. */
	variant?: 'square' | 'circle' | 'diamond' | 'flat';
	/** Show a low-to-high intensity scale. Defaults to true. */
	showLegend?: boolean;

	/** Space between tiles. Inherits `Theme.defaultDensity`. */
	density?: Density;
	/** Inclusive color boundaries. Omit for a continuous intensity scale. */
	thresholds?: readonly HeatMapThreshold[];
	/** Neutral point for a diverging scale. Thresholds take precedence. */
	center?: number;
	/** Color below center. Above center uses color. Defaults to danger. */
	belowColor?: Colors;
	/** Hover a tile or use the arrow keys to inspect a cell and its coordinates. Defaults to true. A color sets the tooltip surface. */
	tooltip?: boolean | Colors;
	/** Semantic role. Inherits Theme.defaultColor. */
	color?: Colors;
	/** Omit to fill the parent. An explicit size caps the tile width, allowing room for headers. */
	size?: Sizes;
	/** Split wide matrices into balanced groups of columns. Set false to scroll horizontally. */
	wrap?: boolean;
	/** Lower bound. Defaults to the smallest observed value. */
	min?: number;
	/** Upper bound. Defaults to the largest observed value. */
	max?: number;
	/** Intl options for displayed values. */
	format?: Intl.NumberFormatOptions;
	/** Number locale. Defaults to the I18n locale. */
	locale?: Intl.LocalesArgument;
	/** Per-instance theme overrides. */
	theme?: HeatMapThemeProps;
}>;
