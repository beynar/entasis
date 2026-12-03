import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';
import { type InferComponentTheme, cva } from '$lib/utils/cva/index.js';

// The color text input showing / accepting the value in the selected format (hex / rgb / hsl).
// Negative word-spacing halves the mono font's full-width spaces after rgb()/hsl() commas.
const defaultInput = cva({
	base: 'outline-none flex-1 w-full min-w-0 h-full bg-transparent resize-none placeholder:text-[color:var(--field-placeholder,color-mix(in_oklab,var(--color-neutral)_70%,transparent))] autofill:text-neutral appearance-none font-mono text-sm leading-normal [word-spacing:-0.5ch]',
	variants: {
		size: {
			small: 'text-xs [font-size:var(--control-text-sm,var(--text-xs))]',
			normal: 'text-sm',
			large: 'text-sm'
		},
		disabled: {
			true: 'cursor-not-allowed opacity-50',
			false: ''
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

// The bordered field container wrapping the swatch and text input (mirrors the shared field frame).
const defaultInputContainer = cva({
	base: 'flex w-full items-center border border-[color:var(--field-border,var(--color-neutral-muted))] bg-[color:var(--field-fill,var(--color-surface-raised))] px-lg text-neutral transition-[color,background-color,border-color,box-shadow] rounded-md outline-none focus-within:ring-2 focus-within:ring-focus/50',
	variants: {
		size: {
			small: 'h-control-sm text-xs [font-size:var(--control-text-sm,var(--text-xs))]',
			normal: 'h-control-md text-sm',
			large: 'h-control-lg text-sm'
		},
		disabled: {
			true: 'cursor-not-allowed opacity-50',
			false: ''
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

// The popover panel; padding removed and width left to hug the embedded ColorPicker.
const defaultPopover = cva({
	base: 'w-auto max-w-[calc(100vw-2rem)] p-0'
});

// The color swatch rendered inside the leading FieldActionButton (the button primitive owns the
// hitbox, focus and disabled styles; its prefix slot owns the per-size dimensions, which the swatch
// fills). Filled state shows the current color over a CSS checkerboard (so alpha < 1 reads through);
// empty state is a neutral muted square.
const defaultSwatch = cva({
	base: 'relative size-full overflow-hidden rounded-sm border border-neutral-muted',
	variants: {
		empty: {
			true: 'bg-neutral-muted',
			false: 'bg-[repeating-conic-gradient(#c7c7c7_0%_25%,#fff_0%_50%)] bg-[length:8px_8px]'
		}
	},
	defaultVariants: {
		empty: true
	}
});

export const colorInputTheme = {
	input: defaultInput,
	inputContainer: defaultInputContainer,
	popover: defaultPopover,
	swatch: defaultSwatch
};

export type ColorInputTheme = typeof colorInputTheme;
export type ColorInputThemeProps = InferComponentTheme<ColorInputTheme>;
export const setColorInputTheme = setComponentTheme<ColorInputTheme>('color-input');
export const useColorInputTheme = useComponentTheme('color-input', colorInputTheme);
