import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';
import { type InferComponentTheme, cva } from '$lib/utils/cva/index.js';
import { textInputTheme } from '../TextInput/textInput.theme.js';

// The ISO week number shown after the text when `granularity` is 'week'.
const defaultPeriod = cva({
	base: 'shrink-0 ps-sm pe-xs font-medium text-neutral/70 tabular-nums',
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

const defaultPopover = cva({
	base: 'w-[18rem] max-w-[calc(100vw-2rem)] p-0'
});

export const dateInputTheme = {
	input: textInputTheme.input,
	inputContainer: textInputTheme.inputContainer,
	period: defaultPeriod,
	popover: defaultPopover
};

export type DateInputTheme = typeof dateInputTheme;
export type DateInputThemeProps = InferComponentTheme<DateInputTheme>;
export const setDateInputTheme = setComponentTheme<DateInputTheme>('date-input');
export const useDateInputTheme = useComponentTheme('date-input', dateInputTheme);
