import { isCompositionKey } from './keyboard.js';
import { on } from 'svelte/events';

export type KeyDownSource = 'element' | 'window';
export const hasShortcutModifier = (e: KeyboardEvent) => e.altKey || e.ctrlKey || e.metaKey;

export const useKeyDown = (opts: {
	isActive: () => boolean;
	callback: (event: KeyboardEvent, source: KeyDownSource) => void;
	keys: string[];
	onWindow?: () => boolean;
	preventDefault?: boolean;
	ignoreModifiers?: boolean;
}) => {
	const handle = (event: KeyboardEvent, source: KeyDownSource) => {
		if (isCompositionKey(event) || !opts.keys.includes(event.key) || !opts.isActive()) return;
		if (opts.ignoreModifiers && hasShortcutModifier(event)) return;
		if (opts.preventDefault !== false) event.preventDefault();
		opts.callback(event, source);
	};

	$effect(() =>
		opts.isActive() && opts.onWindow?.()
			? on(window, 'keydown', (e) => handle(e, 'window'))
			: undefined
	);

	return {
		reference: (ref: HTMLElement) => on(ref, 'keydown', (e) => handle(e, 'element'))
	};
};
