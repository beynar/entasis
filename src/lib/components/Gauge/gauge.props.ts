import type { Colors, Sizes } from '$lib/types/theme.js';
import type { WithAttachments } from '$lib/types/props.js';
import type { GaugeThemeProps } from './gauge.theme.js';

export type GaugeThreshold = {
	/** Inclusive lower bound in the units of the gauge. */
	value: number;
	/** Theme role from this value until the next threshold. */
	color: Colors;
	/** Meaning of this range, included with the reading. */
	label?: string;
};

export type GaugeProps = WithAttachments<{
	/** Bindable root element. */
	ref?: HTMLElement | null;
	/** Additional root classes. */
	class?: string;
	/** Measurement on the scale.
	 * @readonly-value Gauge displays a measurement and never edits it.
	 */
	value: number | null;
	/** Lower bound. Defaults to 0. */
	min?: number;
	/** Upper bound. Defaults to 100. */
	max?: number;
	/** Visible caption and accessible name. */
	label?: string;
	/** Arc color below the first threshold. Inherits Theme's defaultColor. */
	color?: Colors;
	/** Omit to fill the parent. An explicit size caps the width at 10, 15 or 20rem. */
	size?: Sizes;
	/** Fill to the reading or show the complete colored scale. */
	variant?: 'fill' | 'bands';
	/** Arc profile, independent of the fill mode. Defaults to rounded. */
	trackVariant?: 'rounded' | 'soft' | 'flat';
	/** Progress paint, independent of the track. Defaults to subtle. */
	indicatorStyle?: 'subtle' | 'striped' | 'solid';
	/** Shape of the reading marker. Defaults to ring. */
	pointerType?: 'ring' | 'pill' | 'line';
	/** Color changes at absolute values, in any order. */
	thresholds?: readonly GaugeThreshold[];
	/** Show the radial marker. Visible on bands when a reading is available. */
	showPointer?: boolean;
	/** Show the lower and upper bounds. Defaults to true. */
	showLimits?: boolean;
	/** Number of evenly spaced interior marks, from 0 to 50. */
	tickCount?: number;
	/** Display the actual reading or its share of the range, including overflow. */
	showIndicatorAs?: 'value' | 'percentage';
	/** Animate the center reading with AnimatedNumber. Defaults to true and respects reduced motion. */
	animatedNumber?: boolean;
	/** Number formatting for the reading and limits in value mode. */
	format?: Intl.NumberFormatOptions;
	/** Defaults to the active I18n locale. */
	locale?: Intl.LocalesArgument;
	/** Override the spoken reading, for example to describe a threshold. */
	getAriaValueText?: (payload: {
		value: number;
		formattedValue: string;
		min: number;
		max: number;
	}) => string;
	/** Per-instance theme overrides. */
	theme?: GaugeThemeProps;
}>;
