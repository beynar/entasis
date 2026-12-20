import {
	cva,
	setComponentTheme,
	useComponentTheme,
	type InferComponentTheme
} from '$lib/utils/cva/index.js';
import { focusRing, selectedSoft } from '../../Theme/theme.recipes.js';

const root = cva({
	base: [
		'relative isolate w-full min-w-0 overflow-clip rounded-md outline-none select-none tabular-nums',
		focusRing
	],
	variants: {
		size: {
			small: '[--wheel-row-height:var(--control-height-sm,28px)] text-xs',
			normal: '[--wheel-row-height:var(--control-height-md,32px)] text-sm',
			large: '[--wheel-row-height:var(--control-height-lg,36px)] text-base'
		},
		disabled: { true: 'cursor-not-allowed opacity-50' },
		interactive: { true: 'cursor-grab touch-pan-x touch-pinch-zoom active:cursor-grabbing' }
	}
});

const indicator = cva({
	base: 'pointer-events-none absolute inset-x-0 top-1/2 h-[var(--wheel-row-height)] -translate-y-1/2 rounded-md',
	variants: {
		variant: {
			soft: selectedSoft,
			outline: 'ring-1 ring-inset ring-color-muted'
		}
	}
});

const item = cva({
	base: 'absolute inset-x-0 top-1/2 h-[var(--wheel-row-height)] truncate px-md text-center leading-[var(--wheel-row-height)]',
	variants: {
		variant: { soft: '', outline: '' },
		selected: { true: 'font-semibold', false: 'text-neutral' }
	},
	compoundVariants: [
		{ selected: true, variant: 'soft', class: 'text-selected-muted-readable' },
		{ selected: true, variant: 'outline', class: 'text-color-readable' }
	]
});

export const wheelPickerTheme = { root, indicator, item };
export type WheelPickerTheme = typeof wheelPickerTheme;
export type WheelPickerThemeProps = InferComponentTheme<WheelPickerTheme>;
export const setWheelPickerTheme = setComponentTheme<WheelPickerTheme>('wheel-picker');
export const useWheelPickerTheme = useComponentTheme('wheel-picker', wheelPickerTheme);
