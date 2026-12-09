// Lazy-loaded interaction controller for DndGrid: pointer drag, 8-handle resize, auto-scroll,
// keyboard grab/move/resize with live announcements, and live-layout gesture rebasing.
// Never loaded during SSR, initial paint/hydration, or on `readOnly` grids (for pointer gestures).
import { tick } from 'svelte';
import { on } from 'svelte/events';
import { createPointerDrag } from '$lib/utils/pointerDrag.js';
import type { Messages } from '$lib/i18n/en.js';
import {
	bounds,
	clamp,
	compactLayout,
	constrainPosition,
	layoutBottom,
	placeItem,
	type DndGridConstraintContext,
	type DndGridEngineOptions,
	type DndGridHandle,
	type DndGridItem,
	type DndGridRect
} from './dndGrid.engine.js';
import { resizeRect } from './dndGrid.resize.js';
import type { DndGridChangeReason, DndGridProps } from './dndGrid.props.js';
import type { GroupHandle, GroupPeer, Pt } from './dndGrid.group.js';

export type Box = [number, number, number, number];
// Session kinds: 1=drag, 2=resize, 3=incoming, 4=drop
export type Gest<I extends DndGridItem = DndGridItem> = {
	k: 1 | 2;
	kb: boolean;
	i: I;
	h?: DndGridHandle;
	s: I[];
	t: DndGridRect;
	p: I[];
	b?: Box;
	o?: GroupPeer | null;
	r?: boolean;
};
export type Arr<I extends DndGridItem = DndGridItem> = {
	k: 3 | 4;
	i: I | null;
	t: DndGridRect;
	p: I[];
	s: I[];
	q: DndGridRect;
};
export type Session<I extends DndGridItem = DndGridItem> = Gest<I> | Arr<I>;

export type InteractHost<I extends DndGridItem = DndGridItem> = {
	P: () => DndGridProps<I>;
	R: () => HTMLElement | null;
	M: () => Messages;
	cols: () => number;
	rowH: () => number;
	gap: () => number;
	cur: () => I[];
	getS: () => Session<I> | null;
	setS: (s: Session<I> | null) => void;
	commit: (edited: I[], reason: DndGridChangeReason, id: string, gone?: I) => void;
	say: (s: string) => void;
	grp: () => GroupHandle | null;
	setSync: (fn: () => void) => void;
};

const { max, min, round, floor, ceil } = Math;
const fin = Number.isFinite;
const spanPx = (n: number, unit: number, g: number) =>
	fin(n) ? n * unit + max(0, n - 1) * g : Infinity;
const ITEM_A = 'data-dnd-grid-item';
const RESIZE_A = 'data-dnd-grid-resize-handle';
const BE: DndGridHandle = 'bottom-end';
const DIRS: Record<string, Pt> = {
	ArrowUp: [0, -1],
	ArrowDown: [0, 1],
	ArrowLeft: [-1, 0],
	ArrowRight: [1, 0]
};
const INTERACTIVE =
	'button,a[href],input,textarea,select,option,label,summary,[contenteditable=""],[contenteditable="true"],' +
	'button link checkbox switch slider textbox menuitem tab'
		.split(' ')
		.map((r) => `[role=${r}]`)
		.join(',') +
	',[data-dnd-grid-cancel]';

type Metrics = {
	l: number;
	r: number;
	t: number;
	rtl: boolean;
	cw: number;
	cx: number;
	cy: number;
};

const rectOf = ({ x, y, w, h }: DndGridRect): DndGridRect => ({ x, y, w, h });
const rk = ({ x, y, w, h }: DndGridRect) => `${x},${y},${w},${h}`;
const byId = <I extends DndGridItem>(l: readonly I[], id: string | null | undefined) =>
	id == null ? undefined : l.find((e) => e.id === id);
const isGest = <I extends DndGridItem>(s: Session<I> | null): s is Gest<I> => !!s && s.k < 3;
const isRtl = (el: HTMLElement) => getComputedStyle(el).direction === 'rtl';
const maxRowsOf = (p: DndGridProps<DndGridItem>) =>
	p.maxRows !== undefined && p.maxRows > 0 ? floor(p.maxRows) : Infinity;
const allow = (p: DndGridProps<DndGridItem>, i: DndGridItem, k: 'draggable' | 'resizable') =>
	!p.readOnly && !i.static && (i[k] ?? p[k] ?? true);
const labelOf = (i: DndGridItem) => i.label ?? i.id;
const lx = (x: number, m: Metrics) => (m.rtl ? m.r - x : x - m.l);

const edge = (
	p: number,
	sz: number,
	d: number,
	lo: number,
	hi: number,
	neg: boolean,
	pos: boolean
): Pt => {
	if (pos) return [p, clamp(sz + d, lo, hi)];
	if (neg) {
		const n = clamp(sz - d, lo, min(hi, p + sz));
		return [p + sz - n, n];
	}
	return [p, sz];
};

const findScroller = (el: HTMLElement): HTMLElement | null => {
	const d = el.ownerDocument;
	for (
		let n = el.parentElement;
		n && n !== d.body && n !== d.documentElement;
		n = n.parentElement
	) {
		const cs = getComputedStyle(n);
		if (
			/(auto|scroll|overlay)/.test(cs.overflowY + cs.overflowX) &&
			(n.scrollHeight > n.clientHeight || n.scrollWidth > n.clientWidth)
		) {
			return n;
		}
	}
	return null;
};

const itemElOf = (root: HTMLElement | null, target: EventTarget | null): HTMLElement | null => {
	if (!root || !(target instanceof Element)) return null;
	const el = target.closest<HTMLElement>(`[${ITEM_A}]`);
	return el && el.closest('[data-dnd-grid]') === root ? el : null;
};

export function createInteraction<I extends DndGridItem>(node: HTMLElement, h: InteractHost<I>) {
	let ptr: Pt | null = null,
		grab: Pt = [0, 0],
		press: Pt = [0, 0],
		pending: [string, HTMLElement, DndGridHandle?, boolean?] | null = null,
		cancelled = false,
		frame: number | null = null,
		scroller: HTMLElement | null = null,
		stopGest: (() => void) | null = null,
		lastKey = '',
		stopDrag: (() => void) | null = null;

	const pd = () => h.P() as unknown as DndGridProps<DndGridItem>;
	const eOpts = (): DndGridEngineOptions => {
		const p = pd(),
			collision = p.collision ?? 'push';
		return {
			columns: h.cols(),
			collision,
			compact: collision === 'overlap' ? 'none' : (p.compact ?? 'vertical'),
			maxRows: maxRowsOf(p)
		};
	};
	const metrics = (): Metrics | null => {
		const r = h.R();
		if (!r) return null;
		const o = r.getBoundingClientRect(),
			l = o.left + r.clientLeft,
			w = r.clientWidth,
			c = h.cols(),
			g = h.gap(),
			cw = max(0, (w - (c - 1) * g) / c);
		return { l, r: l + w, t: o.top + r.clientTop, rtl: isRtl(r), cw, cx: cw + g, cy: h.rowH() + g };
	};
	const ctx = (layout: readonly DndGridItem[], m?: Metrics | null): DndGridConstraintContext => {
		const p = pd();
		return {
			columns: h.cols(),
			maxRows: maxRowsOf(p),
			columnWidth: m?.cw ?? 0,
			rowHeight: h.rowH(),
			gap: h.gap(),
			layout
		};
	};
	const without = (l: readonly I[], id: string): I[] => {
		const rest = l.filter((i) => i.id !== id),
			o = eOpts();
		return o.collision === 'overlap' ? rest : compactLayout(rest, o.compact!, o.columns);
	};
	const boxOf = (r: DndGridRect, m: Metrics): Box => {
		const g = h.gap();
		return [r.x * m.cx, r.y * m.cy, r.w * m.cw + (r.w - 1) * g, r.h * h.rowH() + (r.h - 1) * g];
	};
	const emit = <T extends object>(
		fn: ((p: T) => void) | undefined,
		item: I,
		target: DndGridRect,
		layout: I[],
		kb: boolean,
		extra?: Record<string, unknown>
	) => fn?.({ item, target, layout, source: kb ? 'keyboard' : 'pointer', ...extra } as T);

	const emitEnd = (s: Gest<I>, target: DndGridRect, layout: I[], dropped: boolean) => {
		const p = h.P();
		if (s.kb ? !!s.r : s.k === 2)
			emit(p.onResizeEnd, s.i, target, layout, s.kb, { handle: s.h ?? BE, dropped });
		if (s.kb || s.k === 1) emit(p.onDragEnd, s.i, target, layout, s.kb, { dropped });
	};

	const finishGesture = (s: Gest<I>, keep: boolean) => {
		h.setS(null);
		const did = keep && s.p !== s.s && !!byId(s.p, s.i.id) && s.p.some((v, i) => v !== s.s[i]);
		if (did)
			h.commit(
				s.p,
				(s.kb ? s.t.w !== s.i.w || s.t.h !== s.i.h : s.k === 2) ? 'resize' : 'move',
				s.i.id
			);
		emitEnd(s, did ? s.t : rectOf(s.i), did ? s.p : s.s, did);
	};

	const clearGest = () => {
		stopGest?.();
		stopGest = ptr = scroller = null;
	};

	const sync = (): Session<I> | null => {
		const s = h.getS();
		if (!isGest(s)) return s;
		const live = h.cur(),
			p = pd(),
			id = s.i.id,
			found = byId(live, id),
			ok =
				!!found &&
				(s.kb
					? allow(p, found, 'draggable') || allow(p, found, 'resizable')
					: allow(p, found, s.k === 1 ? 'draggable' : 'resizable'));
		if (ok && live === s.s) return s;
		if (!ok) {
			h.setS(null);
			lastKey = '';
			if (!s.kb) {
				clearGest();
				s.o?.out();
			}
			emitEnd(s, rectOf(s.i), live, false);
			return null;
		}
		const out = s.k === 1 && s.o,
			prev = out ? null : placeItem(live, id, s.t, eOpts()),
			pl = prev ? byId(prev, id) : undefined,
			next: Gest<I> = {
				...s,
				i: found,
				s: live,
				t: pl ? rectOf(pl) : out ? s.t : rectOf(found),
				p: out ? without(live, id) : (prev ?? live)
			};
		lastKey = rk(next.t);
		h.setS(next);
		return next;
	};

	h.setSync(sync);

	// --- Pointer gestures ----------------------------------------------------------------

	const resetHome = (s: Gest<I>, b: Box) => {
		const home = rectOf(s.i);
		lastKey = rk(home);
		h.setS({ ...s, b, o: null, t: home, p: s.s });
	};

	const autoScroll = () => {
		frame = requestAnimationFrame(autoScroll);
		if (!ptr || !h.R()) return;
		const v = scroller
				? scroller.getBoundingClientRect()
				: { top: 0, left: 0, bottom: window.innerHeight, right: window.innerWidth },
			spd = (x: number) => (x < 48 ? ceil(18 * (1 - x / 48)) : 0),
			dx = spd(ptr[0] - v.left) || -spd(v.right - ptr[0]),
			dy = spd(ptr[1] - v.top) || -spd(v.bottom - ptr[1]);
		if (dx || dy) (scroller ?? window).scrollBy(-dx, -dy);
	};

	const updatePointer = () => {
		const s = sync(),
			m = metrics();
		if (!isGest(s) || !ptr || !m || s.kb) return;
		const p = h.P(),
			cs = p.constraints ?? [],
			id = s.i.id;
		let box: Box, rect: DndGridRect;

		if (s.k === 1) {
			const listMode = h.cols() === 1 && !h.grp(),
				st = listMode ? 0 : lx(ptr[0], m) - grab[0],
				tp = ptr[1] - m.t - grab[1];
			box = [st, tp, s.b![2], s.b![3]];
			const out = h.grp()?.find(ptr, s.i) ?? null;
			if (out !== (s.o ?? null)) s.o?.out();
			if (out) {
				if (out.in(s.i, ptr, grab)) h.setS({ ...s, b: box, o: out, p: without(s.s, id) });
				else resetHome(s, box);
				return;
			}
			rect = {
				...constrainPosition(s.i, { x: st / m.cx, y: tp / m.cy }, cs, ctx(s.s, m)),
				w: s.i.w,
				h: s.i.h
			};
			const key = rk(rect);
			if (key === lastKey && !s.o) return void h.setS({ ...s, b: box });
			const prev = placeItem(s.s, id, rect, eOpts());
			if (!prev) return s.o ? resetHome(s, box) : void h.setS({ ...s, b: box });
			const target = rectOf(byId(prev, id)!);
			lastKey = key;
			h.setS({ ...s, b: box, t: target, p: prev, o: null });
			emit(p.onDrag, s.i, target, prev, false);
			return;
		}

		const sb = boxOf(s.i, m),
			hd = s.h!,
			dx = lx(ptr[0], m) - press[0],
			dy = ptr[1] - m.t - press[1],
			c = ctx(s.s, m),
			eo = eOpts(),
			g = h.gap(),
			rh = h.rowH(),
			stH = hd.includes('start'),
			enH = hd.includes('end'),
			tpH = hd.includes('top'),
			btH = hd.includes('bottom'),
			dw = round(dx / m.cx),
			dh = round(dy / m.cy);

		rect = resizeRect(s.i, s.i, hd, dw, dh, cs, c);
		let prev = rk(rect) === lastKey ? s.p : placeItem(s.s, id, rect, eo);
		// If a fast drag jumped past a blocker (e.g. collision: 'block' or a static item),
		// step back toward the current target so the item settles flush against the obstacle.
		if (!prev) {
			const trySize = (tw: number, th: number) => {
				const cand = resizeRect(
					s.i,
					s.i,
					hd,
					enH ? tw - s.i.w : stH ? s.i.w - tw : 0,
					btH ? th - s.i.h : tpH ? s.i.h - th : 0,
					cs,
					c
				);
				if (rk(cand) === lastKey) return { cand, tried: s.p };
				const tried = placeItem(s.s, id, cand, eo);
				return tried ? { cand, tried } : null;
			};
			const fullW = rect.w,
				fullH = rect.h;
			let curW = fullW,
				curH = fullH;
			while (!prev && (curW !== s.t.w || curH !== s.t.h)) {
				const nw = curW === s.t.w ? curW : curW + (curW > s.t.w ? -1 : 1),
					nh = curH === s.t.h ? curH : curH + (curH > s.t.h ? -1 : 1),
					hit =
						(nw !== curW ? trySize(nw, fullH) : null) ??
						(nh !== curH ? trySize(fullW, nh) : null) ??
						(nw !== curW && nh !== curH ? trySize(nw, nh) : null);
				if (hit) {
					rect = hit.cand;
					prev = hit.tried;
					break;
				}
				curW = nw;
				curH = nh;
			}
		}

		const accepted = prev ? rectOf(byId(prev, id)!) : s.t,
			hasSizeC = cs.some((cn) => !!cn.size) || !!s.i.constraints?.some((cn) => !!cn.size);

		if (hasSizeC) {
			// When a size constraint owns the valid dimensions (discrete steps, aspect ratio, region),
			// draw the item at its accepted placeholder box so it never displays an unaccepted size.
			box = boxOf(accepted, m);
		} else {
			const [w0, w1, h0, h1] = bounds(s.i, c.columns, c.maxRows),
				mw = min(w1, stH ? s.i.x + s.i.w : c.columns - s.i.x),
				mh = min(h1, tpH ? s.i.y + s.i.h : fin(c.maxRows) ? c.maxRows - s.i.y : Infinity),
				accDw = enH ? accepted.w - s.i.w : stH ? s.i.w - accepted.w : 0,
				accDh = btH ? accepted.h - s.i.h : tpH ? s.i.h - accepted.h : 0;
			let loW = min(w0, mw),
				hiW = mw,
				loH = min(h0, mh),
				hiH = mh;

			// Also clamp the visual box against layout blockers (static / collision: 'block').
			if (stH || enH) {
				const rawW = s.i.w + (enH ? dx : -dx) / m.cx;
				if (rawW > accepted.w && accepted.w < hiW) {
					const probe = resizeRect(
						s.i,
						s.i,
						hd,
						(enH ? 1 : -1) * (accepted.w + 1 - s.i.w),
						accDh,
						cs,
						c
					);
					if (probe.w <= accepted.w || !placeItem(s.s, id, probe, eo)) hiW = accepted.w;
				} else if (rawW < accepted.w && accepted.w > loW) {
					const probe = resizeRect(
						s.i,
						s.i,
						hd,
						(enH ? 1 : -1) * (accepted.w - 1 - s.i.w),
						accDh,
						cs,
						c
					);
					if (probe.w >= accepted.w || !placeItem(s.s, id, probe, eo)) loW = accepted.w;
				}
			}
			if (tpH || btH) {
				const rawH = s.i.h + (btH ? dy : -dy) / m.cy;
				if (rawH > accepted.h && accepted.h < hiH) {
					const probe = resizeRect(
						s.i,
						s.i,
						hd,
						accDw,
						(btH ? 1 : -1) * (accepted.h + 1 - s.i.h),
						cs,
						c
					);
					if (probe.h <= accepted.h || !placeItem(s.s, id, probe, eo)) hiH = accepted.h;
				} else if (rawH < accepted.h && accepted.h > loH) {
					const probe = resizeRect(
						s.i,
						s.i,
						hd,
						accDw,
						(btH ? 1 : -1) * (accepted.h - 1 - s.i.h),
						cs,
						c
					);
					if (probe.h >= accepted.h || !placeItem(s.s, id, probe, eo)) loH = accepted.h;
				}
			}

			const [st, w] = edge(sb[0], sb[2], dx, spanPx(loW, m.cw, g), spanPx(hiW, m.cw, g), stH, enH),
				[tp, ht] = edge(sb[1], sb[3], dy, spanPx(loH, rh, g), spanPx(hiH, rh, g), tpH, btH);
			box = [st, tp, w, ht];
		}

		const key = rk(rect);
		if (key === lastKey || !prev) return void h.setS({ ...s, b: box });
		lastKey = key;
		h.setS({ ...s, b: box, t: accepted, p: prev, o: null });
		emit(p.onResize, s.i, accepted, prev, false, { handle: s.h });
	};

	const finishPointer = (dropped: boolean) => {
		clearGest();
		let s = sync();
		if (!isGest(s) || s.kb) return;
		const keep = dropped && !cancelled;
		cancelled = false;
		lastKey = '';
		if (s.k === 1 && s.o) {
			const dst = s.o;
			if (keep && dst.take()) {
				h.setS(null);
				h.commit(s.p, 'transfer-out', s.i.id, s.i);
				return emit(h.P().onDragEnd, s.i, s.t, s.p, false, { dropped: true });
			}
			dst.out();
			s = { ...s, o: null, t: rectOf(s.i), p: s.s };
		}
		finishGesture(s, keep);
	};

	const ensurePointer = () => {
		if (stopDrag) return;
		stopDrag =
			createPointerDrag<HTMLElement>({
				capture: 'on-activate',
				canStart: (e) => {
					pending = null;
					if (e.defaultPrevented || h.getS()) return false;
					const target = e.target instanceof Element ? e.target : null,
						el = itemElOf(h.R(), target);
					if (!target || !el) return false;
					const item = byId(h.cur(), el.getAttribute(ITEM_A)),
						p = pd();
					if (!item) return false;
					const touch = e.pointerType === 'touch';
					const rh = target.closest<HTMLElement>(`[${RESIZE_A}]`);
					if (rh && el.contains(rh)) {
						return (
							allow(p, item, 'resizable') &&
							!!(pending = [item.id, el, rh.getAttribute(RESIZE_A) as DndGridHandle, touch])
						);
					}
					if (!allow(p, item, 'draggable')) return false;
					const grip = target.closest('[data-dnd-grid-handle]');
					const needGrip = p.handle === true || (p.handle === 'touch' && touch);
					if (needGrip && !(grip && el.contains(grip))) return false;
					const ctrl = target.closest(INTERACTIVE);
					return (
						!(!grip && ctrl && el.contains(ctrl) && ctrl !== el) &&
						!!(pending = [item.id, el, undefined, touch])
					);
				},
				activation: () =>
					pending?.[2] ? undefined : { distancePx: 4, touchDelayMs: 350, touchTolerancePx: 8 },
				onDown: ({ x, y }) => {
					const m = metrics();
					if (!pending || !m) return;
					const b = pending[1].getBoundingClientRect();
					press = [lx(x, m), y - m.t];
					grab = [m.rtl ? b.right - x : x - b.left, y - b.top];
				},
				onStart: ({ x, y }) => {
					const pd0 = pending,
						cur = h.cur(),
						item = byId(cur, pd0?.[0]),
						m = metrics();
					if (!pd0 || !item || !m) return false;
					if (pd0[3] && !pd0[2]) navigator.vibrate?.(10);
					cancelled = false;
					ptr = [x, y];
					scroller = h.R() ? findScroller(h.R()!) : null;
					const target = rectOf(item),
						hd = pd0[2],
						p = h.P();
					h.setS({
						k: hd ? 2 : 1,
						kb: false,
						i: item,
						h: hd,
						s: cur,
						t: target,
						p: cur,
						b: boxOf(item, m)
					});
					if (hd) emit(p.onResizeStart, item, target, cur, false, { handle: hd });
					else emit(p.onDragStart, item, target, cur, false);
					lastKey = rk(target);
					const offKey = on(window, 'keydown', (ev) => {
						if (ev.key === 'Escape') {
							ev.preventDefault();
							cancelled = true;
							finishPointer(false);
						}
					});
					const offScroll = on(window, 'scroll', updatePointer, { capture: true, passive: true });
					stopGest = () => {
						offKey();
						offScroll();
						if (frame !== null) cancelAnimationFrame(frame);
						frame = null;
					};
					if (p.autoScroll ?? true) frame = requestAnimationFrame(autoScroll);
				},
				onMove: ({ x, y }) => {
					ptr = [x, y];
					updatePointer();
				},
				onEnd: () => finishPointer(true),
				onCancel: () => finishPointer(false)
			})(node) ?? null;
	};

	// --- Keyboard grab, move & resize ----------------------------------------------------

	const placeMsg = (r: DndGridRect) => h.M().dndGridPlace(r.x + 1, r.y + 1, r.w, r.h);

	const finishKb = (drop: boolean) => {
		const s = h.getS();
		if (!isGest(s)) return;
		finishGesture(s, drop);
		const m = h.M();
		h.say((drop ? m.dragDropped : m.dragCancelled)(labelOf(s.i)));
		if (drop) {
			void tick().then(() => {
				const el = h.R()?.querySelector<HTMLElement>(`[${ITEM_A}="${CSS.escape(s.i.id)}"]`);
				if (el && el.ownerDocument.activeElement !== el) el.focus({ preventScroll: true });
			});
		}
	};

	const onKey = (e: KeyboardEvent, el: HTMLElement) => {
		const id = el.getAttribute(ITEM_A)!,
			s = sync(),
			key = e.key,
			isAct = key === ' ' || key === 'Enter',
			dir = DIRS[key],
			dx = dir ? dir[0] * (isRtl(el) ? -1 : 1) : 0,
			dy = dir ? dir[1] : 0,
			p = h.P(),
			p0 = pd(),
			m = h.M();

		if (isGest(s) && s.kb) {
			if (isAct || key === 'Escape' || key === 'Tab') {
				if (key !== 'Tab') e.preventDefault();
				return finishKb(isAct);
			}
			if (!dir) return;
			e.preventDefault();
			const cs = p.constraints ?? [],
				c = ctx(s.s, metrics());
			let prev: I[] | null = null;
			if (e.shiftKey) {
				if (!allow(p0, s.i, 'resizable')) return h.say(m.dndGridCannotResize(labelOf(s.i)));
				const hd: DndGridHandle = !dx && dy ? 'bottom' : !dy && dx ? 'end' : BE,
					eo = eOpts(),
					lim = dx ? h.cols() : fin(c.maxRows) ? c.maxRows : max(h.cols(), layoutBottom(s.s) + 16);
				for (let step = 1; step <= lim; step++) {
					const rect = resizeRect({ ...s.i, ...s.t }, s.t, hd, dx * step, dy * step, cs, c);
					if (rk(rect) === rk(s.t)) continue;
					const cand = placeItem(s.s, s.i.id, rect, eo);
					if (cand && rk(byId(cand, s.i.id)!) !== rk(s.t)) {
						prev = cand;
						break;
					}
					break;
				}
			} else {
				if (!allow(p0, s.i, 'draggable')) return h.say(m.dragCannotMove(labelOf(s.i)));
				for (let step = 1, lim = h.cols() + layoutBottom(s.s) + 2; step <= lim; step++) {
					const pl = constrainPosition(
						{ ...s.i, w: s.t.w, h: s.t.h },
						{ x: s.t.x + dx * step, y: s.t.y + dy * step },
						cs,
						c
					);
					if (pl.x === s.t.x && pl.y === s.t.y) continue;
					const cand = placeItem(s.s, s.i.id, { ...pl, w: s.t.w, h: s.t.h }, eOpts());
					if (cand && rk(byId(cand, s.i.id)!) !== rk(s.t)) {
						prev = cand;
						break;
					}
				}
			}
			if (!prev) return h.say(`${m.dndGridNoRoom} ${placeMsg(s.t)}`);
			const target = rectOf(byId(prev, s.i.id)!);
			if (e.shiftKey) {
				if (!s.r) emit(p.onResizeStart, s.i, s.t, s.p, true, { handle: BE });
				h.setS({ ...s, k: 2, h: BE, t: target, p: prev, r: true });
				emit(p.onResize, s.i, target, prev, true, { handle: BE });
			} else {
				h.setS({ ...s, k: 1, t: target, p: prev });
				emit(p.onDrag, s.i, target, prev, true);
			}
			return h.say(placeMsg(target));
		}
		if (s || !isAct) return;
		e.preventDefault();
		const cur = h.cur(),
			item = byId(cur, id);
		if (!item) return;
		const name = labelOf(item);
		if (!allow(p0, item, 'draggable') && !allow(p0, item, 'resizable'))
			return h.say(m.dragCannotMove(name));
		const tr = rectOf(item);
		h.setS({ k: 1, kb: true, i: item, s: cur, t: tr, p: cur });
		emit(p.onDragStart, item, tr, cur, true);
		h.say(`${m.dragPickedUp(name)} ${placeMsg(tr)}`);
	};

	const onFocusOut = (e: FocusEvent) => {
		const s = h.getS();
		if (!isGest(s) || !s.kb) return;
		const el = itemElOf(h.R(), e.target);
		if (
			el &&
			el.getAttribute(ITEM_A) === s.i.id &&
			!(e.relatedTarget instanceof Node && el.contains(e.relatedTarget))
		) {
			finishKb(false);
		}
	};

	return {
		ensurePointer,
		onKey,
		onFocusOut,
		stop: () => {
			clearGest();
			stopDrag?.();
			stopDrag = null;
		}
	};
}
