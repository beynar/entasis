import { untrack } from 'svelte';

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
};

export const useSlidingIndicator = (options: SlidingIndicatorOptions) => {
	const items: Array<HTMLElement | undefined> = [];
	let ro: ResizeObserver | undefined;
	let resizeFrame: number | undefined;
	let f1: number | undefined;
	let f2: number | undefined;
	let style = $state('');
	let isHydrated = $state(false);
	let isReady = $state(false);
	let isVisible = $state(false);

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

	const schedulePlace = () => {
		if (typeof requestAnimationFrame !== 'function') {
			place();
			return;
		}
		if (resizeFrame !== undefined) return;
		resizeFrame = requestAnimationFrame(() => {
			resizeFrame = undefined;
			place();
		});
	};

	const place = (index = options.activeIndex()) => {
		if (index < 0) {
			if (style !== '') style = '';
			isVisible = isReady = false;
			cancelFrames();
			return;
		}
		const el = items[index];
		if (!el) return;
		const nextStyle = options.getStyle(el);
		if (style !== nextStyle) style = nextStyle;
		isVisible = isHydrated = true;
		if (!isReady && f1 === undefined && f2 === undefined) {
			f1 = requestAnimationFrame(() => {
				f1 = undefined;
				f2 = requestAnimationFrame(() => {
					f2 = undefined;
					isReady = true;
				});
			});
		}
	};

	$effect(() => {
		const index = options.activeIndex();
		options.observe?.();
		untrack(() => place(index));
	});

	return {
		containerReference: (node: HTMLElement) =>
			untrack(() => {
				ro = new ResizeObserver(schedulePlace);
				ro.observe(node);
				for (const el of items) if (el) ro.observe(el);
				place();
				return () => {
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
				place();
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
		}
	};
};
