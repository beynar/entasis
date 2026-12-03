import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';
import { cva, type InferComponentTheme } from '$lib/utils/cva/index.js';

const defaultCheckboxesInput = cva({
	base: '',
	variants: {
		mode: {
			card: '',
			normal: '',
			control: 'inline-flex'
		}
	}
});

const defaultCheckboxesInputItem = cva({
	base: 'relative grid w-full cursor-pointer items-start gap-xs rounded-md ps-[var(--checkbox-label-start,var(--layout-space-xl))] text-start transition-[color,background-color,box-shadow,opacity] outline-none focus-visible:ring-2 focus-visible:ring-focus/50',
	variants: {
		mode: {
			card: 'raised bg-surface-raised py-md',
			normal: 'py-xs',
			control: '!inline-grid !min-h-0 !grid-cols-1 !place-items-center !gap-0 !p-0 !ps-0'
		},
		size: {
			small: 'min-h-row-sm',
			normal: 'min-h-row-md',
			large: 'min-h-row-lg'
		},
		checked: {
			true: '',
			false: ''
		},
		disabled: {
			true: 'cursor-not-allowed opacity-50',
			false: ''
		},
		// Focusable and announced, but not changeable: no pointer cursor promising a toggle.
		readOnly: {
			true: 'cursor-default',
			false: ''
		},
		// A lone Checkbox (a consent line under a field), not a row of an option list: its box sits
		// flush with the fields above and its label starts one gap after the box.
		standalone: {
			true: '',
			false: ''
		}
	},
	defaultVariants: {
		size: 'normal',
		standalone: false
	},
	compoundVariants: [
		{
			mode: 'normal',
			standalone: true,
			size: 'small',
			class: 'ps-[var(--checkbox-label-start,calc(1rem+var(--space-md)))]'
		},
		{
			mode: 'normal',
			standalone: true,
			size: 'normal',
			class: 'ps-[var(--checkbox-label-start,calc(var(--checkbox-size,1.25rem)+var(--space-md)))]'
		},
		{
			mode: 'normal',
			standalone: true,
			size: 'large',
			class: 'ps-[var(--checkbox-label-start,calc(1.5rem+var(--space-md)))]'
		},
		{
			mode: 'card',
			checked: true,
			class: 'ring-2 ring-selected bg-selected-muted text-selected-muted-readable'
		},
		{
			mode: 'control',
			size: 'small',
			class: '!size-4 !w-4'
		},
		{
			mode: 'control',
			size: 'normal',
			class: '!size-[var(--checkbox-size,1.25rem)] !w-[var(--checkbox-size,1.25rem)]'
		},
		{
			mode: 'control',
			size: 'large',
			class: '!size-6 !w-6'
		}
	]
});

const defaultCheckboxesInputItemLabel = cva({
	base: 'flex items-center gap-xl flex-wrap',
	variants: {
		size: {
			small: 'text-xs',
			normal: 'text-sm [font-size:var(--checkbox-label-size,var(--text-sm))]',
			large: 'text-base'
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

// A themed box size (`--checkbox-size`) stays centred on the first text line; unset, these are
// the plain top-1 / top-2 offsets.
const boxTopOffsets = [
	{
		mode: 'normal' as const,
		size: 'normal' as const,
		class: 'top-[calc(0.25rem+(1.25rem-var(--checkbox-size,1.25rem))/2)]'
	},
	{
		mode: 'card' as const,
		size: 'normal' as const,
		class: 'top-[calc(0.5rem+(1.25rem-var(--checkbox-size,1.25rem))/2)]'
	}
];

// A lone Checkbox's box starts at the row edge, in line with the field above it.
const standaloneBox = {
	mode: 'normal',
	standalone: true,
	class: 'start-[var(--checkbox-inset,0px)]'
} as const;

// The unchecked box is the control's only visible boundary, so WCAG 1.4.11 asks 3:1 of it.
// `neutral-muted`, the hairline, gave 1.1:1. The ink at 60% composites over the box fill and
// clears 3:1 on surface, surface-raised and a soft card, light and dark; Switch draws its off
// track with the same edge.
const defaultCheckboxesInputItemTrack = cva({
	base: 'origin-center content-[""] bg-[color:var(--field-fill,var(--color-surface-raised))] border border-[color:var(--checkbox-border,color-mix(in_oklab,var(--color-neutral)_60%,transparent))] rounded-[var(--checkbox-radius,var(--radius-sm))] absolute start-[var(--checkbox-inset,0.5rem)]',
	variants: {
		checked: {
			true: '',
			false: ''
		},
		size: {
			small: 'size-4',
			normal: 'size-[var(--checkbox-size,1.25rem)]',
			large: 'size-6'
		},
		mode: {
			card: 'top-2',
			normal: 'top-1',
			control: '!static col-start-1 row-start-1'
		},
		// The item carries the disabled dimming; nested layers stay opaque so it applies once.
		disabled: {
			true: '',
			false: ''
		},
		standalone: {
			true: '',
			false: ''
		}
	},
	compoundVariants: [...boxTopOffsets, standaloneBox]
});

const defaultCheckboxesInputItemThumb = cva({
	// The check/minus icons paint with `currentColor`, so the thumb's text colour is the
	// mark colour: `selected-contrast` against the `bg-selected` fill it gets when checked.
	base: 'origin-center radio rounded-[var(--checkbox-radius,var(--radius-sm))] flex items-center justify-center transition-[background-color,opacity,scale] content-[""] absolute start-[var(--checkbox-inset,0.5rem)] scale-[85%] opacity-0 p-[var(--checkbox-mark-inset,var(--space-xs))] text-selected-contrast',
	variants: {
		checked: {
			true: 'bg-selected scale-[100%] opacity-100',
			false: ''
		},
		size: {
			small: 'size-4',
			normal: 'size-[var(--checkbox-size,1.25rem)]',
			large: 'size-6'
		},
		mode: {
			card: 'top-2',
			normal: 'top-1',
			control: '!static col-start-1 row-start-1'
		},
		disabled: {
			true: '',
			false: ''
		},
		standalone: {
			true: '',
			false: ''
		}
	},
	compoundVariants: [...boxTopOffsets, standaloneBox]
});

const defaultCheckboxesInputItemIcon = cva({
	base: ''
});

const defaultCheckboxesInputItemDescription = cva({
	base: 'text-xs text-neutral/70',
	variants: {
		mode: {
			card: '',
			normal: '',
			control: ''
		},
		checked: {
			true: '',
			false: ''
		}
	},
	compoundVariants: [
		{
			mode: 'card',
			checked: true,
			class: 'text-color-muted-readable'
		}
	]
});

const defaultCheckboxesInputContainer = cva({
	base: 'grid gap-lg grid-cols-1 items-start',
	variants: {
		mode: {
			card: '',
			normal: '',
			control: '!inline-flex !w-auto !flex-none'
		},
		disabled: {
			true: '',
			false: ''
		}
	}
});

export const checkboxesInputTheme = {
	root: defaultCheckboxesInput,
	checkboxesInputItem: defaultCheckboxesInputItem,
	checkboxesInputItemLabel: defaultCheckboxesInputItemLabel,
	checkboxesInputItemTrack: defaultCheckboxesInputItemTrack,
	checkboxesInputItemThumb: defaultCheckboxesInputItemThumb,
	checkboxesInputItemIcon: defaultCheckboxesInputItemIcon,
	checkboxesInputItemDescription: defaultCheckboxesInputItemDescription,
	checkboxesInputContainer: defaultCheckboxesInputContainer
};

export type CheckboxesInputTheme = typeof checkboxesInputTheme;
export type CheckboxesInputThemeProps = InferComponentTheme<CheckboxesInputTheme>;
export const setCheckboxesInputTheme = setComponentTheme<CheckboxesInputTheme>('checkboxes-input');
export const useCheckboxesInputTheme = useComponentTheme<CheckboxesInputTheme>(
	'checkboxes-input',
	checkboxesInputTheme
);
