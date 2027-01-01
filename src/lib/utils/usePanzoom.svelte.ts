/* eslint-disable svelte/prefer-svelte-reactivity -- listener cleanup set is non-reactive */
import { onDestroy, untrack } from 'svelte';

export interface PanzoomOptions {
	minZoom?: number;
	maxZoom?: number;
	zoomSpeed?: number;
	doubleClickScale?: number;
	initialScale?: number;
	initialX?: number;
	initialY?: number;
	activateMouseWheel?: boolean;
	touchPan?: boolean;
}

const INTERACTIVE = new Set([
	'button',
	'a',
	'input',
	'textarea',
	'select',
	'label',
	'summary',
	'details'
]);
const r3 = (v: number) => Math.round(v * 1000) / 1000;

export const usePanzoom = (opts: PanzoomOptions = {}) => {
	let x = opts.initialX ?? 0;
	let y = opts.initialY ?? 0;
	let scale = opts.initialScale ?? 1;
	const minZoom = opts.minZoom ?? 0.1;
	const maxZoom = opts.maxZoom ?? Number.POSITIVE_INFINITY;
	const zoomSpeed = opts.zoomSpeed ?? 1;
	const doubleClickScale = opts.doubleClickScale ?? 1.75;

	let node: HTMLElement | SVGSVGElement | null = null;
	let eventTarget: HTMLElement | null = null;
	const listeners = new Set<() => void>();

	let dragging = false;
	let lastX = 0;
	let lastY = 0;
	let dragCleanups: Array<() => void> = [];
	let touchMode: 'none' | 'pan' | 'pinch' = 'none';
	let pinchDist = 0;

	const clampScale = (s: number) => Math.min(Math.max(s, minZoom), maxZoom);
	const ownerEl = () => (eventTarget ?? node?.parentElement ?? node) as HTMLElement;

	const addListener = <E extends Event>(
		target: EventTarget,
		type: string,
		fn: (e: E) => void,
		options?: AddEventListenerOptions
	) => {
		target.addEventListener(type, fn as EventListener, options);
		const off = () => target.removeEventListener(type, fn as EventListener, options);
		listeners.add(off);
		return off;
	};

	const destroy = () => {
		listeners.forEach((off) => off());
		listeners.clear();
		dragCleanups = [];
	};
	onDestroy(destroy);

	const apply = () => {
		if (!node) return;
		scale = r3(clampScale(scale));
		x = r3(x);
		y = r3(y);
		const s = (node as HTMLElement).style;
		s.transformOrigin = '0 0';
		s.willChange = 'transform';
		s.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
	};

	const zoomAt = (clientX: number, clientY: number, factor: number) => {
		if (!node || !Number.isFinite(factor) || factor === 1) return;
		const nextScale = clampScale(scale * factor);
		const ratio = nextScale / scale;
		if (ratio === 1) return;
		const rect = ownerEl().getBoundingClientRect();
		x = ratio * x + (1 - ratio) * (clientX - rect.left);
		y = ratio * y + (1 - ratio) * (clientY - rect.top);
		scale = nextScale;
		apply();
	};

	const zoomBy = (factor: number) => {
		if (!node) return;
		const r = ownerEl().getBoundingClientRect();
		zoomAt(r.left + r.width / 2, r.top + r.height / 2, factor);
	};

	const onWheel = (e: WheelEvent) => {
		if (!opts.activateMouseWheel || !node) return;
		e.preventDefault();
		e.stopPropagation();
		const dy = e.deltaY * (e.deltaMode ? 100 : 1);
		zoomAt(
			e.clientX,
			e.clientY,
			1 - Math.sign(dy) * Math.min(0.25, Math.abs((zoomSpeed * dy) / 128))
		);
	};

	const onDblClick = (e: MouseEvent) => {
		const t = e.target as Element | null;
		if (node && t && t !== node && !(node as Element).contains(t)) return;
		if (
			t &&
			(t.closest('[data-panzoom-ignore]') ||
				INTERACTIVE.has(t.tagName.toLowerCase()) ||
				(t as HTMLElement).isContentEditable)
		) {
			return;
		}
		e.preventDefault();
		zoomBy(doubleClickScale);
	};

	const onDragMove = (e: MouseEvent) => {
		if (!dragging) return;
		x += e.clientX - lastX;
		y += e.clientY - lastY;
		lastX = e.clientX;
		lastY = e.clientY;
		apply();
	};

	const endDrag = () => {
		dragging = false;
		if (node) (node as HTMLElement).style.cursor = 'grab';
		for (const off of dragCleanups.splice(0)) {
			off();
			listeners.delete(off);
		}
	};

	const startDrag = (e: MouseEvent) => {
		if (e.button !== 0 || (e.target as Element | null)?.closest('[data-panzoom-ignore]')) return;
		dragging = true;
		lastX = e.clientX;
		lastY = e.clientY;
		e.preventDefault();
		if (node) (node as HTMLElement).style.cursor = 'grabbing';
		dragCleanups = [
			addListener(window, 'mousemove', onDragMove, { passive: false }),
			addListener(window, 'mouseup', endDrag, { passive: true })
		];
	};

	const onTouchMove = (e: TouchEvent) => {
		if (!node) return;
		if (touchMode === 'pan' && e.touches.length === 1) {
			const t = e.touches[0];
			x += t.clientX - lastX;
			y += t.clientY - lastY;
			lastX = t.clientX;
			lastY = t.clientY;
			apply();
			e.preventDefault();
		} else if (touchMode === 'pinch' && e.touches.length >= 2) {
			const [t1, t2] = [e.touches[0], e.touches[1]];
			const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
			zoomAt(
				(t1.clientX + t2.clientX) / 2,
				(t1.clientY + t2.clientY) / 2,
				dist / (pinchDist || dist)
			);
			pinchDist = dist;
			e.preventDefault();
		}
	};

	const onTouchEnd = () => {
		touchMode = 'none';
		pinchDist = 0;
	};

	const onTouchStart = (e: TouchEvent) => {
		if (!node || (e.target as Element | null)?.closest('[data-panzoom-ignore]')) return;
		if (e.touches.length === 1) {
			if (!opts.touchPan) return;
			touchMode = 'pan';
			lastX = e.touches[0].clientX;
			lastY = e.touches[0].clientY;
		} else if (e.touches.length >= 2) {
			touchMode = 'pinch';
			pinchDist = Math.hypot(
				e.touches[0].clientX - e.touches[1].clientX,
				e.touches[0].clientY - e.touches[1].clientY
			);
		}
		e.preventDefault();
		addListener(window, 'touchmove', onTouchMove, { passive: false });
		addListener(window, 'touchend', onTouchEnd, { passive: true });
		addListener(window, 'touchcancel', onTouchEnd, { passive: true });
	};

	return {
		attach: (target: HTMLElement | SVGSVGElement) =>
			untrack(() => {
				node = target;
				eventTarget = (target.parentElement as HTMLElement | null) ?? (target as HTMLElement);
				apply();
				addListener(eventTarget, 'mousedown', startDrag, { passive: false });
				addListener(eventTarget, 'wheel', onWheel, { passive: false, capture: true });
				addListener(eventTarget, 'dblclick', onDblClick, { passive: false });
				addListener(eventTarget, 'touchstart', onTouchStart, { passive: false });
				const s = eventTarget.style;
				s.userSelect = 'none';
				s.touchAction = opts.touchPan ? 'none' : '';
				s.cursor = 'grab';
				s.overscrollBehavior = 'contain';
				if (typeof SVGSVGElement !== 'undefined' && target instanceof SVGSVGElement) {
					(node.style as CSSStyleDeclaration).transformBox = 'fill-box';
				}
				return destroy;
			}),
		/** Shows the whole of it, centred. `max` is the scale it does not grow past. */
		zoomToFit: (padding = 0.05, max = Infinity) => {
			if (!node?.parentElement) return;
			const pr = node.parentElement.getBoundingClientRect();
			const nr = node.getBoundingClientRect();
			const nw = nr.width / scale || 0;
			const nh = nr.height / scale || 0;
			const tw = pr.width * (1 - 2 * padding);
			const th = pr.height * (1 - 2 * padding);
			if (nw <= 0 || nh <= 0 || tw <= 0 || th <= 0) return;
			scale = clampScale(Math.min(tw / nw, th / nh, max));
			x = y = 0;
			apply();
			const after = node.getBoundingClientRect();
			x = pr.left + (pr.width - after.width) / 2 - after.left;
			y = pr.top + (pr.height - after.height) / 2 - after.top;
			apply();
		},
		zoomIn: (factor = 1.25) => zoomBy(factor),
		zoomOut: (factor = 1.25) => {
			if (factor > 0) zoomBy(1 / factor);
		},
		zoomBy,
		get transform() {
			return { x, y, scale } as const;
		}
	};
};
