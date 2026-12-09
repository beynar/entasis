export function observeThemeTokens(callback: () => void): () => void {
	if (typeof document === 'undefined') return () => {};
	let frame = 0;
	const observer = new MutationObserver(() => {
		cancelAnimationFrame(frame);
		frame = requestAnimationFrame(callback);
	});
	observer.observe(document.documentElement, {
		attributes: true,
		attributeFilter: ['class', 'style', 'data-theme']
	});
	observer.observe(document.head, { childList: true, subtree: true, characterData: true });
	return () => {
		cancelAnimationFrame(frame);
		observer.disconnect();
	};
}
