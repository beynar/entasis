import type { Attachment } from 'svelte/attachments';
import { on } from 'svelte/events';

/**
 * Hands the focus on when an update takes away the control that had it, instead of dropping it on
 * the page: a request that is answered, a row that is removed. `track` goes on the container and
 * `settle` is called once the DOM is up to date. `next` receives the control that left followed by
 * the elements it was in, and gives the ones that may take over, best first. Someone whose focus is
 * elsewhere is left alone.
 */
export const createFocusHandoff = (
	next: (path: readonly Element[]) => Iterable<HTMLElement | null | undefined>
) => {
	let focused: Element | null = null;
	let path: Element[] = [];
	// A row that plays its exit is inert before it is gone.
	const isLost = (element: Element) => !element.isConnected || !!element.closest('[inert]');

	const track: Attachment<HTMLElement> = (node) => {
		const offs = [
			on(node, 'focusin', (event) => {
				path = event.composedPath().filter((target) => target instanceof Element);
				focused = path[0];
			}),
			// A control taken away loses the focus too, and that is not a person leaving.
			on(node, 'focusout', () =>
				queueMicrotask(() => {
					if (focused && !isLost(focused) && focused !== document.activeElement) focused = null;
				})
			)
		];
		return () => offs.forEach((off) => off());
	};

	const settle = () => {
		if (!focused || !isLost(focused)) return;
		const lost = focused;
		focused = null;
		const isFree = () =>
			[null, document.body, lost].includes(document.activeElement as HTMLElement | null);
		for (const target of next(path)) {
			if (!isFree()) return;
			target?.focus({ preventScroll: true });
		}
	};

	return { track, settle };
};
