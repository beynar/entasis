/* eslint-disable svelte/prefer-svelte-reactivity -- DOM bookkeeping; `revision` publishes changes. */
import { useKeyDown } from './useKeyDown.svelte.js';
import { on } from 'svelte/events';
import { onDestroy, untrack } from 'svelte';
import { beforePaint } from './layoutPhase.js';
import { useDirection } from './useDirection.svelte.js';
import { createTypeahead, isTextEntry } from './typeahead.js';
import { createId } from './id.js';
import { prefersReducedMotion } from './motion.svelte.js';
import { clampRovingKey, createRovingRestoreVersion } from './useRovingRegistry.svelte.js';

export type NavigationOrientation = 'horizontal' | 'vertical' | 'both';

type NavigationOptions = {
	enabled?: () => boolean;
	orientation?: NavigationOrientation | (() => NavigationOrientation);
	loop?: boolean;
	id?: string;
	enableHoverFocus?: boolean;
	onChange?: (index: number | null) => void;
	onKeyboardMove?: (index: number) => void;
	defaultFocusedIndex?: () => number | null;
	virtualFocus?: boolean;
	typeahead?: boolean | { getText: (item: HTMLElement) => string };
	focusableContainer?: boolean;
	disabledItemsFocusable?: boolean;
	skipDisabled?: boolean;
	enterActivates?: boolean;
	renderedItems?: () => { count: number; isUnfocusable?: (index: number) => boolean };
};

type LevelHandlers = { onNext?: () => boolean | void; onPrevious?: () => boolean | void };

const containers = new WeakSet<Element>();
const HOVER_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End']);
const NAV_KEYS = [
	'Escape',
	'ArrowLeft',
	'ArrowRight',
	'ArrowUp',
	'ArrowDown',
	'Home',
	'End',
	'Enter',
	' '
];
const WATCH_ATTRS = ['disabled', 'aria-disabled', 'data-disabled', 'hidden', 'inert'];

const byDocumentPosition = (a: HTMLElement, b: HTMLElement) => {
	const pos = a.compareDocumentPosition(b);
	return pos & Node.DOCUMENT_POSITION_FOLLOWING
		? -1
		: pos & Node.DOCUMENT_POSITION_PRECEDING
			? 1
			: 0;
};

const hasMovedNode = (records: MutationRecord[]) => {
	const removed = new Set<Node>();
	for (const r of records) r.removedNodes.forEach((n) => removed.add(n));
	if (!removed.size) return false;
	for (const r of records) {
		for (const n of r.addedNodes) if (removed.has(n)) return true;
	}
	return false;
};

const isUnchangedAttribute = (r: MutationRecord) =>
	r.type === 'attributes' &&
	r.attributeName !== null &&
	r.target instanceof Element &&
	r.oldValue === r.target.getAttribute(r.attributeName);

const setAttr = (node: Element, name: string, value: string) => {
	if (node.getAttribute(name) !== value) node.setAttribute(name, value);
};
const removeAttr = (node: Element, name: string) => {
	if (node.hasAttribute(name)) node.removeAttribute(name);
};

const isPageLevel = (node: EventTarget | null) =>
	node === null ||
	node === window ||
	node === document ||
	node === document.body ||
	node === document.documentElement;

const isCaretAtEdge = (event: KeyboardEvent, edge: 'start' | 'end') => {
	if (event.shiftKey) return false;
	const field = event.target;
	if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
		const { selectionStart, selectionEnd, value } = field;
		if (selectionStart === null || selectionEnd === null || selectionStart !== selectionEnd) {
			return false;
		}
		return edge === 'start' ? selectionStart === 0 : selectionEnd === value.length;
	}
	if (!(field instanceof HTMLElement)) return false;
	const sel = field.ownerDocument.getSelection();
	if (!sel?.isCollapsed || sel.rangeCount === 0) return false;
	const caret = sel.getRangeAt(0);
	const rest = field.ownerDocument.createRange();
	rest.selectNodeContents(field);
	if (edge === 'start') rest.setEnd(caret.startContainer, caret.startOffset);
	else rest.setStart(caret.endContainer, caret.endOffset);
	return rest.toString().length === 0;
};

const isNativelyDisabled = (item: HTMLElement) =>
	item.hasAttribute('disabled') || item.matches(':disabled');

const isSoftDisabled = (item: HTMLElement) => {
	const d = item.getAttribute('data-disabled');
	return item.getAttribute('aria-disabled') === 'true' || (d !== null && d !== 'false');
};

const isItemDisabled = (item: HTMLElement) => isNativelyDisabled(item) || isSoftDisabled(item);
const isRendered = (item: HTMLElement) =>
	item.getClientRects().length > 0 && !item.closest('[inert]');

export const useNavigation = (opts: NavigationOptions) => {
	const registered: HTMLElement[] = [];
	const positions = new Map<HTMLElement, number>();
	let orderStale = false;
	let positionsStale = false;
	let revision = $state(0);
	let sequence = 0;

	let containerRef = $state<HTMLElement | null>(null);
	let focusedItem = $state.raw<HTMLElement | null>(null);
	let containerHighlighted = $state(false);
	let lastFocusedItem = $state.raw<HTMLElement | null>(null);
	let focusSource = $state<'keyboard' | 'pointer' | null>(null);
	let isHovering = $state(false);
	let isFocused = $state(false);
	let focusHolder: HTMLElement | null = null;
	let appliedTabStop: HTMLElement | null = null;
	let appliedHighlight: HTMLElement | null = null;
	let observer: MutationObserver | null = null;
	let resizeObserver: ResizeObserver | null = null;
	let resyncQueued = false;

	const restoreVersion = createRovingRestoreVersion();
	const renderedItems = new WeakMap<Element, boolean>();
	const baseId = opts.id ?? createId('nav');
	const getDirection = useDirection(() => containerRef);

	const isEnabled = () => (opts.enabled ? opts.enabled() : true);
	const keepsDisabled = () => opts.disabledItemsFocusable === true || opts.skipDisabled === false;
	const getOrientation = (): NavigationOrientation =>
		typeof opts.orientation === 'function' ? opts.orientation() : opts.orientation || 'horizontal';

	const ordered = () => {
		if (orderStale) {
			orderStale = false;
			for (let i = 1; i < registered.length; i++) {
				if (byDocumentPosition(registered[i - 1], registered[i]) > 0) {
					registered.sort(byDocumentPosition);
					positionsStale = true;
					break;
				}
			}
		}
		if (positionsStale) {
			positionsStale = false;
			for (let i = 0; i < registered.length; i++) positions.set(registered[i], i);
		}
		return registered;
	};

	const indexOf = (item: HTMLElement | null) =>
		item ? (ordered(), positions.get(item) ?? -1) : -1;

	const isUnfocusable = (item: HTMLElement) =>
		isNativelyDisabled(item) || (!keepsDisabled() && isSoftDisabled(item));
	const isNavigable = (item: HTMLElement) => !isUnfocusable(item) && isRendered(item);

	const itemOf = (node: unknown): HTMLElement | null => {
		let el = node instanceof Element ? node : node instanceof Node ? node.parentElement : null;
		while (el && el !== containerRef) {
			if (el instanceof HTMLElement && positions.has(el)) return el;
			el = el.parentElement;
		}
		return null;
	};

	const ownsKeyTarget = (target: EventTarget | null) => {
		for (
			let el = target instanceof Element ? target : null;
			el && el !== containerRef;
			el = el.parentElement
		) {
			if (containers.has(el)) return false;
		}
		return true;
	};

	const findEdge = (dir: 1 | -1): number => {
		const items = ordered();
		let fallback = -1;
		for (let step = 0; step < items.length; step++) {
			const i = dir === 1 ? step : items.length - 1 - step;
			if (isUnfocusable(items[i])) continue;
			if (isRendered(items[i])) return i;
			if (fallback === -1) fallback = i;
		}
		return fallback;
	};

	const findFrom = (from: number | null, dir: 1 | -1): number => {
		if (from === null) return findEdge(dir);
		const items = ordered();
		const loop = opts.loop ?? true;
		for (let d = 1; d <= items.length; d++) {
			let i = from + dir * d;
			if (loop) i = ((i % items.length) + items.length) % items.length;
			else if (i < 0 || i >= items.length) return -1;
			if (isNavigable(items[i])) return i;
		}
		return -1;
	};

	const resolveTabStop = (layoutKnown = true): HTMLElement | null => {
		if (opts.virtualFocus) return null;
		if (focusedItem && !isUnfocusable(focusedItem)) return focusedItem;
		const items = ordered();
		const prefIdx = opts.defaultFocusedIndex?.();
		const pref = prefIdx == null ? undefined : items[prefIdx];
		if (!layoutKnown) {
			return [pref, ...items].find((item) => item && !isUnfocusable(item)) ?? null;
		}
		if (pref && isNavigable(pref)) return pref;
		const edge = findEdge(1);
		if (edge !== -1 && isRendered(items[edge])) return items[edge];
		return pref && !isUnfocusable(pref) ? pref : (items[edge] ?? null);
	};

	const renderedTabStop = $derived.by(() => {
		const r = opts.renderedItems?.();
		if (!r || opts.virtualFocus) return -1;
		const canHold = (i: number) => i >= 0 && i < r.count && !r.isUnfocusable?.(i);
		const pref = opts.defaultFocusedIndex?.();
		if (pref != null && canHold(pref)) return pref;
		for (let i = 0; i < r.count; i++) if (canHold(i)) return i;
		return -1;
	});

	const sync = (tabStop = resolveTabStop()) => {
		if (appliedTabStop && appliedTabStop !== tabStop && positions.has(appliedTabStop)) {
			setAttr(appliedTabStop, 'tabindex', '-1');
		}
		if (tabStop) setAttr(tabStop, 'tabindex', '0');
		appliedTabStop = tabStop;

		const hi = focusedItem;
		if (appliedHighlight && appliedHighlight !== hi)
			removeAttr(appliedHighlight, 'data-highlighted');
		if (hi) setAttr(hi, 'data-highlighted', 'true');
		appliedHighlight = hi;

		if (!containerRef) return;
		if (hi?.id) setAttr(containerRef, 'aria-activedescendant', hi.id);
		else removeAttr(containerRef, 'aria-activedescendant');
	};

	const setFocused = (item: HTMLElement | null, source: 'keyboard' | 'pointer' | null) => {
		focusedItem = item;
		focusSource = item ? source : null;
		containerHighlighted = false;
		if (item) lastFocusedItem = item;
	};

	const currentActiveIndex = () => {
		const focused = indexOf(itemOf(document.activeElement));
		return focused !== -1 ? focused : indexOf(focusedItem);
	};

	const typeahead = opts.typeahead
		? createTypeahead<HTMLElement>({
				getItems: ordered,
				getText: (item) =>
					typeof opts.typeahead === 'object'
						? opts.typeahead.getText(item)
						: (item.dataset.typeahead ?? item.textContent ?? ''),
				getCurrentIndex: currentActiveIndex,
				isItemDisabled: (item) => !isNavigable(item),
				onMatch: (index) => moveFocusTo(index, currentActiveIndex())
			})
		: null;

	$effect(() => {
		const item = focusedItem;
		if (!item) return;
		untrack(() => {
			const i = indexOf(item);
			if (i !== -1) opts.onChange?.(i);
		});
	});

	const watchRendered = (node: HTMLElement) => {
		if (typeof ResizeObserver === 'undefined') return;
		resizeObserver ??= new ResizeObserver((entries) => {
			let changed = false;
			for (const { target } of entries) {
				if (!(target instanceof HTMLElement) || !positions.has(target)) continue;
				const shown = target.getClientRects().length > 0;
				if (renderedItems.get(target) !== shown) changed = true;
				renderedItems.set(target, shown);
			}
			if (changed) revision += 1;
		});
		resizeObserver.observe(node);
	};

	const cleanUp = () => {
		registered.length = 0;
		positions.clear();
		observer?.disconnect();
		resizeObserver?.disconnect();
		typeahead?.reset();
		restoreVersion.bump();
		observer =
			resizeObserver =
			containerRef =
			focusedItem =
			focusSource =
			lastFocusedItem =
			focusHolder =
			appliedTabStop =
			appliedHighlight =
				null;
		containerHighlighted = isHovering = isFocused = false;
	};

	onDestroy(cleanUp);

	const focusContainer = () => {
		if (!containerRef) return;
		setFocused(null, null);
		containerHighlighted = true;
		sync();
		containerRef.focus();
	};

	const moveFocusTo = (index: number, from?: number | null) => {
		const item = ordered()[index];
		if (!item || isUnfocusable(item)) return;
		setFocused(item, 'keyboard');
		sync();
		if (!opts.virtualFocus) item.focus();
		item.scrollIntoView({
			block: 'nearest',
			inline: 'nearest',
			behavior: prefersReducedMotion() ? 'auto' : 'smooth'
		});
		if (from !== undefined && from !== index) opts.onKeyboardMove?.(index);
	};

	const clearFocus = () => {
		setFocused(null, null);
		sync();
	};

	const handleItemHover = (item: HTMLElement) => {
		if (!positions.has(item) || isItemDisabled(item)) return;
		setFocused(item, 'pointer');
		sync();
	};

	const findNearest = (from: number): number => {
		const items = ordered();
		for (let d = 0; d < items.length; d++) {
			for (const i of [from + d, from - d - 1]) {
				if (i >= 0 && i < items.length && isNavigable(items[i])) return i;
			}
		}
		return -1;
	};

	const scheduleRestore = (previous: readonly HTMLElement[], removed: HTMLElement) => {
		const version = restoreVersion.bump();
		queueMicrotask(() => {
			if (!restoreVersion.isCurrent(version) || !containerRef) return;
			const active = document.activeElement;
			if (active && active !== document.body && active !== document.documentElement) return;
			const neighbour = clampRovingKey(previous, removed, ordered());
			const target = neighbour ? findNearest(indexOf(neighbour)) : -1;
			if (target !== -1) moveFocusTo(target);
		});
	};

	const register = (node: HTMLElement) => {
		const last = registered.at(-1);
		if (last && (!last.isConnected || byDocumentPosition(last, node) > 0)) orderStale = true;
		positions.set(node, registered.length);
		registered.push(node);
		if (!node.id) node.id = `${baseId}-item-${++sequence}`;
		setAttr(node, 'tabindex', '-1');
		watchRendered(node);
		revision += 1;
	};

	const unregister = (node: HTMLElement) => {
		if (!positions.has(node)) return;
		const previous = focusHolder === node ? registered.slice() : null;
		const i = registered.indexOf(node);
		if (i !== -1) registered.splice(i, 1);
		positions.delete(node);
		positionsStale = true;
		resizeObserver?.unobserve(node);
		renderedItems.delete(node);
		if (appliedTabStop === node) appliedTabStop = null;
		if (appliedHighlight === node) appliedHighlight = null;
		if (lastFocusedItem === node) lastFocusedItem = null;
		if (focusedItem === node) setFocused(null, null);
		if (previous) {
			focusHolder = null;
			scheduleRestore(previous, node);
		}
		revision += 1;
	};

	const queueResync = () => {
		if (resyncQueued) return;
		resyncQueued = true;
		queueMicrotask(() => {
			resyncQueued = false;
			if (containerRef) revision += 1;
		});
	};

	// The first tab stop goes to the first item that could hold it, whether it shows or not: that is
	// read from the layout, with everyone else's, before the paint.
	let settled = false;
	const settle = () => {
		if (!containerRef && !registered.length) return;
		const tabStop = untrack(resolveTabStop);
		return () => {
			settled = true;
			untrack(() => sync(positions.has(tabStop!) ? tabStop : resolveTabStop()));
		};
	};
	$effect(() => {
		void revision;
		if (settled) return sync();
		sync(resolveTabStop(false));
		beforePaint(settle);
	});

	/** Set while a pointer is down on the container, wherever it goes. */
	let release: (() => void) | null = null;
	const press = () => {
		release?.();
		const offs = [
			on(window, 'pointerup', () => release?.(), { capture: true }),
			on(window, 'pointercancel', () => release?.(), { capture: true })
		];
		release = () => {
			release = null;
			for (const off of offs) off();
		};
	};

	const resolveKey = (key: string) =>
		getDirection() === 'rtl'
			? key === 'ArrowLeft'
				? 'ArrowRight'
				: key === 'ArrowRight'
					? 'ArrowLeft'
					: key
			: key;

	const step = (from: number | null, dir: 1 | -1) => {
		const i = findFrom(from, dir);
		if (i !== -1) moveFocusTo(i, from);
		return true;
	};

	const levelHandler = (item: Element | null | undefined, key: string) => {
		const { onNext, onPrevious } = (item ?? {}) as LevelHandlers;
		return key === 'ArrowRight' ? onNext : onPrevious;
	};

	/** An arrow across the list moves nothing in it: it still scrolls the page. */
	const crossesList = (key: string, item: Element | null | undefined) => {
		const orientation = getOrientation();
		if (key === 'ArrowUp' || key === 'ArrowDown') return orientation === 'horizontal';
		if (key !== 'ArrowLeft' && key !== 'ArrowRight') return false;
		return orientation === 'vertical' && typeof levelHandler(item, key) !== 'function';
	};

	const navigate = (key: string, from: number | null): boolean => {
		const orientation = getOrientation();
		if (key === 'ArrowLeft' || key === 'ArrowRight') {
			if (orientation !== 'vertical') return step(from, key === 'ArrowRight' ? 1 : -1);
			const item = from === null ? undefined : ordered()[from];
			const handler = levelHandler(item, key);
			return typeof handler === 'function' && handler.call(item) !== false;
		}
		if (key === 'ArrowUp' || key === 'ArrowDown') {
			return orientation !== 'horizontal' && step(from, key === 'ArrowDown' ? 1 : -1);
		}
		if (key === 'Home' || key === 'End') {
			const i = findEdge(key === 'Home' ? 1 : -1);
			if (i === -1) return false;
			moveFocusTo(i, from);
			return true;
		}
		if (key === 'Escape') {
			if (containerRef?.contains(document.activeElement)) clearFocus();
			return true;
		}
		if (key === 'Enter' || key === ' ') {
			if (key === 'Enter' && opts.enterActivates === false) return false;
			if (focusedItem && !isItemDisabled(focusedItem)) focusedItem.click();
			return true;
		}
		return false;
	};

	const fieldReleases = (event: KeyboardEvent, key: string) => {
		const o = getOrientation();
		if (key === 'ArrowLeft' || key === 'ArrowRight') {
			return o !== 'vertical' && isCaretAtEdge(event, key === 'ArrowRight' ? 'end' : 'start');
		}
		if (key === 'ArrowUp' || key === 'ArrowDown') {
			return (
				o !== 'horizontal' &&
				(event.target instanceof HTMLInputElement ||
					isCaretAtEdge(event, key === 'ArrowDown' ? 'end' : 'start'))
			);
		}
		return false;
	};

	const contentReleases = (event: KeyboardEvent, key: string) => {
		if (isTextEntry(event.target)) return fieldReleases(event, key);
		const o = getOrientation();
		if (key === 'Home' || key === 'End') return true;
		if (key === 'ArrowLeft' || key === 'ArrowRight') return o !== 'vertical';
		if (key === 'ArrowUp' || key === 'ArrowDown') return o !== 'horizontal';
		return false;
	};

	const handleContainerKey = (event: KeyboardEvent) => {
		if (event.defaultPrevented) return;
		const target = event.target;
		if (!ownsKeyTarget(target)) return;
		const key = resolveKey(event.key);
		const targetItem = itemOf(target);
		// Let Shift+Enter on a focused link open a new window natively instead of synthesizing a
		// plain click that loses the modifier.
		if (
			event.key === 'Enter' &&
			event.shiftKey &&
			!opts.virtualFocus &&
			(targetItem instanceof HTMLAnchorElement || focusedItem instanceof HTMLAnchorElement)
		) {
			return;
		}
		if (target !== containerRef && !targetItem) {
			if (!isEnabled() || !contentReleases(event, key)) return;
			event.preventDefault();
			navigate(key, null);
			return;
		}
		if (isTextEntry(target) && key !== 'Escape' && !fieldReleases(event, key)) return;
		if (!isEnabled() || crossesList(key, targetItem ?? focusedItem)) return;
		// Inside a type-ahead a space is a letter ("new f"), not a press.
		if (key === ' ' && typeahead?.isTyping) return;
		// Escape belongs to the layer holding the widget, a Dialog say.
		if (key !== 'Escape') event.preventDefault();
		if (targetItem && targetItem !== focusedItem) {
			setFocused(targetItem, 'keyboard');
			sync();
		}
		const idx = indexOf(targetItem);
		const origin =
			idx !== -1
				? idx
				: target === containerRef
					? ((i) => (i === -1 ? null : i))(indexOf(focusedItem))
					: null;
		navigate(key, origin);
	};

	const handleHoverKey = (event: KeyboardEvent) => {
		if (event.defaultPrevented || !HOVER_KEYS.has(event.key)) return;
		if (!isPageLevel(document.activeElement) || !isPageLevel(event.target)) return;
		const hi = indexOf(focusedItem);
		if (navigate(resolveKey(event.key), hi === -1 ? null : hi)) event.preventDefault();
	};

	const keyDown = useKeyDown({
		isActive: isEnabled,
		preventDefault: false,
		ignoreModifiers: true,
		onWindow: () => isHovering && !isFocused && !!opts.enableHoverFocus,
		callback: (e, source) => (source === 'window' ? handleHoverKey(e) : handleContainerKey(e)),
		keys: NAV_KEYS
	});

	return {
		containerReference: (node: HTMLElement) =>
			untrack(() => {
				containerRef = node;
				containers.add(node);
				if (
					!node.hasAttribute('tabindex') &&
					!opts.virtualFocus &&
					opts.focusableContainer !== false
				) {
					node.setAttribute('tabindex', '-1');
				}
				if (typeof MutationObserver !== 'undefined') {
					observer = new MutationObserver((records) => {
						if (records.every(isUnchangedAttribute)) return;
						if (hasMovedNode(records)) orderStale = true;
						revision += 1;
					});
					observer.observe(node, {
						childList: true,
						subtree: true,
						attributes: true,
						attributeOldValue: true,
						attributeFilter: WATCH_ATTRS
					});
				}
				const offs = [
					keyDown.reference(node),
					typeahead &&
						on(node, 'keydown', (e) => {
							if (
								isEnabled() &&
								!e.defaultPrevented &&
								ownsKeyTarget(e.target) &&
								typeahead.handleKey(e)
							) {
								e.preventDefault();
							}
						}),
					on(node, 'focusin', (e) => {
						isFocused = true;
						focusHolder = itemOf(e.target);
						if (e.target !== node || focusedItem !== null || containerHighlighted || release)
							return;
						const pref = opts.defaultFocusedIndex?.();
						const items = ordered();
						const idx =
							pref != null && items[pref] && isNavigable(items[pref]) ? pref : findEdge(1);
						if (idx !== -1) moveFocusTo(idx);
					}),
					on(node, 'focusout', (e) => {
						isFocused = false;
						if (e.relatedTarget instanceof Node && node.contains(e.relatedTarget)) return;
						typeahead?.reset();
						if (e.relatedTarget === null) {
							const holder = focusHolder;
							queueMicrotask(() => {
								if (focusHolder === holder && holder?.isConnected) focusHolder = null;
							});
							// Removing a focused tab bar can emit focusout while its owner is
							// being destroyed. Let the live sync effect resolve the next tab
							// stop without reading a departing owner's selection here.
							setFocused(null, null);
							return;
						} else {
							focusHolder = null;
						}
						clearFocus();
					}),
					on(node, 'pointerenter', () => (isHovering = true)),
					on(node, 'pointerleave', () => {
						isHovering = false;
						if (focusSource === 'pointer') clearFocus();
					}),
					on(node, 'pointerdown', press, { capture: true }),
					() => release?.()
				];
				return () => {
					containers.delete(node);
					cleanUp();
					for (const off of offs) off?.();
				};
			}),
		itemReference: (node: HTMLElement) =>
			untrack(() => {
				register(node);
				const offFocus = on(node, 'focus', () => {
					if (!positions.has(node) || isUnfocusable(node)) return;
					setFocused(node, release ? 'pointer' : 'keyboard');
					sync();
				});
				const offHover = on(node, 'pointerenter', () => {
					if (isEnabled() && opts.enableHoverFocus !== false) handleItemHover(node);
				});
				return () => {
					unregister(node);
					offFocus();
					offHover();
				};
			}),
		tabIndexAt: (index: number): 0 | -1 =>
			untrack(() => {
				if (containerRef === null) return renderedTabStop === index ? 0 : -1;
				queueResync();
				return -1;
			}),
		get focusedIndex() {
			void revision;
			if (focusedItem) {
				const i = indexOf(focusedItem);
				return i === -1 ? null : i;
			}
			return containerHighlighted ? -1 : null;
		},
		get lastFocusedIndex() {
			void revision;
			const i = indexOf(lastFocusedItem);
			return i === -1 ? null : i;
		},
		focusItem: (index: number) => {
			if (index >= 0 && index < ordered().length) moveFocusTo(index);
		},
		focusFirst: () => {
			const i = findEdge(1);
			if (i !== -1) moveFocusTo(i);
		},
		focusLast: () => {
			const i = findEdge(-1);
			if (i !== -1) moveFocusTo(i);
		},
		clearFocus,
		syncPointerFocus: () => {
			const hovered = ordered().find((item) => item.matches(':hover') && !isItemDisabled(item));
			if (hovered) handleItemHover(hovered);
			else if (focusSource === 'pointer') clearFocus();
		},
		focusContainer
	};
};
