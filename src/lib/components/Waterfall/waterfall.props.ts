import type { WithAttachments } from '$lib/types/props.js';
import type { Colors, Density, Sizes } from '$lib/types/theme.js';
import type { WaterfallThemeProps } from './waterfall.theme.js';

export type WaterfallItem = {
	/** Unique, stable key. */
	id: string | number;
	/** Step caption. */
	label: string;
	/** Override the semantic color for this bar. */
	color?: Colors;
} & ({ type?: 'change' | 'absolute'; value: number | null } | { type: 'total'; value?: never });

export type WaterfallProps = WithAttachments<{
	/** Bindable root element. */
	ref?: HTMLDivElement | null;
	/** Additional root classes. */
	class?: string;
	/** Accessible name of the series. */
	label: string;
	/** The first amount opens the balance. Changes add to it, totals display it and absolutes reset it. Null or non-finite amounts suspend the balance until a known absolute. */
	data: readonly WaterfallItem[];
	/** Bar paint. Defaults to soft. */
	variant?: 'soft' | 'striped' | 'solid';
	/** Bar corners. Defaults to soft. */
	shape?: 'soft' | 'rounded' | 'flat';
	/** Auto switches to rows when the columns no longer fit. */
	orientation?: 'auto' | 'vertical' | 'horizontal';
	/** Semantic role for absolute values and totals. Inherits Theme.defaultColor. */
	color?: Colors;
	/** Role for gains. Defaults to success. */
	increaseColor?: Colors;
	/** Role for losses. Defaults to danger. */
	decreaseColor?: Colors;
	/** Plot height or row height. Omit for a fluid plot. */
	size?: Sizes;
	/** Spacing between bars. Inherits `Theme.defaultDensity`. */
	density?: Density;
	/** Connect adjacent balances with dashed lines. Defaults to true. */
	showConnectors?: boolean;
	/** Show the running balance alongside each change. Defaults to false. */
	showBalance?: boolean;
	/** Show formatted amounts. Defaults to true. */
	showValues?: boolean;
	/** Reveal hidden amounts and before/after balances on hover, focus or tap. Defaults to true. */
	tooltip?: boolean | Colors;
	/** Intl formatting options for the amounts. */
	format?: Intl.NumberFormatOptions;
	/** Number locale. Defaults to the I18n locale. */
	locale?: Intl.LocalesArgument;
	/** Per-instance theme overrides. */
	theme?: WaterfallThemeProps;
}>;
