import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';
import { type InferComponentTheme, cva } from '$lib/utils/cva/index.js';

const defaultSwitchToggle = cva({
	base: 'relative inline-flex shrink-0 cursor-pointer items-center rounded-[var(--switch-radius,9999px)] border p-micro transition-colors duration-normal ease-standard outline-none focus-visible:ring-2 focus-visible:ring-focus/50 disabled:cursor-not-allowed disabled:opacity-50',
	variants: {
		checked: {
			// `--switch-fill` lets a theme paint the checked track apart from the selection role (an
			// accent switch next to a neutral sidebar selection); unset, it is the selected fill.
			true: 'bg-[color:var(--switch-fill,var(--color-selected,var(--color)))] border-[color:var(--switch-fill,var(--color-selected,var(--color)))]',
			// The off track's edge is what tells an off switch from the surface (WCAG 1.4.11, 3:1).
			// The `neutral-muted` hairline gave 1.1:1 and vanished on raised surfaces, soft cards and
			// in dark mode; this is the Checkbox box's edge, the ink at 60%, so the two read as one.
			false:
				'bg-[color:var(--switch-off-fill,var(--color-neutral-muted))] border-[color:var(--switch-off-border,color-mix(in_oklab,var(--color-neutral)_60%,transparent))]'
		},
		size: {
			small: 'h-5 w-9',
			normal: 'h-[var(--switch-height,1.5rem)] w-[var(--switch-width,2.75rem)]',
			large: 'h-7 w-12'
		},
		disabled: {
			true: 'cursor-not-allowed opacity-50',
			false: ''
		},
		// Focusable and announced, but not changeable: no pointer cursor promising a toggle.
		readOnly: {
			true: 'cursor-default',
			false: ''
		}
	},
	defaultVariants: {
		size: 'normal',
		checked: false,
		disabled: false
	}
});

// The thumb stretches along its path halfway across and lands round again: what moves stretches a
// little. See `stretchThumb` in Switch.svelte.
const defaultSwitchThumb = cva({
	base: 'pointer-events-none block rounded-[var(--switch-thumb-radius,9999px)] bg-[color:var(--switch-thumb,var(--color-selected-contrast,var(--color-contrast)))] lift-1 ring-0 transition-transform duration-normal ease-standard',
	variants: {
		checked: {
			true: '',
			false:
				'translate-x-0 bg-[color:var(--switch-off-thumb,var(--switch-thumb,var(--color-surface-floating)))] dark:bg-[color:var(--switch-off-thumb,var(--switch-thumb,color-mix(in_oklab,var(--color-neutral)_85%,var(--color-surface))))]'
		},
		size: {
			small: 'size-4',
			normal: 'size-[calc(var(--switch-height,1.5rem)-0.25rem)]',
			large: 'size-6'
		}
	},
	compoundVariants: [
		{
			size: 'small',
			checked: true,
			class: 'translate-x-4 rtl:-translate-x-4'
		},
		{
			size: 'normal',
			checked: true,
			class:
				'translate-x-[calc(var(--switch-width,2.75rem)-var(--switch-height,1.5rem))] rtl:-translate-x-[calc(var(--switch-width,2.75rem)-var(--switch-height,1.5rem))]'
		},
		{
			size: 'large',
			checked: true,
			class: 'translate-x-5 rtl:-translate-x-5'
		}
	],
	defaultVariants: {
		size: 'normal',
		checked: false
	}
});

const defaultSwitchContainer = cva({
	base: 'flex items-center justify-start select-none px-0',
	variants: {
		size: {
			small: 'gap-md',
			normal: 'gap-[var(--switch-label-gap,var(--space-xl))]',
			large: 'gap-xl'
		},
		// The toggle carries the disabled dimming; the row stays opaque so it applies once.
		disabled: {
			true: '',
			false: ''
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

export const switchTheme = {
	toggle: defaultSwitchToggle,
	thumb: defaultSwitchThumb,
	inputContainer: defaultSwitchContainer
};

export type SwitchTheme = typeof switchTheme;
export type SwitchThemeProps = InferComponentTheme<SwitchTheme>;
export const setSwitchTheme = setComponentTheme<SwitchTheme>('switch');
export const useSwitchTheme = useComponentTheme('switch', switchTheme);
