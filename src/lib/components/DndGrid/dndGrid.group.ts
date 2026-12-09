// Opt-in inter-grid transfer registry: loaded only when a DndGrid sets `group`.
import type { DndGridItem, DndGridRect } from './dndGrid.engine.js';
import type { DndGridProps, DndGridResponsiveValue } from './dndGrid.props.js';

export type Pt = [number, number];

export type GroupHost = {
	r: () => HTMLElement | null;
	p: () => DndGridProps<DndGridItem>;
	c: () => readonly DndGridItem[];
	cols: () => number;
	get: () => {
		k: number;
		i: DndGridItem | null;
		s: readonly DndGridItem[];
		p: readonly DndGridItem[];
		q: DndGridRect;
	} | null;
	set: () => void;
	preview: (
		item: DndGridItem,
		px: number,
		py: number,
		ox: number,
		oy: number,
		w: number,
		h: number
	) => boolean;
	insert: (
		list: readonly DndGridItem[],
		item: DndGridItem,
		rect: DndGridRect
	) => DndGridItem[] | null;
	commit: (next: DndGridItem[], id: string) => void;
};

export type GroupPeer = {
	h: GroupHost;
	in: (item: DndGridItem, pt: Pt, gr: Pt) => boolean;
	out: () => void;
	take: () => boolean;
};

export type GroupHandle = {
	leave: () => void;
	find: (pt: Pt, item: DndGridItem) => GroupPeer | null;
};

const GAP = { compact: 8, normal: 12, comfortable: 16 } as const;
const groups = new Map<string, Set<GroupPeer>>();

const inRect = (p: Pt, r: DOMRect) =>
	p[0] >= r.left && p[0] <= r.right && p[1] >= r.top && p[1] <= r.bottom;
const respVal = (
	v: DndGridResponsiveValue | undefined,
	w: number,
	fallback: number,
	minVal: number
): number => {
	if (v === undefined) return fallback;
	if (typeof v === 'number') return Math.max(minVal, Math.floor(v));
	const entries = Object.entries(v)
		.map(([k, n]) => [+k, Math.max(minVal, Math.floor(n))] as const)
		.sort((a, b) => a[0] - b[0]);
	if (!entries.length) return fallback;
	if (w <= 0) return Math.max(...entries.map((e) => e[1]));
	let m = entries[0][1];
	for (const [k, n] of entries) if (k <= w) m = n;
	return m;
};
const gapOf = (p: DndGridProps<DndGridItem>, w: number) =>
	respVal(p.gap, w, GAP[p.density ?? 'normal'], 0);
const rowOf = (p: DndGridProps<DndGridItem>, w: number) => respVal(p.rowHeight, w, 64, 1);

export const connectGroup = (group: string, host: GroupHost): GroupHandle => {
	const peer: GroupPeer = {
		h: host,
		in: (item, pt, g) => {
			const r = host.r();
			if (!r) return false;
			const cols = host.cols(),
				gp = gapOf(host.p(), r.clientWidth),
				cx = Math.max(0, (r.clientWidth - (cols - 1) * gp) / cols) + gp,
				w = Math.min(item.w, cols);
			return host.preview(
				{ ...item, w, at: undefined },
				pt[0],
				pt[1],
				Math.min(g[0], w * cx),
				g[1],
				w,
				item.h
			);
		},
		out: () => {
			if (host.get()?.k === 3) host.set();
		},
		take: () => {
			const s = host.get();
			if (s?.k !== 3 || !s.i) return false;
			host.set();
			if (!host.r() || host.p().readOnly) return false;
			const live = host.c();
			if (live.some((e) => e.id === s.i!.id)) return false;
			const next = live === s.s ? (s.p as DndGridItem[]) : host.insert(live, s.i, s.q);
			return !!next && (host.commit(next, s.i.id), true);
		}
	};

	let set = groups.get(group);
	if (!set) groups.set(group, (set = new Set()));
	set.add(peer);

	return {
		leave: () => {
			set.delete(peer);
			if (!set.size) groups.delete(group);
			peer.out();
		},
		find: (pt, item) => {
			const r = host.r();
			if (!r) return null;
			const list = [...(groups.get(group) ?? [])].filter((q) => {
				const qh = q.h,
					s = qh.get(),
					qp = qh.p();
				return (
					q !== peer &&
					qh.r() &&
					!qp.readOnly &&
					(!s || s.k === 3) &&
					(!qp.accepts || qp.accepts({ item })) &&
					!qh.c().some((e) => e.id === item.id)
				);
			});
			const hit = list.find((q) => inRect(pt, q.h.r()!.getBoundingClientRect()));
			if (hit) return hit;
			if (inRect(pt, r.getBoundingClientRect())) return null;
			return (
				list.find((q) => {
					const el = q.h.r()!,
						a = el.getBoundingClientRect(),
						qp = q.h.p();
					return inRect(
						pt,
						new DOMRect(
							a.x,
							a.y,
							a.width,
							a.height +
								Math.max(2, item.h) * (rowOf(qp, el.clientWidth) + gapOf(qp, el.clientWidth))
						)
					);
				}) ?? null
			);
		}
	};
};
