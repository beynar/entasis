import { on } from 'svelte/events';

/** The nearest ancestor that scrolls now, or `null` for the page. */
export const findScroller = (element: Element): HTMLElement | null => {
	const { body, documentElement } = element.ownerDocument;
	for (
		let node = element.parentElement;
		node && node !== body && node !== documentElement;
		node = node.parentElement
	) {
		const { overflowX, overflowY } = getComputedStyle(node);
		if (
			/(auto|scroll|overlay)/.test(overflowY + overflowX) &&
			(node.scrollHeight > node.clientHeight || node.scrollWidth > node.clientWidth)
		)
			return node;
	}
	return null;
};

const EDGE = 48;
const speed = (distance: number) => (distance < EDGE ? Math.ceil(18 * (1 - distance / EDGE)) : 0);

/** Scrolls one step when a dragged pointer is near an edge. `x` or `y` left `null` does not scroll. */
export const edgeScroll = (scroller: HTMLElement | null, x: number | null, y: number | null) => {
	const view = scroller?.getBoundingClientRect() ?? {
		top: 0,
		left: 0,
		bottom: window.innerHeight,
		right: window.innerWidth
	};
	const toward = (at: number | null, start: number, end: number) =>
		at === null ? 0 : -speed(at - start) || speed(end - at);
	const left = toward(x, view.left, view.right);
	const top = toward(y, view.top, view.bottom);
	if (left || top) (scroller ?? window).scrollBy(left, top);
};

/**
 * What a reordering gesture needs while it lasts: it scrolls near an edge, hears of the page moving
 * under a pointer at rest, and Escape ends it. Returns what stops all of it.
 */
export const dragSession = ({
	element,
	pointer,
	onScroll,
	onEscape
}: {
	element: Element;
	/** Where the pointer is, along the axes that may scroll. */
	pointer: () => [x: number | null, y: number | null];
	onScroll: () => void;
	onEscape: () => void;
}): (() => void) => {
	const scroller = findScroller(element);
	const step = () => {
		edgeScroll(scroller, ...pointer());
		frame = requestAnimationFrame(step);
	};
	let frame = requestAnimationFrame(step);
	const offScroll = on(window, 'scroll', onScroll, { capture: true, passive: true });
	const offKey = on(
		window,
		'keydown',
		(event) => {
			if (event.key !== 'Escape') return;
			event.preventDefault();
			event.stopPropagation();
			onEscape();
		},
		{ capture: true }
	);
	return () => {
		cancelAnimationFrame(frame);
		offScroll();
		offKey();
	};
};
