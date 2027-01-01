<script lang="ts" module>
	import type { DndGridItem, DndGridRect } from './dndGrid.engine.js';
	import type { DndGridProps, DndGridResponsiveValue } from './dndGrid.props.js';
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';
	import { DND_GRID_I18N } from './dndGrid.interact.js';

	const I18N = {
		...DND_GRID_I18N,
		dndGridInstructions: en.dndGridInstructions,
		dndGridLabel: en.dndGridLabel
	};

	type BpEntries = readonly (readonly [number, number])[];

	const { max, min, round, floor, abs } = Math;
	const fin = Number.isFinite;
	const DROP_ID = '\0dnd-grid-drop';
	const ITEM_A = 'data-dnd-grid-item';
	const GAP = { compact: 8, normal: 12, comfortable: 16 } as const;
	const HYST = 8;
	const DIRS: Record<string, [number, number]> = {
		ArrowUp: [0, -1],
		ArrowDown: [0, 1],
		ArrowLeft: [-1, 0],
		ArrowRight: [1, 0]
	};
	const EVTS = [
		'keydown',
		'focusin',
		'focusout',
		'dragenter',
		'dragover',
		'dragleave',
		'dragstart'
	] as const;
	const OWN = new Set<string | symbol>([
		...'onpointerdown defaultValue onValueChange onItemChange columns rowHeight gap density maxRows compact collision constraints derive resizeHandles draggable resizable readOnly handle variant color guides guideVariant animated autoScroll label group accepts acceptDrop onDrop onDragStart onDrag onDragEnd onResizeStart onResize onResizeEnd onColumnsChange item placeholder resizeHandle empty tool class theme style'.split(
			' '
		),
		...EVTS.map((e) => 'on' + e)
	]);

	const parseResp = (
		v: DndGridResponsiveValue | undefined,
		fallback: number,
		minVal: number
	): number | BpEntries =>
		v === undefined
			? fallback
			: typeof v === 'number'
				? max(minVal, floor(v))
				: Object.entries(v)
						.map(([k, n]) => [+k, max(minVal, floor(n))] as const)
						.sort((a, b) => a[0] - b[0]);

	const valAtBp = (parsed: number | BpEntries, bp: number, fallback: number): number => {
		if (typeof parsed === 'number') return parsed;
		if (!parsed.length) return fallback;
		let m = parsed[0][1];
		for (const [k, n] of parsed) if (k <= bp) m = n;
		return m;
	};

	const valAtWidth = (parsed: number | BpEntries, w: number, fallback: number): number => {
		if (typeof parsed === 'number') return parsed;
		if (!parsed.length) return fallback;
		if (w <= 0) return max(...parsed.map((x) => x[1]));
		return valAtBp(parsed, w, fallback);
	};

	const rectOf = ({ x, y, w, h }: DndGridRect): DndGridRect => ({ x, y, w, h });
	const rk = ({ x, y, w, h }: DndGridRect) => `${x},${y},${w},${h}`;
	const byId = <I extends DndGridItem>(l: readonly I[], id: string | null | undefined) =>
		id == null ? undefined : l.find((e) => e.id === id);
	const posCss = (s: string, t: number, w: string, h: number) =>
		`inset-inline-start: ${s}; top: ${t}px; width: ${w}; height: ${h}px`;
	const allow = (p: DndGridProps<DndGridItem>, i: DndGridItem, k: 'draggable' | 'resizable') =>
		!p.readOnly && !i.static && (i[k] ?? p[k] ?? true);
	const itemElOf = (root: HTMLElement | null, target: EventTarget | null): HTMLElement | null => {
		if (!root || !(target instanceof Element)) return null;
		const el = target.closest<HTMLElement>(`[${ITEM_A}]`);
		return el && el.closest('[data-dnd-grid]') === root ? el : null;
	};
	const elOf = (root: HTMLElement | null, id: string) =>
		root?.querySelector<HTMLElement>(`[${ITEM_A}="${CSS.escape(id)}"]`) ?? null;
</script>

<script lang="ts" generics="I extends DndGridItem">
	import { getContext, tick, untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { on } from 'svelte/events';
	import { nonceAttribute } from '$lib/utils/cspNonce.js';
	import { prefersReducedMotion } from '$lib/utils/motion.svelte.js';
	import { useLiveAnnouncer } from '$lib/utils/useLiveAnnouncer.svelte.js';
	import { useWebMCPExposure } from '$lib/utils/webmcp/webmcp.exposure.svelte.js';
	import {
		useDefaultColor,
		useDefaultDensity,
		type ThemeState
	} from '../Theme/theme.state.svelte.js';
	import Slot from '../Slot/Slot.svelte';
	import { useDndGridTheme } from './dndGrid.theme.js';
	import {
		compactLayout,
		constrainPosition,
		findFreeSpace,
		isOwnedAt,
		layoutAt,
		layoutBottom,
		normalizeItem,
		placeItem,
		resetLayoutAt,
		sortByRow,
		writeLayoutAt
	} from './dndGrid.engine.js';
	import type { InteractHost, Session } from './dndGrid.interact.js';
	import type { DndGridChangeReason, DndGridNewItem } from './dndGrid.props.js';
	import type { DndGridToolSource } from './dndGrid.webmcp.js';
	import type { GroupHandle } from './dndGrid.group.js';

	let {
		value = $bindable(),

		api = $bindable(),
		ref = $bindable(null),
		...props
	}: DndGridProps<I> = $props();

	const uid = $props.id();
	const themeCtx = getContext<ThemeState | undefined>('entasisTheme');
	const nonce = $derived(nonceAttribute(themeCtx?.nonce));
	const announcer = useLiveAnnouncer(uid, 'dnd-grid-live');
	const instrId = `${uid}-dnd-grid-instructions`;
	const t = $derived(useScopedI18n(I18N));
	const color = $derived(useDefaultColor(props.color));
	const cls = $derived(useDndGridTheme(props.theme));
	const animated = $derived((props.animated ?? true) && !prefersReducedMotion());
	const attrs = $derived.by(() => {
		const r: Record<string | symbol, unknown> = {},
			src = props as Record<string | symbol, unknown>;
		for (const k of Reflect.ownKeys(src)) if (!OWN.has(k)) r[k] = src[k];
		return r;
	});

	let retained = $state.raw<I[]>(untrack(() => value ?? props.defaultValue ?? []));
	let session = $state.raw<Session<I> | null>(null);
	let width = $state(0);
	let measuredW = 0;
	let focusId = $state<string | null>(null);
	let allowAnim = $state(false);
	let animTimer: ReturnType<typeof setTimeout> | undefined;
	const pulseAnim = () => {
		allowAnim = true;
		clearTimeout(animTimer);
		animTimer = setTimeout(() => {
			allowAnim = false;
		}, 350);
	};

	let grp: GroupHandle | null = null;
	let syncCb: (() => void) | null = null;
	let interact: ReturnType<typeof import('./dndGrid.interact.js').createInteraction<I>> | null =
		null;
	let interactLoad: Promise<typeof import('./dndGrid.interact.js')> | null = null;

	const pd = () => props as unknown as DndGridProps<DndGridItem>;
	const density = $derived(useDefaultDensity(props.density));
	const defaultGap = () => GAP[density];
	const colParsed = $derived(parseResp(props.columns, 12, 1));
	const rhParsed = $derived(parseResp(props.rowHeight, 64, 1));
	const gapParsed = $derived(parseResp(props.gap, defaultGap(), 0));
	const isResponsive = $derived(
		typeof colParsed !== 'number' || typeof rhParsed !== 'number' || typeof gapParsed !== 'number'
	);
	const gap = (w = width) => valAtWidth(gapParsed, w, defaultGap());
	const rowH = () => valAtWidth(rhParsed, width, 64);
	const maxRows = () =>
		props.maxRows !== undefined && props.maxRows > 0 ? floor(props.maxRows) : Infinity;
	const eOpts = (c = cols) => {
		const collision = props.collision ?? 'push';
		return {
			columns: c,
			collision,
			compact: collision === 'overlap' ? ('none' as const) : (props.compact ?? 'vertical'),
			maxRows: maxRows()
		};
	};

	const baseCols = () =>
		typeof colParsed === 'number'
			? colParsed
			: colParsed.length
				? max(...colParsed.map((x) => x[1]))
				: 12;

	const cols = $derived(valAtWidth(colParsed, width, 12));

	const resolveForCols = (raw: readonly I[], c: number): I[] => {
		const eo = eOpts(c),
			norm = layoutAt(raw, c, baseCols(), eo.compact, props.derive).map((i) =>
				normalizeItem(i, c, eo.maxRows)
			);
		if (eo.collision === 'overlap') return norm;
		const visIdx: number[] = [],
			vis: I[] = [];
		for (let k = 0; k < norm.length; k++) {
			if (!norm[k].hidden) {
				visIdx.push(k);
				vis.push(norm[k]);
			}
		}
		const packed = compactLayout(vis, eo.compact, c);
		if (vis.length === norm.length) return packed;
		const merged = [...norm];
		for (let j = 0; j < visIdx.length; j++) merged[visIdx[j]] = packed[j];
		return merged;
	};

	const current = $derived(resolveForCols(value ?? retained, cols));

	const responsiveData = $derived.by(() => {
		if (!isResponsive) return null;
		const bps: number[] = [];
		for (const p of [colParsed, rhParsed, gapParsed]) {
			if (typeof p !== 'number') {
				for (const [k] of p) if (!bps.includes(k)) bps.push(k);
			}
		}
		bps.sort((a, b) => a - b);
		if (!bps.length) return null;
		const raw = value ?? retained;
		const snapshots = bps.map((bp) => {
			const c = valAtBp(colParsed, bp, 12),
				rh = valAtBp(rhParsed, bp, 64),
				g = valAtBp(gapParsed, bp, defaultGap()),
				lay = resolveForCols(raw, c),
				r = max(layoutBottom(lay.filter((i) => !i.hidden)), 1),
				by: Record<string, I> = {};
			for (const i of lay) by[i.id] = i;
			return { bp, c, rh, g, r, by };
		});
		const vars: Record<string, string> = {};
		for (const it of raw) {
			const parts: string[] = [];
			for (const snap of snapshots) {
				const s = snap.by[it.id];
				if (!s) continue;
				parts.push(
					`--x${snap.bp}:${s.x};--y${snap.bp}:${s.y};--w${snap.bp}:${s.w};--h${snap.bp}:${s.h}`
				);
				if (s.hidden) parts.push(`--d${snap.bp}:none`);
			}
			vars[it.id] = parts.join(';');
		}
		const sel = `[data-dnd-grid-id=${JSON.stringify(uid)}]>[data-dnd-grid-canvas]`,
			itemSel = `${sel}>[data-dnd-grid-item]`,
			first = snapshots[0];
		const rules: string[] = [
			`${sel}{--dg-c:${first.c};--dg-r:${first.r};--dg-rh:${first.rh}px;--dg-g:${first.g}px;height:calc(var(--dg-r)*var(--dg-rh) + (var(--dg-r) - 1)*var(--dg-g))}`,
			`${itemSel}{--dg-x:var(--x${first.bp});--dg-y:var(--y${first.bp});--dg-w:var(--w${first.bp});--dg-h:var(--h${first.bp});display:var(--d${first.bp},block);inset-inline-start:calc(((100% - (var(--dg-c) - 1)*var(--dg-g))/var(--dg-c))*var(--dg-x) + var(--dg-x)*var(--dg-g));top:calc(var(--dg-y)*(var(--dg-rh) + var(--dg-g)));width:calc(((100% - (var(--dg-c) - 1)*var(--dg-g))/var(--dg-c))*var(--dg-w) + (var(--dg-w) - 1)*var(--dg-g));height:calc(var(--dg-h)*var(--dg-rh) + (var(--dg-h) - 1)*var(--dg-g))}`
		];
		for (let k = 1; k < snapshots.length; k++) {
			const s = snapshots[k];
			rules.push(
				`@container dnd-grid (min-width:${s.bp}px){${sel}{--dg-c:${s.c};--dg-r:${s.r};--dg-rh:${s.rh}px;--dg-g:${s.g}px}${itemSel}{--dg-x:var(--x${s.bp});--dg-y:var(--y${s.bp});--dg-w:var(--w${s.bp});--dg-h:var(--h${s.bp});display:var(--d${s.bp},block)}}`
			);
		}
		return { bps, vars, css: rules.join('') };
	});

	const bpKey = $derived(responsiveData ? responsiveData.bps.join(',') : '');
	$effect(() => {
		if (!bpKey) return;
		const w = measuredW || (ref?.clientWidth ?? 0);
		if (w > 0) width = w;
	});

	const ordered = $derived(sortByRow(current));
	const visibleOrdered = $derived(ordered.filter((i) => !i.hidden));
	const renderedItems = $derived(isResponsive ? ordered : visibleOrdered);
	const rows = $derived(max(layoutBottom((session?.p ?? current).filter((i) => !i.hidden)), 1));
	const tabStop = $derived(
		focusId !== null && visibleOrdered.some((i) => i.id === focusId)
			? focusId
			: (visibleOrdered[0]?.id ?? null)
	);
	const ph = $derived.by(() => {
		const s = session;
		return !s || ((s.k === 1 || s.k === 2) && (s.kb || (s.k === 1 && s.o)))
			? null
			: { item: s.i, rect: s.t };
	});

	const canDrag = (i: DndGridItem) => !i.hidden && allow(pd(), i, 'draggable');
	const handles = (i: DndGridItem) => {
		if (i.hidden || !allow(pd(), i, 'resizable')) return [];
		const list = i.resizeHandles ?? props.resizeHandles ?? ['bottom-end'];
		return cols === 1 ? list.filter((h) => h !== 'start' && h !== 'end') : list;
	};
	const itemAnimated = $derived(animated && (!isResponsive || session !== null || allowAnim));

	const guideStyle = (kind: 'lines' | 'dots') => {
		const c = 'var(--dg-c, var(--dnd-grid-columns))',
			rh = 'var(--dg-rh, var(--dnd-grid-row-height))',
			g = 'var(--dg-g, var(--dnd-grid-gap))',
			sz = `calc((100% + ${g}) / ${c}) calc(${rh} + ${g})`;
		if (kind === 'lines') {
			const off = `calc(${g} / -2 - 0.5px)`;
			return `background-image: linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px); background-size: ${sz}; background-position: ${off} ${off}`;
		}
		const off = `calc(${g} / -2 - 2px)`;
		return `background-image: radial-gradient(circle 1.5px at 2px 2px, currentColor 100%, transparent 100%); background-size: ${sz}; background-position: ${off} ${off}`;
	};

	const cellStyle = (r: DndGridRect) => {
		const c = cols,
			g = gap(),
			rh = rowH(),
			col = `((100% - ${(c - 1) * g}px) / ${c})`;
		return posCss(
			`calc(${col} * ${r.x} + ${r.x * g}px)`,
			r.y * (rh + g),
			`calc(${col} * ${r.w} + ${(r.w - 1) * g}px)`,
			r.h * rh + (r.h - 1) * g
		);
	};

	const itemStyle = (item: I) => {
		const s = session;
		if (responsiveData) {
			const vars = responsiveData.vars[item.id] ?? '';
			if (!s) return vars;
			const live =
				(s.k === 1 || s.k === 2) && s.i.id === item.id && s.b
					? posCss(`${s.b[0]}px`, s.b[1], `${s.b[2]}px`, s.b[3])
					: cellStyle(byId(s.p, item.id) ?? item);
			return vars ? `${vars}; ${live}` : live;
		}
		return s && (s.k === 1 || s.k === 2) && s.i.id === item.id && s.b
			? posCss(`${s.b[0]}px`, s.b[1], `${s.b[2]}px`, s.b[3])
			: cellStyle(byId(s?.p ?? current, item.id) ?? item);
	};

	const commit = (edited: I[], reason: DndGridChangeReason, id: string, gone?: I) => {
		const c = cols,
			next = writeLayoutAt(value ?? retained, edited, c, baseCols());
		pulseAnim();
		retained = value = next;
		const st = byId(next, id),
			item = st ? { ...st, ...byId(edited, id) } : gone;
		props.onValueChange?.(next);
		if (item) props.onItemChange?.({ reason, item, value: next, columns: c });
	};

	const focus = (id: string) => {
		focusId = id;
		elOf(ref, id)?.focus();
	};

	const host: InteractHost<I> = {
		P: () => props as DndGridProps<I>,
		R: () => ref,
		M: () => t,
		cols: () => cols,
		rowH,
		gap,
		cur: () => current,
		getS: () => session,
		setS: (s) => {
			if (session && !s) pulseAnim();
			session = s;
		},
		commit,
		say: (s) => announcer.announce(s),
		grp: () => grp,
		setSync: (fn) => {
			syncCb = fn;
		}
	};

	const insert = (l: readonly I[], item: I, r: DndGridRect): I[] | null => {
		const c = cols,
			w = min(r.w, c),
			pl = { x: max(0, min(r.x, c - w)), y: max(0, r.y), w, h: r.h },
			placed = placeItem(
				[...l, { ...item, ...pl, y: layoutBottom(l) + pl.h + 1 } as I],
				item.id,
				pl,
				{
					...eOpts(c),
					maxRows: Infinity
				}
			),
			mr = maxRows();
		return placed && (!fin(mr) || !placed.some((e) => e.y + e.h > mr)) ? placed : null;
	};

	const previewArrival = (
		k: 3 | 4,
		item: I,
		px: number,
		py: number,
		ox: number,
		oy: number,
		w: number,
		h: number
	): boolean => {
		const s = session;
		if ((s && s.k !== k) || !ref) return false;
		const o = ref.getBoundingClientRect(),
			l = o.left + ref.clientLeft,
			rw = ref.clientWidth,
			c = cols,
			g = gap(),
			rh = rowH(),
			cw = max(0, (rw - (c - 1) * g) / c),
			cx = cw + g,
			cy = rh + g,
			rtl = getComputedStyle(ref).direction === 'rtl',
			cur = current,
			rect = {
				...constrainPosition(
					item,
					{
						x: ((rtl ? l + rw - px : px - l) - (ox < 0 ? (w * cx) / 2 : ox)) / cx,
						y: (py - (o.top + ref.clientTop) - (oy < 0 ? (h * cy) / 2 : oy)) / cy
					},
					props.constraints ?? [],
					{ columns: c, maxRows: maxRows(), columnWidth: cw, rowHeight: rh, gap: g, layout: cur }
				),
				w,
				h
			},
			holding = s?.k === k && (k === 4 || s.i?.id === item.id);
		if (holding && rk(s.q) === rk(rect)) return true;
		const prev = insert(cur, item, rect);
		if (!prev) return holding;
		const placed = byId(prev, item.id)!;
		session = { k, i: k === 3 ? placed : null, t: rectOf(placed), p: prev, s: cur, q: rect };
		return true;
	};

	const onDragOver = (e: DragEvent) => {
		const acc = !props.readOnly && props.acceptDrop?.(e);
		if (!acc || !ref || (session && session.k !== 4)) return;
		e.preventDefault();
		const raw = acc === true ? { w: 2, h: 2 } : acc,
			w = max(1, min(round(raw.w), cols)),
			h = max(1, round(raw.h));
		previewArrival(4, { id: DROP_ID, x: 0, y: 0, w, h } as I, e.clientX, e.clientY, -1, -1, w, h);
	};

	const onDragLeave = (e: DragEvent) => {
		if (
			session?.k === 4 &&
			!(ref && e.relatedTarget instanceof Node && ref.contains(e.relatedTarget))
		) {
			session = null;
		}
	};

	const onDrop = (e: DragEvent) => {
		const s = session;
		if (s?.k !== 4) return;
		e.preventDefault();
		session = null;
		const added = props.onDrop?.({ ...s.t, event: e, layout: s.p.filter((i) => i.id !== DROP_ID) });
		if (!added) return;
		const live = current;
		if (byId(live, added.id))
			return console.warn(`DndGrid: duplicate id "${added.id}" from onDrop.`);
		const tr = s.t,
			item = normalizeItem(
				{
					...added,
					x: added.x ?? tr.x,
					y: added.y ?? tr.y,
					w: added.w ?? tr.w,
					h: added.h ?? tr.h
				} as I,
				cols,
				maxRows()
			),
			next =
				live === s.s && rk(item) === rk(tr)
					? s.p.map((x) => (x.id === DROP_ID ? item : x))
					: insert(live, item, rectOf(item));
		if (next) commit(next, 'drop', item.id);
	};

	const onDragStart = (e: DragEvent) => {
		const item = byId(current, itemElOf(ref, e.target)?.getAttribute(ITEM_A));
		if (item && canDrag(item) && !(e.target as Element).closest('[data-dnd-grid-cancel]'))
			e.preventDefault();
	};

	const remove = (id: string): boolean => {
		const cur = current,
			item = byId(cur, id);
		if (!item) return false;
		const el = elOf(ref, id),
			focused = !!el && el.contains(el.ownerDocument.activeElement),
			idx = ordered.findIndex((e) => e.id === id),
			nb = ordered[idx + 1]?.id ?? ordered[idx - 1]?.id ?? null,
			eo = eOpts(),
			rest = cur.filter((i) => i.id !== id);
		commit(
			eo.collision === 'overlap' ? rest : compactLayout(rest, eo.compact, eo.columns),
			'remove',
			id,
			item
		);
		if (focusId === id) focusId = nb;
		if (focused && nb !== null) {
			void tick().then(() => {
				const n = elOf(ref, nb);
				if (n && n.ownerDocument.activeElement !== n) n.focus({ preventScroll: true });
			});
		}
		return true;
	};

	api = {
		get layout() {
			return current;
		},
		get columns() {
			return cols;
		},
		add: (input: DndGridNewItem<I>) => {
			const cur = current,
				c = cols,
				eo = eOpts(c),
				{ w, h } = normalizeItem({ ...input, x: 0, y: 0 } as I, c, eo.maxRows);
			if (byId(cur, input.id)) return null;
			let next: I[] | null;
			if (!fin(input.x) || !fin(input.y)) {
				const pl = findFreeSpace(cur, { w, h }, c, eo.maxRows);
				if (!pl) return null;
				const added = [...cur, { ...input, ...pl, w, h } as I];
				next = eo.collision === 'overlap' ? added : compactLayout(added, eo.compact, c);
			} else {
				next = insert(cur, { ...input, x: 0, y: 0, w, h } as I, {
					x: round(input.x!),
					y: round(input.y!),
					w,
					h
				});
			}
			return next ? (commit(next, 'add', input.id), byId(next, input.id)!) : null;
		},
		remove,
		update: (id, patch) => {
			const cur = current,
				idx = cur.findIndex((e) => e.id === id);
			if (idx < 0) return false;
			const before = cur[idx],
				merged = normalizeItem({ ...before, ...patch, id } as I, cols, maxRows()),
				moved = rk(merged) !== rk(before);
			if (
				!moved &&
				(Object.keys(patch) as (keyof I)[]).every(
					(k) => k === 'id' || Object.is(merged[k], before[k])
				)
			) {
				return true;
			}
			const withF = cur.map((e, i) => (i === idx ? { ...merged, ...rectOf(before) } : e)),
				next = moved ? placeItem(withF, id, rectOf(merged), eOpts()) : withF;
			return !!next && (commit(next, 'update', id), true);
		},
		findSpace: (size) => findFreeSpace(current, size, cols, maxRows()),
		optimize: async (options) => {
			const { dndGridOptimize } = await import('./dndGrid.optimize.js');
			const cur = current,
				c = cols,
				next = dndGridOptimize(cur, c, {
					maxRows: maxRows(),
					draggable: props.draggable,
					resizable: props.resizable,
					constraints: props.constraints,
					...options
				});
			if (next.some((item, k) => item !== cur[k])) {
				session = null;
				pulseAnim();
				const saved = writeLayoutAt(value ?? retained, next, c, baseCols());
				retained = value = saved;
				props.onValueChange?.(saved);
			}
			return next;
		},
		reset: (c) => {
			const cur = value ?? retained,
				next = resetLayoutAt(cur, c);
			if (next.some((it, k) => it !== cur[k])) {
				session = null;
				pulseAnim();
				retained = value = next;
				props.onValueChange?.(next);
			}
		},
		isOwned: (c = cols) => isOwnedAt(value ?? retained, c, baseCols()),
		focus
	};

	let lastCols: number | undefined;
	$effect(() => {
		void current;
		void props.readOnly;
		void props.draggable;
		void props.resizable;
		if (syncCb) untrack(syncCb);
		const c = cols;
		if (lastCols !== undefined && lastCols !== c) untrack(() => props.onColumnsChange?.(c));
		lastCols = c;
	});

	$effect(() => {
		const g = props.group;
		if (!g) return;
		let alive = true,
			handle: GroupHandle | null = null;
		void import('./dndGrid.group.js').then((mod) => {
			if (!alive) return;
			grp = handle = mod.connectGroup(g, {
				r: () => ref,
				p: pd,
				c: () => current,
				cols: () => cols,
				gap,
				get: () => (session && (session.k === 3 || session.k === 4) ? session : null),
				set: () => {
					session = null;
				},
				preview: (it, px, py, ox, oy, w, h) => previewArrival(3, it as I, px, py, ox, oy, w, h),
				insert: (list, it, rect) => insert(list as readonly I[], it as I, rect),
				commit: (next, id) => commit(next as I[], 'transfer-in', id)
			});
		});
		return () => {
			alive = false;
			if (handle) {
				handle.leave();
				if (grp === handle) grp = null;
			}
		};
	});

	$effect(() => {
		if (session?.k === 4) {
			return on(window, 'dragend', () => {
				if (session?.k === 4) session = null;
			});
		}
	});

	const attach: Attachment<HTMLElement> = (node) => {
		let dead = false,
			ptrReady = false,
			replaying = false,
			buf: [EventTarget | null, PointerEvent, PointerEvent?, PointerEvent?] | null = null;

		const loadInteract = (withPtr = false) =>
			(interactLoad ??= import('./dndGrid.interact.js')).then((mod) => {
				if (dead) return null;
				const ctrl = (interact ??= mod.createInteraction(node, host));
				if (withPtr && !ptrReady && !props.readOnly) {
					ptrReady = true;
					ctrl.ensurePointer();
					// Svelte 5's `on()` defers pointer listener registration by one microtask.
					queueMicrotask(() => {
						if (dead || !buf) return;
						const [tgt, d, m, u] = buf;
						buf = null;
						if (u && !m) return;
						replaying = true;
						try {
							(tgt ?? node).dispatchEvent(new PointerEvent(d.type, d));
							if (m) node.dispatchEvent(new PointerEvent(m.type, m));
							if (u) node.dispatchEvent(new PointerEvent(u.type, u));
						} finally {
							replaying = false;
						}
					});
				}
				return ctrl;
			});

		const onKeyDown = (e: KeyboardEvent) => {
			if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey) return;
			const el = itemElOf(ref, e.target);
			if (!el || el !== e.target) return;
			if (!session) {
				const dir = DIRS[e.key];
				if (dir) {
					e.preventDefault();
					const id = el.getAttribute(ITEM_A)!,
						from = byId(current, id);
					if (!from) return;
					const dx = dir[0] * (getComputedStyle(el).direction === 'rtl' ? -1 : 1),
						dy = dir[1],
						cx = from.x + from.w / 2,
						cy = from.y + from.h / 2;
					let bestId: string | null = null,
						best = Infinity;
					for (const i of visibleOrdered) {
						if (i.id === id) continue;
						const ax = i.x + i.w / 2 - cx,
							ay = i.y + i.h / 2 - cy,
							along = dx ? ax * dx : ay * dy,
							sc = along + abs(dx ? ay : ax) * 2;
						if (along > 0 && sc < best) {
							best = sc;
							bestId = i.id;
						}
					}
					if (bestId) focus(bestId);
					return;
				}
				if (e.key === 'Home' || e.key === 'End') {
					e.preventDefault();
					const next = visibleOrdered[e.key === 'Home' ? 0 : visibleOrdered.length - 1];
					if (next) focus(next.id);
					return;
				}
			}
			if (interact) return interact.onKey(e, el);
			if (e.key === ' ' || e.key === 'Enter') {
				e.preventDefault();
				void loadInteract().then((c) => c?.onKey(e, el));
			}
		};

		const onFocusIn = (e: FocusEvent) => {
			const el = itemElOf(ref, e.target);
			if (el && el === e.target) {
				focusId = el.getAttribute(ITEM_A);
				void loadInteract();
			}
		};

		const handlers: readonly ((e: Event) => void)[] = [
			onKeyDown as (e: Event) => void,
			onFocusIn as (e: Event) => void,
			(e: Event) => interact?.onFocusOut(e as FocusEvent),
			onDragOver as (e: Event) => void,
			onDragOver as (e: Event) => void,
			onDragLeave as (e: Event) => void,
			onDragStart as (e: Event) => void
		];

		const offs: (() => void)[] = [
			on(node, 'pointerdown', (e) => {
				if (!replaying) {
					(props.onpointerdown as ((ev: PointerEvent) => void) | null | undefined)?.call(node, e);
				}
				if (!ptrReady && !e.defaultPrevented && !props.readOnly && e.button === 0) {
					buf = [e.target, e];
					void loadInteract(true);
				}
			}),
			on(node, 'pointerenter', () => {
				if (!ptrReady && !props.readOnly) void loadInteract(true);
			}),
			on(node, 'pointermove', (e) => {
				if (buf && e.pointerId === buf[1].pointerId) buf[2] = e;
			}),
			on(node, 'pointerup', (e) => {
				if (buf && e.pointerId === buf[1].pointerId) buf[3] = e;
			}),
			on(node, 'pointercancel', () => {
				buf = null;
			})
		];

		EVTS.forEach((ev, i) =>
			offs.push(
				on(node, ev, (e) => {
					(
						(props as Record<string, unknown>)['on' + ev] as ((ev: Event) => void) | undefined
					)?.call(node, e);
					if (!e.defaultPrevented) handlers[i](e);
				})
			)
		);
		offs.push(on(node, 'drop', onDrop));

		const applyWidth = (nextW: number, initial = false) => {
			measuredW = nextW;
			if (!responsiveData) return;
			if (nextW === width) return;
			if (!initial && width > 0) {
				const bps = responsiveData.bps;
				let curIdx = 0,
					nextIdx = 0;
				for (let k = 0; k < bps.length; k++) {
					if (bps[k] <= width) curIdx = k;
					if (bps[k] <= nextW) nextIdx = k;
				}
				// While staying inside the same responsive breakpoint band (e.g. sidebar collapse),
				// CSS container queries own the geometry; skip reactive width churn unless a breakpoint changed.
				if (nextIdx === curIdx) return;
				if (nextIdx > curIdx && nextW < bps[nextIdx] + HYST) return;
				if (nextIdx < curIdx && nextW > bps[curIdx] - HYST) return;
			}
			width = nextW;
		};
		untrack(() => applyWidth(node.clientWidth, true));
		if (typeof ResizeObserver !== 'undefined') {
			let f = 0;
			let pendingW = measuredW;
			const ro = new ResizeObserver((entries) => {
				const last = entries[entries.length - 1];
				const box = last
					? Array.isArray(last.contentBoxSize)
						? last.contentBoxSize[0]
						: (last.contentBoxSize as unknown as ResizeObserverSize | undefined)
					: undefined;
				const nextW = last
					? round(box ? box.inlineSize : last.contentRect.width)
					: node.clientWidth;
				measuredW = nextW;
				if (!responsiveData) return;
				pendingW = nextW;
				cancelAnimationFrame(f);
				f = requestAnimationFrame(() => applyWidth(pendingW));
			});
			ro.observe(node);
			offs.push(() => {
				cancelAnimationFrame(f);
				ro.disconnect();
			});
		}
		return () => {
			dead = true;
			clearTimeout(animTimer);
			interact?.stop();
			interact = null;
			for (const off of offs) off();
		};
	};

	const ariaLabel = () =>
		props.label ?? (attrs['aria-label'] as string | null | undefined) ?? undefined;
	const height = () => rows * rowH() + (rows - 1) * gap();
	const active = (id: string) =>
		session && (session.k === 1 || session.k === 2) && session.i.id === id
			? session.kb
				? 3
				: session.k
			: 0;

	useWebMCPExposure<DndGridToolSource>(() => import('./dndGrid.webmcp.js'), {
		get tool() {
			return props.tool;
		},
		get root() {
			return ref;
		},
		get props() {
			return pd();
		},
		get label() {
			return ariaLabel() ?? t.dndGridLabel;
		},
		get layout() {
			return current;
		},
		get columns() {
			return cols;
		},
		get rowHeight() {
			return rowH();
		},
		get gap() {
			return gap();
		},
		commit: (next, reason, id) => commit(next as I[], reason, id)
	});
</script>

{#snippet dragHandle()}
	<span class={cls.dragHandle()} data-dnd-grid-handle="" aria-hidden="true">
		<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
			<path
				d="M6 4v.01M10 4v.01M6 8v.01M10 8v.01M6 12v.01M10 12v.01"
				stroke="currentColor"
				stroke-width="2.5"
				stroke-linecap="round"
			/>
		</svg>
	</span>
{/snippet}

<div
	bind:this={ref}
	{...attrs}
	class={cls.root({ class: props.class })}
	style="--dnd-grid-columns: {cols}; --dnd-grid-gap: {gap()}px; --dnd-grid-row-height: {rowH()}px;{props.style
		? ` ${props.style}`
		: ''}"
	role="group"
	aria-label={ariaLabel() ?? (attrs['aria-labelledby'] ? undefined : t.dndGridLabel)}
	data-dnd-grid=""
	data-dnd-grid-id={responsiveData ? uid : undefined}
	data-density={density}
	data-color={color}
	data-columns={cols}
	data-list-mode={cols === 1 ? '' : undefined}
	data-interacting={session !== null ? '' : undefined}
	{@attach attach}
>
	{#if responsiveData}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- scoped container-query rules with Theme CSP nonce for zero-flash SSR -->
		{@html `<s${'tyle'}${nonce}>${responsiveData.css}</s${'tyle'}>`}
	{/if}
	<div
		class={cls.canvas()}
		data-dnd-grid-canvas=""
		style={!responsiveData || session !== null ? `height: ${height()}px` : undefined}
	>
		{#if props.guides === 'always' || ((props.guides ?? 'interacting') === 'interacting' && session !== null)}
			{@const gv = props.guideVariant ?? 'cells'}
			{#if gv === 'cells'}
				{@const gCls = cls.guide()}
				<div
					class={cls.guides({ variant: 'cells' })}
					style="grid-template-columns: repeat({cols}, minmax(0, 1fr)); grid-auto-rows: {rowH()}px; gap: {gap()}px; height: {height()}px"
					aria-hidden="true"
				>
					{#each { length: cols * rows }, cell (cell)}
						<div class={gCls}></div>
					{/each}
				</div>
			{:else}
				<div class={cls.guides({ variant: gv })} style={guideStyle(gv)} aria-hidden="true"></div>
			{/if}
		{/if}

		{#if ph}
			<div
				class={cls.placeholder({ animated })}
				style={cellStyle(ph.rect)}
				data-dnd-grid-placeholder=""
				aria-hidden="true"
			>
				{#if props.placeholder}{@render props.placeholder(ph)}{/if}
			</div>
		{/if}

		{#each renderedItems as item, index (item.id)}
			{@const st = active(item.id)}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div
				class={cls.item({
					variant: props.variant ?? 'surface',
					animated: itemAnimated,
					draggable: canDrag(item) && props.handle !== true,
					dragging: st === 1,
					resizing: st === 2,
					grabbed: st === 3
				})}
				style={itemStyle(item)}
				role="group"
				aria-label={item.label ?? item.id}
				aria-hidden={item.hidden ? 'true' : undefined}
				aria-describedby={props.readOnly || item.hidden ? undefined : instrId}
				tabindex={!item.hidden && tabStop === item.id ? 0 : -1}
				data-dnd-grid-item={item.id}
				data-static={item.static ? '' : undefined}
				data-dragging={st === 1 ? '' : undefined}
				data-resizing={st === 2 ? '' : undefined}
				data-grabbed={st === 3 ? '' : undefined}
			>
				<div class={cls.content()}>
					{#if props.item}
						<Slot
							render={props.item}
							payload={{
								item,
								index,
								columns: cols,
								dragging: st === 1,
								resizing: st === 2,
								grabbed: st === 3,
								draggable: canDrag(item),
								handle: dragHandle,
								remove: () => remove(item.id)
							}}
						/>
					{:else}
						<div class={cls.label({ density })}>
							{item.label ?? item.id}
						</div>
					{/if}
				</div>
				{#each handles(item) as handle (handle)}
					<div
						class={cls.handle({ handle })}
						data-dnd-grid-resize-handle={handle}
						aria-hidden="true"
					>
						{#if props.resizeHandle}
							{@render props.resizeHandle({ handle, item })}
						{:else}
							<span class={cls.handleMark({ handle })}></span>
						{/if}
					</div>
				{/each}
			</div>
		{/each}

		{#if props.empty && !visibleOrdered.length && !ph}
			<Slot render={props.empty} class={cls.empty()} />
		{/if}
	</div>

	<span class="sr-only" {...announcer.regionAttrs}>{announcer.message}</span>
	{#if !props.readOnly}<span id={instrId} hidden>{t.dndGridInstructions}</span>{/if}
</div>
