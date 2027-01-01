import { untrack } from 'svelte';
import { beforePaint } from './layoutPhase.js';
import { prefersReducedMotion } from './motion.svelte.js';

// Only bridge a client-side navigation. Nothing is written during SSR and an
// abandoned key expires quickly without retaining the previous component.
const handoffs = new WeakMap<Document, Map<string, { style: string }>>();
function savePosition(doc: Document, key: string, style: string) {
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- a one-use position, never reactive
	const pending = handoffs.get(doc) ?? new Map<string, { style: string }>();
	handoffs.set(doc, pending);
	const position = { style };
	pending.set(key, position);
	setTimeout(() => {
		if (pending.get(key) === position) pending.delete(key);
	}, 1000);
}

export type IndicatorBox = { x: number; y: number; width: number; height: number };

const scaleOf = (rendered: number, offset: number) =>
	offset > 0 && rendered > 0 && Math.abs(rendered - offset) >= 1 ? rendered / offset : 1;

export const measureIndicatorBox = (element: HTMLElement): IndicatorBox => {
	const parent = element.offsetParent;
	if (!(parent instanceof HTMLElement)) {
		return {
			x: element.offsetLeft,
			y: element.offsetTop,
			width: element.offsetWidth,
			height: element.offsetHeight
		};
	}
	const box = element.getBoundingClientRect();
	const frame = parent.getBoundingClientRect();
	const sx = scaleOf(frame.width, parent.offsetWidth);
	const sy = scaleOf(frame.height, parent.offsetHeight);
	return {
		x: (box.left - frame.left) / sx - parent.clientLeft + parent.scrollLeft,
		y: (box.top - frame.top) / sy - parent.clientTop + parent.scrollTop,
		width: box.width / sx,
		height: box.height / sy
	};
};

type SlidingIndicatorOptions = {
	activeIndex: () => number;
	getStyle: (element: HTMLElement) => string;
	observe?: () => unknown;
	continuityKey?: () => string | undefined;
};

const hasLayoutEngine = (element: HTMLElement) => {
	const rect = element.ownerDocument.documentElement.getBoundingClientRect();
	return rect.width > 0 || rect.height > 0;
};

const isLaidOut = (element: HTMLElement) => {
	if (!hasLayoutEngine(element)) return true;
	const rect = element.getBoundingClientRect();
	return rect.width > 0 && rect.height > 0;
};

export const useSlidingIndicator = (options: SlidingIndicatorOptions) => {
	const items: Array<HTMLElement | undefined> = [];
	let indicatorNode: HTMLElement | undefined;
	let ro: ResizeObserver | undefined;
	let resizeFrame: number | undefined;
	let f1: number | undefined;
	let f2: number | undefined;
	let style = $state('');
	let placedIndex = -1;
	let activeKey: string | undefined;
	let painted: string | undefined;
	let destination: string | undefined;
	let isHydrated = $state(false);
	let isReady = $state(false);
	let isVisible = $state(false);
	let isSliding = $state(false);

	const cancelFrames = () => {
		if (f1 !== undefined) cancelAnimationFrame(f1);
		if (f2 !== undefined) cancelAnimationFrame(f2);
		f1 = f2 = undefined;
	};

	const cancelResizeFrame = () => {
		if (resizeFrame !== undefined) {
			cancelAnimationFrame(resizeFrame);
			resizeFrame = undefined;
		}
	};

	const flushIndicator = () => {
		if (indicatorNode?.isConnected) void getComputedStyle(indicatorNode).transform;
	};

	// A slide lasts while the indicator's own transitions run; one that never started (no motion)
	// is over at the next frame.
	const settleSlide = () => {
		const running = indicatorNode?.getAnimations?.() ?? [];
		if (!running.some((animation) => 'transitionProperty' in animation)) isSliding = false;
	};

	const slideTo = (nextStyle: string) => {
		style = nextStyle;
		isSliding = true;
		requestAnimationFrame(settleSlide);
	};

	const resetUnlaidOut = () => {
		if (style !== '') style = '';
		destination = undefined;
		placedIndex = -1;
		isHydrated = isVisible = isReady = isSliding = false;
		cancelFrames();
	};

	const armReady = () => {
		cancelFrames();
		f1 = requestAnimationFrame(() => {
			f1 = undefined;
			const index = options.activeIndex();
			const el = index >= 0 ? items[index] : undefined;
			if (!el || !isLaidOut(el)) {
				if (index >= 0) resetUnlaidOut();
				return;
			}
			// If layout shifted before first paint (e.g. font swap or pane settle), snap silently
			// while transitions are still off and defer arming until the settled box has painted.
			if (destination === undefined) {
				const settled = options.getStyle(el);
				if (settled !== style) {
					style = settled;
					armReady();
					return;
				}
			}
			flushIndicator();
			f2 = requestAnimationFrame(() => {
				f2 = undefined;
				const current = options.activeIndex();
				const currentEl = current >= 0 ? items[current] : undefined;
				if (!currentEl || !isLaidOut(currentEl)) {
					if (current >= 0) resetUnlaidOut();
					return;
				}
				if (destination === undefined) {
					const settled = options.getStyle(currentEl);
					if (settled !== style) {
						style = settled;
						armReady();
						return;
					}
				}
				flushIndicator();
				isReady = true;
				if (destination !== undefined) {
					slideTo(destination);
					destination = undefined;
				}
			});
		});
	};

	const schedulePlace = () => {
		if (typeof requestAnimationFrame !== 'function') {
			place(options.activeIndex(), false);
			return;
		}
		if (resizeFrame !== undefined) return;
		resizeFrame = requestAnimationFrame(() => {
			resizeFrame = undefined;
			place(options.activeIndex(), false);
		});
	};

	let pendingPlace: (() => void) | undefined;
	/** Places it before the next paint, with every other indicator that asked. */
	const requestPlace = (animate = false) => {
		pendingPlace?.();
		pendingPlace = beforePaint(() => {
			pendingPlace = undefined;
			const index = untrack(options.activeIndex);
			const el = index >= 0 ? items[index] : undefined;
			const box = el && isLaidOut(el) ? options.getStyle(el) : undefined;
			return () => untrack(() => place(index, animate, box));
		});
	};

	const place = (index = options.activeIndex(), animate = false, measured?: string) => {
		if (index < 0) {
			if (style !== '') style = '';
			destination = undefined;
			placedIndex = -1;
			isVisible = isReady = isSliding = false;
			cancelFrames();
			return;
		}
		const el = items[index];
		if (!el) return;
		if (measured === undefined && !isLaidOut(el)) {
			resetUnlaidOut();
			return;
		}
		const nextStyle = measured ?? options.getStyle(el);
		activeKey = options.continuityKey?.();
		if (!isHydrated && activeKey) {
			const pending = handoffs.get(el.ownerDocument);
			const previous = pending?.get(activeKey);
			pending?.delete(activeKey);
			if (previous && !prefersReducedMotion() && previous.style !== nextStyle) {
				style = previous.style;
				destination = nextStyle;
			}
		}
		const selectionMoved = animate && isReady && placedIndex >= 0 && placedIndex !== index;
		if (selectionMoved) cancelResizeFrame();
		placedIndex = index;
		if (destination !== undefined) {
			destination = nextStyle;
		} else if (style !== nextStyle) {
			if (selectionMoved) {
				slideTo(nextStyle);
			} else {
				// Non-selection reflows (resize, font swap, reveal) snap without sliding.
				isReady = false;
				style = nextStyle;
			}
		}
		isVisible = isHydrated = true;
		if (!isReady && f1 === undefined && f2 === undefined) {
			armReady();
		}
	};

	$effect(() => {
		const index = options.activeIndex();
		options.observe?.();
		if (placedIndex < 0) requestPlace();
		else untrack(() => place(index, placedIndex !== index));
	});

	return {
		// Always attached so `flushIndicator` can commit non-transitioned styles in WebKit before
		// transitions arm. Continuity sampling only runs when a `continuityKey` is active.
		indicatorReference: (node: HTMLElement) => {
			indicatorNode = node;
			let frame: number | undefined;
			const sample = () => {
				if (!node.isConnected) return;
				if (!node.getAnimations().some((a) => 'transitionProperty' in a)) {
					frame = undefined;
					painted = undefined;
					return;
				}
				const css = getComputedStyle(node);
				painted = `transform:${css.transform};width:${css.width};height:${css.height}`;
				frame = requestAnimationFrame(sample);
			};
			const start = () => {
				if (options.continuityKey?.() && frame === undefined) sample();
			};
			node.addEventListener('transitionrun', start);
			node.addEventListener('transitionend', settleSlide);
			node.addEventListener('transitioncancel', settleSlide);
			return () => {
				if (indicatorNode === node) indicatorNode = undefined;
				if (frame !== undefined) cancelAnimationFrame(frame);
				node.removeEventListener('transitionrun', start);
				node.removeEventListener('transitionend', settleSlide);
				node.removeEventListener('transitioncancel', settleSlide);
			};
		},
		containerReference: (node: HTMLElement) =>
			untrack(() => {
				ro = new ResizeObserver(schedulePlace);
				ro.observe(node);
				for (const el of items) if (el) ro.observe(el);
				requestPlace();
				return () => {
					pendingPlace?.();
					if (activeKey && style && isVisible)
						savePosition(node.ownerDocument, activeKey, painted ?? style);
					ro?.disconnect();
					ro = undefined;
					cancelResizeFrame();
					cancelFrames();
				};
			}),
		itemReference: (index: number) => (node: HTMLElement) =>
			untrack(() => {
				items[index] = node;
				ro?.observe(node);
				if (index === options.activeIndex()) requestPlace();
				return () => {
					ro?.unobserve(node);
					items[index] = undefined;
				};
			}),
		get style() {
			return style;
		},
		get isHydrated() {
			return isHydrated;
		},
		get isReady() {
			return isReady;
		},
		get isVisible() {
			return isVisible;
		},
		/**
		 * True from a selection change until the indicator has arrived. The items it passes under
		 * need a compositing layer of their own for that time (`will-change: transform`): inside
		 * nested scroll containers, WebKit otherwise draws a sliding `transform` over siblings that
		 * are above it in paint order, and hides their labels.
		 */
		get isSliding() {
			return isSliding;
		}
	};
};
