import { composedContains, isFocusable } from './focus.js';

export const FOCUS_HISTORY_SIZE = 20;

interface History {
	entries: WeakRef<HTMLElement>[];
	installs: number;
	stop: () => void;
}

const histories = new WeakMap<Document, History>();

export function recordFocus(element: HTMLElement, doc: Document = element.ownerDocument) {
	const h = histories.get(doc);
	if (!h || element === doc.body || element === doc.documentElement) return;
	if (h.entries.at(-1)?.deref() === element) return;
	const kept = h.entries.filter((e) => {
		const v = e.deref();
		return v !== undefined && v !== element;
	});
	kept.push(new WeakRef(element));
	h.entries = kept.slice(-FOCUS_HISTORY_SIZE);
}

export function installFocusHistory(
	doc: Document | undefined = typeof document === 'undefined' ? undefined : document
): () => void {
	if (!doc) return () => {};
	let h = histories.get(doc);
	if (!h) {
		const onFocusIn = (e: FocusEvent) => {
			const t = e.composedPath()[0] ?? e.target;
			if (t instanceof HTMLElement) recordFocus(t, doc);
		};
		doc.addEventListener('focusin', onFocusIn, true);
		h = {
			entries: [],
			installs: 0,
			stop: () => doc.removeEventListener('focusin', onFocusIn, true)
		};
		histories.set(doc, h);
		if (doc.activeElement instanceof HTMLElement) recordFocus(doc.activeElement, doc);
	}
	h.installs++;
	const owned = h;
	let released = false;
	return () => {
		if (released) return;
		released = true;
		if (--owned.installs > 0) return;
		owned.stop();
		histories.delete(doc);
	};
}

export function getFocusHistory(doc: Document = document): HTMLElement[] {
	const live: HTMLElement[] = [];
	for (const entry of histories.get(doc)?.entries ?? []) {
		const el = entry.deref();
		if (el?.isConnected) live.push(el);
	}
	return live.reverse();
}

export function findFocusFallback(
	doc: Document,
	{ exclude, accept }: { exclude?: Node | null; accept?: (el: HTMLElement) => boolean } = {}
): HTMLElement | null {
	for (const el of getFocusHistory(doc)) {
		if (exclude && composedContains(exclude, el)) continue;
		if (el.closest('[inert]') || !isFocusable(el) || (accept && !accept(el))) continue;
		return el;
	}
	return null;
}

export function clearFocusHistory(doc: Document = document) {
	const h = histories.get(doc);
	if (h) h.entries = [];
}
