import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';
import { type InferComponentTheme, cva } from '$lib/utils/cva/index.js';
import { textInputTheme } from '../TextInput/textInput.theme.js';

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
	input: textInputTheme.input,
	inputContainer: textInputTheme.inputContainer,
	strength: defaultStrength,
	strengthBar: defaultStrengthBar,
	strengthLabel: defaultStrengthLabel
};

export type PasswordInputTheme = typeof passwordInputTheme;
export type PasswordInputThemeProps = InferComponentTheme<PasswordInputTheme>;
export const setPasswordInputTheme = setComponentTheme<PasswordInputTheme>('password-input');
export const usePasswordInputTheme = useComponentTheme('password-input', passwordInputTheme);
