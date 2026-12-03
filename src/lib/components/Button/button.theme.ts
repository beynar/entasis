import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';
import { cva, type InferComponentTheme } from '$lib/utils/cva/index.js';

const defaultButton = cva({
	base: 'group/button inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap relative overflow-hidden cursor-pointer rounded-[var(--button-radius,var(--radius-md))] border border-transparent [border-width:var(--button-border-width,1px)] [background-clip:var(--button-background-clip,padding-box)] font-medium text-sm outline-none transition-[color,background-color,border-color,box-shadow,scale] duration-fast ease-standard focus-visible:ring-2 focus-visible:ring-focus/50 active:scale-(--motion-press-scale) [&_svg:not([class*=size-])]:size-icon-md',
	variants: {
		size: {
			small:
				'h-[var(--button-height-sm,var(--control-height-sm))] px-md gap-sm text-xs [font-size:var(--button-text-size,var(--control-text-sm,var(--text-xs)))]',
			normal:
				'h-[var(--button-height,var(--control-height-md))] px-[var(--button-padding-x,var(--space-lg))] gap-md text-sm [font-size:var(--button-text-size,var(--text-sm))]',
			large:
				'h-[var(--button-height-lg,var(--control-height-lg))] px-[var(--button-padding-x-lg,var(--space-xl))] gap-md text-sm [font-size:var(--button-text-size-lg,var(--button-text-size,var(--text-sm)))] rounded-[var(--button-radius-lg,var(--button-radius,var(--radius-md)))]'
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
			// `--button-solid-shadow`, `--button-solid-image` and `--button-outline-shadow` let a theme
			// bevel its buttons, `--button-outline-fill` back the outline one, and `--button-radius` round them
			// apart from inputs (a theme block's
			// `variables`). Unset, they paint nothing and buttons keep `rounded-md`.
			// `--button-solid-edge` draws a 1px inner ring in the button's own dark step (a bevel edge
			// that follows the colour, which a theme-wide shadow value cannot): its opacity, 0% unset.
			solid:
				'state-layer bg-color text-color-contrast [--button-edge-color:color-mix(in_oklab,var(--color-dark)_var(--button-solid-edge,0%),transparent)] shadow-[var(--button-solid-shadow,0_0_#0000),inset_0_0_0_1px_var(--button-edge-color)] [background-image:var(--button-solid-image,none)]',
			outline:
				'state-layer bg-[color:var(--button-outline-fill,transparent)] border border-color text-color-readable shadow-[var(--button-outline-shadow,0_0_#0000)]',
			soft: 'state-layer text-color-muted-readable bg-color-muted',
			ghost: 'state-layer text-color-readable bg-color/0',
			link: 'bg-transparent text-color-readable hover:not-aria-disabled:underline'
		},
		// A loading button keeps receiving pointer events: pointer-events-none would let a second click
		// fall through to the page beneath and drop keyboard focus to <body>. The click guard in
		// Button.svelte refuses the activation instead.
		loading: {
			true: 'cursor-default active:scale-none',
			false: null
		},
		disabled: {
			true: 'opacity-50 cursor-not-allowed',
			false: null
		},
		// Disabled but still focusable (`focusableWhenDisabled`): it renders `aria-disabled`, so it
		// must keep its pointer events for the click guard and for hover tooltips.
		focusable: {
			true: null,
			false: null
		},
		squared: {
			true: 'aspect-square !px-0',
			false: null
		},
		fullWidth: {
			true: 'w-full max-w-full'
		}
	},
	defaultVariants: {
		color: 'neutral',
		variant: 'solid',
		size: 'normal',
		focusable: false
	},
	compoundVariants: [
		// A natively disabled button takes no pointer events; a focusable one keeps them.
		{ disabled: true, focusable: false, class: 'pointer-events-none' },
		{ disabled: true, focusable: true, class: 'active:scale-none' },
		// The neutral outline is toolbar chrome next to inputs and selects, which all draw a
		// `neutral-muted` hairline; a full-strength neutral border made it the odd one out.
		// `--button-outline-border` lets a theme drop or recolour that hairline (a bevel or ring in
		// `--button-outline-shadow` then draws the edge).
		{
			color: 'neutral',
			variant: 'outline',
			class: 'border-[color:var(--button-outline-border,var(--color-neutral-muted))]'
		},
		// The neutral solid is the default button. A theme can paint it apart from neutral text
		// (`--button-neutral-fill` / `--button-neutral-ink`), as an accent-coloured primary.
		{
			color: 'neutral',
			variant: 'solid',
			class:
				'bg-[color:var(--button-neutral-fill,var(--color))] text-[color:var(--button-neutral-ink,var(--color-contrast))] [--button-edge-color:color-mix(in_oklab,var(--button-neutral-edge,var(--color-dark))_var(--button-solid-edge,0%),transparent)]'
		}
	]
});

const defaultButtonPrefix = cva({
	base: 'inline-flex shrink-0 items-center justify-center overflow-hidden leading-none [&_svg:not([class*=size-])]:!size-full',
	variants: {
		size: {
			normal: 'size-icon-md',
			large: 'size-icon-lg',
			small: 'size-icon-sm'
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

const defaultButtonSuffix = cva({
	base: 'inline-flex shrink-0 items-center justify-center overflow-hidden leading-none [&_svg:not([class*=size-])]:!size-full',
	variants: {
		size: {
			normal: 'size-icon-md',
			large: 'size-icon-lg',
			small: 'size-icon-sm'
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

export const buttonTheme = {
	root: defaultButton,
	prefix: defaultButtonPrefix,
	suffix: defaultButtonSuffix
};

export type ButtonTheme = typeof buttonTheme;
export type ButtonThemeProps = InferComponentTheme<ButtonTheme>;
export const setButtonTheme = setComponentTheme<ButtonTheme>('button');
export const useButtonTheme = useComponentTheme<ButtonTheme>('button', buttonTheme);
