<script lang="ts">
	import { resolvePortalContainer } from '$lib/attachments/portal.js';
	import {
		composedContains,
		getDeepActiveElement,
		getTabbableElements,
		isFocusable,
		resolveInitialFocus
	} from '$lib/utils/focus.js';
	import { findFocusFallback } from '$lib/utils/focusHistory.js';
	import { inputModality } from '$lib/utils/inputModality.js';
	import { useParentLayer, type LayerKind } from '$lib/utils/layers.svelte.js';
	import type { OpenChangeReason } from '$lib/utils/openChange.js';
	import { useDirection, type Direction } from '$lib/utils/useDirection.svelte.js';
	import { useTabBridge } from '$lib/utils/useTabBridge.svelte.js';
	import { getContext, untrack, type Snippet } from 'svelte';
	import type { ThemeState } from '../Theme/theme.state.svelte.js';

	type FocusOnOpen =
		| boolean
		| 'first'
		| 'last'
		| 'panel'
		| 'keyboard-first'
		| ((node: HTMLDivElement) => HTMLElement | null);

	let {
		open = $bindable(false),
		anchor,
		panel = $bindable<HTMLDivElement | null>(null),
		placement = 'bottom-start',
		offset = 6,
		id,
		kind = 'popover',
		role,
		ariaLabel,
		ariaLabelledby,
		dir,
		focusOnOpen = false,
		restoreFocus = 'keyboard',
		tabBridge = false,
		closeOnEscape = true,
		closeOnOutside = true,
		class: className,
		onAfterClose,
		onpointerenter,
		onpointerleave,
		onfocusin,
		onfocusout,
		children
	}: {
		open: boolean;
		anchor: HTMLElement | null;
		panel?: HTMLDivElement | null;
		placement?: 'bottom-start' | 'bottom-end' | 'top';
		offset?: number;
		id?: string;
		kind?: Extract<LayerKind, 'popover' | 'menu' | 'tooltip'>;
		role?: 'dialog' | 'tooltip';
		ariaLabel?: string;
		ariaLabelledby?: string;
		dir?: Direction;
		focusOnOpen?: FocusOnOpen;
		restoreFocus?: 'keyboard' | 'always' | 'none';
		tabBridge?: boolean;
		closeOnEscape?: boolean;
		closeOnOutside?: boolean;
		class?: string;
		onAfterClose?: (reason: OpenChangeReason) => void;
		onpointerenter?: (e: PointerEvent) => void;
		onpointerleave?: (e: PointerEvent) => void;
		onfocusin?: (e: FocusEvent) => void;
		onfocusout?: (e: FocusEvent) => void;
		children: Snippet<[{ close: (reason?: OpenChangeReason) => void }]>;
	} = $props();

	let wasOpen = false;
	let lastCloseReason: OpenChangeReason = 'imperative-action';
	let focusWasInside = false;
	let lastPanel: HTMLDivElement | null = null;
	let actualSide = $state<'top' | 'bottom'>(
		untrack(() => (placement === 'top' ? 'top' : 'bottom'))
	);
	const align = $derived<'start' | 'end' | 'center'>(
		placement === 'top' ? 'center' : placement === 'bottom-end' ? 'end' : 'start'
	);

	const getDir = useDirection(
		() => anchor,
		() => dir
	);
	const resolvedDir = $derived(getDir());

	const theme = getContext<ThemeState | undefined>('entasisTheme');
	const parentLayer = useParentLayer();
	const layer = theme?.layers.register({
		kind: untrack(() => kind),
		isOpen: () => open,
		isModal: () => false,
		dismissOnEscape: () => closeOnEscape,
		dismissOnOutside: () => closeOnOutside,
		onDismiss: (request) => {
			close(request.reason);
		},
		parent: untrack(parentLayer)
	});

	const close = (reason: OpenChangeReason = 'imperative-action') => {
		if (!open) return;
		const doc =
			panel?.ownerDocument ??
			anchor?.ownerDocument ??
			(typeof document !== 'undefined' ? document : null);
		const active = doc ? getDeepActiveElement(doc) : null;
		focusWasInside = Boolean(panel && active && composedContains(panel, active));
		lastCloseReason = reason;
		open = false;
	};

	useTabBridge({
		isActive: () => open && tabBridge,
		anchor: () => anchor,
		panel: () => panel,
		onLeave: () => close('focus-out')
	});

	$effect(() => {
		if (!layer || !anchor) return;
		return layer.node(anchor);
	});

	$effect(() => {
		if (open && (!anchor || !anchor.isConnected)) close('trigger-unmount');
	});

	function isAnchorHidden(el: HTMLElement): boolean {
		if (!el.isConnected) return true;
		for (let cur: HTMLElement | null = el; cur; cur = cur.parentElement) {
			if (cur.hidden) return true;
			if (typeof getComputedStyle === 'function' && getComputedStyle(cur).display === 'none')
				return true;
		}
		const docRect = el.ownerDocument.documentElement?.getBoundingClientRect();
		if (docRect && (docRect.width > 0 || docRect.height > 0)) {
			const r = el.getBoundingClientRect();
			if (r.width === 0 && r.height === 0) return true;
		}
		return false;
	}

	function positionNode(node: HTMLDivElement) {
		if (!anchor || isAnchorHidden(anchor)) {
			close('trigger-unmount');
			return false;
		}
		const a = anchor.getBoundingClientRect();
		const p = node.getBoundingClientRect();
		const win = node.ownerDocument.defaultView ?? window;
		const vw = win.innerWidth || 1024;
		const vh = win.innerHeight || 768;
		const isRtl = resolvedDir === 'rtl';
		const alignRight =
			(placement === 'bottom-end' && !isRtl) || (placement === 'bottom-start' && isRtl);
		const left =
			placement === 'top'
				? a.left + (a.width - p.width) / 2
				: alignRight
					? a.right - p.width
					: a.left;
		const above = a.top - p.height - offset;
		const below = a.bottom + offset;
		let top = placement === 'top' ? above : below;
		let side: 'top' | 'bottom' = placement === 'top' ? 'top' : 'bottom';
		if (placement === 'top' && top < 8 && below + p.height <= vh) {
			top = below;
			side = 'bottom';
		} else if (placement !== 'top' && top + p.height > vh - 8 && above >= 8) {
			top = above;
			side = 'top';
		}
		actualSide = side;
		node.style.left = `${Math.max(8, Math.min(left, Math.max(8, vw - p.width - 8)))}px`;
		node.style.top = `${Math.max(8, Math.min(top, Math.max(8, vh - p.height - 8)))}px`;
		return true;
	}

	function attachPanel(node: HTMLDivElement) {
		panel = node;
		lastPanel = node;
		const doc = node.ownerDocument;
		const win = doc.defaultView ?? window;
		const mount = resolvePortalContainer(node);
		if (mount && node.parentNode !== mount) mount.appendChild(node);
		const offLayer = layer?.node(node);
		const update = () => {
			positionNode(node);
		};
		const positioned = positionNode(node);

		if (positioned && focusOnOpen) {
			const isKeyboard = inputModality(doc) === 'keyboard';
			let target: HTMLElement | null;
			if (typeof focusOnOpen === 'function') target = focusOnOpen(node);
			else if (focusOnOpen === 'panel') target = node;
			else if (focusOnOpen === 'last') target = getTabbableElements(node).at(-1) ?? node;
			else if (focusOnOpen === 'keyboard-first')
				target = isKeyboard ? resolveInitialFocus(node) : node;
			else target = resolveInitialFocus(node);
			target?.focus({ preventScroll: true, focusVisible: isKeyboard } as FocusOptions);
		}

		const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
		ro?.observe(node);

		const evs: [EventTarget, string, EventListener, boolean][] = [
			[win, 'resize', update, false],
			[win, 'scroll', update, true]
		];
		if (!layer) {
			const onKey = (e: Event) => {
				const ke = e as KeyboardEvent;
				if (ke.key !== 'Escape' || ke.defaultPrevented || !closeOnEscape) return;
				ke.preventDefault();
				close('escape-key');
			};
			const onDown = (e: Event) => {
				if (!closeOnOutside) return;
				const t = e.target as Node | null;
				if (t && !composedContains(node, t) && (!anchor || !composedContains(anchor, t)))
					close('outside-press');
			};
			evs.push([win, 'keydown', onKey, false], [doc, 'pointerdown', onDown, true]);
		}
		for (const [target, k, fn, cap] of evs) target.addEventListener(k, fn, cap);
		return () => {
			const active = getDeepActiveElement(doc);
			if (active && composedContains(node, active)) focusWasInside = true;
			ro?.disconnect();
			for (const [target, k, fn, cap] of evs) target.removeEventListener(k, fn, cap);
			offLayer?.();
			if (panel === node) panel = null;
			node.remove();
		};
	}

	$effect(() => {
		if (!open || !panel) return;
		void [placement, offset, resolvedDir];
		const node = panel;
		const target = anchor;
		untrack(() => positionNode(node));
		if (!target || typeof ResizeObserver === 'undefined') return;
		const ro = new ResizeObserver(() => positionNode(node));
		ro.observe(target);
		return () => ro.disconnect();
	});

	$effect(() => {
		if (open) {
			wasOpen = true;
			lastCloseReason = 'imperative-action';
			focusWasInside = false;
		} else if (wasOpen) {
			wasOpen = false;
			const reason = lastCloseReason;
			const wasInside = focusWasInside;
			const prevPanel = lastPanel;
			focusWasInside = false;
			if (restoreFocus !== 'none' && reason !== 'outside-press' && reason !== 'focus-out') {
				const doc =
					anchor?.ownerDocument ??
					prevPanel?.ownerDocument ??
					(typeof document !== 'undefined' ? document : null);
				if (doc) {
					const isKeyboard = reason === 'escape-key' || inputModality(doc) === 'keyboard';
					const shouldRestore =
						restoreFocus === 'always' || reason === 'escape-key' || wasInside || isKeyboard;
					if (shouldRestore) {
						const opts = { preventScroll: true, focusVisible: isKeyboard } as FocusOptions;
						if (anchor && isFocusable(anchor)) anchor.focus(opts);
						else if (wasInside) findFocusFallback(doc, { exclude: prevPanel })?.focus(opts);
					}
				}
			}
			onAfterClose?.(reason);
		}
	});
</script>

{#if open}
	<div
		{id}
		{role}
		aria-label={ariaLabel}
		aria-labelledby={ariaLabelledby}
		dir={resolvedDir}
		tabindex="-1"
		data-open=""
		data-side={actualSide}
		data-align={align}
		style:z-index={layer ? layer.zIndex : 50}
		class={[
			'bg-surface-floating border-neutral-muted text-neutral raised-3 fixed rounded-md border outline-none',
			className
		]}
		{onpointerenter}
		{onpointerleave}
		{onfocusin}
		{onfocusout}
		{@attach attachPanel}
	>
		{@render children({ close })}
	</div>
{/if}
