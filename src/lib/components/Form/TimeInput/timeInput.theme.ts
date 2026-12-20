import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';
import { type InferComponentTheme, cva } from '$lib/utils/cva/index.js';

const defaultInput = cva({
	base: 'outline-none flex-1 w-full min-w-0 h-full bg-transparent resize-none placeholder:text-[color:var(--field-placeholder,color-mix(in_oklab,var(--color-neutral)_70%,transparent))] autofill:text-neutral appearance-none text-sm leading-normal',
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

const defaultPopover = cva({
	base: 'max-w-[calc(100vw-2rem)] p-md',
	variants: {
		columns: {
			1: 'w-28',
			2: 'w-48',
			3: 'w-60',
			4: 'w-72',
			5: 'w-80'
		}
	},
	defaultVariants: { columns: 2 }
});

const defaultPicker = cva({
	base: 'grid w-full grid-flow-col auto-cols-fr'
});

const defaultPickerColumn = cva({
	base: 'min-w-0'
});

const defaultPickerLabel = cva({
	base: 'truncate text-center text-neutral/70 px-xs pb-sm font-medium',
	variants: {
		size: {
			small: 'text-xs [font-size:var(--control-text-sm,var(--text-xs))]',
			normal: 'text-xs',
			large: 'text-sm'
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

const defaultPickerScrollArea = cva({
	base: 'focus-visible:ring-inset'
});

const defaultPickerOption = cva({
	base: 'px-xs',
	variants: {
		size: { small: '', normal: '', large: '' },
		selected: { true: '', false: '' }
	}
});

const defaultPickerIndicator = cva({
	base: 'rounded-none',
	variants: {
		start: { true: 'rounded-s-md' },
		end: { true: 'rounded-e-md' }
	}
});

const defaultPickerSeparator = cva({
	base: 'pointer-events-none absolute start-0 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 text-base font-semibold text-selected-muted-readable rtl:translate-x-1/2'
});

export const timeInputTheme = {
	input: defaultInput,
	inputContainer: defaultInputContainer,
	popover: defaultPopover,
	picker: defaultPicker,
	pickerColumn: defaultPickerColumn,
	pickerLabel: defaultPickerLabel,
	pickerScrollArea: defaultPickerScrollArea,
	pickerOption: defaultPickerOption,
	pickerIndicator: defaultPickerIndicator,
	pickerSeparator: defaultPickerSeparator
};

export type TimeInputTheme = typeof timeInputTheme;
export type TimeInputThemeProps = InferComponentTheme<TimeInputTheme>;
export const setTimeInputTheme = setComponentTheme<TimeInputTheme>('time-input');
export const useTimeInputTheme = useComponentTheme('time-input', timeInputTheme);
