import { on } from 'svelte/events';
import { isOverflowing } from './useOverflowObserver.svelte.js';

/** Only the hovered label needs measuring, even in a virtualized grid.
 * Explicit titles such as formulas and validation errors take precedence. */
export function overflowTitle(node: HTMLElement) {
	let stop: (() => void) | undefined;
	const enter = on(node, 'pointerenter', (event) => {
		if (event.pointerType === 'touch' || stop || node.hasAttribute('title')) return;
		let title: string | undefined;
		const clear = () => {
			if (title !== undefined && node.title === title) node.removeAttribute('title');
			title = undefined;
		};
		const update = () => {
			if (node.hasAttribute('title') && node.title !== title) return;
			const text = node instanceof HTMLInputElement ? node.value : node.textContent?.trim();
			if (!text || !isOverflowing(node)) return clear();
			title = text;
			if (node.title !== text) node.title = text;
		};
		update();
		const resize = new ResizeObserver(update);
		resize.observe(node);
		const changes = new MutationObserver(update);
		changes.observe(node, { childList: true, characterData: true, subtree: true });
		const input = node instanceof HTMLInputElement ? on(node, 'input', update) : undefined;
		const leave = on(node, 'pointerleave', () => stop?.());
		stop = () => {
			resize.disconnect();
			changes.disconnect();
			input?.();
			leave();
			clear();
			stop = undefined;
		};
	});
	return () => {
		stop?.();
		enter();
	};
}
