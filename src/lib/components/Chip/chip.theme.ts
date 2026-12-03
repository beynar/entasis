import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';
import { cva, type InferComponentTheme } from '$lib/utils/cva/index.js';
import { selectedSolid } from '$lib/components/Theme/theme.recipes.js';

const defaultChip = cva({
	base: 'group/chip box-border w-fit max-w-fit min-w-min inline-flex items-center justify-center whitespace-nowrap rounded-[var(--chip-radius,9999px)] border border-transparent [background-clip:var(--chip-background-clip,padding-box)] font-medium transition-colors',
	variants: {
		isLink: {
			true: 'cursor-pointer',
			false: null
		},
		isEmpty: {
			true: 'max-w-none min-w-0 !p-0',
			false: null
		},
		size: {
			small: 'h-5 px-md gap-xs text-xs',
			normal:
				'h-[var(--chip-height,1.5rem)] px-[var(--chip-padding-x,var(--space-md))] gap-sm text-sm [font-size:var(--chip-text-size,var(--text-sm))]',
			large: 'h-control-sm px-lg gap-sm text-sm'
		},
		color: {
			primary: 'bg-primary text-primary-contrast',
			secondary: 'bg-secondary text-secondary-contrast',
			neutral: 'bg-neutral text-neutral-contrast',
			danger: 'bg-danger text-danger-contrast',
			success: 'bg-success text-success-contrast',
			warning: 'bg-warning text-warning-contrast',
			info: 'bg-info text-info-contrast'
		},
		variant: {
			solid: 'text-color-contrast bg-color',
			// A theme whose badges are tinted pills turns outline chips into them: `--chip-outline-fill`
			// mixes the role's soft tint in (0% to 100%), `--chip-outline-border` keeps that much of
			// the ring. Unset, the chip is the plain outline.
			outline:
				'bg-[color:var(--chip-fill,color-mix(in_oklab,var(--color-muted)_var(--chip-outline-fill,0%),transparent))] text-[color:var(--chip-ink,color-mix(in_oklab,var(--color-muted-readable)_var(--chip-outline-fill,0%),var(--color-readable)))] border-[color:var(--chip-border,color-mix(in_oklab,var(--color)_var(--chip-outline-border,100%),transparent))]',
			// `--chip-soft-tint` mixes that much of the role colour into its muted tint, for looks whose
			// badges sit a step deeper than their banners; unset it is the muted tint.
			soft: 'bg-[color:color-mix(in_oklab,var(--color)_var(--chip-soft-tint,0%),var(--color-muted))] text-color-muted-readable'
		},
		// Driven by the `selected` prop, which also stamps `data-selected`. The fill itself is the
		// last compound variant below, so it wins over every variant and tint a theme sets.
		selected: {
			true: '',
			false: null
		},
		position: {
			'top-right': 'absolute z-10 top-0 right-0 translate-x-1/2 -translate-y-1/2',
			'top-left': 'absolute z-10 top-0 left-0 -translate-x-1/2 -translate-y-1/2',
			'bottom-right': 'absolute z-10 right-0 bottom-0 translate-x-1/2 translate-y-1/2',
			'bottom-left': 'absolute z-10 bottom-0 left-0 -translate-x-1/2 translate-y-1/2'
		}
	},
	defaultVariants: {
		color: 'neutral',
		variant: 'outline',
		size: 'normal',
		isEmpty: false,
		selected: false
	},
	compoundVariants: [
		// `--chip-neutral-fill` paints the neutral tint apart from the kit's hairline colour.
		{
			color: 'neutral',
			variant: 'soft',
			class: 'bg-[color:var(--chip-neutral-fill,var(--color-muted))]'
		},
		// Mirrors button.theme.ts: the neutral outline is chrome next to inputs and selects, which
		// all draw a `neutral-muted` hairline; a full-strength neutral border made it the odd one out.
		{
			color: 'neutral',
			variant: 'outline',
			class:
				'border-[color:var(--chip-border,color-mix(in_oklab,var(--color-neutral-muted)_var(--chip-outline-border,100%),transparent))] bg-[color:var(--chip-fill,color-mix(in_oklab,var(--chip-neutral-fill,var(--color-muted))_var(--chip-outline-fill,0%),transparent))]'
		},
		{
			size: 'small',
			isEmpty: true,
			class: 'w-5'
		},
		{
			size: 'normal',
			isEmpty: true,
			class: 'w-6'
		},
		{
			size: 'large',
			isEmpty: true,
			class: 'w-7'
		},
		// The selected chip is the solid selection fill, whatever `variant` drew: a chip list —
		// TagGroup, a filter row — must mark its chosen entries by more than an ink change, and a
		// theme whose resting chips are already tinted pills (Geist) would otherwise hide them.
		{
			selected: true,
			class: `${selectedSolid} border-transparent`
		}
	]
});

const defaultChipPrefix = cva({
	base: 'inline-flex items-center [&>svg]:size-icon-sm',
	variants: {
		size: {
			normal: '[&>svg]:size-icon-sm',
			large: '[&>svg]:size-icon-md',
			small: '[&>svg]:size-icon-xs'
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

const defaultChipSuffix = cva({
	base: 'inline-flex items-center [&>svg]:size-icon-sm',
	variants: {
		size: {
			normal: '[&>svg]:size-icon-sm',
			large: '[&>svg]:size-icon-md',
			small: '[&>svg]:size-icon-xs'
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

export const chipTheme = {
	root: defaultChip,
	prefix: defaultChipPrefix,
	suffix: defaultChipSuffix
};

export type ChipTheme = typeof chipTheme;
export type ChipThemeProps = InferComponentTheme<ChipTheme>;
export const setChipTheme = setComponentTheme<ChipTheme>('chip');
export const useChipTheme = useComponentTheme<ChipTheme>('chip', chipTheme);
