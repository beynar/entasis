import { test, expect } from 'vitest';
import {
	center,
	contains,
	cropFrame,
	directions,
	edges,
	limits,
	reframe,
	resize,
	sourceCrop
} from './imageCropper.geometry.js';
const source = { width: 800, height: 500 };
const bounds = limits(source, 0);
const region = { x: 51, y: 84, width: 230, height: 120 };

test('a rotated crop still refers to the same original pixels', () => {
	for (const rotation of [0, 90, 180, 270] as const) {
		const crop = { ...region, rotation };
		const { frame } = cropFrame(source, crop);
		expect(sourceCrop(frame, source, rotation)).toEqual(crop);
	}
});
test('all eight handles stay inside the photo, preserve a fixed ratio and anchor the opposite side', () => {
	for (const ratio of [undefined, 1, 16 / 9, 2 / 3]) {
		const frame = cropFrame(source, null, ratio).frame;
		for (const edge of edges) {
			const [sx, sy] = directions[edge];
			const anchor = (rect: typeof frame) => [
				center(rect).x - (sx * rect.width) / 2,
				center(rect).y - (sy * rect.height) / 2
			];
			for (const distance of [-2000, -10, 10, 2000]) {
				const next = resize(frame, edge, sx * distance, sy * distance, bounds, 50, ratio);
				expect(contains(bounds, next)).toBe(true);
				expect(Math.min(next.width, next.height)).toBeGreaterThanOrEqual(49.99);
				if (ratio) expect(next.width / next.height).toBeCloseTo(ratio);
				if (!sx && !ratio) expect(next.width).toBeCloseTo(frame.width);
				if (!sy && !ratio) expect(next.height).toBeCloseTo(frame.height);
				anchor(next).forEach((value, i) => expect(value).toBeCloseTo(anchor(frame)[i]));
			}
		}
	}
});
test('zoom, pan and unzoom keep the visible frame fixed and within the original', () => {
	const first = reframe(region, bounds, bounds, 2, center(region));
	expect(center(first.frame)).toEqual(center(region));
	const pan = reframe(first.frame, first.view, bounds, 1, center(first.frame), { x: 999, y: -999 });
	expect(contains(bounds, pan.view)).toBe(true);
	expect(contains(pan.view, pan.frame)).toBe(true);
	const last = reframe(pan.frame, pan.view, bounds, 0.01, center(pan.frame));
	expect(last.view).toEqual(bounds);
	expect(last.frame).toEqual(region);
});
test('zoom near a corner never reports a fraction of a source pixel', () => {
	const frame = { x: 799, y: 498, width: 1, height: 2 };
	const result = reframe(frame, bounds, bounds, 12, center(frame));
	expect(result.frame).toEqual(frame);
	expect(result.view).toEqual(bounds);
});
