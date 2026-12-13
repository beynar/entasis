import type { WithAttachments } from '$lib/types/props.js';
import type { Colors, Density, Sizes } from '$lib/types/theme.js';
import type {
	AnimatedNumberTrend,
	AnimatedNumberValue
} from '../AnimatedNumber/animatedNumber.parts.js';
import type { NumberTickerThemeProps } from './numberTicker.theme.js';

export type NumberTickerProps = WithAttachments<{
	/** Bindable root element. */
	ref?: HTMLDivElement | null;
	/** Additional root classes. */
	class?: string;
	/** Optional caption above the wheels. */
	label?: string;
	/** Live count. Pass a bigint to keep all its digits.
	 * @readonly-value NumberTicker displays a supplied reading and never edits it.
	 */
	value: AnimatedNumberValue | null;
	/** Appearance of each digit. Defaults to soft. */
	variant?: 'soft' | 'solid' | 'outline';
	/** Flip the two halves of each digit around a central hinge. Set false for rolling digits. Defaults to true. */
	split?: boolean;
	/** Semantic role. Inherits Theme.defaultColor. */
	color?: Colors;
	/** Fluid typography when omitted. Set a size to cap it. */
	size?: Sizes;
	/** Spacing between the wheels. Inherits `Theme.defaultDensity`. */
	density?: Density;
	/** Direction of the wheels. Defaults to auto. */
	trend?: AnimatedNumberTrend;
	/** Let lower places complete a full turn when a higher place changes. */
	continuous?: boolean;
	/** Animate updates unless reduced motion is enabled. Defaults to true. */
	animated?: boolean;
	/** Total duration in milliseconds, including the stagger between flaps. Defaults to 650. */
	duration?: number;
	/** Unboxed text before the number. */
	prefix?: string;
	/** Unboxed text after the number. */
	suffix?: string;
	/** Intl formatting options, including minimumIntegerDigits for leading zeroes. */
	format?: Intl.NumberFormatOptions;
	/** Number locale. Defaults to the I18n locale. */
	locale?: Intl.LocalesArgument;
	/** Per-instance theme overrides. */
	theme?: NumberTickerThemeProps;
}>;
