import type { WithAttachments } from '$lib/types/props.js';
import type { Colors, Density, Sizes } from '$lib/types/theme.js';
import type { FunnelThemeProps } from './funnel.theme.js';

export type FunnelItem = {
	/** Unique, stable key. */
	id: string | number;
	/** Stage caption. */
	label: string;
	/** Stage count. Null, negative and non-finite counts are unavailable. */
	value: number | null;
	/** Override the semantic color for this stage. */
	color?: Colors;
};
export type FunnelProps = WithAttachments<{
	/** Bindable root element. */
	ref?: HTMLDivElement | null;
	/** Additional root classes. */
	class?: string;
	/** Accessible name of the series. */
	label: string;
	/** Successive stages in display order. */
	data: readonly FunnelItem[];
	/** Stage paint. Defaults to soft. */
	variant?: 'soft' | 'striped' | 'solid';
	/** Taper to the next value, or draw rounded or flat bars. Defaults to tapered. */
	shape?: 'tapered' | 'rounded' | 'flat';
	/** Align the stages on their center or leading edge. Defaults to center. */
	align?: 'center' | 'start';
	/** Auto moves captions above the stages in narrow containers. */
	labelPosition?: 'auto' | 'end' | 'top';
	/** Conversion relative to the first stage (default), previous stage, or hidden. */
	rate?: 'first' | 'previous' | 'none';
	/** Also show the signed change from the previous stage. Defaults to false. */
	showDelta?: boolean;
	/** Display formatted values next to the stage labels. Defaults to true. */
	showValues?: boolean;
	/** Semantic role. Inherits Theme.defaultColor. */
	color?: Colors;
	/** Stage height. Omit for a fluid height. */
	size?: Sizes;
	/** Space between stages. Inherits `Theme.defaultDensity`. */
	density?: Density;
	/** Reveal hidden amounts and stage comparisons on hover, focus or tap. Defaults to true. */
	tooltip?: boolean | Colors;
	/** Intl formatting options for the counts. */
	format?: Intl.NumberFormatOptions;
	/** Number locale. Defaults to the I18n locale. */
	locale?: Intl.LocalesArgument;
	/** Per-instance theme overrides. */
	theme?: FunnelThemeProps;
}>;
