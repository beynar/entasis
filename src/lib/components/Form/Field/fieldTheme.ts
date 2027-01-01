import type { FieldThemeProps } from './field.theme.js';

/** The theme a field gives to `Field`: its own container, with what the app adds to it. */
export const fieldTheme = <Theme extends FieldThemeProps, Options extends object>(
	theme: Theme | undefined,
	container: (options: Options & { class?: string }) => string,
	options: Options
) => ({
	...theme,
	inputContainer: {
		...theme?.inputContainer,
		base: container({ ...options, class: theme?.inputContainer?.base })
	}
});
