import { BROWSER as browser } from 'esm-env';
import { MediaQuery } from 'svelte/reactivity';
import type { ThemeState } from '$lib/components/Theme/theme.state.svelte.js';

export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
export { REDUCED_MOTION_ATTRIBUTE } from '$lib/tailwind/scales.js';

let activeTheme: ThemeState | null = null;
let fallbackQuery: MediaQuery | null = null;

export function registerActiveTheme(theme: ThemeState) {
	if (!browser) return () => {};
	const prev = activeTheme;
	activeTheme = theme;
	return () => {
		if (activeTheme === theme) activeTheme = prev;
	};
}

export function prefersReducedMotion(): boolean {
	if (activeTheme) return activeTheme.preferReducesMotion;
	if (!browser) return false;
	return (fallbackQuery ??= new MediaQuery(REDUCED_MOTION_QUERY)).current;
}
