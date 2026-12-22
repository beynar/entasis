import { on } from 'svelte/events';
import type { Attachment } from 'svelte/attachments';
import {
	move,
	reframe,
	resize,
	type Edge,
	type Point,
	type Rect
} from './imageCropper.geometry.js';

type Snapshot = { view: Rect; frame: Rect; bounds: Rect; ratio?: number };
type Contact = Point & { distance: number };

/** All deltas are relative to the start of this gesture. Adding or removing a finger
 * starts the next gesture at the current crop, so a pinch can turn straight into a pan. */
export function cropGesture(options: {
	read: () => Snapshot;
	change: (frame: Rect, view: Rect) => void;
	active: (dragging: boolean) => void;
}): Attachment<HTMLElement> {
	return (node) => {
		const points = new Map<number, Point>();
		let box: DOMRect;
		let start: Snapshot & Contact & { unit: number; handle: Edge | 'move' | 'pan' };
		let frame = 0;
		function contact(): Contact {
			const [a, b] = points.values();
			return b
				? {
						x: (a.x + b.x) / 2,
						y: (a.y + b.y) / 2,
						distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
					}
				: { ...a, distance: 1 };
		}
		function begin(handle: typeof start.handle) {
			const state = options.read();
			start = { ...state, ...contact(), unit: state.view.width / box.width, handle };
		}
		function apply() {
			frame = 0;
			const now = contact();
			const { handle, unit, frame: rect, view, bounds } = start;
			const dx = (now.x - start.x) * unit,
				dy = (now.y - start.y) * unit;
			if (points.size === 2 || handle === 'pan') {
				const pivot = {
					x: view.x + (start.x - box.left) * unit,
					y: view.y + (start.y - box.top) * unit
				};
				const next = reframe(rect, view, bounds, now.distance / start.distance, pivot, {
					x: dx,
					y: dy
				});
				options.change(next.frame, next.view);
			} else {
				const next =
					handle === 'move'
						? move(rect, view, dx, dy)
						: resize(rect, handle, dx, dy, view, 48 * unit, start.ratio);
				options.change(next, view);
			}
		}
		function flush() {
			if (!frame) return;
			cancelAnimationFrame(frame);
			apply();
		}
		function down(event: PointerEvent) {
			if (event.defaultPrevented || event.button !== 0 || points.size >= 2) return;
			flush();
			if (!points.size) box = node.getBoundingClientRect();
			if (!box.width) return;
			const target = (event.target as Element).closest<HTMLElement>('[data-handle]');
			if (!points.size) target?.focus({ preventScroll: true });
			event.preventDefault();
			node.setPointerCapture(event.pointerId);
			points.set(event.pointerId, { x: event.clientX, y: event.clientY });
			begin((target?.dataset.handle as Edge | 'move') ?? 'pan');
			options.active(true);
		}
		function drag(event: PointerEvent) {
			if (!points.has(event.pointerId)) return;
			points.set(event.pointerId, { x: event.clientX, y: event.clientY });
			if (!frame) frame = requestAnimationFrame(apply);
		}
		function finish(event: PointerEvent) {
			if (!points.has(event.pointerId)) return;
			flush();
			points.delete(event.pointerId);
			if (points.size) begin('pan');
			else options.active(false);
		}
		const cleanups = [
			on(node, 'pointerdown', down),
			on(node, 'pointermove', drag),
			on(node, 'pointerup', finish),
			on(node, 'pointercancel', finish),
			on(node, 'lostpointercapture', finish)
		];
		return () => {
			cleanups.forEach((cleanup) => cleanup());
			cancelAnimationFrame(frame);
			for (const id of points.keys())
				if (node.hasPointerCapture(id)) node.releasePointerCapture(id);
			if (points.size) options.active(false);
		};
	};
}
