import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';
import { type InferComponentTheme, cva } from '$lib/utils/cva/index.js';
import { textInputTheme } from '../TextInput/textInput.theme.js';

const defaultInput = cva({
	base: 'outline-none flex-1 w-full min-w-0 h-full bg-transparent resize-none autofill:text-neutral appearance-none text-sm leading-normal',
	variants: {
		size: {
			small: 'text-xs placeholder:text-xs',
			normal: 'text-sm placeholder:text-sm',
			large: 'text-sm placeholder:text-sm'
		},
		hasValue: {
			true: 'placeholder:text-neutral',
			false:
				'placeholder:text-[color:var(--field-placeholder,color-mix(in_oklab,var(--color-neutral)_70%,transparent))]'
		},
		disabled: {
			true: 'cursor-not-allowed opacity-50',
			false: ''
		}
	},
	defaultVariants: {
		size: 'normal',
		disabled: false
	}
});

const defaultGroup = cva({
	base: 'flex scroll-my-1 flex-col',
	variants: {
		size: {
			small: '',
			normal: '',
			large: ''
		}
	}
});

const defaultGroupLabel = cva({
	base: 'text-neutral/70',
	variants: {
		size: {
			small: 'px-sm py-xs text-xs',
			normal: 'px-sm py-xs text-xs',
			large: 'px-sm py-xs text-xs'
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

const defaultSeparator = cva({
	base: 'bg-neutral-muted my-xs h-px',
	variants: {
		size: {
			small: '',
			normal: '',
			large: ''
		}
	}
});

const defaultMessage = cva({
	base: 'text-neutral/70 p-md text-sm',
	variants: {
		size: {
			small: 'text-xs p-sm',
			normal: 'text-sm p-sm',
			large: 'text-sm p-md'
		}
	}
});

const defaultError = cva({
	base: 'text-danger-readable p-md text-sm',
	variants: {
		size: {
			small: 'text-xs p-sm',
			normal: 'text-sm p-sm',
			large: 'text-sm p-md'
		}
	}
});

export const comboboxTheme = {
	sheetHeader: cva({ base: 'gap-sm px-sm py-sm flex items-center' }),
	sheetSearch: cva({
		base: 'h-control-lg bg-neutral-muted px-md focus-visible:ring-focus/50 min-w-0 flex-1 rounded-md text-base outline-none focus-visible:ring-2'
	}),
	sheetSelection: cva({ base: 'gap-xs flex max-h-[20dvh] flex-wrap overflow-auto' }),
	sheetOptions: cva({ base: 'gap-xs flex max-h-[45dvh] flex-col' }),
	input: defaultInput,
	inputContainer: textInputTheme.inputContainer,
	loading: defaultMessage,
	error: defaultError,
	noOptions: defaultMessage,
	group: defaultGroup,
	groupLabel: defaultGroupLabel,
	separator: defaultSeparator
};

export type ComboboxTheme = typeof comboboxTheme;
export type ComboboxThemeProps = InferComponentTheme<ComboboxTheme>;
export const setComboboxTheme = setComponentTheme<ComboboxTheme>('combobox');
export const useComboboxTheme = useComponentTheme('combobox', comboboxTheme);
