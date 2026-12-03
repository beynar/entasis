import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';
import { type InferComponentTheme, cva } from '$lib/utils/cva/index.js';

const defaultTextArea = cva({
	base: 'outline-none flex-1 w-full min-w-0 bg-transparent text-sm resize-none placeholder:text-[color:var(--field-placeholder,color-mix(in_oklab,var(--color-neutral)_70%,transparent))] autofill:text-neutral appearance-none leading-normal',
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

const defaultTextAreaContainer = cva({
	base: 'flex w-full items-start border border-[color:var(--field-border,var(--color-neutral-muted))] bg-[color:var(--field-fill,var(--color-surface-raised))] px-lg py-md text-neutral transition-[color,background-color,border-color,box-shadow] rounded-md outline-none focus-within:ring-2 focus-within:ring-focus/50',
	variants: {
		size: {
			small: 'min-h-16 py-sm text-xs',
			normal: 'min-h-24 py-sm text-sm',
			large: 'min-h-32 py-md text-sm'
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

export const textAreaTheme = {
	input: defaultTextArea,
	inputContainer: defaultTextAreaContainer
};

export type TextAreaTheme = typeof textAreaTheme;
export type TextAreaThemeProps = InferComponentTheme<TextAreaTheme>;
export const setTextAreaTheme = setComponentTheme<TextAreaTheme>('text-area');
export const useTextAreaTheme = useComponentTheme('text-area', textAreaTheme);
