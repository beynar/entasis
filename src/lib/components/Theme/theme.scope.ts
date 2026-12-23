import { getContext, setContext } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import type { Density } from '$lib/types/theme.js';

/** What a `<ThemeScope>` gives the components inside it. */
export interface ThemeScopeValues {
	/** The scope's density, or that of the scope around it. */
	readonly density?: Density;
	/** The CSS variables of the scope, and of the scopes around it. */
	readonly variables: Record<string, string>;
}

const CONTEXT = 'entasisThemeScope';

export const setThemeScope = (scope: ThemeScopeValues) => setContext(CONTEXT, scope);

/** The nearest `<ThemeScope>`, by component tree: a panel moved to the body keeps its own. */
export const getThemeScope = () => getContext<ThemeScopeValues | undefined>(CONTEXT);

/**
 * Gives a panel that leaves the page (a popover, a dialog) the CSS variables of its scope, which
 * it stops inheriting once it sits in the body.
 */
export const themeScopeVariables =
	(scope: ThemeScopeValues | undefined): Attachment<HTMLElement> =>
	(node) => {
		if (!scope) return;
		const { variables } = scope;
		for (const name in variables) node.style.setProperty(name, variables[name]);
		return () => {
			for (const name in variables) node.style.removeProperty(name);
		};
	};
