import { on } from 'svelte/events';
import { tick, untrack } from 'svelte';
import {
	composedContains,
	getDeepActiveElement,
	focusableSelector,
	getTabbableElements,
	isFocusable,
	isTabbable,
	isTextField,
	isWebKit,
	resolveInitialFocus
} from './focus.js';
import { findFocusFallback, installFocusHistory } from './focusHistory.js';
import type { OpenChangeDetails } from './openChange.js';
import { resolvePortalContainer } from '../attachments/portal.js';

export type FocusOnClose =
	| boolean
	| HTMLElement
	| null
	| ((details: OpenChangeDetails | null) => HTMLElement | boolean | null | void);

export interface FocusScopeOptions {
	isActive: () => boolean;
	trap?: () => boolean;
	initialFocus?: () => HTMLElement | 'first' | 'container' | false;
	restoreFocus?: () => boolean;
	returnTo?: () => HTMLElement | null;
	inertSiblings?: () => boolean;
	focusOnClose?: () => FocusOnClose | undefined;
	closeDetails?: () => OpenChangeDetails | null;
}

export function resolveFocusOnClose(
	choice: FocusOnClose | undefined,
	details: OpenChangeDetails | null
): false | 'default' | HTMLElement {
	const value = typeof choice === 'function' ? choice(details) : choice;
	return value === false ? false : value instanceof HTMLElement ? value : 'default';
}

const inertCounts = new WeakMap<Element, number>();
const makeInert = (el: Element) => {
	const n = inertCounts.get(el) ?? 0;
	if (n === 0) el.setAttribute('inert', '');
	inertCounts.set(el, n + 1);
};
const releaseInert = (el: Element) => {
	const n = inertCounts.get(el) ?? 0;
	if (n <= 1) {
		inertCounts.delete(el);
		el.removeAttribute('inert');
	} else {
		inertCounts.set(el, n - 1);
	}
};

const isFocusInside = (node: HTMLElement) => {
	const doc = node.ownerDocument;
	const active = getDeepActiveElement(doc);
	return !active || active === doc.body || composedContains(node, active);
};

interface ScopeRecord {
	node: HTMLElement;
	isActive: () => boolean;
	traps: () => boolean;
	lastFocused: () => HTMLElement | null;
}

const scopes: ScopeRecord[] = [];

export function findTrappingScope(element: Node): HTMLElement | null {
	for (let i = scopes.length - 1; i >= 0; i--) {
		const s = scopes[i];
		if (s.node.isConnected && s.isActive() && s.traps() && composedContains(s.node, element)) {
			return s.node;
		}
	}
	return null;
}

let restoringFocus = 0;
export const isRestoringFocus = () => restoringFocus > 0;

const usable = (el: HTMLElement | null): el is HTMLElement =>
	!!el && el.isConnected && !el.closest('[inert]') && isFocusable(el);

interface PlaceLevel {
	parent: Element | ShadowRoot;
	previous: Node | null;
	next: Node | null;
}

const recordPlace = (element: HTMLElement): PlaceLevel[] => {
	const doc = element.ownerDocument;
	const stop = resolvePortalContainer(element);
	const levels: PlaceLevel[] = [];
	let branch: Node = element;
	for (;;) {
		const parent = branch.parentNode;
		if (!parent || parent === stop || parent === doc.body || parent === doc.documentElement) break;
		if (!(parent instanceof Element) && !(parent instanceof ShadowRoot)) break;
		levels.push({ parent, previous: branch.previousSibling, next: branch.nextSibling });
		branch = parent instanceof ShadowRoot ? parent.host : parent;
	}
	return levels;
};

const nearestSurvivor = (
	place: PlaceLevel[],
	accept: (el: HTMLElement) => boolean
): HTMLElement | null => {
	const ok = (el: HTMLElement) => isTabbable(el) && accept(el);
	const matchesSide = (ref: Node, el: HTMLElement, bit: number) =>
		ref === el || ref.contains(el) || !!(ref.compareDocumentPosition(el) & bit);
	for (const { parent, previous, next } of place) {
		if (!parent.isConnected) continue;
		const all = Array.from(parent.querySelectorAll<HTMLElement>(focusableSelector));
		if (!all.length) continue;
		const after = next?.parentNode === parent ? next : null;
		if (after) {
			const start = all.findIndex((el) => matchesSide(after, el, Node.DOCUMENT_POSITION_FOLLOWING));
			const found = start >= 0 ? all.slice(start).find(ok) : undefined;
			if (found) return found;
		}
		const before = previous?.parentNode === parent ? previous : null;
		if (before) {
			for (let i = all.length - 1; i >= 0; i--) {
				if (matchesSide(before, all[i], Node.DOCUMENT_POSITION_PRECEDING) && ok(all[i])) {
					return all[i];
				}
			}
		}
		const any = all.find(ok);
		if (any) return any;
	}
	return null;
};

export function useFocusScope(options: FocusScopeOptions) {
	let node: HTMLElement | null = null;
	let returnTarget: HTMLElement | null = null;
	let returnPlace: { element: HTMLElement; place: PlaceLevel[] } | null = null;
	let restored = false;
	let initialFocusDone = false;
	let opening = $state(0);
	// The panel's effects pause during an outro. Its owner still sees a new open,
	// unlike a covered scope that merely becomes the top layer again.
	const reopen = () => {
		if (!node) return;
		initialFocusDone = false;
		opening++;
	};
	let lastFocusedInside: HTMLElement | null = null;
	let releaseSiblings: () => void = () => {};

	const focusVisibleOnClose = () => {
		const d = options.closeDetails?.() ?? null;
		return d?.reason === 'escape-key' || d?.interaction === 'keyboard';
	};

	const focusElement = (el: HTMLElement, focusVisible = false) => {
		restoringFocus++;
		try {
			el.focus({ preventScroll: true, ...(focusVisible ? { focusVisible } : {}) } as FocusOptions);
		} finally {
			restoringFocus--;
		}
	};

	const fallbackTarget = (scope: HTMLElement): HTMLElement | null => {
		for (let i = scopes.length - 1; i >= 0; i--) {
			const other = scopes[i];
			if (other.node === scope || !other.node.isConnected || !other.isActive()) continue;
			const cand = other.lastFocused();
			if (usable(cand) && !composedContains(scope, cand)) return cand;
		}
		return findFocusFallback(scope.ownerDocument, { exclude: scope });
	};

	const restore = () => {
		if (restored) return;
		restored = true;
		releaseSiblings();
		const scope = node;
		if (!scope) return;
		const active = getDeepActiveElement(scope.ownerDocument);
		if (isWebKit() && active && composedContains(scope, active) && isTextField(active)) {
			active.blur();
		}
		const choice = resolveFocusOnClose(options.focusOnClose?.(), options.closeDetails?.() ?? null);
		if (choice === false || (choice === 'default' && !(options.restoreFocus?.() ?? true))) return;
		if (!isFocusInside(scope)) return;
		const target =
			choice !== 'default'
				? choice
				: [options.returnTo?.() ?? null, returnTarget].find(usable) ||
					(returnPlace && !returnPlace.element.isConnected
						? nearestSurvivor(returnPlace.place, (el) => usable(el) && !composedContains(scope, el))
						: null) ||
					fallbackTarget(scope);
		returnTarget = returnPlace = null;
		if (usable(target)) focusElement(target, focusVisibleOnClose());
	};

	const applyInitialFocus = (target: HTMLElement) => {
		const mode = options.initialFocus?.() ?? 'first';
		if (mode === false) return;
		const el =
			mode === 'first' ? resolveInitialFocus(target) : mode === 'container' ? target : mode;
		if (el === target && target.tabIndex < 0) target.tabIndex = -1;
		el.focus({ preventScroll: true });
	};

	const handleKeyDown = (event: KeyboardEvent) => {
		if (!node || event.key !== 'Tab' || event.defaultPrevented || event.ctrlKey || event.metaKey) {
			return;
		}
		if (!(options.trap?.() ?? options.isActive())) return;
		const active = getDeepActiveElement(node.ownerDocument);
		const inside = !!active && composedContains(node, active);
		if (
			active &&
			!inside &&
			scopes.some((s) => s.node !== node && s.isActive() && composedContains(s.node, active))
		) {
			return;
		}
		const tabbable = getTabbableElements(node);
		if (!tabbable.length) {
			event.preventDefault();
			node.focus();
			return;
		}
		const idx = active instanceof HTMLElement ? tabbable.indexOf(active) : -1;
		const edge = event.shiftKey ? tabbable[tabbable.length - 1] : tabbable[0];
		let next: HTMLElement;
		if (idx >= 0) {
			next = tabbable[(idx + (event.shiftKey ? -1 : 1) + tabbable.length) % tabbable.length];
		} else if (!inside || active === node) {
			next = edge;
		} else {
			const bit = event.shiftKey
				? Node.DOCUMENT_POSITION_PRECEDING
				: Node.DOCUMENT_POSITION_FOLLOWING;
			if (tabbable.some((el) => active.compareDocumentPosition(el) & bit)) return;
			next = edge;
		}
		event.preventDefault();
		next.focus();
	};

	const attachment = (target: HTMLElement) =>
		untrack(() => {
			node = target;
			restored = initialFocusDone = false;
			const doc = target.ownerDocument;
			const active = getDeepActiveElement(doc);
			returnTarget = active instanceof HTMLElement && active !== doc.body ? active : null;
			const returning = [options.returnTo?.() ?? null, returnTarget].find(
				(el): el is HTMLElement => !!el?.isConnected
			);
			returnPlace =
				returning && !composedContains(target, returning)
					? { element: returning, place: recordPlace(returning) }
					: null;
			lastFocusedInside =
				active instanceof HTMLElement && composedContains(target, active) ? active : null;
			if (target.tabIndex < 0) target.tabIndex = -1;

			const record: ScopeRecord = {
				node: target,
				isActive: () => options.isActive(),
				traps: () => options.trap?.() ?? options.isActive(),
				lastFocused: () => lastFocusedInside
			};
			scopes.push(record);

			const inerted: Element[] = [];
			releaseSiblings = () => inerted.splice(0).forEach(releaseInert);
			const cleanups = [
				installFocusHistory(doc),
				on(doc, 'keydown', handleKeyDown),
				on(target, 'focusin', (e) => {
					const origin = e.composedPath()[0] ?? e.target;
					if (origin instanceof HTMLElement) lastFocusedInside = origin;
				}),
				on(target, 'focusout', (e) => {
					const origin = e.composedPath()[0] ?? e.target;
					if (!e.relatedTarget && origin instanceof HTMLElement) lastFocusedInside = origin;
				})
			];

			$effect(() => {
				void opening;
				if (!options.isActive()) return;
				restored = false;
				const pos = scopes.indexOf(record);
				if (pos >= 0) scopes.push(...scopes.splice(pos, 1));
				let cancelled = false;
				void tick().then(() => {
					if (cancelled || !node || initialFocusDone) return;
					initialFocusDone = true;
					const cur = getDeepActiveElement(node.ownerDocument);
					if (!cur || !composedContains(node, cur)) applyInitialFocus(node);
				});
				if (options.inertSiblings?.()) {
					let cur: Element | null = target;
					while (cur && cur !== target.ownerDocument.body) {
						const root = cur.getRootNode();
						const container: Element | ShadowRoot | null =
							cur.parentElement ?? (root instanceof ShadowRoot ? root : null);
						if (!container) break;
						for (const sib of container.children) {
							if (
								sib === cur ||
								sib.hasAttribute('data-live-region') ||
								sib.tagName === 'SCRIPT' ||
								sib.tagName === 'STYLE'
							) {
								continue;
							}
							makeInert(sib);
							inerted.push(sib);
						}
						cur = container instanceof ShadowRoot ? container.host : container;
					}
				}
				return () => {
					cancelled = true;
					releaseSiblings();
				};
			});

			return () => {
				for (const off of cleanups) off();
				releaseSiblings();
				restore();
				const at = scopes.indexOf(record);
				if (at >= 0) scopes.splice(at, 1);
				node = null;
			};
		});

	return { attachment, restore, reopen };
}
