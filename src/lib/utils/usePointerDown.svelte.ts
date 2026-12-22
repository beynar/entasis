import { onDestroy } from 'svelte';
import { on } from 'svelte/events';
import { SvelteSet } from 'svelte/reactivity';

export const usePointerDown = (opts: {
	isActive: () => boolean;
	onDown?: (event: PointerEvent) => void;
	onUp?: (event: PointerEvent) => void;
}) => {
	const offs = new SvelteSet<() => void>();
	let releaseOffs: (() => void)[] = [];
	let isDown = $state(false);
	const clearRelease = () => {
		for (const off of releaseOffs) off();
		releaseOffs = [];
	};
	const onUp = (event: PointerEvent) => {
		if (!isDown) return;
		isDown = false;
		clearRelease();
		opts.onUp?.(event);
	};
	const onDown = (event: PointerEvent) => {
		isDown = true;
		clearRelease();
		if (typeof window !== 'undefined') {
			releaseOffs = [
				on(window, 'pointerup', onUp, { capture: true }),
				on(window, 'pointercancel', onUp, { capture: true })
			];
		}
		opts.onDown?.(event);
	};

	const destroy = () => {
		clearRelease();
		offs.forEach((off) => off());
		offs.clear();
		isDown = false;
	};

	onDestroy(destroy);

	return {
		reference: (node: HTMLElement) => {
			if (!opts.isActive()) return;

			offs.add(on(node, 'pointerdown', onDown, { capture: true }));
			offs.add(on(node, 'pointerup', onUp));
			return destroy;
		},
		get isDown() {
			return isDown;
		}
	};
};
