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
/** Pixels a frame, and never so fast that a small scroller, on a phone, goes by unread. */
const speed = (distance: number, length: number) =>
	distance < EDGE ? Math.ceil(Math.min(18, length / 40) * (1 - Math.max(distance, 0) / EDGE)) : 0;

/**
 * Scrolls one step when a dragged pointer is near an edge that can be seen, and tells whether it
 * did. `x` or `y` left `null` does not scroll. `pace` slows the step down, or makes up for a late
 * frame.
 */
export const edgeScroll = (
	scroller: Element | null,
	x: number | null,
	y: number | null,
	pace = 1
) => {
	const target = scroller ?? document.scrollingElement ?? document.documentElement;
	const view = scroller?.getBoundingClientRect();
	const toward = (at: number | null, start = 0, end = Infinity, size: number) => {
		if (at === null) return 0;
		const [from, to] = [Math.max(start, 0), Math.min(end, size)];
		const step = -speed(at - from, to - from) || speed(to - at, to - from);
		return Math.sign(step) * Math.ceil(Math.abs(step) * pace);
	};
	const left = toward(x, view?.left, view?.right, window.innerWidth);
	const top = toward(y, view?.top, view?.bottom, window.innerHeight);
	if (!left && !top) return false;
	const { scrollLeft, scrollTop } = target;
	target.scrollBy({ left, top, behavior: 'instant' });
	return target.scrollLeft !== scrollLeft || target.scrollTop !== scrollTop;
};

/** What scrolls around an element, itself first, the page last (`null`). */
const scrollersOf = (element: Element) => {
	const found: (Element | null)[] = [null];
	const { body, documentElement } = element.ownerDocument;
	for (
		let node: Element | null = element;
		node && node !== body && node !== documentElement;
		node = node.parentElement
	) {
		const { overflowX, overflowY } = getComputedStyle(node);
		if (/auto|scroll|overlay/.test(overflowY + overflowX)) found.splice(-1, 0, node);
	}
	return found;
};

/** The speed of a drag that just reached an edge grows to its own over this time. */
const EASE_IN = 400;

/**
 * What a reordering gesture needs while it lasts: it scrolls near an edge, and hears of the page
 * moving under a pointer at rest. Returns what stops both.
 */
export const dragSession = ({
	element,
	pointer,
	onScroll
}: {
	/** What is dragged over: whatever scrolls around it does. */
	element: () => Element;
	/** Where the pointer is, along the axes that may scroll. */
	pointer: () => [x: number | null, y: number | null];
	onScroll: () => void;
}): (() => void) => {
	let around: Element | null = null;
	let scrollers: (Element | null)[] = [];
	let last = performance.now();
	let since = 0;
	const step = (now: number) => {
		if (around !== element()) scrollers = scrollersOf((around = element()));
		const frames = Math.min(Math.max((now - last) / 16.7, 0), 3);
		const pace = frames * Math.min((now - (since || now)) / EASE_IN, 1);
		last = now;
		const at = pointer();
		let [x, y] = at;
		for (const scroller of scrollers) {
			if (x !== null && edgeScroll(scroller, x, null, pace || 0.01)) x = null;
			if (y !== null && edgeScroll(scroller, null, y, pace || 0.01)) y = null;
		}
		since = x !== at[0] || y !== at[1] ? since || now : 0;
		frame = requestAnimationFrame(step);
	};
	let frame = requestAnimationFrame(step);
	const offScroll = on(window, 'scroll', onScroll, { capture: true, passive: true });
	return () => {
		cancelAnimationFrame(frame);
		offScroll();
	};
};
