import type { Colors, Sizes } from '$lib/types/theme.js';
import type { WithAttachments } from '$lib/types/props.js';
import type { BulletChartThemeProps } from './bulletChart.theme.js';

export type BulletChartThreshold = {
	/** Inclusive lower boundary. */ value: number;
	/** Semantic band color. */ color: Colors;
	/** Meaning of this range, included with the reading. */
	label?: string;
};

export type BulletChartProps = WithAttachments<{
	/** Bindable root element. */
	ref?: HTMLDivElement | null;
	/** Additional root classes. */
	class?: string;
	/** Accessible name of the visualization. */
	label: string;

	/** Actual amount. Only the marker position is clamped. Null means unavailable.
	 * @readonly-value BulletChart displays a measurement and never edits it.
	 */
	value: number | null;
	/** Goal in the same units as value. */
	target: number | null;
	/** Show the signed difference from the target. Defaults to false. */
	showDelta?: boolean;
	/** Localized caption for the target. */
	targetLabel?: string;
	/** Inclusive starts of the colored background bands. */
	thresholds?: readonly BulletChartThreshold[];
	/** Show the formatted bounds below the track. Defaults to true. */
	showLimits?: boolean;

	/** Mark the reading above a tinted scale (default), inset a bar or fill the track. */
	variant?: 'marker' | 'bands' | 'fill';
	/** Faint tints with threshold marks, fine hatching or solid bands. Defaults to subtle. */
	trackStyle?: 'subtle' | 'striped' | 'solid';
	/** Corners of the scale and reading. Defaults to soft. */
	trackVariant?: 'rounded' | 'soft' | 'flat';
	/** Progress paint, independent of the track. Defaults to subtle. */
	indicatorStyle?: 'subtle' | 'striped' | 'solid';
	/** Target marker shape. Defaults to line. */
	pointerType?: 'line' | 'ring' | 'diamond';
	/** Target marker color. Defaults to neutral. */
	targetColor?: Colors;
	/** Background below the first threshold. Defaults to the reading color. */
	trackColor?: Colors;
	/** Semantic role. Inherits Theme.defaultColor. */
	color?: Colors;
	/** Geometry scale. Defaults to normal. */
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
	theme?: BulletChartThemeProps;
}>;
