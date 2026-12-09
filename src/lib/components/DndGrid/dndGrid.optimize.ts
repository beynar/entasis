import {
	bounds,
	constrainPosition,
	layoutBottom,
	normalizeItem,
	type DndGridConstraint,
	type DndGridConstraintContext,
	type DndGridItem
} from './dndGrid.engine.js';

export type DndGridOptimizeStrategy =
	/**
	 * Cost-minimizing optimizer: eliminates holes while minimizing the exact edit score
	 * (by default 1 pt per column/row moved + 1 pt per column/row resized, customizable via
	 * `weights`), using multi-seed local search (relocations, edge resizes, 2-item swaps and
	 * border trades). Default.
	 */
	| 'score'
	/**
	 * Prefer moving items over resizing; when gaps remain, minimize the number of resized items
	 * first, then minimize relative resize impact (`|Δw|/w + |Δh|/h`).
	 */
	| 'minimal'
	/**
	 * Pack tightly and proportionally distribute leftover space across each row/band for a
	 * symmetric Bento layout (`4+4` → `6+6`, `6+3` → `8+4`).
	 */
	| 'balanced'
	/**
	 * Optimize placement only (best-fit 2D packing without changing item sizes).
	 */
	| 'pack'
	/**
	 * Minimize total grid height as much as possible, gently trimming oversized resizable items
	 * within bounds when doing so eliminates rows, then closing leftover gaps.
	 */
	| 'compact';

export type DndGridOptimizeWeights = {
	/** Points per column or row moved (`|Δx| + |Δy|`). Default `1`. */
	move?: number;
	/** Points per column or row resized (`|Δw| + |Δh|`). Default `1`. */
	resize?: number;
	/** Extra points per distinct item resized. Default `0`. */
	resizedItem?: number;
	/** Points per remaining empty cell inside the bounding rectangle. Default `100`. */
	empty?: number;
	/** Points per row of total bounding height. Default `0` (height breaks ties). */
	height?: number;
};

export type DndGridOptimizeScore = {
	/** Total weighted optimization score (lower is better). */
	total: number;
	/** Pure edit cost: `moves * move + resizes * resize + resizedItems * resizedItem`. */
	edit: number;
	/** Total cells moved horizontally + vertically: `sum(|x - x0| + |y - y0|)`. */
	moves: number;
	/** Total columns + rows resized: `sum(|w - w0| + |h - h0|)`. */
	resizes: number;
	/** Number of items whose position changed. */
	movedItems: number;
	/** Number of items whose size changed. */
	resizedItems: number;
	/** Remaining empty cells inside `height × columns`. */
	emptyCells: number;
	/** Resulting layout height in rows. */
	height: number;
};

export type DndGridOptimizeOptions = {
	/** How placement and sizing trade off against each other. Default `'score'`. */
	strategy?: DndGridOptimizeStrategy;
	/**
	 * Scoring weights for `strategy: 'score'` and `dndGridScore`.
	 * Defaults: `{ move: 1, resize: 1, resizedItem: 0, empty: 100, height: 0 }`.
	 */
	weights?: DndGridOptimizeWeights;
	/**
	 * Allow resizing items (within `minW`/`maxW`/`minH`/`maxH` and `resizable`) to fill gaps
	 * and fit `maxRows`. Defaults to `false` for `strategy: 'pack'` and `true` otherwise.
	 * - `true`: adjust widths and heights.
	 * - `'width'`: adjust widths only (preserves item heights).
	 * - `'height'`: adjust heights only (preserves item widths).
	 * - `false`: placement only (never changes item sizes).
	 */
	resize?: boolean | 'width' | 'height';
	/** Keep the current reading order (`y`, then `x`) instead of reordering for a tighter pack. */
	preserveOrder?: boolean;
	/** Maximum row count to fit within. Default unbounded. */
	maxRows?: number;
	/** Grid-level draggable flag (respected alongside each item's `draggable`). Default `true`. */
	draggable?: boolean;
	/** Grid-level resizable flag (respected alongside each item's `resizable`). Default `true`. */
	resizable?: boolean;
	/** Grid-level constraints to obey when placing or resizing items. */
	constraints?: readonly DndGridConstraint[];
};

type Work<I extends DndGridItem> = {
	idx: number;
	orig: I;
	x: number;
	y: number;
	w: number;
	h: number;
	w0: number;
	w1: number;
	h0: number;
	h1: number;
	mov: boolean;
	res: boolean;
	posC: boolean;
};

type Score = number[];

const { max, min, abs, floor, round } = Math;
const fin = Number.isFinite;
const OVERFLOW_W = 1_000_000;

class Occupancy {
	cols: number;
	cap: number;
	buf: Uint8Array;
	filled = 0;

	constructor(cols: number, rows = 16) {
		this.cols = cols;
		this.cap = max(rows, 8);
		this.buf = new Uint8Array(cols * this.cap);
	}

	private grow(rows: number) {
		if (rows <= this.cap) return;
		let next = this.cap;
		while (next < rows) next *= 2;
		const buf = new Uint8Array(this.cols * next);
		buf.set(this.buf);
		this.buf = buf;
		this.cap = next;
	}

	get(x: number, y: number): number {
		return y >= this.cap ? 0 : this.buf[y * this.cols + x];
	}

	free(x: number, y: number, w: number, h: number): boolean {
		const c = this.cols;
		if (x < 0 || y < 0 || x + w > c) return false;
		const yEnd = min(y + h, this.cap);
		for (let r = y; r < yEnd; r++) {
			const off = r * c;
			for (let k = x; k < x + w; k++) if (this.buf[off + k]) return false;
		}
		return true;
	}

	mark(x: number, y: number, w: number, h: number, v: 0 | 1) {
		if (v) this.grow(y + h);
		const c = this.cols;
		const yEnd = min(y + h, this.cap);
		for (let r = y; r < yEnd; r++) {
			const off = r * c;
			for (let k = x; k < x + w; k++) {
				const idx = off + k;
				const prev = this.buf[idx];
				if (prev !== v) {
					this.buf[idx] = v;
					this.filled += v ? 1 : -1;
				}
			}
		}
	}
}

const cloneWork = <I extends DndGridItem>(list: readonly Work<I>[]): Work<I>[] =>
	list.map((it) => ({ ...it }));

const better = (a: Score, b: Score): boolean => {
	for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return a[k] < b[k];
	return false;
};

const relImpact = <I extends DndGridItem>(it: Work<I>, w = it.w, h = it.h): number =>
	abs(w - it.orig.w) / max(1, it.orig.w) + abs(h - it.orig.h) / max(1, it.orig.h);

const resolveWeights = (w?: DndGridOptimizeWeights) => ({
	move: w?.move ?? 1,
	resize: w?.resize ?? 1,
	resizedItem: w?.resizedItem ?? 0,
	empty: w?.empty ?? 100,
	height: w?.height ?? 0
});

/**
 * Computes the exact optimization score between a `before` and `after` layout:
 * 1 point per column/row moved and 1 point per column/row resized (by default),
 * plus remaining empty cells and bounding height.
 */
export function dndGridScore<I extends DndGridItem>(
	before: readonly I[],
	after: readonly I[],
	columns: number,
	options: Pick<DndGridOptimizeOptions, 'weights' | 'maxRows'> = {}
): DndGridOptimizeScore {
	const cols = max(1, floor(columns));
	const w = resolveWeights(options.weights);
	const mr =
		options.maxRows !== undefined && options.maxRows > 0 ? floor(options.maxRows) : Infinity;
	const byId = new Map(before.map((it) => [it.id, it]));
	const height = layoutBottom(after);
	const grid = new Occupancy(cols, max(8, height));
	let moves = 0;
	let resizes = 0;
	let movedItems = 0;
	let resizedItems = 0;
	for (const it of after) {
		grid.mark(max(0, it.x), max(0, it.y), max(0, min(it.w, cols - max(0, it.x))), max(0, it.h), 1);
		const orig = byId.get(it.id);
		if (!orig) continue;
		const dm = abs(it.x - orig.x) + abs(it.y - orig.y);
		const dr = abs(it.w - orig.w) + abs(it.h - orig.h);
		if (dm) {
			moves += dm;
			movedItems += 1;
		}
		if (dr) {
			resizes += dr;
			resizedItems += 1;
		}
	}
	const emptyCells = max(0, height * cols - grid.filled);
	const overflow = fin(mr) ? max(0, height - mr) : 0;
	const edit = moves * w.move + resizes * w.resize + resizedItems * w.resizedItem;
	const total = overflow * OVERFLOW_W + emptyCells * w.empty + height * w.height + edit;
	return { total, edit, moves, resizes, movedItems, resizedItems, emptyCells, height };
}

/**
 * Automagically optimizes cell placement and (depending on `strategy` / `resize`) cell sizes
 * for a DndGrid layout, respecting `static`, `draggable`, `resizable`, `minW`/`maxW`/`minH`/`maxH`,
 * `maxRows` and constraints. Deterministic and idempotent; unchanged items keep object identity.
 */
export function dndGridOptimize<I extends DndGridItem>(
	layout: readonly I[],
	columns: number,
	options: DndGridOptimizeOptions = {}
): I[] {
	const cols = floor(columns);
	if (layout.length === 0 || !(cols >= 1)) return [...layout];

	const strategy: DndGridOptimizeStrategy = options.strategy ?? 'score';
	let cur: readonly I[] = layout;
	for (let pass = 0; pass < 4; pass++) {
		const next = optimizePass(cur, cols, options);
		if (next.every((it, k) => it === cur[k])) break;
		cur = next;
		if (strategy === 'score' && dndGridScore(layout, cur, cols, options).emptyCells === 0) break;
	}
	return cur.map((it, k) => {
		const o = layout[k];
		return it.x === o.x && it.y === o.y && it.w === o.w && it.h === o.h ? o : it;
	});
}

function optimizePass<I extends DndGridItem>(
	layout: readonly I[],
	cols: number,
	options: DndGridOptimizeOptions
): I[] {
	const strategy: DndGridOptimizeStrategy = options.strategy ?? 'score';
	const resize = options.resize ?? strategy !== 'pack';
	const allowW = resize === true || resize === 'width';
	const allowH = resize === true || resize === 'height';
	const preserveOrder = options.preserveOrder ?? false;
	const mr =
		options.maxRows !== undefined && options.maxRows > 0 ? floor(options.maxRows) : Infinity;
	const gridDrag = options.draggable ?? true;
	const gridRes = options.resizable ?? true;
	const gridCs = options.constraints ?? [];
	const gridHasPosC = gridCs.some((c) => !!c.position);
	const gridHasSizeC = gridCs.some((c) => !!c.size);
	const weights = resolveWeights(options.weights);

	const ctx: DndGridConstraintContext = {
		columns: cols,
		maxRows: mr,
		columnWidth: 0,
		rowHeight: 0,
		gap: 0,
		layout
	};

	const base: Work<I>[] = layout.map((raw, idx) => {
		const norm = normalizeItem(raw, cols, mr);
		const [w0, w1, h0, h1] = bounds(norm, cols, mr);
		const mov = !norm.static && (norm.draggable ?? gridDrag);
		const hasSizeC = gridHasSizeC || !!norm.constraints?.some((c) => !!c.size);
		const posC = gridHasPosC || !!norm.constraints?.some((c) => !!c.position);
		const res = !norm.static && (norm.resizable ?? gridRes) && !hasSizeC;
		return {
			idx,
			orig: raw,
			x: norm.x,
			y: norm.y,
			w: norm.w,
			h: norm.h,
			w0,
			w1,
			h0,
			h1,
			mov,
			res,
			posC
		};
	});

	const posOk = (it: Work<I>, x: number, y: number, w = it.w, h = it.h): boolean => {
		if (!it.posC) return true;
		const p = constrainPosition({ ...it.orig, x, y, w, h }, { x, y }, gridCs, ctx);
		return p.x === x && p.y === y;
	};

	const packOrder = (
		source: readonly Work<I>[],
		order: readonly number[]
	): { items: Work<I>[]; grid: Occupancy } => {
		const items = cloneWork(source);
		const grid = new Occupancy(cols, max(16, layoutBottom(items)));
		for (const it of items) {
			if (!it.mov) grid.mark(it.x, it.y, it.w, it.h, 1);
		}
		for (const idx of order) {
			const it = items[idx];
			if (!it.mov) continue;
			let placed = false;
			const yLimit = grid.cap + layout.length * 4 + 32;
			for (let y = 0; y < yLimit && !placed; y++) {
				for (let x = 0; x <= cols - it.w; x++) {
					if (grid.free(x, y, it.w, it.h) && posOk(it, x, y)) {
						it.x = x;
						it.y = y;
						grid.mark(x, y, it.w, it.h, 1);
						placed = true;
						break;
					}
				}
			}
			if (!placed) {
				const y = layoutBottom(items);
				it.x = 0;
				it.y = y;
				grid.mark(0, y, it.w, it.h, 1);
			}
		}
		return { items, grid };
	};

	// Skyline best-fit hole packer: slots exact-width items into open row gaps.
	const packBestFit = (
		source: readonly Work<I>[],
		order: readonly number[]
	): { items: Work<I>[]; grid: Occupancy } => {
		const items = cloneWork(source);
		const grid = new Occupancy(cols, max(16, layoutBottom(items)));
		const rem: Work<I>[] = [];
		for (const it of items) {
			if (!it.mov) grid.mark(it.x, it.y, it.w, it.h, 1);
		}
		for (const idx of order) {
			if (items[idx].mov) rem.push(items[idx]);
		}
		let y = 0;
		const yLimit = grid.cap + layout.length * 4 + 32;
		while (rem.length > 0 && y < yLimit) {
			let placedOnRow = false;
			let x = 0;
			while (x < cols && rem.length > 0) {
				while (x < cols && grid.get(x, y)) x++;
				if (x >= cols) break;
				let span = 0;
				while (x + span < cols && !grid.get(x + span, y)) span++;

				let pick = -1;
				if (span === cols) {
					for (let k = 0; k < rem.length; k++) {
						const it = rem[k];
						if (grid.free(x, y, it.w, it.h) && posOk(it, x, y)) {
							pick = k;
							break;
						}
					}
				} else {
					let bestGap = Infinity;
					let bestArea = -1;
					for (let k = 0; k < rem.length; k++) {
						const it = rem[k];
						if (it.w > span || !grid.free(x, y, it.w, it.h) || !posOk(it, x, y)) continue;
						const gap = span - it.w;
						const area = it.w * it.h;
						if (gap < bestGap || (gap === bestGap && area > bestArea)) {
							bestGap = gap;
							bestArea = area;
							pick = k;
							if (gap === 0 && k === 0) break;
						}
					}
				}

				if (pick >= 0) {
					const it = rem.splice(pick, 1)[0];
					it.x = x;
					it.y = y;
					grid.mark(x, y, it.w, it.h, 1);
					x += it.w;
					placedOnRow = true;
				} else {
					x += span;
				}
			}
			if (!placedOnRow) y++;
		}
		for (const it of rem) {
			const bot = layoutBottom(items);
			it.x = 0;
			it.y = bot;
			grid.mark(0, bot, it.w, it.h, 1);
		}
		return { items, grid };
	};

	const isResized = (it: Work<I>) => it.w !== it.orig.w || it.h !== it.orig.h;

	const applyChainWidths = (chain: Work<I>[], widths: number[], grid: Occupancy): boolean => {
		let cx = chain[0].x;
		for (let k = 0; k < chain.length; k++) {
			const it = chain[k];
			if (cx !== it.x && it.posC && !posOk(it, cx, it.y, widths[k], it.h)) return false;
			cx += widths[k];
		}
		for (const it of chain) grid.mark(it.x, it.y, it.w, it.h, 0);
		cx = chain[0].x;
		for (let k = 0; k < chain.length; k++) {
			const it = chain[k];
			it.x = cx;
			it.w = widths[k];
			grid.mark(it.x, it.y, it.w, it.h, 1);
			cx += it.w;
		}
		return true;
	};

	const findHorizontalChains = (items: Work<I>[], grid: Occupancy) => {
		const sorted = [...items].sort((a, b) => a.y - b.y || a.x - b.x);
		const seen = new Set<number>();
		const chains: { chain: Work<I>[]; slack: number }[] = [];
		for (const first of sorted) {
			if (seen.has(first.idx)) continue;
			const chain: Work<I>[] = [first];
			seen.add(first.idx);
			let endX = first.x + first.w;
			for (;;) {
				const next = sorted.find(
					(o) => !seen.has(o.idx) && o.mov && o.y === first.y && o.h === first.h && o.x === endX
				);
				if (!next) break;
				chain.push(next);
				seen.add(next.idx);
				endX += next.w;
			}
			let slack = 0;
			while (endX + slack < cols && grid.free(endX + slack, first.y, 1, first.h)) slack++;
			if (slack > 0) chains.push({ chain, slack });
		}
		return chains;
	};

	const expandSingleAxis = (
		items: Work<I>[],
		grid: Occupancy,
		hLimit: number,
		doW: boolean,
		doH: boolean
	) => {
		const sorted = [...items].sort((a, b) => a.y - b.y || a.x - b.x);
		for (let changed = true; changed;) {
			changed = false;
			for (const it of sorted) {
				if (!it.res) continue;
				if (doW && it.w < it.w1) {
					if (it.x + it.w < cols && grid.free(it.x + it.w, it.y, 1, it.h)) {
						grid.mark(it.x + it.w, it.y, 1, it.h, 1);
						it.w += 1;
						changed = true;
					} else if (
						it.mov &&
						it.x > 0 &&
						grid.free(it.x - 1, it.y, 1, it.h) &&
						posOk(it, it.x - 1, it.y, it.w + 1, it.h)
					) {
						it.x -= 1;
						grid.mark(it.x, it.y, 1, it.h, 1);
						it.w += 1;
						changed = true;
					}
				}
				if (doH && it.h < it.h1) {
					if (it.y + it.h < hLimit && grid.free(it.x, it.y + it.h, it.w, 1)) {
						grid.mark(it.x, it.y + it.h, it.w, 1, 1);
						it.h += 1;
						changed = true;
					} else if (
						it.mov &&
						it.y > 0 &&
						grid.free(it.x, it.y - 1, it.w, 1) &&
						posOk(it, it.x, it.y - 1, it.w, it.h + 1)
					) {
						it.y -= 1;
						grid.mark(it.x, it.y, it.w, 1, 1);
						it.h += 1;
						changed = true;
					}
				}
			}
		}
	};

	const expandBalanced = (items: Work<I>[], grid: Occupancy, hLimit: number) => {
		if (allowW) {
			for (const { chain, slack } of findHorizontalChains(items, grid)) {
				const widths = chain.map((it) => it.w);
				let grew = 0;
				while (grew < slack) {
					let pick = -1;
					let bestRatio = Infinity;
					for (let k = 0; k < chain.length; k++) {
						const it = chain[k];
						if (!it.res || widths[k] >= it.w1) continue;
						const ratio = (widths[k] + 1) / max(1, it.orig.w);
						if (
							pick < 0 ||
							ratio < bestRatio - 1e-9 ||
							(abs(ratio - bestRatio) <= 1e-9 && widths[k] < widths[pick])
						) {
							bestRatio = ratio;
							pick = k;
						}
					}
					if (pick < 0) break;
					widths[pick] += 1;
					grew += 1;
				}
				if (grew > 0) applyChainWidths(chain, widths, grid);
			}
			expandSingleAxis(items, grid, hLimit, true, false);
		}
		if (allowH) expandSingleAxis(items, grid, hLimit, false, true);
		if (allowW && allowH) expandSingleAxis(items, grid, hLimit, true, false);
	};

	const expandMinimal = (items: Work<I>[], grid: Occupancy, hLimit: number) => {
		if (allowW) {
			for (const { chain, slack } of findHorizontalChains(items, grid)) {
				let single = -1;
				let bestKey: Score | null = null;
				for (let k = 0; k < chain.length; k++) {
					const it = chain[k];
					if (!it.res || it.w + slack > it.w1) continue;
					const key = [
						isResized(it) ? 0 : 1,
						round(relImpact(it, it.w + slack, it.h) * 1000),
						chain.length - 1 - k
					];
					if (!bestKey || better(key, bestKey)) {
						bestKey = key;
						single = k;
					}
				}
				const widths = chain.map((it) => it.w);
				if (single >= 0) {
					widths[single] += slack;
					if (applyChainWidths(chain, widths, grid)) continue;
					widths[single] -= slack;
				}
				let left = slack;
				const used = new Set<number>();
				while (left > 0) {
					let pick = -1;
					let pickKey: Score | null = null;
					for (let k = 0; k < chain.length; k++) {
						const it = chain[k];
						if (used.has(k) || !it.res || widths[k] >= it.w1) continue;
						const take = min(left, it.w1 - widths[k]);
						const key = [
							isResized(it) ? 0 : 1,
							-take,
							round(relImpact(it, widths[k] + take, it.h) * 1000),
							chain.length - 1 - k
						];
						if (!pickKey || better(key, pickKey)) {
							pickKey = key;
							pick = k;
						}
					}
					if (pick < 0) break;
					const take = min(left, chain[pick].w1 - widths[pick]);
					widths[pick] += take;
					left -= take;
					used.add(pick);
				}
				if (left < slack) applyChainWidths(chain, widths, grid);
			}
		}

		for (;;) {
			let bestIt: Work<I> | null = null;
			let bestDir = 0;
			let bestKey: Score | null = null;

			for (const it of items) {
				if (!it.res) continue;
				const already = isResized(it) ? 0 : 1;
				const tryDir = (dir: number, nw: number, nh: number, shift: number) => {
					const key = [already, round(relImpact(it, nw, nh) * 1000), shift, it.y, it.x];
					if (!bestKey || better(key, bestKey)) {
						bestKey = key;
						bestIt = it;
						bestDir = dir;
					}
				};
				if (allowW && it.w < it.w1) {
					if (it.x + it.w < cols && grid.free(it.x + it.w, it.y, 1, it.h)) {
						tryDir(1, it.w + 1, it.h, 0);
					}
					if (
						it.mov &&
						it.x > 0 &&
						grid.free(it.x - 1, it.y, 1, it.h) &&
						posOk(it, it.x - 1, it.y, it.w + 1, it.h)
					) {
						tryDir(3, it.w + 1, it.h, 1);
					}
				}
				if (allowH && it.h < it.h1) {
					if (it.y + it.h < hLimit && grid.free(it.x, it.y + it.h, it.w, 1)) {
						tryDir(2, it.w, it.h + 1, 0);
					}
					if (
						it.mov &&
						it.y > 0 &&
						grid.free(it.x, it.y - 1, it.w, 1) &&
						posOk(it, it.x, it.y - 1, it.w, it.h + 1)
					) {
						tryDir(4, it.w, it.h + 1, 1);
					}
				}
			}

			if (!bestIt) break;
			const t: Work<I> = bestIt;
			if (bestDir === 1) {
				grid.mark(t.x + t.w, t.y, 1, t.h, 1);
				t.w += 1;
			} else if (bestDir === 2) {
				grid.mark(t.x, t.y + t.h, t.w, 1, 1);
				t.h += 1;
			} else if (bestDir === 3) {
				t.x -= 1;
				grid.mark(t.x, t.y, 1, t.h, 1);
				t.w += 1;
			} else {
				t.y -= 1;
				grid.mark(t.x, t.y, t.w, 1, 1);
				t.h += 1;
			}
		}
	};

	const expand = (items: Work<I>[], grid: Occupancy) => {
		if (!allowW && !allowH) return;
		const hLimit = fin(mr) ? min(layoutBottom(items), mr) : layoutBottom(items);
		if (strategy === 'balanced') expandBalanced(items, grid, hLimit);
		else expandMinimal(items, grid, hLimit);
	};

	const countEmpty = (grid: Occupancy, height: number) => {
		let empty = 0;
		let weighted = 0;
		for (let y = 0; y < height; y++) {
			const weight = height - y;
			for (let x = 0; x < cols; x++) {
				if (!grid.get(x, y)) {
					empty += 1;
					weighted += weight;
				}
			}
		}
		return [empty, weighted] as const;
	};

	// Exact scalar + tie-breaker score for `strategy: 'score'`.
	const scoreTuple = (items: Work<I>[], grid: Occupancy): Score => {
		const height = layoutBottom(items);
		const overflow = fin(mr) ? max(0, height - mr) : 0;
		const empty = max(0, height * cols - grid.filled);
		let moves = 0;
		let resizes = 0;
		let resizedItems = 0;
		for (const it of items) {
			moves += abs(it.x - it.orig.x) + abs(it.y - it.orig.y);
			const dr = abs(it.w - it.orig.w) + abs(it.h - it.orig.h);
			resizes += dr;
			if (dr) resizedItems += 1;
		}
		const total =
			overflow * OVERFLOW_W +
			empty * weights.empty +
			height * weights.height +
			moves * weights.move +
			resizes * weights.resize +
			resizedItems * weights.resizedItem;
		return [total, height, empty, resizes, moves];
	};

	// Steepest-descent Variable Neighborhood Descent (VND) directly minimizing `scoreTuple`:
	// 1. Single-edge resizes (grow/shrink right, down, left, up)
	// 2. Single-item relocations (any valid free cell within [0..curH])
	// 3. 2-item exact swaps (if !preserveOrder)
	// 4. Adjacent border trades (transfer 1 col/row between touching items)
	// 5. Bottom-row shrink-to-slot (fit an overflowing bottom item into a tighter upper gap)
	const descendScore = (items: Work<I>[], grid: Occupancy) => {
		const itemEdit = (it: Work<I>, x: number, y: number, w: number, h: number) => {
			const dm = abs(x - it.orig.x) + abs(y - it.orig.y);
			const dr = abs(w - it.orig.w) + abs(h - it.orig.h);
			return dm * weights.move + dr * weights.resize + (dr ? weights.resizedItem : 0);
		};

		const maxSteps = min(80, items.length * 10 + 24);
		for (let step = 0; step < maxSteps; step++) {
			const curScore = scoreTuple(items, grid);
			const curH = curScore[1];
			const curTotal = curScore[0];
			const curEmpty = curScore[2];
			const curResizes = curScore[3];
			const curMoves = curScore[4];
			const baseEditSum =
				curTotal -
				(fin(mr) ? max(0, curH - mr) : 0) * OVERFLOW_W -
				curEmpty * weights.empty -
				curH * weights.height;

			let bestTuple = curScore;
			let applyBest: (() => void) | null = null;

			const evalCandidate = (
				nextH: number,
				nextFilled: number,
				deltaEdit: number,
				deltaResizes: number,
				deltaMoves: number,
				apply: () => void
			) => {
				const ov = fin(mr) ? max(0, nextH - mr) : 0;
				const emp = max(0, nextH * cols - nextFilled);
				const tot =
					ov * OVERFLOW_W + emp * weights.empty + nextH * weights.height + baseEditSum + deltaEdit;
				const tup: Score = [tot, nextH, emp, curResizes + deltaResizes, curMoves + deltaMoves];
				if (better(tup, bestTuple)) {
					bestTuple = tup;
					applyBest = apply;
				}
			};

			// Precompute max bottom excluding each item (O(N)).
			let top1 = 0;
			let top1Idx = -1;
			let top2 = 0;
			for (let k = 0; k < items.length; k++) {
				const b = items[k].y + items[k].h;
				if (b > top1) {
					top2 = top1;
					top1 = b;
					top1Idx = k;
				} else if (b > top2) {
					top2 = b;
				}
			}
			const otherBottom = (k: number) => (k === top1Idx ? top2 : top1);

			// Neighborhood 1 & 2: Single-item resizes and relocations.
			for (let k = 0; k < items.length; k++) {
				const it = items[k];
				const ox = it.x,
					oy = it.y,
					ow = it.w,
					oh = it.h;
				const oldEdit = itemEdit(it, ox, oy, ow, oh);
				const oldR = abs(ow - it.orig.w) + abs(oh - it.orig.h);
				const oldM = abs(ox - it.orig.x) + abs(oy - it.orig.y);
				const ob = otherBottom(k);

				// 1. Edge resizes (1-cell + full gap jump on R, D, L, U).
				if (it.res && (allowW || allowH)) {
					const tryRect = (nx: number, ny: number, nw: number, nh: number) => {
						const dEdit = itemEdit(it, nx, ny, nw, nh) - oldEdit;
						const dR = abs(nw - it.orig.w) + abs(nh - it.orig.h) - oldR;
						const dM = abs(nx - it.orig.x) + abs(ny - it.orig.y) - oldM;
						evalCandidate(max(ob, ny + nh), grid.filled - ow * oh + nw * nh, dEdit, dR, dM, () => {
							grid.mark(ox, oy, ow, oh, 0);
							it.x = nx;
							it.y = ny;
							it.w = nw;
							it.h = nh;
							grid.mark(nx, ny, nw, nh, 1);
						});
					};

					if (allowW) {
						// Grow right (1 cell & full contiguous slack).
						if (ow < it.w1 && ox + ow < cols && grid.free(ox + ow, oy, 1, oh)) {
							tryRect(ox, oy, ow + 1, oh);
							let span = 1;
							while (
								ow + span < it.w1 &&
								ox + ow + span < cols &&
								grid.free(ox + ow + span, oy, 1, oh)
							) {
								span++;
							}
							if (span > 1) tryRect(ox, oy, ow + span, oh);
						}
						// Shrink right edge.
						if (ow > it.w0) tryRect(ox, oy, ow - 1, oh);
						// Grow left (requires movable).
						if (it.mov && ow < it.w1 && ox > 0 && grid.free(ox - 1, oy, 1, oh)) {
							if (posOk(it, ox - 1, oy, ow + 1, oh)) tryRect(ox - 1, oy, ow + 1, oh);
							let span = 1;
							while (ow + span < it.w1 && ox - span > 0 && grid.free(ox - span - 1, oy, 1, oh)) {
								span++;
							}
							if (span > 1 && posOk(it, ox - span, oy, ow + span, oh)) {
								tryRect(ox - span, oy, ow + span, oh);
							}
						}
						// Shrink left edge.
						if (it.mov && ow > it.w0 && posOk(it, ox + 1, oy, ow - 1, oh)) {
							tryRect(ox + 1, oy, ow - 1, oh);
						}
					}

					if (allowH) {
						// Grow down (bounded by curH so we never gratuitously grow height).
						if (oh < it.h1 && oy + oh < curH && grid.free(ox, oy + oh, ow, 1)) {
							tryRect(ox, oy, ow, oh + 1);
							let span = 1;
							while (
								oh + span < it.h1 &&
								oy + oh + span < curH &&
								grid.free(ox, oy + oh + span, ow, 1)
							) {
								span++;
							}
							if (span > 1) tryRect(ox, oy, ow, oh + span);
						}
						// Shrink bottom edge.
						if (oh > it.h0) tryRect(ox, oy, ow, oh - 1);
						// Grow up.
						if (it.mov && oh < it.h1 && oy > 0 && grid.free(ox, oy - 1, ow, 1)) {
							if (posOk(it, ox, oy - 1, ow, oh + 1)) tryRect(ox, oy - 1, ow, oh + 1);
						}
						// Shrink top edge.
						if (it.mov && oh > it.h0 && posOk(it, ox, oy + 1, ow, oh - 1)) {
							tryRect(ox, oy + 1, ow, oh - 1);
						}
					}
				}

				// 2. Single-item relocations (and bottom-row shrink-to-slot).
				if (it.mov && !preserveOrder) {
					grid.mark(ox, oy, ow, oh, 0);
					const yMax = min(curH, 32);
					for (let ny = 0; ny <= yMax; ny++) {
						for (let nx = 0; nx <= cols - ow; nx++) {
							if (nx === ox && ny === oy) continue;
							if (!grid.free(nx, ny, ow, oh) || !posOk(it, nx, ny)) continue;
							const dEdit = itemEdit(it, nx, ny, ow, oh) - oldEdit;
							const dM = abs(nx - it.orig.x) + abs(ny - it.orig.y) - oldM;
							evalCandidate(max(ob, ny + oh), grid.filled + ow * oh, dEdit, 0, dM, () => {
								grid.mark(ox, oy, ow, oh, 0);
								it.x = nx;
								it.y = ny;
								grid.mark(nx, ny, ow, oh, 1);
							});
						}
					}
					// 5. If this item sits at the bottom edge, try relocating + shrinking width/height by 1..2 to save rows.
					if (it.res && oy + oh === curH && (allowW || allowH)) {
						const maxDw = allowW ? min(2, ow - it.w0) : 0;
						const maxDh = allowH ? min(2, oh - it.h0) : 0;
						for (let dw = 0; dw <= maxDw; dw++) {
							for (let dh = 0; dh <= maxDh; dh++) {
								if (dw === 0 && dh === 0) continue;
								const nw = ow - dw;
								const nh = oh - dh;
								for (let ny = 0; ny + nh < curH; ny++) {
									for (let nx = 0; nx <= cols - nw; nx++) {
										if (!grid.free(nx, ny, nw, nh) || !posOk(it, nx, ny, nw, nh)) continue;
										const dEdit = itemEdit(it, nx, ny, nw, nh) - oldEdit;
										const dR = abs(nw - it.orig.w) + abs(nh - it.orig.h) - oldR;
										const dM = abs(nx - it.orig.x) + abs(ny - it.orig.y) - oldM;
										evalCandidate(max(ob, ny + nh), grid.filled + nw * nh, dEdit, dR, dM, () => {
											grid.mark(ox, oy, ow, oh, 0);
											it.x = nx;
											it.y = ny;
											it.w = nw;
											it.h = nh;
											grid.mark(nx, ny, nw, nh, 1);
										});
									}
								}
							}
						}
					}
					grid.mark(ox, oy, ow, oh, 1);
				}
			}

			// Neighborhood 3 & 4: Pairwise swaps and adjacent border trades (O(N^2), small N).
			if (items.length <= 40) {
				for (let i = 0; i < items.length; i++) {
					const a = items[i];
					for (let j = i + 1; j < items.length; j++) {
						const b = items[j];
						// 4. Adjacent border trade (transfer 1 col/row without creating holes).
						if (a.res && b.res) {
							const ax = a.x,
								ay = a.y,
								aw = a.w,
								ah = a.h;
							const bx = b.x,
								by = b.y,
								bw = b.w,
								bh = b.h;
							const oldPairEdit = itemEdit(a, ax, ay, aw, ah) + itemEdit(b, bx, by, bw, bh);
							const oldPairR =
								abs(aw - a.orig.w) + abs(ah - a.orig.h) + abs(bw - b.orig.w) + abs(bh - b.orig.h);
							const oldPairM =
								abs(ax - a.orig.x) + abs(ay - a.orig.y) + abs(bx - b.orig.x) + abs(by - b.orig.y);

							const tryTrade = (
								nax: number,
								nay: number,
								naw: number,
								nah: number,
								nbx: number,
								nby: number,
								nbw: number,
								nbh: number
							) => {
								const dEdit =
									itemEdit(a, nax, nay, naw, nah) + itemEdit(b, nbx, nby, nbw, nbh) - oldPairEdit;
								const dR =
									abs(naw - a.orig.w) +
									abs(nah - a.orig.h) +
									abs(nbw - b.orig.w) +
									abs(nbh - b.orig.h) -
									oldPairR;
								const dM =
									abs(nax - a.orig.x) +
									abs(nay - a.orig.y) +
									abs(nbx - b.orig.x) +
									abs(nby - b.orig.y) -
									oldPairM;
								evalCandidate(curH, grid.filled, dEdit, dR, dM, () => {
									a.x = nax;
									a.y = nay;
									a.w = naw;
									a.h = nah;
									b.x = nbx;
									b.y = nby;
									b.w = nbw;
									b.h = nbh;
								});
							};

							if (allowW && ay === by && ah === bh) {
								if (ax + aw === bx && b.mov) {
									if (aw < a.w1 && bw > b.w0 && posOk(b, bx + 1, by, bw - 1, bh)) {
										tryTrade(ax, ay, aw + 1, ah, bx + 1, by, bw - 1, bh);
									}
									if (aw > a.w0 && bw < b.w1 && posOk(b, bx - 1, by, bw + 1, bh)) {
										tryTrade(ax, ay, aw - 1, ah, bx - 1, by, bw + 1, bh);
									}
								} else if (bx + bw === ax && a.mov) {
									if (bw < b.w1 && aw > a.w0 && posOk(a, ax + 1, ay, aw - 1, ah)) {
										tryTrade(ax + 1, ay, aw - 1, ah, bx, by, bw + 1, bh);
									}
									if (bw > b.w0 && aw < a.w1 && posOk(a, ax - 1, ay, aw + 1, ah)) {
										tryTrade(ax - 1, ay, aw + 1, ah, bx, by, bw - 1, bh);
									}
								}
							}
							if (allowH && ax === bx && aw === bw) {
								if (ay + ah === by && b.mov) {
									if (ah < a.h1 && bh > b.h0 && posOk(b, bx, by + 1, bw, bh - 1)) {
										tryTrade(ax, ay, aw, ah + 1, bx, by + 1, bw, bh - 1);
									}
									if (ah > a.h0 && bh < b.h1 && posOk(b, bx, by - 1, bw, bh + 1)) {
										tryTrade(ax, ay, aw, ah - 1, bx, by - 1, bw, bh + 1);
									}
								} else if (by + bh === ay && a.mov) {
									if (bh < b.h1 && ah > a.h0 && posOk(a, ax, ay + 1, aw, ah - 1)) {
										tryTrade(ax, ay + 1, aw, ah - 1, bx, by, bw, bh + 1);
									}
									if (bh > b.h0 && ah < a.h1 && posOk(a, ax, ay - 1, aw, ah + 1)) {
										tryTrade(ax, ay - 1, aw, ah + 1, bx, by, bw, bh - 1);
									}
								}
							}
						}

						// 3. Exact 2-item swap.
						if (!preserveOrder && a.mov && b.mov) {
							const ax = a.x,
								ay = a.y,
								aw = a.w,
								ah = a.h;
							const bx = b.x,
								by = b.y,
								bw = b.w,
								bh = b.h;
							const nax = min(bx, cols - aw),
								nay = by;
							const nbx = min(ax, cols - bw),
								nby = ay;
							if (
								!(nax < nbx + bw && nax + aw > nbx && nay < nby + bh && nay + ah > nby) &&
								posOk(a, nax, nay) &&
								posOk(b, nbx, nby)
							) {
								grid.mark(ax, ay, aw, ah, 0);
								grid.mark(bx, by, bw, bh, 0);
								if (grid.free(nax, nay, aw, ah) && grid.free(nbx, nby, bw, bh)) {
									let obPair = 0;
									for (let m = 0; m < items.length; m++) {
										if (m !== i && m !== j) obPair = max(obPair, items[m].y + items[m].h);
									}
									const nextH = max(obPair, nay + ah, nby + bh);
									const oldPairEdit = itemEdit(a, ax, ay, aw, ah) + itemEdit(b, bx, by, bw, bh);
									const dEdit =
										itemEdit(a, nax, nay, aw, ah) + itemEdit(b, nbx, nby, bw, bh) - oldPairEdit;
									const dM =
										abs(nax - a.orig.x) +
										abs(nay - a.orig.y) +
										abs(nbx - b.orig.x) +
										abs(nby - b.orig.y) -
										(abs(ax - a.orig.x) +
											abs(ay - a.orig.y) +
											abs(bx - b.orig.x) +
											abs(by - b.orig.y));
									evalCandidate(nextH, grid.filled + aw * ah + bw * bh, dEdit, 0, dM, () => {
										grid.mark(ax, ay, aw, ah, 0);
										grid.mark(bx, by, bw, bh, 0);
										a.x = nax;
										a.y = nay;
										b.x = nbx;
										b.y = nby;
										grid.mark(nax, nay, aw, ah, 1);
										grid.mark(nbx, nby, bw, bh, 1);
									});
								}
								grid.mark(ax, ay, aw, ah, 1);
								grid.mark(bx, by, bw, bh, 1);
							}
						}
					}
				}
			}

			if (!applyBest) break;
			(applyBest as () => void)();
		}
	};

	const evaluate = (items: Work<I>[], grid: Occupancy): Score => {
		if (strategy === 'score') return scoreTuple(items, grid);
		const height = layoutBottom(items);
		const overflow = fin(mr) ? max(0, height - mr) : 0;
		const [empty, weightedEmpty] = countEmpty(grid, height);
		let resizedCount = 0;
		let relSum = 0;
		let sizeDelta = 0;
		let displacement = 0;
		for (const it of items) {
			const dw = abs(it.w - it.orig.w);
			const dh = abs(it.h - it.orig.h);
			if (dw || dh) {
				resizedCount += 1;
				sizeDelta += dw + dh;
				relSum += dw / max(1, it.orig.w) + dh / max(1, it.orig.h);
			}
			displacement += abs(it.x - it.orig.x) + abs(it.y - it.orig.y);
		}
		const relScore = round(relSum * 1000);
		if (strategy === 'balanced') {
			return [overflow, height, empty, weightedEmpty, sizeDelta, displacement];
		}
		if (strategy === 'pack') {
			return [overflow, height, empty, weightedEmpty, displacement];
		}
		return [
			overflow,
			height,
			empty,
			resizedCount,
			relScore,
			sizeDelta,
			weightedEmpty,
			displacement
		];
	};

	const readingOrder = [...base]
		.sort((a, b) => a.y - b.y || a.x - b.x || a.idx - b.idx)
		.map((it) => it.idx);
	const rank = new Map(readingOrder.map((idx, r) => [idx, r]));
	const tie = (a: Work<I>, b: Work<I>) => (rank.get(a.idx) ?? 0) - (rank.get(b.idx) ?? 0);

	const orderings: number[][] = [readingOrder];
	if (!preserveOrder) {
		const pushUnique = (ord: number[]) => {
			if (!orderings.some((o) => o.every((v, k) => v === ord[k]))) orderings.push(ord);
		};
		pushUnique(
			[...base]
				.sort((a, b) => b.w * b.h - a.w * a.h || b.h - a.h || b.w - a.w || tie(a, b))
				.map((it) => it.idx)
		);
		pushUnique([...base].sort((a, b) => b.h - a.h || b.w - a.w || tie(a, b)).map((it) => it.idx));
		pushUnique([...base].sort((a, b) => b.w - a.w || b.h - a.h || tie(a, b)).map((it) => it.idx));
	}

	let bestItems = null as Work<I>[] | null;
	let bestScore = null as Score | null;

	const consider = (items: Work<I>[], grid: Occupancy) => {
		if (strategy === 'score') {
			// Evaluate raw seed + VND, plus pre-expanded minimal/balanced basins + VND so steep
			// greedy jumps cannot miss cheaper pure-resize or pre-packed optima.
			const run = (it: Work<I>[], g: Occupancy) => {
				descendScore(it, g);
				const sc = evaluate(it, g);
				if (!bestScore || better(sc, bestScore)) {
					bestScore = sc;
					bestItems = it;
				}
			};
			const cloneGrid = (it: Work<I>[]) => {
				const g = new Occupancy(cols, max(16, layoutBottom(it)));
				for (const x of it) g.mark(x.x, x.y, x.w, x.h, 1);
				return g;
			};
			if (allowW || allowH) {
				const hLimit = fin(mr) ? min(layoutBottom(items), mr) : layoutBottom(items);
				const minIt = cloneWork(items);
				const minG = cloneGrid(minIt);
				expandMinimal(minIt, minG, hLimit);
				run(minIt, minG);

				const balIt = cloneWork(items);
				const balG = cloneGrid(balIt);
				expandBalanced(balIt, balG, hLimit);
				run(balIt, balG);
			}
			run(items, grid);
			return;
		}
		expand(items, grid);
		const sc = evaluate(items, grid);
		if (!bestScore || better(sc, bestScore)) {
			bestScore = sc;
			bestItems = items;
		}
	};

	// Candidate 0: current normalized layout as-is when overlap-free (key local basin for `score`).
	{
		const items = cloneWork(base);
		const grid = new Occupancy(cols, max(16, layoutBottom(items)));
		let clean = true;
		for (const it of items) {
			if (!grid.free(it.x, it.y, it.w, it.h) || !posOk(it, it.x, it.y)) {
				clean = false;
				break;
			}
			grid.mark(it.x, it.y, it.w, it.h, 1);
		}
		if (clean) consider(items, grid);
	}

	// Portfolio of top-left orderings + skyline best-fit hole packers.
	let minRawEmpty = Infinity;
	for (const ord of orderings) {
		const c = packOrder(base, ord);
		minRawEmpty = min(minRawEmpty, max(0, layoutBottom(c.items) * cols - c.grid.filled));
		consider(c.items, c.grid);
	}
	if (!preserveOrder) {
		const bfOrders = orderings.length > 1 ? [orderings[0], orderings[1]] : [orderings[0]];
		for (const ord of bfOrders) {
			const c = packBestFit(base, ord);
			minRawEmpty = min(minRawEmpty, max(0, layoutBottom(c.items) * cols - c.grid.filled));
			consider(c.items, c.grid);
		}
	}

	// Compact strategy (and height-saving seed for `score`): trim oversized items when raw packing
	// leaves empty space and trimming strictly saves rows.
	if (
		(strategy === 'compact' || strategy === 'score') &&
		(allowW || allowH) &&
		minRawEmpty > 0 &&
		bestScore
	) {
		const shrinking = cloneWork(base);
		let targetH = bestScore[1];
		const fitOrder = preserveOrder ? readingOrder : (orderings[1] ?? readingOrder);
		const limit = shrinking.length * (cols + 4);
		for (let step = 0; step < limit && targetH > 1; step++) {
			const maxH = shrinking.reduce((m, it) => max(m, it.h), 1);
			const minH = shrinking.reduce((m, it) => min(m, it.h), maxH);
			const wrapped = targetH > maxH;
			let pick: Work<I> | null = null;
			let pickAxis: 'w' | 'h' = 'w';
			let pickScore = -1;
			for (const it of shrinking) {
				if (!it.res) continue;
				const floorW = it.orig.minW !== undefined ? it.w0 : min(it.w, max(it.w0, 2));
				const canW = allowW && wrapped && it.w > floorW;
				const canH = allowH && !wrapped && it.h > max(it.h0, minH) && it.h === maxH;
				if (!canW && !canH) continue;
				const score = canW
					? it.w * 100 + (it.w - floorW) * 10 + it.h
					: it.h * 100 + (it.h - it.h0) * 10 + it.w;
				if (score > pickScore) {
					pickScore = score;
					pick = it;
					pickAxis = canW ? 'w' : 'h';
				}
			}
			if (!pick) break;
			if (pickAxis === 'w') pick.w -= 1;
			else pick.h -= 1;

			const probe = preserveOrder
				? packOrder(shrinking, fitOrder)
				: packBestFit(shrinking, fitOrder);
			const h = layoutBottom(probe.items);
			if (h < targetH) {
				targetH = h;
				for (const ord of orderings) {
					const c = packOrder(shrinking, ord);
					consider(c.items, c.grid);
				}
				if (!preserveOrder) {
					const bf = packBestFit(shrinking, fitOrder);
					consider(bf.items, bf.grid);
				}
				if (max(0, h * cols - probe.grid.filled) === 0) break;
			}
		}
	}

	// Fit-to-maxRows: when maxRows is set and still exceeded, shrink largest resizable items to fit.
	const bestHeight = bestScore ? bestScore[1] : Infinity;
	if (fin(mr) && bestHeight > mr && (allowW || allowH)) {
		const shrinking = cloneWork(base);
		const fitOrder = preserveOrder ? readingOrder : (orderings[1] ?? readingOrder);
		const limit = shrinking.length * (cols + 8);
		for (let step = 0; step < limit; step++) {
			let pick: Work<I> | null = null;
			let pickScore = -1;
			for (const it of shrinking) {
				if (!it.res) continue;
				const canW = allowW && it.w > it.w0;
				const canH = allowH && it.h > it.h0;
				if (!canW && !canH) continue;
				const score = it.w * it.h * 100 + (canH ? it.h - it.h0 : 0) + (canW ? it.w - it.w0 : 0);
				if (score > pickScore) {
					pickScore = score;
					pick = it;
				}
			}
			if (!pick) break;
			const canW = allowW && pick.w > pick.w0;
			const canH = allowH && pick.h > pick.h0;
			if (canH && (!canW || (pick.h - pick.h0) / pick.h >= (pick.w - pick.w0) / pick.w)) {
				pick.h -= 1;
			} else {
				pick.w -= 1;
			}
			const { items, grid } = packOrder(shrinking, fitOrder);
			const h = layoutBottom(items);
			if (h <= mr) {
				for (const ord of orderings) {
					const cand = packOrder(shrinking, ord);
					consider(cand.items, cand.grid);
				}
				break;
			}
			consider(items, grid);
		}
	}

	// If `score` still has empty cells, also seed from multi-pass `minimal` (measured against the
	// original `layout`) so multi-pass repacks that eliminate holes are always explored.
	if (strategy === 'score' && bestScore && bestScore[2] > 0) {
		const minSol = dndGridOptimize(layout, cols, { ...options, strategy: 'minimal' });
		const items = base.map((b, k) => ({
			...b,
			x: minSol[k].x,
			y: minSol[k].y,
			w: minSol[k].w,
			h: minSol[k].h
		}));
		const grid = new Occupancy(cols, max(16, layoutBottom(items)));
		for (const it of items) grid.mark(it.x, it.y, it.w, it.h, 1);
		descendScore(items, grid);
		const sc = evaluate(items, grid);
		if (better(sc, bestScore)) {
			bestScore = sc;
			bestItems = items;
		}
	}

	const final = bestItems ?? base;
	return final.map((it) => {
		const o = it.orig;
		return it.x === o.x && it.y === o.y && it.w === o.w && it.h === o.h
			? o
			: { ...o, x: it.x, y: it.y, w: it.w, h: it.h };
	});
}
