// Resize math extracted so DndGrid's initial bundle does not load resize logic until interaction.
import {
	bounds,
	clamp,
	runCs,
	type DndGridConstraint,
	type DndGridConstraintContext,
	type DndGridHandle,
	type DndGridItem,
	type DndGridRect
} from './dndGrid.engine.js';

const { min, max, round } = Math;
const fin = Number.isFinite;

export const constrainSize = (
	i: DndGridItem,
	next: { w: number; h: number },
	h: DndGridHandle | null,
	cs: readonly DndGridConstraint[],
	ctx: DndGridConstraintContext
): { w: number; h: number } => {
	const [w0, w1, h0, h1] = bounds(i, ctx.columns, ctx.maxRows);
	const s = runCs(
		i,
		cs,
		{ w: clamp(round(next.w), w0, w1), h: clamp(round(next.h), h0, h1) },
		(c, v) => (c.size ? c.size(i, v, h, ctx) : v)
	);
	return { w: clamp(round(s.w), w0, w1), h: clamp(round(s.h), h0, h1) };
};

export const resizeRect = (
	i: DndGridItem,
	s: DndGridRect,
	h: DndGridHandle,
	dw: number,
	dh: number,
	cs: readonly DndGridConstraint[],
	ctx: DndGridConstraintContext
): DndGridRect => {
	const st = h.includes('start'),
		en = h.includes('end'),
		tp = h.includes('top'),
		bt = h.includes('bottom'),
		mw = st ? s.x + s.w : ctx.columns - s.x,
		mh = tp ? s.y + s.h : fin(ctx.maxRows) ? ctx.maxRows - s.y : Infinity;
	let w = s.w + (en ? dw : st ? -dw : 0),
		ht = s.h + (bt ? dh : tp ? -dh : 0);
	if (st || en) w = min(w, mw);
	if (tp || bt) ht = min(ht, mh);
	const c = constrainSize(i, { w, h: ht }, h, cs, ctx);
	w = clamp(c.w, 1, mw);
	ht = clamp(c.h, 1, mh);
	return { x: max(0, st ? s.x + s.w - w : s.x), y: max(0, tp ? s.y + s.h - ht : s.y), w, h: ht };
};
