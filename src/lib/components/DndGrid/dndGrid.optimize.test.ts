import { describe, expect, test } from 'vitest';
import {
	dndGridAspectRatio,
	dndGridRegion,
	dndGridSnap,
	layoutBottom,
	rectsCollide,
	type DndGridItem
} from './dndGrid.engine.js';
import { dndGridOptimize, dndGridScore, type DndGridOptimizeStrategy } from './dndGrid.optimize.js';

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

const emptyCells = (layout: readonly DndGridItem[], cols: number) => {
	const h = layoutBottom(layout);
	const area = layout.reduce((sum, it) => sum + it.w * it.h, 0);
	return h * cols - area;
};

const resizedCount = (before: readonly DndGridItem[], after: readonly DndGridItem[]) =>
	after.filter((it, k) => it.w !== before[k].w || it.h !== before[k].h).length;

describe('dndGridOptimize', () => {
	test('score (default) minimizes exact edit points (1 pt / col or row moved or resized)', () => {
		// 2x2 hole at (4..5, 0..1): growing A right costs 2 pts (0 move + 2 resize),
		// whereas growing B left costs 4 pts (2 move + 2 resize).
		const gap = [item('a', 0, 0, 4, 2), item('b', 6, 0, 6, 2)];
		const outGap = dndGridOptimize(gap, 12);
		const scGap = dndGridScore(gap, outGap, 12);
		expect(scGap).toMatchObject({ emptyCells: 0, moves: 0, resizes: 2, edit: 2 });
		expect(outGap[0]).toMatchObject({ x: 0, y: 0, w: 6, h: 2 });
		expect(outGap[1]).toBe(gap[1]);

		// Pulling b up and shifting a right: a->(4,0) (+4) and b->(0,0) (+2) = 6 pts total
		// (0 resizes, height 2, 0 empty), beating both b->(8,0) (10 pts) and resizing both (12 pts).
		const twoRows = [item('a', 0, 0, 8, 2), item('b', 0, 2, 4, 2)];
		const outTwo = dndGridOptimize(twoRows, 12);
		const scTwo = dndGridScore(twoRows, outTwo, 12);
		expect(scTwo).toMatchObject({ emptyCells: 0, height: 2, moves: 6, resizes: 0, edit: 6 });

		// Local hole at the bottom of an already-solid dashboard: fixes locally in 2 pts without
		// shuffling the solid top rows.
		const dashboard = [
			item('r1', 0, 0, 6, 3),
			item('r2', 6, 0, 3, 3),
			item('r3', 9, 0, 3, 3),
			item('a', 0, 3, 4, 2),
			item('b', 6, 3, 6, 2)
		];
		const outDash = dndGridOptimize(dashboard, 12);
		const scDash = dndGridScore(dashboard, outDash, 12);
		expect(scDash).toMatchObject({ emptyCells: 0, moves: 0, resizes: 2, edit: 2 });
		expect(outDash[0]).toBe(dashboard[0]);
		expect(outDash[1]).toBe(dashboard[1]);
		expect(outDash[2]).toBe(dashboard[2]);
		expect(outDash[4]).toBe(dashboard[4]);

		// Never squishes an already-solid single full-width widget.
		const solid = [item('hero', 0, 0, 12, 3)];
		const outSolid = dndGridOptimize(solid, 12);
		expect(outSolid[0]).toBe(solid[0]);
	});

	test('score respects custom weights (e.g. penalizing resizes more than moves, or vice versa)', () => {
		// Moving b from (0,2) to (6,0) costs 8 move pts; expanding a (+6) and b (+6) costs 12 resize pts.
		const layout = [item('a', 0, 0, 6, 2), item('b', 0, 2, 6, 2)];

		// Expensive moves (5 pts/cell) vs cheap resizes (1 pt/cell): prefers resizing (12 pts < 40 pts).
		const preferResize = dndGridOptimize(layout, 12, {
			strategy: 'score',
			weights: { move: 5, resize: 1 }
		});
		expect(
			dndGridScore(layout, preferResize, 12, { weights: { move: 5, resize: 1 } })
		).toMatchObject({ emptyCells: 0, moves: 0, resizes: 12, edit: 12 });

		// Expensive resizes (5 pts/cell) vs cheap moves (1 pt/cell): prefers moving (8 pts < 60 pts).
		const preferMove = dndGridOptimize(layout, 12, {
			strategy: 'score',
			weights: { move: 1, resize: 5 }
		});
		expect(dndGridScore(layout, preferMove, 12, { weights: { move: 1, resize: 5 } })).toMatchObject(
			{
				emptyCells: 0,
				moves: 8,
				resizes: 0,
				edit: 8
			}
		);
	});

	test('minimal prefers moving items over resizing whenever replacement closes the gaps', () => {
		// Scrambled sizes whose pairs sum cleanly to 12 (8+4 and 5+7): moving solves it with 0 resizes.
		const scrambled = [
			item('a', 0, 0, 8, 2),
			item('b', 0, 2, 5, 2),
			item('c', 0, 4, 4, 2),
			item('d', 0, 6, 7, 2)
		];
		const out = dndGridOptimize(scrambled, 12, { strategy: 'minimal' });
		expect(overlaps(out)).toBe(false);
		expect(layoutBottom(out)).toBe(4);
		expect(emptyCells(out, 12)).toBe(0);
		expect(resizedCount(scrambled, out)).toBe(0);
	});

	test('minimal minimizes number of resized cells first, then relative resize impact', () => {
		// Two 5-col items on a 12-col grid (2 cols slack): minimal resizes only 1 item (5+7), not both (6+6).
		const pair = [item('a', 0, 0, 5, 2), item('b', 5, 0, 5, 2)];
		const minPair = dndGridOptimize(pair, 12, { strategy: 'minimal' });
		expect(resizedCount(pair, minPair)).toBe(1);
		expect(emptyCells(minPair, 12)).toBe(0);

		// 7-col + 2-col with 3 cols slack: growing 7->10 (+43%) has lower impact than 2->5 (+150%).
		const asymmetric = [item('big', 0, 0, 7, 2), item('small', 7, 0, 2, 2)];
		const minAsym = dndGridOptimize(asymmetric, 12, { strategy: 'minimal' });
		expect(resizedCount(asymmetric, minAsym)).toBe(1);
		expect(minAsym.find((it) => it.id === 'big')?.w).toBe(10);
		expect(minAsym.find((it) => it.id === 'small')?.w).toBe(2);
	});

	test('packs a fragmented layout tightly and eliminates all horizontal and vertical holes', () => {
		const messy = [
			item('a', 0, 0, 5, 2),
			item('b', 7, 0, 3, 3),
			item('c', 0, 4, 4, 2),
			item('d', 6, 4, 4, 1)
		];
		const minOut = dndGridOptimize(messy, 12, { strategy: 'minimal' });
		expect(overlaps(minOut)).toBe(false);
		expect(layoutBottom(minOut)).toBe(3);
		expect(emptyCells(minOut, 12)).toBe(0);

		const scoreOut = dndGridOptimize(messy, 12, { strategy: 'score' });
		expect(overlaps(scoreOut)).toBe(false);
		expect(emptyCells(scoreOut, 12)).toBe(0);
		expect(dndGridScore(messy, scoreOut, 12).total).toBeLessThanOrEqual(
			dndGridScore(messy, minOut, 12).total
		);
	});

	test('balanced distributes leftover space proportionally (4+4 -> 6+6, 3+3+3 -> 4+4+4, 6+3 -> 8+4)', () => {
		const equalTwo = dndGridOptimize([item('a', 0, 0, 4, 2), item('b', 4, 0, 4, 2)], 12, {
			strategy: 'balanced'
		});
		expect(equalTwo.map(({ x, w }) => ({ x, w }))).toEqual([
			{ x: 0, w: 6 },
			{ x: 6, w: 6 }
		]);

		const equalThree = dndGridOptimize(
			[item('a', 0, 0, 3, 2), item('b', 3, 0, 3, 2), item('c', 6, 0, 3, 2)],
			12,
			{ strategy: 'balanced' }
		);
		expect(equalThree.map(({ x, w }) => ({ x, w }))).toEqual([
			{ x: 0, w: 4 },
			{ x: 4, w: 4 },
			{ x: 8, w: 4 }
		]);

		const twoToOne = dndGridOptimize([item('a', 0, 0, 6, 2), item('b', 6, 0, 3, 2)], 12, {
			strategy: 'balanced'
		});
		expect(twoToOne.map(({ x, w }) => ({ x, w }))).toEqual([
			{ x: 0, w: 8 },
			{ x: 8, w: 4 }
		]);
	});

	test('pack strategy optimizes placement only and never changes item sizes', () => {
		const layout = [
			item('a', 0, 0, 4, 2),
			item('b', 8, 0, 4, 2),
			item('c', 0, 4, 4, 2),
			item('d', 4, 5, 4, 1)
		];
		const out = dndGridOptimize(layout, 12, { strategy: 'pack' });
		expect(overlaps(out)).toBe(false);
		expect(layoutBottom(out)).toBe(3);
		expect(resizedCount(layout, out)).toBe(0);
	});

	test('compact strategy gently trims oversized items to eliminate extra rows, without squishing full grids', () => {
		// Two 7-col items stack to 4 rows -> compact trims to 6+6 (2 rows, 0 holes).
		const wrappedTwo = [item('a', 0, 0, 7, 2), item('b', 0, 2, 7, 2)];
		const cTwo = dndGridOptimize(wrappedTwo, 12, { strategy: 'compact' });
		expect(overlaps(cTwo)).toBe(false);
		expect(layoutBottom(cTwo)).toBe(2);
		expect(emptyCells(cTwo, 12)).toBe(0);

		// Three 5-col items stack to 4 rows -> compact trims to 4+4+4 (2 rows, 0 holes).
		const wrappedThree = [item('a', 0, 0, 5, 2), item('b', 5, 0, 5, 2), item('c', 0, 2, 5, 2)];
		const cThree = dndGridOptimize(wrappedThree, 12, { strategy: 'compact' });
		expect(layoutBottom(cThree)).toBe(2);
		expect(emptyCells(cThree, 12)).toBe(0);

		// Tall outlier (6x3 next to 6x2) trims to 6x2 so height drops from 3 to 2.
		const outlier = [item('a', 0, 0, 6, 2), item('b', 6, 0, 6, 3)];
		const cOutlier = dndGridOptimize(outlier, 12, { strategy: 'compact' });
		expect(layoutBottom(cOutlier)).toBe(2);
		expect(emptyCells(cOutlier, 12)).toBe(0);

		// Uniform single band (4x2 + 4x2) keeps h=2 and fills width instead of flattening to h=1.
		const uniform = [item('a', 0, 0, 4, 2), item('b', 4, 0, 4, 2)];
		const cUniform = dndGridOptimize(uniform, 12, { strategy: 'compact' });
		expect(layoutBottom(cUniform)).toBe(2);
		expect(emptyCells(cUniform, 12)).toBe(0);

		// Already-full grid is never squished.
		const full = [item('a', 0, 0, 6, 3), item('b', 6, 0, 6, 3)];
		const cFull = dndGridOptimize(full, 12, { strategy: 'compact' });
		expect(cFull[0]).toBe(full[0]);
		expect(cFull[1]).toBe(full[1]);
	});

	test('fills vertical pockets below shorter items without growing the grid height', () => {
		const layout = [item('a', 0, 0, 6, 3), item('b', 6, 0, 6, 2), item('c', 0, 3, 12, 2)];
		const out = dndGridOptimize(layout, 12);
		expect(layoutBottom(out)).toBe(5);
		expect(out.find((it) => it.id === 'b')).toMatchObject({ x: 6, y: 0, w: 6, h: 3 });
		expect(emptyCells(out, 12)).toBe(0);
	});

	test("resize: false / 'width' / 'height' constrain which axes may resize", () => {
		const layout = [item('a', 0, 0, 4, 3), item('b', 4, 0, 4, 2)];

		const none = dndGridOptimize(layout, 12, { resize: false });
		expect(resizedCount(layout, none)).toBe(0);

		const widthOnly = dndGridOptimize(layout, 12, { resize: 'width' });
		expect(widthOnly[0].h).toBe(3);
		expect(widthOnly[1].h).toBe(2);
		expect(widthOnly[0].w + widthOnly[1].w).toBe(12);

		const heightOnly = dndGridOptimize(layout, 12, { strategy: 'minimal', resize: 'height' });
		expect(heightOnly[0].w).toBe(4);
		expect(heightOnly[1].w).toBe(4);
		expect(heightOnly[1].h).toBe(3);

		// Under `score`, shrinking the taller item from h=3->2 saves 8 empty cells for 1 pt (beats growing h=2->3).
		const heightScore = dndGridOptimize(layout, 12, { strategy: 'score', resize: 'height' });
		expect(heightScore[0].w).toBe(4);
		expect(heightScore[1].w).toBe(4);
		expect(heightScore[0].h).toBe(2);
		expect(heightScore[1].h).toBe(2);
	});

	test('preserveOrder keeps reading order instead of reordering large items ahead', () => {
		const layout = [item('small', 0, 0, 4, 1), item('big', 0, 2, 8, 3), item('mid', 0, 6, 4, 2)];
		const out = dndGridOptimize(layout, 12, { preserveOrder: true, resize: false });
		expect(out.find((it) => it.id === 'small')).toMatchObject({ x: 0, y: 0 });
		expect(out.find((it) => it.id === 'big')).toMatchObject({ x: 4, y: 0 });
		expect(out.find((it) => it.id === 'mid')).toMatchObject({ x: 0, y: 1 });
	});

	test('respects static, draggable: false, resizable: false and size bounds', () => {
		const layout = [
			item('pin', 0, 0, 4, 2, { static: true }),
			item('fixedPos', 4, 0, 3, 2, { draggable: false, maxW: 5 }),
			item('fixedSize', 0, 5, 3, 2, { resizable: false }),
			item('capped', 5, 5, 2, 1, { maxW: 4, maxH: 2 })
		];
		const out = dndGridOptimize(layout, 12);
		expect(overlaps(out)).toBe(false);
		expect(out[0]).toBe(layout[0]);
		expect(out[1]).toMatchObject({ x: 4, y: 0 });
		expect(out[1].w).toBeLessThanOrEqual(5);
		expect(out[2]).toMatchObject({ w: 3, h: 2 });
		expect(out[3].w).toBeLessThanOrEqual(4);
		expect(out[3].h).toBeLessThanOrEqual(2);
	});

	test('shrinks largest resizable items gently when needed to fit maxRows', () => {
		const layout = [
			item('a', 0, 0, 6, 3, { minW: 3, minH: 2 }),
			item('b', 6, 0, 6, 3, { minW: 3, minH: 2 }),
			item('c', 0, 3, 6, 3, { minW: 3, minH: 2 }),
			item('d', 6, 3, 6, 3, { minW: 3, minH: 2 })
		];
		const out = dndGridOptimize(layout, 12, { maxRows: 4 });
		expect(overlaps(out)).toBe(false);
		expect(layoutBottom(out)).toBeLessThanOrEqual(4);
		for (const it of out) {
			expect(it.w).toBeGreaterThanOrEqual(3);
			expect(it.h).toBeGreaterThanOrEqual(2);
		}
		expect(emptyCells(out, 12)).toBe(0);
	});

	test('respects constraints (snap, region, aspectRatio)', () => {
		const snapped = dndGridOptimize([item('a', 0, 0, 4, 2), item('b', 6, 3, 4, 2)], 12, {
			constraints: [dndGridSnap(2)]
		});
		expect(overlaps(snapped)).toBe(false);
		for (const it of snapped) {
			expect(it.x % 2).toBe(0);
			expect(it.y % 2).toBe(0);
		}

		const square = dndGridOptimize(
			[item('sq', 0, 2, 3, 3, { constraints: [dndGridAspectRatio(1)] }), item('other', 4, 4, 4, 2)],
			12
		);
		expect(square.find((it) => it.id === 'sq')).toMatchObject({ w: 3, h: 3 });

		const regional = dndGridOptimize(
			[item('r', 4, 2, 2, 1, { constraints: [dndGridRegion({ x: 2, y: 1, w: 6, h: 3 })] })],
			12
		);
		expect(regional[0].x).toBeGreaterThanOrEqual(2);
		expect(regional[0].y).toBeGreaterThanOrEqual(1);
		expect(regional[0].x + regional[0].w).toBeLessThanOrEqual(8);
		expect(regional[0].y + regional[0].h).toBeLessThanOrEqual(4);
	});

	test('is idempotent and keeps object identity for already-optimal layouts and custom fields', () => {
		const strategies: readonly DndGridOptimizeStrategy[] = [
			'score',
			'minimal',
			'balanced',
			'pack',
			'compact'
		];
		const alreadySolid = [
			{ id: 'a', label: 'A', tone: 'primary', x: 0, y: 0, w: 6, h: 3 },
			{ id: 'b', label: 'B', tone: 'success', x: 6, y: 0, w: 6, h: 3 }
		];
		for (const strategy of strategies) {
			const once = dndGridOptimize(alreadySolid, 12, { strategy });
			expect(once[0]).toBe(alreadySolid[0]);
			expect(once[1]).toBe(alreadySolid[1]);
		}

		const messy = [
			{ id: 'x', tag: 1, x: 2, y: 3, w: 3, h: 2 },
			{ id: 'y', tag: 2, x: 7, y: 0, w: 4, h: 3 },
			{ id: 'z', tag: 3, x: 0, y: 6, w: 5, h: 1 }
		];
		for (const strategy of strategies) {
			const first = dndGridOptimize(messy, 12, { strategy });
			expect(first.map((it) => it.tag)).toEqual([1, 2, 3]);
			const second = dndGridOptimize(first, 12, { strategy });
			expect(second.every((it, k) => it === first[k])).toBe(true);
		}
	});

	test('handles empty layout and invalid columns safely', () => {
		expect(dndGridOptimize([], 12)).toEqual([]);
		const single = [item('a', 0, 0, 2, 2)];
		expect(dndGridOptimize(single, 0)).toEqual(single);
	});

	test('fuzz: 200 random layouts across all 5 strategies stay valid, overlap-free, bounded and idempotent, and score achieves lowest cost', () => {
		let seed = 0x5eed1234;
		const rnd = (n: number) => {
			seed = (seed * 1664525 + 1013904223) >>> 0;
			return seed % n;
		};
		const strategies: readonly DndGridOptimizeStrategy[] = [
			'score',
			'minimal',
			'balanced',
			'pack',
			'compact'
		];
		for (let trial = 0; trial < 200; trial++) {
			const cols = [4, 6, 8, 12][trial % 4];
			const strategy = strategies[Math.floor(trial / 4) % 5];
			const count = 2 + rnd(10);
			const list: DndGridItem[] = [];
			for (let k = 0; k < count; k++) {
				const w = 1 + rnd(min(cols, 5));
				const h = 1 + rnd(3);
				const x = rnd(cols - w + 1);
				const y = rnd(8);
				const minW = 1 + rnd(w);
				const maxW = w + rnd(cols - w + 1);
				const minH = 1 + rnd(h);
				const maxH = h + rnd(3);
				const isStatic = k === 0 && rnd(4) === 0;
				list.push({
					id: `i-${k}`,
					x,
					y,
					w,
					h,
					minW,
					maxW,
					minH,
					maxH,
					static: isStatic,
					resizable: rnd(5) !== 0
				});
			}
			const out = dndGridOptimize(list, cols, { strategy });
			expect(out).toHaveLength(list.length);
			expect(overlaps(out)).toBe(false);
			for (let k = 0; k < list.length; k++) {
				const o = list[k],
					n = out[k];
				expect(n.x).toBeGreaterThanOrEqual(0);
				expect(n.y).toBeGreaterThanOrEqual(0);
				expect(n.x + n.w).toBeLessThanOrEqual(cols);
				expect(n.w).toBeGreaterThanOrEqual(o.minW!);
				expect(n.w).toBeLessThanOrEqual(o.maxW!);
				expect(n.h).toBeGreaterThanOrEqual(o.minH!);
				expect(n.h).toBeLessThanOrEqual(o.maxH!);
				if (o.static) expect(n).toBe(o);
				if (strategy === 'pack' || o.resizable === false) {
					expect(n.w).toBe(o.w);
					expect(n.h).toBe(o.h);
				}
			}
			if (strategy === 'score') {
				const scScore = dndGridScore(list, out, cols).total;
				const scMin = dndGridScore(
					list,
					dndGridOptimize(list, cols, { strategy: 'minimal' }),
					cols
				).total;
				const scBal = dndGridScore(
					list,
					dndGridOptimize(list, cols, { strategy: 'balanced' }),
					cols
				).total;
				expect(scScore).toBeLessThanOrEqual(scMin);
				expect(scScore).toBeLessThanOrEqual(scBal);
			}
			const again = dndGridOptimize(out, cols, { strategy });
			expect(again.every((it, k) => it === out[k])).toBe(true);
		}
	});
});

function min(a: number, b: number) {
	return a < b ? a : b;
}
