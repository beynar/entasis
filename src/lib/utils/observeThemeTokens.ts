/**
 * Calls back when the theme's tokens may have changed: on the page, and on `node` and its ancestors
 * when there is one, since a part of the page may have a palette of its own.
 */
export function observeThemeTokens(callback: () => void, node?: Element | null): () => void {
	if (typeof document === 'undefined') return () => {};
	let frame = 0;
	const observer = new MutationObserver(() => {
		cancelAnimationFrame(frame);
		frame = requestAnimationFrame(callback);
	});
	const scopes = new Set<Element>([document.documentElement]);
	for (let scope = node; scope; scope = scope.parentElement) scopes.add(scope);
	for (const scope of scopes)
		observer.observe(scope, {
			attributes: true,
			attributeFilter: ['class', 'style', 'data-theme']
		});
	observer.observe(document.head, { childList: true, subtree: true, characterData: true });
	return () => {
		cancelAnimationFrame(frame);
		observer.disconnect();
	};
}
