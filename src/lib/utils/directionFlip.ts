// One observer per page for `dir` changes, whoever asks and however deep they sit.
const watchers = new WeakMap<
	Document,
	{ listeners: Set<() => void>; observer: MutationObserver }
>();

/** Calls back when a `dir` attribute changes anywhere on the page. Returns how to stop. */
export const onDirectionFlip = (document: Document, listener: () => void) => {
	if (typeof MutationObserver !== 'function') return () => {};
	let watcher = watchers.get(document);
	if (!watcher) {
		const listeners = new Set<() => void>();
		const observer = new MutationObserver(() => listeners.forEach((call) => call()));
		observer.observe(document, { attributes: true, attributeFilter: ['dir'], subtree: true });
		watcher = { listeners, observer };
		watchers.set(document, watcher);
	}
	const { listeners, observer } = watcher;
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
		if (listeners.size > 0) return;
		observer.disconnect();
		watchers.delete(document);
	};
};
