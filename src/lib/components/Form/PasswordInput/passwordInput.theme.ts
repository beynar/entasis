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

const defaultStrength = cva({ base: 'flex w-full items-center gap-xs' });

const defaultStrengthBar = cva({
	base: 'h-1 min-w-0 flex-1 rounded-full transition-colors',
	variants: {
		level: {
			none: 'bg-neutral-muted',
			weak: 'bg-danger',
			fair: 'bg-warning',
			good: 'bg-success',
			strong: 'bg-success'
		}
	},
	defaultVariants: { level: 'none' }
});

// One cell for the word shown and the others, which only hold their width.
const defaultStrengthLabel = cva({
	base: 'grid ps-xs text-end text-xs leading-none text-neutral/70 *:col-start-1 *:row-start-1'
});

export const passwordInputTheme = {
	input: defaultInput,
	inputContainer: defaultInputContainer,
	strength: defaultStrength,
	strengthBar: defaultStrengthBar,
	strengthLabel: defaultStrengthLabel
};

export type PasswordInputTheme = typeof passwordInputTheme;
export type PasswordInputThemeProps = InferComponentTheme<PasswordInputTheme>;
export const setPasswordInputTheme = setComponentTheme<PasswordInputTheme>('password-input');
export const usePasswordInputTheme = useComponentTheme('password-input', passwordInputTheme);
