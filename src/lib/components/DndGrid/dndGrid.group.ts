// Opt-in inter-grid transfer registry: loaded only when a DndGrid sets `group`.
import type { DndGridItem, DndGridRect } from './dndGrid.engine.js';
import type { DndGridProps } from './dndGrid.props.js';

export type Pt = [number, number];

export type GroupHost = {
	r: () => HTMLElement | null;
	p: () => DndGridProps<DndGridItem>;
	c: () => readonly DndGridItem[];
	cols: () => number;
	gap: (width: number) => number;
	row: (width: number) => number;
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

const groups = new Map<string, Set<GroupPeer>>();

const inRect = (p: Pt, r: DOMRect) =>
	p[0] >= r.left && p[0] <= r.right && p[1] >= r.top && p[1] <= r.bottom;
export const connectGroup = (group: string, host: GroupHost): GroupHandle => {
	const peer: GroupPeer = {
		h: host,
		in: (item, pt, g) => {
			const r = host.r();
			if (!r) return false;
			const cols = host.cols(),
				gp = host.gap(r.clientWidth),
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
						w = el.clientWidth;
					return inRect(
						pt,
						new DOMRect(
							a.x,
							a.y,
							a.width,
							a.height + Math.max(2, item.h) * (q.h.row(w) + q.h.gap(w))
						)
					);
				}) ?? null
			);
		}
	};
};
