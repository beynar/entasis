import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';
import { cva, type InferComponentTheme } from '$lib/utils/cva/index.js';
import { selectedSoft } from '$lib/components/Theme/theme.recipes.js';

const defaultButton = cva({
	base: 'group/toggle relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center overflow-hidden whitespace-nowrap rounded-md border border-transparent bg-clip-padding text-sm font-medium outline-none transition-colors duration-normal ease-standard focus-visible:ring-2 focus-visible:ring-focus/50 [&_svg:not([class*=size-])]:size-icon-md',
	variants: {
		checked: {
			true: '',
			false: null
		},
		disabled: {
			true: 'opacity-50 cursor-not-allowed',
			false: null
		},
		// Disabled but still focusable (`focusableWhenDisabled`): it renders `aria-disabled`, so it
		// keeps its pointer events for the click guard and for hover tooltips.
		focusable: {
			true: null,
			false: null
		},
		color: {
			primary: '',
			secondary: '',
			neutral: '',
			danger: '',
			success: '',
			warning: '',
			info: ''
		},
		variant: {
			outline: 'state-layer bg-color/0 border border-color text-color-readable',
			ghost: 'state-layer border-transparent bg-transparent text-color-readable'
		},
		squared: {
			true: 'aspect-square !px-0',
			false: null
		},
		size: {
			small: 'h-control-sm min-size-hit-sm px-md gap-sm text-xs',
			normal: 'h-control-md min-size-hit-md px-lg gap-md text-sm',
			large: 'h-control-lg min-size-hit-lg px-xl gap-md text-sm'
		}
	},
	defaultVariants: {
		checked: false,
		size: 'normal',
		variant: 'ghost',
		color: 'neutral',
		focusable: false
	},
	compoundVariants: [
		// A natively disabled button takes no pointer events; a focusable one keeps them.
		{ disabled: true, focusable: false, class: 'pointer-events-none' },
		// Mirrors button.theme.ts: the neutral outline is toolbar chrome next to inputs and selects,
		// which all draw a `neutral-muted` hairline; a full-strength neutral border made it the odd
		// one out.
		{ color: 'neutral', variant: 'outline', class: 'border-neutral-muted' },
		{
			variant: 'ghost',
			checked: true,
			class: selectedSoft
		},
		{
			variant: 'outline',
			checked: true,
			class: `${selectedSoft} border-color`
		},
		// A pressed neutral outline keeps its hairline: the soft fill shows the selection, and a
		// full-strength neutral border boxed the pressed segment off from the rest of a joined group.
		{ color: 'neutral', variant: 'outline', checked: true, class: 'border-neutral-muted' }
	]
});

const defaultToggleButtonPrefix = cva({
	base: 'inline-flex shrink-0 items-center justify-center overflow-hidden leading-none [&_svg:not([class*=size-])]:!size-full',
	variants: {
		size: {
			normal: 'size-icon-md',
			large: 'size-icon-lg',
			small: 'size-icon-sm'
		},
		checked: {
			true: '',
			false: ''
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

const defaultToggleButtonSuffix = cva({
	base: 'inline-flex shrink-0 items-center justify-center overflow-hidden leading-none [&_svg:not([class*=size-])]:!size-full',
	variants: {
		size: {
			normal: 'size-icon-md',
			large: 'size-icon-lg',
			small: 'size-icon-sm'
		},
		checked: {
			true: '',
			false: ''
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

export const toggleButtonTheme = {
	root: defaultButton,
	prefix: defaultToggleButtonPrefix,
	suffix: defaultToggleButtonSuffix
};

export type ToggleButtonTheme = typeof toggleButtonTheme;
export type ToggleButtonThemeProps = InferComponentTheme<ToggleButtonTheme>;
export const setToggleButtonTheme = setComponentTheme<ToggleButtonTheme>('toggle-button');
export const useToggleButtonTheme = useComponentTheme<ToggleButtonTheme>(
	'toggle-button',
	toggleButtonTheme
);
