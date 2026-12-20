import { isCompositionKey } from './keyboard.js';
import { untrack } from 'svelte';
import { on } from 'svelte/events';

export type HotKeyModifier = 'mod' | 'alt' | 'ctrl' | 'shift';

type Letter =
	| 'a'
	| 'b'
	| 'c'
	| 'd'
	| 'e'
	| 'f'
	| 'g'
	| 'h'
	| 'i'
	| 'j'
	| 'k'
	| 'l'
	| 'm'
	| 'n'
	| 'o'
	| 'p'
	| 'q'
	| 'r'
	| 's'
	| 't'
	| 'u'
	| 'v'
	| 'w'
	| 'x'
	| 'y'
	| 'z';
type Key =
	| Letter
	| 'tab'
	| 'enter'
	| 'backspace'
	| 'space'
	| 'escape'
	| 'arrowup'
	| 'arrowdown'
	| 'arrowleft'
	| 'arrowright'
	| `f${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12}`;

export type SingleModifierCombination = `${HotKeyModifier}+${Key}`;
export type DoubleModifierCombination =
	| `mod+alt+${Key}`
	| `mod+ctrl+${Key}`
	| `mod+shift+${Key}`
	| `alt+ctrl+${Key}`
	| `alt+shift+${Key}`
	| `ctrl+shift+${Key}`;
export type HotKeyCombination = Key | SingleModifierCombination | DoubleModifierCombination;

type HotKeysOptions = {
	hotKeys: Partial<Record<HotKeyCombination, (event: KeyboardEvent) => void>>;
	isActive: boolean;
	onWindow?: boolean;
};

export const useHotKey = (opts: HotKeysOptions) => {
	let offWindow: (() => void) | null;
	let offRef: (() => void) | null;

	const isHotkey = (event: KeyboardEvent) => {
		if (event.defaultPrevented || isCompositionKey(event)) return;
		const key = event.key.toLowerCase();
		const combo = (
			(event.ctrlKey || event.metaKey ? 'mod+' : '') +
			(event.altKey ? 'alt+' : '') +
			(event.ctrlKey && !event.metaKey ? 'ctrl+' : '') +
			(event.shiftKey ? 'shift+' : '') +
			(key === 'shift' ? '' : key)
		).replace(/\+$/, '') as HotKeyCombination;
		const fn = opts.hotKeys[combo];
		if (!fn) return;
		event.preventDefault();
		event.stopPropagation();
		fn(event);
	};

	$effect(() => {
		if (opts.isActive && !offWindow && opts.onWindow !== false) {
			offWindow = on(window, 'keydown', isHotkey);
		} else {
			offWindow?.();
			offWindow = null;
		}
		return () => {
			offWindow?.();
			offWindow = null;
		};
	});

	return {
		reference: (ref: HTMLElement) => {
			if (!opts.isActive) return null;
			return untrack(() => {
				ref.tabIndex = 0;
				if (!opts.isActive) return;
				offRef?.();
				offWindow?.();
				const off = on(ref, 'keydown', isHotkey);
				offRef = off;
				return () => {
					off?.();
					offRef = null;
				};
			});
		}
	};
};
