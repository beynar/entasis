import { on } from 'svelte/events';
import {
	composedContains,
	getDeepActiveElement,
	getTabbableAfter,
	getTabbableElements
} from './focus.js';
import { findTrappingScope } from './useFocusScope.svelte.js';

export interface TabBridgeOptions {
	isActive: () => boolean;
	anchor: () => HTMLElement | null;
	panel: () => HTMLElement | null;
	boundary?: () => HTMLElement | undefined;
	onLeave: (event: KeyboardEvent) => void;
}

const FOCUS_VISIBLE = { preventScroll: true, focusVisible: true } as FocusOptions;

export function useTabBridge(options: TabBridgeOptions) {
	const enterPanel = (event: KeyboardEvent, panel: HTMLElement) => {
		const first = getTabbableElements(panel)[0];
		if (!first) return;
		event.preventDefault();
		first.focus(FOCUS_VISIBLE);
	};

	const leavePanel = (event: KeyboardEvent, panel: HTMLElement, anchor: HTMLElement) => {
		let target = getTabbableAfter(anchor, { exclude: panel, boundary: options.boundary?.() });
		if (!target) {
			const scope = findTrappingScope(anchor);
			if (!scope) return;
			target = getTabbableElements(scope).find((el) => !composedContains(panel, el)) ?? null;
			if (!target) return;
		}
		event.preventDefault();
		target.focus(FOCUS_VISIBLE);
		options.onLeave(event);
	};

	const handleKey = (event: KeyboardEvent) => {
		if (event.key !== 'Tab' || event.defaultPrevented || event.ctrlKey || event.metaKey) return;
		if (!options.isActive()) return;
		const anchor = options.anchor();
		const panel = options.panel();
		if (!anchor?.isConnected || !panel) return;
		const active = getDeepActiveElement(anchor.ownerDocument);
		if (!active) return;

		if (active === anchor) {
			if (!event.shiftKey) enterPanel(event, panel);
			return;
		}
		if (!composedContains(panel, active)) return;

		const tabbable = getTabbableElements(panel);
		const index = active instanceof HTMLElement ? tabbable.indexOf(active) : -1;
		if (event.shiftKey) {
			if (index === 0 || active === panel) {
				event.preventDefault();
				anchor.focus(FOCUS_VISIBLE);
			}
		} else if (active === panel) {
			if (tabbable.length) enterPanel(event, panel);
			else leavePanel(event, panel, anchor);
		} else if (index >= 0 && index === tabbable.length - 1) {
			leavePanel(event, panel, anchor);
		}
	};

	$effect(() => {
		if (!options.isActive()) return;
		const anchor = options.anchor();
		const panel = options.panel();
		if (!anchor || !panel) return;
		const offA = on(anchor, 'keydown', handleKey);
		const offP = on(panel, 'keydown', handleKey);
		return () => {
			offA();
			offP();
		};
	});

	return { handleKey };
}
