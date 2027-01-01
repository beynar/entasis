import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';
import { type InferComponentTheme, cva } from '$lib/utils/cva/index.js';
import { textInputTheme } from '../TextInput/textInput.theme.js';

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
	input: textInputTheme.input,
	inputContainer: textInputTheme.inputContainer,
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
