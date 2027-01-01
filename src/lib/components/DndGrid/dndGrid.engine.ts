/**
 * DndGrid's layout engine: pure functions over cell rectangles, with no DOM or Svelte.
 * Adapts react-grid-layout's packing and push-on-collision rules (as dnd-grid and snapgrid do).
 */

export type DndGridRect = { x: number; y: number; w: number; h: number };

export type DndGridHandle =
	'top' | 'bottom' | 'start' | 'end' | 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end';

export const dndGridHandles: readonly DndGridHandle[] = [
	'top',
	'bottom',
	'start',
	'end',
	'top-start',
	'top-end',
	'bottom-start',
	'bottom-end'
];

export type DndGridBreakpointEntry = DndGridRect & {
	minW?: number;
	maxW?: number;
	minH?: number;
	maxH?: number;
	hidden?: boolean;
};

export type DndGridDeriveFn<I extends DndGridItem = DndGridItem> = (
	layout: readonly I[],
	fromColumns: number,
	toColumns: number
) => I[];

export type DndGridItem = DndGridRect & {
	id: string;
	label?: string;
	minW?: number;
	maxW?: number;
	minH?: number;
	maxH?: number;
	static?: boolean;
	draggable?: boolean;
	resizable?: boolean;
	keepAspect?: boolean;
	hidden?: boolean;
	resizeHandles?: readonly DndGridHandle[];
	at?: Readonly<Record<number, DndGridBreakpointEntry>>;
	constraints?: readonly DndGridConstraint[];
};

export type DndGridCompact = 'vertical' | 'horizontal' | 'none';
export type DndGridCollision = 'push' | 'block' | 'overlap';

export type DndGridConstraintContext = {
	columns: number;
	maxRows: number;
	columnWidth: number;
	rowHeight: number;
	gap: number;
	layout: readonly DndGridItem[];
};

export type DndGridConstraint = {
	name?: string;
	position?: (
		item: DndGridItem,
		next: { x: number; y: number },
		context: DndGridConstraintContext
	) => { x: number; y: number };
	size?: (
		item: DndGridItem,
		next: { w: number; h: number },
		handle: DndGridHandle | null,
		context: DndGridConstraintContext
	) => { w: number; h: number };
};

export type DndGridEngineOptions = {
	columns: number;
	compact?: DndGridCompact;
	collision?: DndGridCollision;
	maxRows?: number;
};

type Mutable<I> = I & { moved?: boolean };

const { min, max, round, floor } = Math;
const fin = Number.isFinite;
export const clamp = (v: number, lo: number, hi: number) => min(max(v, lo), hi);

export const rectsCollide = (a: DndGridRect, b: DndGridRect): boolean =>
	a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export const layoutBottom = (layout: readonly DndGridRect[]): number =>
	layout.reduce((b, i) => (fin(i.y + i.h) && i.y + i.h > b ? i.y + i.h : b), 0);

export const bounds = (
	i: DndGridItem,
	cols: number,
	mr = Infinity
): [number, number, number, number] => {
	const w0 = clamp(floor(i.minW ?? 1), 1, cols);
	const r = fin(mr) ? max(1, mr) : Infinity;
	const h0 = clamp(floor(i.minH ?? 1), 1, r);
	return [w0, clamp(floor(i.maxW ?? cols), w0, cols), h0, clamp(floor(i.maxH ?? r), h0, r)];
};

export const normalizeItem = <I extends DndGridItem>(i: I, cols: number, mr = Infinity): I => {
	const [w0, w1, h0, h1] = bounds(i, cols, mr);
	const w = clamp(fin(i.w) ? round(i.w) : w0, w0, w1);
	const h = clamp(fin(i.h) ? round(i.h) : h0, h0, h1);
	const x = clamp(fin(i.x) ? round(i.x) : 0, 0, cols - w);
	const y = clamp(fin(i.y) ? round(i.y) : 0, 0, fin(mr) ? max(0, mr - h) : Infinity);
	return x === i.x && y === i.y && w === i.w && h === i.h ? i : { ...i, x, y, w, h };
};

const sort = <T extends DndGridRect>(l: readonly T[], h = false): T[] =>
	[...l].sort((a, b) => (h ? a.x - b.x || a.y - b.y : a.y - b.y || a.x - b.x));

export const sortByRow = <T extends DndGridRect>(l: readonly T[]): T[] => sort(l);

const hit = (l: readonly DndGridItem[], i: DndGridItem) =>
	l.find((o) => o.id !== i.id && rectsCollide(o, i));

const settle = (placed: DndGridItem[], items: DndGridItem[], skip?: Set<string>) => {
	for (const i of items) {
		if (skip?.has(i.id)) continue;
		for (let h = hit(placed, i); h; h = hit(placed, i)) i.y = h.y + h.h;
		placed.push(i);
	}
};

export const compactLayout = <I extends DndGridItem>(
	layout: readonly I[],
	compact: DndGridCompact,
	cols: number
): I[] => {
	if (compact === 'none') return [...layout];
	const hz = compact === 'horizontal';
	const ax = hz ? 'x' : 'y';
	const sz = hz ? 'w' : 'h';
	const work = layout.map((i) => ({ ...i }) as Mutable<I>);
	const placed: Mutable<DndGridItem>[] = work.filter((i) => i.static);
	const sorted = sort(work, hz);
	const above = (o: DndGridItem, i: DndGridItem) =>
		o[ax] + o[sz] <= i[ax] &&
		(hz ? o.y < i.y + i.h && o.y + o.h > i.y : o.x < i.x + i.w && o.x + o.w > i.x);
	const push = (i: Mutable<DndGridItem>, to: number) => {
		i[ax] += 1;
		for (let k = sorted.indexOf(i as Mutable<I>) + 1; k < sorted.length; k++) {
			const o = sorted[k];
			if (!o.static && rectsCollide(i, o)) push(o, to + i[sz]);
		}
		i[ax] = to;
	};
	for (const i of sorted) {
		if (i.static) continue;
		for (let g = 0; g < 1e4; g++) {
			if (i[ax] > 0) {
				i[ax] -= 1;
				// One jump to what it rests on: a stored position may be any number.
				if (hit(placed, i)) i[ax] += 1;
				else i[ax] = placed.reduce((to, o) => (above(o, i) ? max(to, o[ax] + o[sz]) : to), 0);
			}
			let h = hit(placed, i);
			while (h && (!hz || i.x + i.w <= cols)) {
				push(i, h[ax] + h[sz]);
				h = hit(placed, i);
			}
			if (i[ax] < 0) i[ax] = 0;
			if (!hz || (i.x + i.w <= cols && !h) || i.w > cols) break;
			i.x = max(0, cols - i.w);
			i.y += 1;
		}
		placed.push(i);
	}
	return work.map(
		(n, k) => (delete n.moved, n.x === layout[k].x && n.y === layout[k].y ? layout[k] : (n as I))
	);
};

export const placeItem = <I extends DndGridItem>(
	layout: readonly I[],
	id: string,
	r: DndGridRect,
	{
		columns: cols,
		compact = 'vertical',
		collision = 'push',
		maxRows = Infinity
	}: DndGridEngineOptions
): I[] | null => {
	const idx = layout.findIndex((i) => i.id === id);
	if (idx < 0 || !(fin(r.x) && fin(r.y) && fin(r.w) && fin(r.h))) return null;
	const work = layout.map((i) => ({ ...i })) as Mutable<I>[];
	const mv = work[idx];
	const hz = compact === 'horizontal';
	const resized = mv.w !== r.w || mv.h !== r.h;
	mv.w = r.w;
	mv.h = r.h;

	if (collision !== 'push') {
		mv.x = r.x;
		mv.y = r.y;
		if (collision === 'block' && hit(work, mv)) return null;
	} else {
		if (resized) {
			const pr = { ...mv, x: r.x, y: r.y };
			mv.moved = true;
			if (work.some((h) => h.id !== id && h.static && rectsCollide(h, pr))) return null;
		}
		const cap = work.length * 4 + 64;
		const move = (
			item: Mutable<DndGridItem>,
			x: number | undefined,
			y: number | undefined,
			user: boolean,
			d = 0,
			force = false
		) => {
			if (
				d > cap ||
				(!force && (x === undefined || item.x === x) && (y === undefined || item.y === y))
			)
				return;
			const ox = item.x,
				oy = item.y;
			if (x !== undefined) item.x = x;
			if (y !== undefined) item.y = y;
			item.moved = true;
			let list = sort(work, hz);
			if (!force && ((hz && x !== undefined && ox >= x) || (!hz && y !== undefined && oy >= y))) {
				list = list.reverse();
			}
			for (const h of list) {
				if (h.id === item.id || h.moved || !rectsCollide(h, item)) continue;
				const wall = h.static ? h : item,
					tgt = h.static ? item : h;
				if (user && !force) {
					const fk: DndGridItem = {
						id: '\0p',
						x: hz ? max(wall.x - tgt.w, 0) : tgt.x,
						y: hz ? tgt.y : max(wall.y - tgt.h, 0),
						w: tgt.w,
						h: tgt.h
					};
					if (!work.some((o) => o.id !== tgt.id && rectsCollide(o, fk))) {
						move(tgt, hz ? fk.x : undefined, hz ? undefined : fk.y, false, d + 1);
						continue;
					}
				}
				const nx = force ? wall.x + wall.w : tgt.x + 1;
				const ny = force || compact === 'none' ? max(tgt.y + 1, wall.y + wall.h) : tgt.y + 1;
				move(tgt, hz ? nx : undefined, hz ? undefined : ny, false, d + 1);
				if (hz && tgt.x + tgt.w > cols) {
					tgt.x = max(0, cols - tgt.w);
					move(tgt, undefined, force ? wall.y + wall.h : tgt.y + 1, false, d + 1);
				}
			}
		};
		move(mv, r.x, r.y, true, 0, mv.x === r.x && mv.y === r.y && resized);
		for (const i of work) delete i.moved;
	}

	let next: I[] = work;
	if (compact === 'none' && collision === 'push') {
		const fixed = next.filter((i) => i.id === id || i.static);
		settle([...fixed], sort(next), new Set(fixed.map((i) => i.id)));
	}
	if (collision !== 'overlap') next = compactLayout(next, compact, cols);
	if (
		next.some(
			(i) => i.x < 0 || i.y < 0 || i.x + i.w > cols || (fin(maxRows) && i.y + i.h > maxRows)
		)
	) {
		return null;
	}
	if (
		collision !== 'overlap' &&
		next.some((a, i) => next.some((b, j) => j > i && rectsCollide(a, b)))
	) {
		return null;
	}
	return next.map((i, k) => {
		const o = layout[k];
		return i.x === o.x && i.y === o.y && i.w === o.w && i.h === o.h ? o : i;
	});
};

export const findFreeSpace = (
	layout: readonly DndGridRect[],
	size: { w: number; h: number },
	cols: number,
	mr = Infinity,
	startY = 0
): { x: number; y: number } | null => {
	const w = clamp(round(size.w), 1, cols),
		h = max(1, round(size.h)),
		bot = layoutBottom(layout),
		fromY = max(0, floor(startY));
	const scan = (y0: number, y1: number) => {
		for (let y = y0; y <= y1 && y + h <= mr; y++) {
			for (let x = 0; x <= cols - w; x++) {
				const p = { x, y, w, h };
				if (!layout.some((i) => rectsCollide(i, p))) return { x, y };
			}
		}
		return null;
	};
	return (
		scan(fromY, bot) ??
		(fromY > 0 ? scan(0, min(fromY - 1, bot)) : null) ??
		(bot + h <= mr ? { x: 0, y: bot } : null)
	);
};

const groupBands = <I extends DndGridItem>(layout: readonly I[]): I[][] => {
	const ordered = sort(layout);
	const bands: I[][] = [];
	let band: I[] = [];
	let endY = -1;
	for (const it of ordered) {
		if (!band.length || it.y < endY) {
			band.push(it);
			endY = max(endY, it.y + it.h);
		} else {
			bands.push(band);
			band = [it];
			endY = it.y + it.h;
		}
	}
	if (band.length) bands.push(band);
	return bands;
};

const scaleHeight = (i: DndGridItem, nw: number): number => {
	if (!i.keepAspect || nw === i.w || i.w <= 0) return i.h;
	const [, , h0, h1] = bounds(i, 1, Infinity);
	return clamp(round(i.h * clamp(nw / i.w, 0.5, 2)), h0, h1);
};

// Largest-remainder apportionment so a row of items summing to `<= from` keeps fitting in `to`
// (e.g. 5 + 7 at 12->6 becomes 2 + 4 instead of 3 + 4 overflowing and breaking the row).
const apportionRow = (row: readonly DndGridItem[], from: number, to: number): number[] | null => {
	const mins = row.map((i) => clamp(floor(i.minW ?? 1), 1, to));
	const maxs = row.map((i, k) => clamp(floor(i.maxW ?? to), mins[k], to));
	const minSum = mins.reduce((a, b) => a + b, 0);
	if (minSum > to) return null;
	const origSum = row.reduce((a, b) => a + b.w, 0);
	const target = clamp(round((origSum * to) / from), minSum, to);
	const raw = row.map((i) => (i.w * to) / from);
	const ws = raw.map((r, k) => clamp(floor(r), mins[k], maxs[k]));
	let cur = ws.reduce((a, b) => a + b, 0);
	while (cur < target) {
		let pick = -1;
		let bestRem = -1;
		for (let k = 0; k < row.length; k++) {
			if (ws[k] >= maxs[k]) continue;
			const rem = raw[k] - ws[k];
			if (
				pick < 0 ||
				rem > bestRem + 1e-9 ||
				(Math.abs(rem - bestRem) <= 1e-9 && row[k].w > row[pick].w)
			) {
				bestRem = rem;
				pick = k;
			}
		}
		if (pick < 0) break;
		ws[pick] += 1;
		cur += 1;
	}
	while (cur > target) {
		let pick = -1;
		let worst = Infinity;
		for (let k = 0; k < row.length; k++) {
			if (ws[k] <= mins[k]) continue;
			const rem = raw[k] - ws[k];
			if (pick < 0 || rem < worst) {
				worst = rem;
				pick = k;
			}
		}
		if (pick < 0) break;
		ws[pick] -= 1;
		cur -= 1;
	}
	return ws;
};

/**
 * Row-flow responsive derivation: groups items into horizontal bands by `y` overlap, preserves
 * natural reading order (putting tall sidebars after main column items in 1-column view),
 * apportions band widths cleanly without breaking rows (e.g. `5 + 7` at `12 → 6` becomes `2 + 4`),
 * lets `static` items flow at derived breakpoints, and honors `keepAspect`.
 */
export const deriveLayout = <I extends DndGridItem>(
	layout: readonly I[],
	from: number,
	to: number,
	compact: DndGridCompact = 'vertical'
): I[] => {
	if (from === to || !layout.length) return [...layout];
	const idxById = new Map(layout.map((i, k) => [i.id, k]));
	const out: I[] = new Array(layout.length);
	const visible: I[] = [];
	for (let k = 0; k < layout.length; k++) {
		if (layout[k].hidden) out[k] = layout[k];
		else visible.push(layout[k]);
	}
	const bands = groupBands(visible);

	if (to === 1) {
		let y = 0;
		for (const band of bands) {
			// Column-major within a band puts left main content before right sidebars.
			const inBand = [...band].sort((a, b) => a.x - b.x || a.y - b.y);
			for (const i of inBand) {
				const h = scaleHeight(i, 1);
				out[idxById.get(i.id)!] = { ...i, x: 0, y, w: 1, h };
				y += h;
			}
		}
		return out;
	}

	const placed: I[] = [];
	const placeInOrder = (item: I, w: number, h: number, startY: number) => {
		const pos = findFreeSpace(placed, { w, h }, to, Infinity, startY) ?? {
			x: 0,
			y: layoutBottom(placed)
		};
		const next = { ...item, x: pos.x, y: pos.y, w, h };
		placed.push(next);
		out[idxById.get(item.id)!] = next;
	};

	for (const band of bands) {
		const bandStartY = layoutBottom(placed);
		// Check if the band is a simple single horizontal row (all items side-by-side without vertical stacking).
		const isSingleRow =
			band.length > 1 &&
			band.every((a, i) => band.every((b, j) => i >= j || a.x + a.w <= b.x || b.x + b.w <= a.x));
		if (isSingleRow) {
			const row = [...band].sort((a, b) => a.x - b.x);
			const ws = apportionRow(row, from, to);
			if (ws) {
				let x = 0;
				for (let k = 0; k < row.length; k++) {
					const i = row[k];
					const w = ws[k];
					const h = scaleHeight(i, w);
					const next = { ...i, x, y: bandStartY, w, h };
					placed.push(next);
					out[idxById.get(i.id)!] = next;
					x += w;
				}
				continue;
			}
		}
		// Multi-row or wrapping band: flow items in band reading order (x, y) so sidebars trail main content.
		const inBand = [...band].sort((a, b) => a.x - b.x || a.y - b.y);
		for (const i of inBand) {
			const [w0, w1] = bounds(i, to, Infinity);
			const w = clamp(round((i.w * to) / from), w0, w1);
			const h = scaleHeight(i, w);
			placeInOrder(i, w, h, bandStartY);
		}
	}

	// Compact visible items without letting `static` float over empty derived rows.
	if (compact === 'none') return out;
	const visIdx: number[] = [];
	const unstatic: I[] = [];
	for (let k = 0; k < out.length; k++) {
		if (out[k].hidden) continue;
		visIdx.push(k);
		unstatic.push(out[k].static ? { ...out[k], static: false } : out[k]);
	}
	const packed = compactLayout(unstatic, compact, to);
	const res = [...out];
	for (let j = 0; j < visIdx.length; j++) {
		const k = visIdx[j];
		res[k] = out[k].static ? { ...packed[j], static: true } : packed[j];
	}
	return res;
};

export const isOwnedAt = (layout: readonly DndGridItem[], cols: number, base: number): boolean =>
	cols === base || layout.some((i) => i.at?.[cols] !== undefined);

export const resetLayoutAt = <I extends DndGridItem>(layout: readonly I[], cols?: number): I[] =>
	layout.map((i) => {
		if (!i.at) return i;
		if (cols === undefined) {
			// eslint-disable-next-line @typescript-eslint/no-unused-vars -- strip all owned breakpoints
			const { at, ...rest } = i;
			return rest as I;
		}
		if (!(cols in i.at)) return i;
		const nextAt: Record<number, DndGridBreakpointEntry> = { ...i.at };
		delete nextAt[cols];
		if (!Object.keys(nextAt).length) {
			// eslint-disable-next-line @typescript-eslint/no-unused-vars -- drop empty `at`
			const { at, ...rest } = i;
			return rest as I;
		}
		return { ...i, at: nextAt };
	});

export const layoutAt = <I extends DndGridItem>(
	layout: readonly I[],
	cols: number,
	base: number,
	compact: DndGridCompact = 'vertical',
	derive?: DndGridDeriveFn<I>
): I[] => {
	if (cols === base) return [...layout];
	const own = layout.filter((i) => i.at?.[cols]);
	if (own.length === layout.length) return layout.map((i) => ({ ...i, ...i.at![cols] }));

	// Cascade: derive from the nearest wider breakpoint that has owned entries, falling back to `base`.
	let srcCols = base;
	for (const i of layout) {
		if (!i.at) continue;
		for (const key of Object.keys(i.at)) {
			const k = Number(key);
			if (k > cols && k < srcCols) srcCols = k;
		}
	}
	const srcLayout = srcCols === base ? layout : layoutAt(layout, srcCols, base, compact, derive);
	const derived = derive
		? derive(srcLayout, srcCols, cols)
		: deriveLayout(srcLayout, srcCols, cols, compact);
	if (!own.length) return derived;

	// Reconcile: keep owned entries in place and fit un-owned items near their reading-order neighbor.
	const work: I[] = derived.map((d, k) =>
		layout[k].at?.[cols] ? { ...layout[k], ...layout[k].at![cols] } : d
	);
	const placed: I[] = work.filter((w, k) => layout[k].at?.[cols] && !w.hidden);
	const order = sort(layout).map((i) => i.id);
	const posById = new Map(work.map((w) => [w.id, w]));
	for (let idx = 0; idx < order.length; idx++) {
		const id = order[idx];
		const origIdx = layout.findIndex((i) => i.id === id);
		if (layout[origIdx].at?.[cols]) continue;
		const item = work[origIdx];
		if (item.hidden) continue;
		let startY = 0;
		for (let p = idx - 1; p >= 0; p--) {
			const prev = posById.get(order[p]);
			if (prev && !prev.hidden && placed.some((x) => x.id === prev.id)) {
				startY = prev.y;
				break;
			}
		}
		const spot = findFreeSpace(placed, { w: item.w, h: item.h }, cols, Infinity, startY) ?? {
			x: 0,
			y: layoutBottom(placed)
		};
		const reconciled = { ...item, x: spot.x, y: spot.y };
		work[origIdx] = reconciled;
		posById.set(id, reconciled);
		placed.push(reconciled);
	}
	return work;
};

export const writeLayoutAt = <I extends DndGridItem>(
	value: readonly I[],
	edited: readonly I[],
	cols: number,
	base: number
): I[] => {
	if (cols === base) return [...edited];
	const map = new Map(edited.map((i) => [i.id, i]));
	const out: I[] = [];
	for (const i of value) {
		const n = map.get(i.id);
		if (!n) continue;
		map.delete(i.id);
		const prevEntry = i.at?.[cols];
		// eslint-disable-next-line @typescript-eslint/no-unused-vars -- `at` is rebuilt below
		const { x, y, w, h, at, ...rest } = n;
		// Preserve root `hidden` if the hidden flag only came from `at[cols]`.
		if (prevEntry?.hidden !== undefined && i.hidden === undefined) delete rest.hidden;
		const entry: DndGridBreakpointEntry = { ...prevEntry, x, y, w, h };
		out.push({
			...i,
			...rest,
			x: i.x,
			y: i.y,
			w: i.w,
			h: i.h,
			at: { ...i.at, [cols]: entry }
		} as I);
	}
	for (const i of map.values()) {
		const { x, y, w, h } = i,
			bw = clamp(round((w * base) / cols), 1, base),
			pl = findFreeSpace(out, { w: bw, h }, base) ?? { x: 0, y: layoutBottom(out) };
		out.push({ ...i, ...pl, w: bw, h, at: { ...i.at, [cols]: { x, y, w, h } } });
	}
	return out;
};

export const runCs = <T>(
	i: DndGridItem,
	cs: readonly DndGridConstraint[],
	v: T,
	fn: (c: DndGridConstraint, cur: T) => T
): T => {
	for (const c of cs) v = fn(c, v);
	if (i.constraints) for (const c of i.constraints) v = fn(c, v);
	return v;
};

export const constrainPosition = (
	i: DndGridItem,
	next: { x: number; y: number },
	cs: readonly DndGridConstraint[],
	ctx: DndGridConstraintContext
): { x: number; y: number } => {
	const p = runCs(i, cs, { x: round(next.x), y: round(next.y) }, (c, v) =>
		c.position ? c.position(i, v, ctx) : v
	);
	return {
		x: clamp(round(p.x), 0, max(0, ctx.columns - i.w)),
		y: clamp(round(p.y), 0, fin(ctx.maxRows) ? max(0, ctx.maxRows - i.h) : Infinity)
	};
};

export { constrainSize, resizeRect } from './dndGrid.resize.js';

export const dndGridAspectRatio = (r: number): DndGridConstraint => ({
	name: `aspectRatio(${r})`,
	size: (_, { w, h }, hd, { columnWidth: cw, rowHeight: rh, gap: g }) =>
		!(r > 0) || cw <= 0
			? { w, h }
			: hd === 'top' || hd === 'bottom'
				? { w: max(1, round(((h * rh + (h - 1) * g) * r + g) / (cw + g))), h }
				: { w, h: max(1, round(((w * cw + (w - 1) * g) / r + g) / (rh + g))) }
});

export const dndGridSnap = (sx: number, sy: number = sx): DndGridConstraint => {
	const x = max(1, round(sx)),
		y = max(1, round(sy));
	return {
		name: `snap(${x}, ${y})`,
		position: (_, p) => ({ x: round(p.x / x) * x, y: round(p.y / y) * y })
	};
};

export const dndGridRegion = (r: DndGridRect): DndGridConstraint => ({
	name: 'region',
	position: (i, p) => ({
		x: clamp(p.x, r.x, max(r.x, r.x + r.w - i.w)),
		y: clamp(p.y, r.y, max(r.y, r.y + r.h - i.h))
	}),
	size: (i, { w, h }, hd) => ({
		w: min(w, max(1, hd?.includes('start') ? i.x + i.w - r.x : r.x + r.w - i.x)),
		h: min(h, max(1, hd?.includes('top') ? i.y + i.h - r.y : r.y + r.h - i.y))
	})
});
