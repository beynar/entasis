import { clampRange as clamp } from '$lib/utils/range.js';
import type { CropRotation, ImageCrop } from './imageCropper.props.js';

export type Size = { width: number; height: number };
export type Point = { x: number; y: number };
export type Rect = Point & Size;
export const directions = {
	nw: [-1, -1],
	n: [0, -1],
	ne: [1, -1],
	e: [1, 0],
	se: [1, 1],
	s: [0, 1],
	sw: [-1, 1],
	w: [-1, 0]
} as const;
export type Edge = keyof typeof directions;
export const edges = Object.keys(directions) as Edge[];
export const center = (r: Rect): Point => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
export const limits = (source: Size, angle: CropRotation): Rect => ({
	x: 0,
	y: 0,
	width: angle % 180 ? source.height : source.width,
	height: angle % 180 ? source.width : source.height
});
export const inverse = (angle: CropRotation): CropRotation => ((360 - angle) % 360) as CropRotation;
export function rotateRect(rect: Rect, source: Size, angle: CropRotation): Rect {
	const { x, y, width, height } = rect;
	const right = source.width - x - width,
		bottom = source.height - y - height;
	switch (angle) {
		case 90:
			return { x: bottom, y: x, width: height, height: width };
		case 180:
			return { x: right, y: bottom, width, height };
		case 270:
			return { x: y, y: right, width: height, height: width };
		default:
			return { x, y, width, height };
	}
}
export function sourceCrop(rect: Rect, source: Size, rotation: CropRotation): ImageCrop {
	return { ...rotateRect(rect, limits(source, rotation), inverse(rotation)), rotation };
}
export function move(rect: Rect, bounds: Rect, dx: number, dy: number): Rect {
	return {
		...rect,
		x: clamp(rect.x + dx, bounds.x, bounds.x + bounds.width - rect.width),
		y: clamp(rect.y + dy, bounds.y, bounds.y + bounds.height - rect.height)
	};
}
/** Reframe around the current center, preserving area when a new ratio allows it. */
export function fit(rect: Rect, bounds: Rect, ratio?: number): Rect {
	const pivot = center(rect);
	let width = clamp(rect.width, Math.min(1, bounds.width), bounds.width);
	let height = clamp(rect.height, Math.min(1, bounds.height), bounds.height);
	if (ratio) {
		width = Math.min(Math.sqrt(width * height * ratio), bounds.width, bounds.height * ratio);
		height = width / ratio;
	}
	return move({ x: pivot.x - width / 2, y: pivot.y - height / 2, width, height }, bounds, 0, 0);
}
export function cropFrame(source: Size, crop: ImageCrop | null, ratio?: number) {
	const rotation: CropRotation =
		crop?.rotation === 90 || crop?.rotation === 180 || crop?.rotation === 270 ? crop.rotation : 0;
	const bounds = limits(source, rotation);
	const initial = {
		x: bounds.width * 0.1,
		y: bounds.height * 0.1,
		width: bounds.width * 0.8,
		height: bounds.height * 0.8
	};
	const frame = fit(crop ? rotateRect(crop, source, rotation) : initial, bounds, ratio);
	return { rotation, bounds, frame };
}

/** Sides fix the opposite edge midpoint. Corners fix the opposite corner. */
export function resize(
	rect: Rect,
	edge: Edge,
	dx: number,
	dy: number,
	bounds: Rect,
	min: number,
	ratio?: number
): Rect {
	const [sx, sy] = directions[edge];
	const right = rect.x + rect.width,
		bottom = rect.y + rect.height;
	const maxX = bounds.x + bounds.width,
		maxY = bounds.y + bounds.height;
	if (!ratio) {
		const x = sx < 0 ? clamp(rect.x + dx, bounds.x, right - Math.min(min, rect.width)) : rect.x;
		const y = sy < 0 ? clamp(rect.y + dy, bounds.y, bottom - Math.min(min, rect.height)) : rect.y;
		const width =
			(sx > 0 ? clamp(right + dx, rect.x + Math.min(min, rect.width), maxX) : right) - x;
		const height =
			(sy > 0 ? clamp(bottom + dy, rect.y + Math.min(min, rect.height), maxY) : bottom) - y;
		return { x, y, width, height };
	}
	const ax = rect.x + (rect.width * (1 - sx)) / 2,
		ay = rect.y + (rect.height * (1 - sy)) / 2;
	const roomX =
		sx === 0 ? 2 * Math.min(ax - bounds.x, maxX - ax) : sx < 0 ? ax - bounds.x : maxX - ax;
	const roomY =
		sy === 0 ? 2 * Math.min(ay - bounds.y, maxY - ay) : sy < 0 ? ay - bounds.y : maxY - ay;
	const upper = Math.min(roomX, roomY * ratio);
	// Project the pointer delta onto the constrained diagonal, including one-axis handles.
	const delta = (sx * dx + (sy * dy) / ratio) / (sx * sx + (sy * sy) / (ratio * ratio));
	const width = clamp(
		rect.width + delta,
		Math.min(upper, rect.width, min * Math.max(1, ratio)),
		upper
	);
	const height = width / ratio;
	return { x: ax - (width * (1 - sx)) / 2, y: ay - (height * (1 - sy)) / 2, width, height };
}

export const contains = (view: Rect, rect: Rect) =>
	rect.x >= view.x - 1e-6 &&
	rect.y >= view.y - 1e-6 &&
	rect.x + rect.width <= view.x + view.width + 1e-6 &&
	rect.y + rect.height <= view.y + view.height + 1e-6;
// Zoom must leave at least one source pixel on each crop axis, even at an image edge.
export const maxZoom = (bounds: Rect, view: Rect, frame: Rect) =>
	Math.max(
		1,
		Math.min(
			16,
			(bounds.width / view.width) * frame.width,
			(bounds.height / view.height) * frame.height
		)
	);
/** Zoom around the original focal point while following the current pinch centroid. */
export function reframe(
	frame: Rect,
	view: Rect,
	bounds: Rect,
	factor: number,
	pivot: Point,
	delta: Point = { x: 0, y: 0 }
) {
	const zoom = clamp((bounds.width / view.width) * factor, 1, maxZoom(bounds, view, frame));
	const width = bounds.width / zoom,
		height = bounds.height / zoom;
	const ratio = width / view.width;
	const x = pivot.x - (pivot.x - view.x + delta.x) * ratio;
	const y = pivot.y - (pivot.y - view.y + delta.y) * ratio;
	const next = move({ x, y, width, height }, bounds, 0, 0);
	return {
		view: next,
		frame: {
			x: next.x + (frame.x - view.x) * ratio,
			y: next.y + (frame.y - view.y) * ratio,
			width: frame.width * ratio,
			height: frame.height * ratio
		}
	};
}
