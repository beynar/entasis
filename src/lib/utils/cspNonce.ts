import { BROWSER } from 'esm-env';

type NonceSource = () => string | undefined;
const sources: NonceSource[] = [];

export function registerCspNonce(source: NonceSource) {
	if (!BROWSER) return () => {};
	sources.push(source);
	return () => {
		const i = sources.lastIndexOf(source);
		if (i >= 0) sources.splice(i, 1);
	};
}

export function getCspNonce(): string | undefined {
	for (let i = sources.length - 1; i >= 0; i--) {
		const n = sources[i]();
		if (n) return n;
	}
	return undefined;
}

export function applyCspNonce<E extends Element>(element: E, nonce = getCspNonce()): E {
	if (nonce) element.setAttribute('nonce', nonce);
	return element;
}

export const nonceAttribute = (nonce: string | undefined) =>
	nonce
		? ` nonce="${nonce.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}"`
		: '';
