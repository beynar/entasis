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
const speed = (distance: number) =>
	distance < EDGE ? Math.ceil(18 * (1 - Math.max(distance, 0) / EDGE)) : 0;

/**
 * Scrolls one step when a dragged pointer is near an edge that can be seen, and tells whether it
 * did. `x` or `y` left `null` does not scroll.
 */
export const edgeScroll = (scroller: Element | null, x: number | null, y: number | null) => {
	const target = scroller ?? document.scrollingElement ?? document.documentElement;
	const view = scroller?.getBoundingClientRect();
	const toward = (at: number | null, start = 0, end = Infinity, size: number) =>
		at === null ? 0 : -speed(at - Math.max(start, 0)) || speed(Math.min(end, size) - at);
	const left = toward(x, view?.left, view?.right, window.innerWidth);
	const top = toward(y, view?.top, view?.bottom, window.innerHeight);
	if (!left && !top) return false;
	const { scrollLeft, scrollTop } = target;
	target.scrollBy({ left, top, behavior: 'instant' });
	return target.scrollLeft !== scrollLeft || target.scrollTop !== scrollTop;
};

/**
 * What a reordering gesture needs while it lasts: it scrolls near an edge, and hears of the page
 * moving under a pointer at rest. Returns what stops both.
 */
export const dragSession = ({
	element,
	pointer,
	onScroll
}: {
	element: Element;
	/** Where the pointer is, along the axes that may scroll. */
	pointer: () => [x: number | null, y: number | null];
	onScroll: () => void;
}): (() => void) => {
	const scroller = findScroller(element);
	const step = () => {
		edgeScroll(scroller, ...pointer());
		frame = requestAnimationFrame(step);
	};
	let frame = requestAnimationFrame(step);
	const offScroll = on(window, 'scroll', onScroll, { capture: true, passive: true });
	return () => {
		cancelAnimationFrame(frame);
		offScroll();
	};
};
