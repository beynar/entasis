import { describe, expect, test } from 'vitest';
import {
	compactLayout,
	constrainPosition,
	deriveLayout,
	dndGridAspectRatio,
	dndGridRegion,
	dndGridSnap,
	findFreeSpace,
	isOwnedAt,
	layoutAt,
	normalizeItem,
	placeItem,
	rectsCollide,
	resetLayoutAt,
	resizeRect,
	writeLayoutAt,
	type DndGridConstraintContext,
	type DndGridItem
} from './dndGrid.engine.js';

const item = (
	id: string,
	x: number,
	y: number,
	w: number,
	h: number,
	extra: Partial<DndGridItem> = {}
) => ({ id, x, y, w, h, ...extra }) satisfies DndGridItem;

const overlaps = (layout: readonly DndGridItem[]) =>
	layout.some((a, i) => layout.some((b, j) => i < j && rectsCollide(a, b)));

const context = (extra: Partial<DndGridConstraintContext> = {}): DndGridConstraintContext => ({
	columns: 12,
	maxRows: Infinity,
	columnWidth: 50,
	rowHeight: 50,
	gap: 10,
	layout: [],
	...extra
});

describe('compactLayout', () => {
	test('vertical packing floats items up and keeps unmoved items', () => {
		const a = item('a', 0, 0, 4, 2);
		const b = item('b', 0, 5, 4, 2);
		const c = item('c', 4, 3, 4, 1);
		const next = compactLayout([a, b, c], 'vertical', 12);
		expect(next[0]).toBe(a);
		expect(next[1]).toMatchObject({ x: 0, y: 2 });
		expect(next[2]).toMatchObject({ x: 4, y: 0 });
	});

	test('an item stored however far down comes back up at once', () => {
		const next = compactLayout(
			[item('a', 0, Number.MAX_SAFE_INTEGER, 4, 2), item('b', 0, 0, 4, 2), item('c', 4, 1e9, 4, 1)],
			'vertical',
			12
		);
		expect(next.map(({ y }) => y)).toEqual([2, 0, 0]);
	});

	test('horizontal packing slides items toward the start', () => {
		const next = compactLayout([item('a', 3, 0, 2, 1), item('b', 9, 0, 2, 1)], 'horizontal', 12);
		expect(next.map(({ x }) => x)).toEqual([0, 2]);
	});

	test('static items stay and others pack around them', () => {
		const next = compactLayout(
			[item('s', 0, 1, 12, 1, { static: true }), item('a', 0, 4, 12, 2)],
			'vertical',
			12
		);
		expect(next[0]).toMatchObject({ y: 1 });
		expect(next[1]).toMatchObject({ y: 2 });
	});

	test('horizontal packing wraps an item past the inline end onto the next row', () => {
		const next = compactLayout([item('a', 0, 0, 4, 1), item('b', 4, 0, 3, 1)], 'horizontal', 6);
		expect(next[1].x + next[1].w).toBeLessThanOrEqual(6);
		expect(overlaps(next)).toBe(false);
	});

	test('none leaves the layout alone', () => {
		const layout = [item('a', 0, 5, 2, 2)];
		expect(compactLayout(layout, 'none', 12)[0]).toBe(layout[0]);
	});
});

describe('placeItem', () => {
	const options = { columns: 12 };

	test('a move pushes what it lands on and the layout stays free of overlaps', () => {
		const layout = [item('a', 0, 0, 4, 2), item('b', 4, 0, 4, 2), item('c', 8, 0, 4, 2)];
		const next = placeItem(layout, 'a', { x: 4, y: 0, w: 4, h: 2 }, options)!;
		expect(next.find((i) => i.id === 'a')).toMatchObject({ x: 4, y: 0 });
		expect(overlaps(next)).toBe(false);
		expect(next.find((i) => i.id === 'c')).toBe(layout[2]);
	});

	test('dragging an item up over another swaps them', () => {
		const layout = [item('a', 0, 0, 4, 2), item('b', 0, 2, 4, 2)];
		const next = placeItem(layout, 'b', { x: 0, y: 0, w: 4, h: 2 }, options)!;
		expect(next.find((i) => i.id === 'b')).toMatchObject({ y: 0 });
		expect(next.find((i) => i.id === 'a')).toMatchObject({ y: 2 });
	});

	test('block refuses a move onto another item', () => {
		const layout = [item('a', 0, 0, 4, 2), item('b', 4, 0, 4, 2)];
		expect(
			placeItem(layout, 'a', { x: 2, y: 0, w: 4, h: 2 }, { ...options, collision: 'block' })
		).toBeNull();
		expect(
			placeItem(
				layout,
				'a',
				{ x: 0, y: 3, w: 4, h: 2 },
				{ ...options, collision: 'block', compact: 'none' }
			)
		).not.toBeNull();
	});

	test('overlap lets items overlap without packing', () => {
		const layout = [item('a', 0, 0, 4, 2), item('b', 4, 0, 4, 2)];
		const next = placeItem(
			layout,
			'a',
			{ x: 2, y: 3, w: 4, h: 2 },
			{ ...options, collision: 'overlap' }
		)!;
		expect(next[0]).toMatchObject({ x: 2, y: 3 });
		expect(next[1]).toBe(layout[1]);
	});

	test('a static item is never moved; the moving item goes around it', () => {
		const layout = [item('s', 0, 0, 12, 1, { static: true }), item('a', 0, 1, 4, 2)];
		const next = placeItem(layout, 'a', { x: 0, y: 0, w: 4, h: 2 }, options)!;
		expect(next[0]).toBe(layout[0]);
		expect(next[1].y).toBeGreaterThanOrEqual(1);
		expect(overlaps(next)).toBe(false);
	});

	test('a resize pushes what the new size covers', () => {
		const layout = [item('a', 0, 0, 4, 2), item('b', 0, 2, 4, 2)];
		const next = placeItem(layout, 'a', { x: 0, y: 0, w: 4, h: 4 }, options)!;
		expect(next[0]).toMatchObject({ h: 4 });
		expect(next[1]).toMatchObject({ y: 4 });
	});

	test('maxRows refuses a layout that would grow past it', () => {
		const layout = [item('a', 0, 0, 12, 2), item('b', 0, 2, 12, 2)];
		expect(
			placeItem(layout, 'a', { x: 0, y: 0, w: 12, h: 3 }, { ...options, maxRows: 4 })
		).toBeNull();
	});

	test('horizontal packing pushes sideways', () => {
		const layout = [item('a', 0, 0, 2, 1), item('b', 2, 0, 2, 1)];
		const next = placeItem(
			layout,
			'a',
			{ x: 2, y: 0, w: 2, h: 1 },
			{ ...options, compact: 'horizontal' }
		)!;
		expect(overlaps(next)).toBe(false);
	});

	test('without packing, a push clears the item that pushed', () => {
		const layout = [item('r', 0, 0, 6, 3), item('v', 6, 0, 3, 3), item('o', 9, 0, 3, 2)];
		const next = placeItem(
			layout,
			'r',
			{ x: 3, y: 0, w: 6, h: 3 },
			{ ...options, compact: 'none' }
		);
		expect(next).not.toBeNull();
		expect(overlaps(next!)).toBe(false);
		const chain = placeItem(
			[item('a', 0, 0, 4, 2), item('b', 0, 2, 4, 2), item('c', 0, 4, 4, 2)],
			'a',
			{ x: 0, y: 0, w: 4, h: 4 },
			{ ...options, compact: 'none' }
		);
		expect(chain).not.toBeNull();
		expect(overlaps(chain!)).toBe(false);
	});

	test('without packing, a resize pushes a stack of items without piling them up', () => {
		const layout = [
			item('header', 0, 0, 12, 1, { static: true }),
			item('square', 0, 1, 3, 5),
			item('bounded', 3, 1, 4, 2),
			item('locked', 7, 1, 5, 2),
			item('free', 3, 3, 4, 2)
		];
		const next = placeItem(
			layout,
			'square',
			{ x: 0, y: 1, w: 4, h: 6 },
			{ ...options, compact: 'none' }
		);
		expect(next).not.toBeNull();
		expect(overlaps(next!)).toBe(false);
		expect(next![0]).toBe(layout[0]);
	});

	test('a place that is not a number is refused', () => {
		expect(
			placeItem([item('a', 0, 0, 2, 1)], 'a', { x: NaN, y: 0, w: 2, h: 1 }, options)
		).toBeNull();
	});

	test('a push never carries an item past the last column', () => {
		const layout = [item('a', 0, 0, 2, 1), item('b', 2, 0, 1, 1)];
		const opts = { columns: 3, compact: 'horizontal' as const };
		const next = placeItem(layout, 'a', { x: 0, y: 0, w: 3, h: 1 }, opts);
		expect(next).not.toBeNull();
		expect(next!.every((entry) => entry.x >= 0 && entry.x + entry.w <= 3)).toBe(true);
		expect(overlaps(next!)).toBe(false);
		// Random moves and resizes under horizontal packing: on the grid, or refused.
		let seed = 7;
		const random = (n: number) => (((seed = (seed * 16807) % 2147483647) % n) + n) % n;
		for (let run = 0; run < 2000; run++) {
			const start = compactLayout(
				[
					item('a', 0, 0, 2, 1),
					item('b', 2, 0, 2, 2),
					item('c', 4, 0, 1, 1),
					item('d', 0, 1, 3, 1)
				],
				'horizontal',
				6
			);
			const id = 'abcd'[random(4)];
			const w = 1 + random(4);
			const result = placeItem(
				start,
				id,
				{ x: random(7 - w), y: random(4), w, h: 1 + random(2) },
				{ columns: 6, compact: 'horizontal' }
			);
			if (result) {
				expect(result.every((entry) => entry.x >= 0 && entry.x + entry.w <= 6)).toBe(true);
				expect(overlaps(result)).toBe(false);
			}
		}
	});
});

describe('findFreeSpace', () => {
	test('finds the first hole in reading order', () => {
		expect(findFreeSpace([item('a', 0, 0, 4, 1)], { w: 4, h: 1 }, 12)).toEqual({ x: 4, y: 0 });
		expect(findFreeSpace([item('a', 0, 0, 12, 1)], { w: 4, h: 1 }, 12)).toEqual({ x: 0, y: 1 });
	});

	test('returns null when maxRows leaves no room', () => {
		expect(findFreeSpace([item('a', 0, 0, 12, 2)], { w: 4, h: 1 }, 12, 2)).toBeNull();
	});
});

describe('responsive layouts', () => {
	const wide = [item('a', 0, 0, 6, 2), item('b', 6, 0, 6, 2), item('c', 0, 2, 12, 1)];

	test('a narrower count scales the layout and keeps it free of overlaps', () => {
		const narrow = deriveLayout(wide, 12, 4);
		expect(narrow.map(({ w }) => w)).toEqual([2, 2, 4]);
		expect(overlaps(narrow)).toBe(false);
	});

	test('one column stacks everything in reading order', () => {
		const stack = deriveLayout(wide, 12, 1);
		expect(stack.map(({ x, w }) => [x, w])).toEqual([
			[0, 1],
			[0, 1],
			[0, 1]
		]);
		expect(stack.map(({ y }) => y)).toEqual([0, 2, 4]);
	});

	test('an edit at a narrower count is kept in `at` and read back', () => {
		const narrow = layoutAt(wide, 4, 12);
		const edited = narrow.map((entry) => (entry.id === 'c' ? { ...entry, y: 0 } : entry));
		const value = writeLayoutAt(wide, edited, 4, 12);
		expect(value[0]).toMatchObject({ x: 0, y: 0, w: 6, h: 2 });
		expect(value[2].at?.[4]).toEqual({ x: 0, y: 0, w: 4, h: 1 });
		expect(layoutAt(value, 4, 12)[2]).toMatchObject({ y: 0, w: 4 });
		expect(layoutAt(value, 12, 12)[2]).toMatchObject({ y: 2, w: 12 });
	});

	test('an item added since keeps the arranged layout of a narrower count', () => {
		const value = [
			item('a', 0, 0, 6, 1, { at: { 6: { x: 0, y: 1, w: 3, h: 1 } } }),
			item('b', 6, 0, 6, 1, { at: { 6: { x: 0, y: 0, w: 3, h: 1 } } }),
			item('c', 0, 1, 12, 1)
		];
		const narrow = layoutAt(value, 6, 12);
		expect(narrow[0]).toMatchObject({ x: 0, y: 1, w: 3 });
		expect(narrow[1]).toMatchObject({ x: 0, y: 0, w: 3 });
		expect(narrow[2]).toMatchObject({ w: 6 });
		expect(overlaps(narrow)).toBe(false);
	});

	test('an item added at a narrower count gets a free place at the widest', () => {
		const base = [item('a', 0, 0, 6, 2), item('b', 6, 0, 6, 2)];
		const narrow = [...layoutAt(base, 2, 12), item('c', 0, 0, 2, 2)];
		const value = writeLayoutAt(base, narrow, 2, 12);
		expect(value[2].at?.[2]).toEqual({ x: 0, y: 0, w: 2, h: 2 });
		expect(overlaps(layoutAt(value, 12, 12))).toBe(false);
	});

	test('an edit at a narrower count carries the other fields into the value', () => {
		const narrow = layoutAt(wide, 4, 12);
		const edited = narrow.map((entry) =>
			entry.id === 'a' ? { ...entry, label: 'Renamed', minW: 2 } : entry
		);
		const value = writeLayoutAt(wide, edited, 4, 12);
		expect(value[0]).toMatchObject({ label: 'Renamed', minW: 2, x: 0, y: 0, w: 6, h: 2 });
	});

	test('row-flow apportions 5 + 7 at 12->6 without breaking the row', () => {
		const row = [item('a', 0, 0, 5, 2), item('b', 5, 0, 7, 2)];
		const narrow = deriveLayout(row, 12, 6);
		expect(narrow.map(({ x, y, w }) => ({ x, y, w }))).toEqual([
			{ x: 0, y: 0, w: 2 },
			{ x: 2, y: 0, w: 4 }
		]);
		expect(overlaps(narrow)).toBe(false);
	});

	test('1-column band ordering places main column content ahead of a right sidebar', () => {
		const layout = [
			item('main1', 0, 0, 8, 2),
			item('main2', 0, 2, 8, 2),
			item('sidebar', 8, 0, 4, 4)
		];
		const stack = deriveLayout(layout, 12, 1);
		const byY = [...stack].sort((a, b) => a.y - b.y).map((i) => i.id);
		expect(byY).toEqual(['main1', 'main2', 'sidebar']);
	});

	test('cascade derives narrower counts from the nearest wider owned breakpoint', () => {
		const base = [
			item('a', 0, 0, 6, 2, { at: { 6: { x: 0, y: 2, w: 6, h: 2 } } }),
			item('b', 6, 0, 6, 2, { at: { 6: { x: 0, y: 0, w: 6, h: 2 } } })
		];
		// At 6 columns, `b` was placed above `a`; deriving 1 column cascades from 6 (so `b` stays first).
		const one = layoutAt(base, 1, 12);
		expect(one.find((i) => i.id === 'b')!.y).toBeLessThan(one.find((i) => i.id === 'a')!.y);
	});

	test('static items flow at derived breakpoints while staying static; keepAspect scales height', () => {
		const layout = [
			item('s', 6, 3, 6, 2, { static: true }),
			item('chart', 0, 0, 6, 4, { keepAspect: true })
		];
		const narrow = deriveLayout(layout, 12, 6);
		expect(narrow[0].static).toBe(true);
		expect(overlaps(narrow)).toBe(false);
		expect(narrow[1]).toMatchObject({ w: 3, h: 2 });
	});

	test('isOwnedAt and resetLayoutAt track and clear breakpoint overrides', () => {
		const base = [
			item('a', 0, 0, 6, 2, {
				at: { 6: { x: 0, y: 0, w: 3, h: 2 }, 2: { x: 0, y: 0, w: 2, h: 2 } }
			}),
			item('b', 6, 0, 6, 2, { at: { 6: { x: 3, y: 0, w: 3, h: 2 } } })
		];
		expect(isOwnedAt(base, 12, 12)).toBe(true);
		expect(isOwnedAt(base, 6, 12)).toBe(true);
		expect(isOwnedAt(base, 4, 12)).toBe(false);

		const reset6 = resetLayoutAt(base, 6);
		expect(isOwnedAt(reset6, 6, 12)).toBe(false);
		expect(isOwnedAt(reset6, 2, 12)).toBe(true);

		const resetAll = resetLayoutAt(base);
		expect(isOwnedAt(resetAll, 2, 12)).toBe(false);
		expect(resetAll[0].at).toBeUndefined();
	});

	test('hidden items at a breakpoint do not block visible items and custom derive works', () => {
		const base = [
			item('a', 0, 0, 6, 2, { at: { 2: { x: 0, y: 0, w: 2, h: 2, hidden: true } } }),
			item('b', 6, 0, 6, 2)
		];
		const two = layoutAt(base, 2, 12);
		expect(two[0].hidden).toBe(true);
		expect(two[1]).toMatchObject({ x: 0, y: 0, w: 1 });

		const custom = layoutAt(wide, 6, 12, 'vertical', (l) =>
			l.map((it, k) => ({ ...it, x: 0, y: k, w: 6, h: 1 }))
		);
		expect(custom.map(({ y, w }) => [y, w])).toEqual([
			[0, 6],
			[1, 6],
			[2, 6]
		]);
	});
});

describe('constraints', () => {
	test('items stay on the grid and inside min and max sizes', () => {
		const a = item('a', 0, 0, 4, 2, { minW: 2, maxW: 6, maxH: 3 });
		expect(constrainPosition(a, { x: 11, y: -3 }, [], context())).toEqual({ x: 8, y: 0 });
		expect(resizeRect(a, a, 'bottom-end', 10, 10, [], context())).toEqual({
			x: 0,
			y: 0,
			w: 6,
			h: 3
		});
		expect(resizeRect(a, a, 'end', -10, 0, [], context())).toMatchObject({ w: 2 });
	});

	test('start and top handles move the origin and keep the opposite edge', () => {
		const a = item('a', 4, 4, 4, 2);
		expect(resizeRect(a, a, 'top-start', -2, -1, [], context())).toEqual({
			x: 2,
			y: 3,
			w: 6,
			h: 3
		});
		expect(resizeRect(a, a, 'start', -10, 0, [], context())).toEqual({ x: 0, y: 4, w: 8, h: 2 });
	});

	test('snap, region and aspect ratio', () => {
		const a = item('a', 0, 0, 2, 2);
		expect(constrainPosition(a, { x: 5, y: 3 }, [dndGridSnap(2)], context())).toEqual({
			x: 6,
			y: 4
		});
		expect(
			constrainPosition(a, { x: 11, y: 9 }, [dndGridRegion({ x: 0, y: 0, w: 6, h: 4 })], context())
		).toEqual({
			x: 4,
			y: 2
		});
		// 50px columns and rows with a 10px gap: 4 columns are 230px wide, so 1:1 asks for 4 rows.
		expect(resizeRect(a, a, 'end', 2, 0, [dndGridAspectRatio(1)], context())).toMatchObject({
			w: 4,
			h: 4
		});
	});

	test('an aspect ratio never grows an item past the grid', () => {
		const a = item('a', 10, 0, 2, 2);
		const rect = resizeRect(a, a, 'bottom', 0, 3, [dndGridAspectRatio(1)], context());
		expect(rect.x + rect.w).toBeLessThanOrEqual(12);
	});

	test('normalizeItem rounds and clamps', () => {
		expect(normalizeItem(item('a', 10.6, -1, 4.2, 0), 12)).toMatchObject({
			x: 8,
			y: 0,
			w: 4,
			h: 1
		});
	});
});
