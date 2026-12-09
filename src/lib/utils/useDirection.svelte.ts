import { getI18nDirection } from '$lib/i18n/context.svelte.js';

export type Direction = 'ltr' | 'rtl';

export function useDirection(
	getNode?: () => HTMLElement | null | undefined,
	override?: () => Direction | undefined
): () => Direction {
	const fromContext = getI18nDirection();
	return () => {
		const explicit = override?.();
		if (explicit) return explicit;
		const contextual = fromContext?.();
		const node = getNode?.();
		if (node?.isConnected && typeof getComputedStyle === 'function') {
			return getComputedStyle(node).direction === 'rtl' ? 'rtl' : 'ltr';
		}
		if (contextual) return contextual;
		return typeof document !== 'undefined' && document.dir === 'rtl' ? 'rtl' : 'ltr';
	};
}
