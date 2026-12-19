import { tick } from 'svelte';
import type { Density } from '$lib/types/theme.js';
import { useDndList, type DndKeyboardDrag } from '$lib/utils/useDndList.svelte.js';
import { useLiveAnnouncer } from '$lib/utils/useLiveAnnouncer.svelte.js';
import { createBindableValue } from '$lib/utils/state.svelte.js';
import { createOpenChangeDetails } from '$lib/utils/openChange.js';
import { createTypeahead } from '$lib/utils/typeahead.js';
import type { useKanbanTheme } from './kanban.theme.js';
import type {
	KanbanCard,
	KanbanCardPlace,
	KanbanColumnData,
	KanbanLane,
	KanbanLaneApi,
	KanbanProps,
	KanbanSelectionMode
} from './kanban.props.js';

type Arg = string | number;
type Col<C extends KanbanCard> = KanbanColumnData<C>;

export const KANBAN_I18N = {
	dragInstructions:
		'Press Space or Enter to pick up. Use the arrow keys to move, Space or Enter to drop, and Escape to cancel.',
	dragPickedUp: (i: Arg) => `Picked up ${i}.`,
	dragDropped: (i: Arg) => `Dropped ${i}.`,
	dragCancelled: (i: Arg) => `Move cancelled. ${i} is back in place.`,
	dragCannotMove: (i: Arg) => `${i} cannot be moved.`,
	kanbanBoard: 'Kanban board',
	previous: 'Previous',
	next: 'Next',
	kanbanPickedUpCards: (n: Arg) => `Picked up ${n} cards.`,
	kanbanDroppedCards: (n: Arg) => `Dropped ${n} cards.`,
	kanbanPlace: (c: Arg, p: Arg, n: Arg) => `${c}, position ${p} of ${n}.`,
	kanbanPlaceInLane: (c: Arg, l: Arg, p: Arg, n: Arg) => `${c}, ${l}, position ${p} of ${n}.`,
	kanbanColumnFull: (c: Arg) => `${c} is full.`,
	kanbanTargetRefused: (c: Arg) => `${c} does not take this card.`,
	kanbanCellLabel: (c: Arg, l: Arg) => `${c}, ${l}`,
	kanbanSelectedCount: (n: Arg) =>
		Number(n) === 0
			? 'No cards selected.'
			: Number(n) === 1
				? '1 card selected.'
				: `${n} cards selected.`
};

type BoardOptions<C extends KanbanCard, L extends KanbanLane> = {
	uid: string;
	cols: () => Col<C>[];
	setCols: (v: Col<C>[]) => void;
	sel: () => string[] | undefined;
	setSel: (v: string[]) => void;
	cfg: () => Partial<KanbanProps<C, L>> & {
		root: HTMLElement | null;
		sortable: boolean;
		disabled: boolean;
		keyboard: boolean;
		selectionMode: KanbanSelectionMode;
		messages: typeof KANBAN_I18N;
		classes: ReturnType<typeof useKanbanTheme>;
		indicator: boolean;
		density: Density;
		cardHandle: boolean;
		flip: { duration: number; easing: (t: number) => number };
	};
};

export type Target = readonly [columnId: string, laneId: string | null];
type CardLoc<C extends KanbanCard> = {
	card: C;
	col: Col<C>;
	ci: number;
	i: number;
	lid: string | null;
	li: number;
};
const NAV = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End']);
const INTERACTIVE = 'button, a[href], input, select, textarea, label, [contenteditable="true"]';
const rec = <T>() => Object.create(null) as Record<string, T>;
const keyOf = ([c, l]: Target) => (l === null ? c : `${c}\u0000${l}`);
const spliceOver = <T extends { id: string }>(
	items: T[],
	over: { index: number; source: { itemId: string; item: unknown } } | null,
	dropId?: string | null
) => {
	const rm = dropId ?? over?.source.itemId;
	const list = rm ? items.filter((x) => x.id !== rm) : [...items];
	if (over) list.splice(over.index, 0, over.source.item as T);
	return list;
};

export function createKanbanBoard<C extends KanbanCard, L extends KanbanLane>(
	opts: BoardOptions<C, L>
) {
	const { cfg, cols, setCols, uid } = opts;
	const lanesOn = $derived((cfg().lanes?.length ?? 0) > 0);
	const selectable = $derived(cfg().selectionMode !== 'none');
	const focusable = $derived(cfg().keyboard || selectable);

	const colDnd = useDndList<Col<C>>({
		id: `${uid}-columns`,
		items: cols,
		axis: 'horizontal',
		handle: true,
		indicator: () => cfg().indicator,
		disabled: () => cfg().disabled || !cfg().sortable,
		onReorder: (next, d) => {
			setCols(next);
			cfg().onColumnMove?.({ column: d.item, from: d.from, to: d.to });
		}
	});
	// The DnD preview carries the object captured on pickup. It must not
	// reinsert a column that the parent filtered out during the drag.
	$effect.pre(() => {
		const id = colDnd.dragging;
		if (id !== null && !cols().some((column) => column.id === id)) colDnd.cancel();
	});
	const rendered = $derived(
		cfg().indicator || !colDnd.over ? cols() : spliceOver(cols(), colDnd.over)
	);
	const dragCol = $derived(
		cfg().indicator ? colDnd.dragging : (colDnd.over?.source.itemId ?? colDnd.dragging ?? null)
	);

	const laneOf = (card: C, map = idx.lanes, first = idx.firstLane) =>
		!lanesOn ? null : card.laneId !== undefined && card.laneId in map ? card.laneId : first;

	const idx = $derived.by(() => {
		const lanes = rec<L>();
		const colMap = rec<Col<C>>();
		const cards = rec<CardLoc<C>>();
		const cells = rec<C[]>();
		const laneCounts = rec<number>();
		const rawLanes = cfg().lanes;
		if (lanesOn) for (const l of rawLanes!) lanes[l.id] = l;
		const firstLane = lanesOn ? rawLanes![0].id : null;

		cols().forEach((col, ci) => {
			colMap[col.id] = col;
			col.cards.forEach((card, i) => {
				const lid = laneOf(card, lanes, firstLane);
				let li = i;
				if (lanesOn) {
					const list = (cells[keyOf([col.id, lid])] ??= []);
					li = list.length;
					list.push(card);
					laneCounts[lid!] = (laneCounts[lid!] ?? 0) + 1;
				}
				cards[card.id] = { card, col, ci, i, lid, li };
			});
		});

		return { lanes, firstLane, cols: colMap, cards, cells, laneCounts };
	});

	const sel = createBindableValue(opts.sel, opts.setSel, () => cfg().defaultSelection ?? []);
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	const selected = $derived(new Set(sel.value));
	let anchorId: string | null = null;
	let carried = $state.raw<string[]>([]);
	const laneOpen = $state<Record<string, boolean>>({});
	let activeId = $state<string | null>(null);
	let session: DndKeyboardDrag | null = null;
	let aim: { t: Target; index: number } | null = null;
	const cells = rec<ReturnType<typeof useDndList<C>>>();
	const announcer = useLiveAnnouncer(uid, 'kanban-live');
	const say = (msg: string) => announcer.announce(msg);
	const instructionsId = `${uid}-kanban-instructions`;
	const prefix = `${uid}:`;
	let taCell: Target | null = null;

	const get = (id: string) => idx.cards[id];
	const laneById = (id: string | null) => (id === null ? undefined : idx.lanes[id]);
	const cellCards = (t: Target): C[] =>
		(t[1] === null || !lanesOn ? idx.cols[t[0]]?.cards : idx.cells[keyOf(t)]) ?? [];
	const titleOf = (id: string) => String(get(id)?.card.title ?? id);
	const colTitle = (id: string) => idx.cols[id]?.title ?? id;
	const cellLabel = ([c, l]: Target) => {
		const lane = laneById(l);
		return lane ? cfg().messages.kanbanCellLabel(colTitle(c), lane.title) : colTitle(c);
	};

	const inOrder = (ids: readonly string[], keep?: (l: CardLoc<C>) => boolean) => {
		const out: CardLoc<C>[] = [];
		for (const id of ids) {
			const loc = get(id);
			if (loc && (!keep || keep(loc))) out.push(loc);
		}
		return out.sort((a, b) => a.ci - b.ci || a.i - b.i);
	};

	const movingLocs = (id: string, fresh = false) => {
		if (!fresh && carried[0] === id) return inOrder(carried);
		const { selectionMode, disabled, canDrag } = cfg();
		if (selectionMode !== 'multiple' || !selected.has(id) || selected.size < 2)
			return inOrder([id]);
		return inOrder(
			sel.value,
			(l) => l.card.id === id || (!disabled && (canDrag?.({ card: l.card, column: l.col }) ?? true))
		);
	};

	const movingIds = (id: string, fresh = false) => movingLocs(id, fresh).map((l) => l.card.id);

	const check = (ids: readonly string[], [colId, laneId]: Target) => {
		const to = idx.cols[colId];
		if (!to) return 'missing';
		const locs: CardLoc<C>[] = [];
		let incoming = 0;
		for (const id of ids) {
			const loc = get(id);
			if (!loc) return 'missing';
			if (loc.col.id !== colId) incoming++;
			locs.push(loc);
		}
		if (to.limit != null && incoming && to.cards.length + incoming > to.limit) return 'full';
		const accepts = cfg().accepts;
		if (!accepts) return 'ok';
		const toLane = laneById(laneId);
		for (const l of locs) {
			if (l.col.id === colId && (!lanesOn || l.lid === laneId)) continue;
			const base = { card: l.card, from: l.col, to };
			if (!accepts(lanesOn ? { ...base, fromLane: laneById(l.lid), toLane } : base))
				return 'refused';
		}
		return 'ok';
	};

	const place = (
		columnId: string,
		index: number,
		laneId: string | null,
		laneIndex: number
	): KanbanCardPlace =>
		lanesOn ? { columnId, index, laneId: laneId ?? undefined, laneIndex } : { columnId, index };

	const move = (id: string, [colId, rawLane]: Target, toIndex: number, single = false) => {
		const origins = single ? inOrder([id]) : movingLocs(id);
		if (!origins.some((o) => o.card.id === id) || !(colId in idx.cols)) return null;
		const lid = lanesOn ? rawLane : null;
		const moving = rec<true>();
		for (const o of origins) moving[o.card.id] = true;

		let before: string | null = null;
		let after: string | null = null;
		let pos = 0;
		for (const c of cellCards([colId, lid])) {
			if (c.id === id) continue;
			if (!(c.id in moving)) {
				if (pos >= toIndex && before === null) before = c.id;
				after = c.id;
			}
			pos++;
		}

		const moved = origins.map((o) =>
			lid !== null && o.lid !== lid ? ({ ...o.card, laneId: lid } as C) : o.card
		);
		let dest: C[] = [];
		let at = 0;
		const next = cols().map((col) => {
			if (col.id !== colId && !col.cards.some((c) => c.id in moving)) return col;
			const rest = col.cards.filter((c) => !(c.id in moving));
			if (col.id !== colId) return { ...col, cards: rest };
			at =
				before !== null
					? rest.findIndex((c) => c.id === before)
					: after !== null
						? rest.findIndex((c) => c.id === after) + 1
						: rest.length;
			rest.splice(at, 0, ...moved);
			return { ...col, cards: (dest = rest) };
		});

		let base = 0;
		if (lid !== null) for (let i = 0; i < at; i++) if (laneOf(dest[i]) === lid) base++;
		const cards = origins.map((o, i) => ({
			card: moved[i],
			from: place(o.col.id, o.i, o.lid, o.li),
			to: place(colId, at + i, lid, lid !== null ? base + i : 0)
		}));
		if (
			cards.every(
				({ from: f, to: t }) =>
					f.columnId === t.columnId && f.index === t.index && f.laneId === t.laneId
			)
		)
			return null;

		setCols(next);
		const payload = { ...cards.find((e) => e.card.id === id)!, columns: next, cards };
		cfg().onCardMove?.(payload);
		return payload;
	};

	const setSel = (next: string[]) => {
		const cur = sel.value;
		if (next.length === cur.length && next.every((id, i) => id === cur[i])) return;
		sel.value = next;
		cfg().onSelectionChange?.(next);
	};

	const addSel = (ids: string[]) =>
		setSel([...sel.value, ...ids.filter((id) => !selected.has(id))]);

	const toggle = (id: string) => {
		anchorId = id;
		const has = selected.has(id);
		const single = cfg().selectionMode === 'single';
		setSel(
			has ? (single ? [] : sel.value.filter((x) => x !== id)) : single ? [id] : [...sel.value, id]
		);
	};

	const extend = (id: string) => {
		if (cfg().selectionMode === 'single') return ((anchorId = id), setSel([id]));
		const to = get(id);
		const from = anchorId ? get(anchorId) : undefined;
		if (to && from && from.col.id === to.col.id && from.lid === to.lid) {
			addSel(
				cellCards([to.col.id, to.lid])
					.slice(Math.min(from.li, to.li), Math.max(from.li, to.li) + 1)
					.map((c) => c.id)
			);
		} else {
			anchorId = id;
			addSel([id]);
		}
	};

	const isLaneOpen = (l: L) => l.open ?? laneOpen[l.id] ?? l.defaultOpen ?? true;
	const openLanes = (): (string | null)[] =>
		lanesOn
			? cfg()
					.lanes!.filter(isLaneOpen)
					.map((l) => l.id)
			: [null];

	const laneApi = (lane: L, index: number): KanbanLaneApi => {
		const isOpen = () => isLaneOpen(lane);
		const controls = `${uid}-lane-${index}`;
		const setOpen = (open: boolean, event?: Event) => {
			if (open === isOpen()) return;
			const details = createOpenChangeDetails({
				reason: event ? 'trigger-press' : 'imperative-action',
				event
			});
			cfg().onLaneOpenChange?.({ lane, index, open, details });
			if (details.isCanceled) return;
			if (!open && aim?.t[1] === lane.id) finishMove(false);
			if (lane.open === undefined) laneOpen[lane.id] = open;
		};
		return {
			get open() {
				return isOpen();
			},
			get triggerAttributes() {
				return { 'aria-expanded': isOpen() ? 'true' : 'false', 'aria-controls': controls } as const;
			},
			toggle: (e?: Event) => setOpen(!isOpen(), e),
			setOpen
		};
	};

	const tabStopId = $derived.by(() => {
		if (!focusable) return null;
		let first: string | null = null;
		for (const l of openLanes()) {
			for (const col of rendered) {
				for (const c of cellCards([col.id, l])) {
					if (c.id === activeId) return c.id;
					first ??= c.id;
				}
			}
		}
		return first;
	});

	const own = (el: HTMLElement | null) => (el?.closest('[data-kanban]') === cfg().root ? el : null);

	const cardEl = (id: string) => {
		const root = cfg().root;
		if (!root) return null;
		for (const el of root.querySelectorAll<HTMLElement>(`[data-kanban-card="${CSS.escape(id)}"]`)) {
			if (own(el)) return el;
		}
		return null;
	};

	const focusCard = async (id: string) => {
		activeId = id;
		await tick();
		cardEl(id)?.focus();
	};

	const typeahead = createTypeahead<C>({
		getItems: () => (taCell ? cellCards(taCell) : []),
		getText: (c) => cardEl(c.id)?.textContent ?? c.title ?? c.id,
		getCurrentIndex: () =>
			taCell && activeId ? cellCards(taCell).findIndex((c) => c.id === activeId) : -1,
		onMatch: (_i, c) => focusCard(c.id)
	});

	const rtl = () => !!cfg().root && getComputedStyle(cfg().root!).direction === 'rtl';

	const scan = ([c, l]: Target, axis: 0 | 1, step: number): Target[] => {
		const ids = axis ? openLanes() : rendered.map((x) => x.id);
		const out: Target[] = [];
		for (let i = ids.indexOf(axis ? l : c) + step; i >= 0 && i < ids.length; i += step)
			out.push(axis ? [c, ids[i]] : [ids[i]!, l]);
		return out;
	};

	const neighbour = (loc: CardLoc<C>, k: string) => {
		const t: Target = [loc.col.id, loc.lid];
		const cell = cellCards(t);
		if (k === 'Home' || k === 'End') return (k === 'Home' ? cell[0] : cell.at(-1))?.id ?? null;
		const vert = k === 'ArrowUp' || k === 'ArrowDown';
		const step = vert ? (k === 'ArrowDown' ? 1 : -1) : (k === 'ArrowRight') !== rtl() ? 1 : -1;
		if (vert && cell[loc.li + step]) return cell[loc.li + step].id;
		for (const target of scan(t, vert ? 1 : 0, step)) {
			const cards = cellCards(target);
			if (cards.length) {
				return (
					vert ? (step > 0 ? cards[0] : cards.at(-1)!) : cards[Math.min(loc.li, cards.length - 1)]
				).id;
			}
		}
		return null;
	};

	const cardOf = (target: EventTarget | null) =>
		target instanceof Element ? own(target.closest('[data-kanban-card]')) : null;
	const ownCardId = (target: EventTarget | null) => {
		const c = cardOf(target);
		return c && c === target ? (c.dataset.kanbanCard ?? null) : null;
	};

	const aimSize = (t: Target, id: string) => cellCards(t).filter((c) => c.id !== id).length;

	const announce = (t: Target, i: number, id: string, pre = '') => {
		const m = cfg().messages;
		const total = aimSize(t, id) + 1;
		const lane = laneById(t[1]);
		const p = lane
			? m.kanbanPlaceInLane(colTitle(t[0]), lane.title, i + 1, total)
			: m.kanbanPlace(colTitle(t[0]), i + 1, total);
		say(pre ? `${pre} ${p}` : p);
	};

	const finishMove = (drop: boolean) => {
		const s = session;
		if (!s) return;
		const id = s.source.itemId;
		const n = carried.length;
		session = aim = null;
		const landed = drop ? s.drop() : (s.cancel(), false);
		if (carried.length) carried = [];
		const t = cfg().messages;
		const loc = landed ? get(id) : undefined;
		if (loc) {
			announce(
				[loc.col.id, loc.lid],
				loc.li,
				id,
				n > 1 ? t.kanbanDroppedCards(n) : t.dragDropped(titleOf(id))
			);
		} else if (!landed) say(t.dragCancelled(titleOf(id)));
		void focusCard(id);
	};

	const aimAt = (t: Target, index: number) => {
		const cell = cells[keyOf(t)];
		const id = session!.source.itemId;
		if (!cell || !session!.moveTo(cell, index)) return false;
		const clamped = Math.max(0, Math.min(index, aimSize(t, id)));
		aim = { t, index: clamped };
		announce(t, clamped, id);
		void focusCard(id);
		return true;
	};

	const aimFirst = (targets: Target[], pick: (size: number) => number) => {
		const id = session!.source.itemId;
		let refused: Target | null = null;
		for (const t of targets) {
			if (!cells[keyOf(t)]) continue;
			if (aimAt(t, pick(aimSize(t, id)))) return;
			refused ??= t;
		}
		if (refused) {
			const t = cfg().messages;
			say(
				check(carried, refused) === 'full'
					? t.kanbanColumnFull(colTitle(refused[0]))
					: t.kanbanTargetRefused(cellLabel(refused))
			);
		} else if (aim) announce(aim.t, aim.index, id);
	};

	const sessionKey = (e: KeyboardEvent) => {
		if (!aim || !session) return;
		const k = e.key;
		if (k === 'Tab') return finishMove(false);
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		const { t, index } = aim;
		const size = aimSize(t, session.source.itemId);
		const clamp = (n: number) => Math.min(index, n);
		if (k === 'Escape' || k === 'Enter' || k === ' ') finishMove(k !== 'Escape');
		else if (k === 'Home' || k === 'End') aimAt(t, k === 'Home' ? 0 : size);
		else if (k === 'ArrowUp' || k === 'ArrowDown') {
			const step = k === 'ArrowDown' ? 1 : -1;
			if (step > 0 ? index < size : index > 0) aimAt(t, index + step);
			else aimFirst(scan(t, 1, step), (n) => (step > 0 ? 0 : n));
		} else if (k === 'PageUp' || k === 'PageDown')
			aimFirst(scan(t, 1, k === 'PageDown' ? 1 : -1), clamp);
		else if (k === 'ArrowLeft' || k === 'ArrowRight')
			aimFirst(scan(t, 0, (k === 'ArrowRight') !== rtl() ? 1 : -1), clamp);
		else return;
		e.preventDefault();
	};

	const useCell = (target: Target, getCol: () => Col<C>) => {
		const dnd = useDndList<C>({
			id: `${prefix}${target[0]}${target[1] !== null ? `:${target[1]}` : ''}`,
			items: () => cellCards(target),
			indicator: () => cfg().indicator,
			accepts: (s) => s.listId.startsWith(prefix),
			canDrop: (s) => check(movingIds(s.itemId), target) === 'ok',
			disabled: () => cfg().disabled,
			handle: () => cfg().cardHandle,
			canDrag: (item) => cfg().canDrag?.({ card: item, column: getCol() }) ?? true,
			onDragStart: ({ item, index }) => {
				carried = [item.id, ...movingIds(item.id, true).filter((x) => x !== item.id)];
				cfg().onCardDragStart?.({ card: item, column: getCol(), index });
			},
			onDragEnd: ({ item, dropped }) => {
				if (carried.length) carried = [];
				cfg().onCardDragEnd?.({ card: item, dropped });
			},
			onReorder: (_n, d) => move(d.item.id, target, d.to),
			onReceive: ({ item, index }) => move((item as C).id, target, index),
			onRemove: ({ item, to }) => {
				if (!to.listId.startsWith(prefix))
					setCols(
						cols().map((c) =>
							c.id === target[0] ? { ...c, cards: c.cards.filter((x) => x.id !== item.id) } : c
						)
					);
			}
		});
		$effect(() => {
			const key = keyOf(target);
			cells[key] = dnd;
			return () => {
				if (cells[key] === dnd) delete cells[key];
			};
		});
		const cards = $derived.by(() => {
			const list = cellCards(target);
			return cfg().indicator || (!dnd.dragging && !dnd.over)
				? list
				: spliceOver(list, dnd.over, dnd.dragging);
		});
		const draggingId = $derived(cfg().indicator ? dnd.dragging : (dnd.over?.source.itemId ?? null));
		return {
			dnd: { list: dnd.list, item: dnd.item },
			cards: () => cards,
			draggingId: () => draggingId
		};
	};

	const cellEvents = {
		onfocusin: (e: FocusEvent) => {
			const id = ownCardId(e.target);
			if (id) activeId = id;
		},
		onfocusout: (e: FocusEvent) => {
			if (!session) return;
			const next = e.relatedTarget;
			setTimeout(() => {
				const root = cfg().root;
				if (
					session &&
					!root?.contains(next instanceof Node ? next : (root.ownerDocument.activeElement ?? null))
				)
					finishMove(false);
			}, 0);
		},
		onclick: (e: MouseEvent) => {
			if (!selectable || e.defaultPrevented) return;
			const card = cardOf(e.target);
			if (!card) {
				if (!e.shiftKey && !e.metaKey && !e.ctrlKey && sel.value.length) setSel([]);
				return;
			}
			const ctrl = (e.target as Element).closest(INTERACTIVE);
			if (ctrl && ctrl !== card && card.contains(ctrl)) return;
			const id = card.dataset.kanbanCard!;
			if (e.metaKey || e.ctrlKey) toggle(id);
			else if (e.shiftKey) extend(id);
			else anchorId = id;
		},
		onkeydown: (e: KeyboardEvent) => {
			if (e.defaultPrevented || !focusable) return;
			const id = ownCardId(e.target);
			if (!id) return;
			if (session && !session.active) session = aim = null;
			if (session) return sessionKey(e);
			const loc = get(id);
			if (!loc) return;
			const { key: k, shiftKey: shift, altKey: alt } = e;
			const mod = e.metaKey || e.ctrlKey;
			const plain = !mod && !shift && !alt;
			const cell: Target = [loc.col.id, loc.lid];
			const c = cfg();
			const t = c.messages;

			if (selectable && !alt) {
				if (k === ' ' && mod !== shift) return (e.preventDefault(), mod ? toggle(id) : extend(id));
				if (mod && !shift && k.toLowerCase() === 'a') {
					e.preventDefault();
					if (c.selectionMode === 'multiple') {
						addSel(cellCards(cell).map((x) => x.id));
						say(t.kanbanSelectedCount(sel.value.length));
					}
					return;
				}
				const dir = k === 'ArrowDown' ? 1 : k === 'ArrowUp' ? -1 : 0;
				if (shift && !mod && dir) {
					e.preventDefault();
					const next = cellCards(cell)[loc.li + dir];
					if (!next) return;
					if (!anchorId || !selected.has(anchorId)) anchorId = id;
					extend(next.id);
					return void focusCard(next.id);
				}
				if (plain && k === 'Escape' && sel.value.length)
					return (e.preventDefault(), setSel([]), say(t.kanbanSelectedCount(0)));
			}
			if (!plain) return;

			taCell = cell;
			if ((k === ' ' && !typeahead.isTyping) || k === 'Enter') {
				if (!c.keyboard) return;
				e.preventDefault();
				const s = cells[keyOf(cell)]?.pickUp(id) ?? null;
				if (!s) return say(t.dragCannotMove(titleOf(id)));
				session = s;
				aim = { t: cell, index: loc.li };
				const n = carried.length;
				announce(cell, loc.li, id, n > 1 ? t.kanbanPickedUpCards(n) : t.dragPickedUp(titleOf(id)));
			} else if (NAV.has(k)) {
				e.preventDefault();
				const next = neighbour(loc, k);
				if (next) void focusCard(next);
			} else if (typeahead.handleKey(e)) e.preventDefault();
		}
	};

	return {
		announcer,
		instructionsId,
		cellEvents,
		colDnd: { list: colDnd.list, item: colDnd.item },
		useCell,
		cfg,
		cols,
		rendered: () => rendered,
		dragCol: () => dragCol,
		lanesOn: () => lanesOn,
		focusable: () => focusable,
		tabStopId: () => tabStopId,
		laneOf,
		locate: get,
		column: (id: string) => idx.cols[id],
		cellCards,
		cellLabel,
		laneCount: (id: string) => idx.laneCounts[id] ?? 0,
		isCarried: (id: string) => carried.indexOf(id) > 0,
		check,
		move,
		isSelected: (id: string) => selectable && selected.has(id),
		isLaneOpen,
		laneApi
	};
}

export type KanbanBoard<
	C extends KanbanCard = KanbanCard,
	L extends KanbanLane = KanbanLane
> = ReturnType<typeof createKanbanBoard<C, L>>;
