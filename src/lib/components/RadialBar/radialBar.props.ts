import type { Colors, Sizes } from '$lib/types/theme.js';
import type { WithAttachments } from '$lib/types/props.js';
import type { RadialBarThemeProps } from './radialBar.theme.js';

export type RadialBarItem = {
	/** Stable unique key. */ id: string | number;
	/** Accessible name and legend text. */ label: string;
	/** Current reading. */ value: number | null;
	/** Ring color, falling back to the component color. */ color?: Colors;
	/** Optional scale overrides for this ring. */ min?: number;
	max?: number;
};

export type RadialBarProps = WithAttachments<{
	/** Bindable root element. */
	ref?: HTMLDivElement | null;
	/** Additional root classes. */
	class?: string;
	/** Accessible name of the visualization. */
	label: string;

	/** Concentric rings in outside-in order, keyed by id. */
	data: readonly RadialBarItem[];
	/** Show the color key and readings. Defaults to true. */
	showLegend?: boolean;
	/** Show the center reading and name. The outer ring is the default. Defaults to true. */
	showValue?: boolean;
	/** Keep the first ring in the center (default) or follow inspection. */
	centerMode?: 'first' | 'active';
	/** Render raw values (default) or each ring's share of its range. */
	showIndicatorAs?: 'value' | 'percentage';

	/** Complete rings or a 270 degree arc open at the bottom. */
	variant?: 'full' | 'arc';
	/** Stroke endpoints. Defaults to rounded. */
	trackVariant?: 'rounded' | 'flat';
	/** Progress paint, independent of the track. Defaults to subtle. */
	indicatorStyle?: 'subtle' | 'striped' | 'solid';
	/** Ring weight within each lane. Defaults to normal. */
	thickness?: 'thin' | 'normal' | 'thick';
	/** Unfilled track color. Defaults to neutral. */
	trackColor?: Colors;
	/** Draw the unfilled part of each ring. Defaults to true. */
	showTrack?: boolean;
	/** Hover a ring or legend entry to inspect its value and range. Focus the dial and use the arrow keys to switch rings. Defaults to true. A color sets the tooltip surface. */
	tooltip?: boolean | Colors;
	/** Semantic role. Inherits Theme.defaultColor. */
	color?: Colors;
	/** Fill the remaining width by default. An explicit size caps the dial at 8, 12 or 16rem. */
	size?: Sizes;
	/** Lower bound. Defaults to 0. */
	min?: number;
	/** Upper bound. Defaults to 100. */
	max?: number;
	/** Intl options for displayed values. */
	format?: Intl.NumberFormatOptions;
	/** Number locale. Defaults to the I18n locale. */
	locale?: Intl.LocalesArgument;
	/** Per-instance theme overrides. */
	theme?: RadialBarThemeProps;
}>;
