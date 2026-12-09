/* eslint-disable svelte/prefer-svelte-reactivity -- DOM registries and immutable gesture snapshots do not require reactive collections. */
import {
	disableNativeDragPreview,
	draggable,
	dropTargetForElements,
	monitorForElements,
	type ElementEventPayloadMap
} from '$lib/utils/pragmaticDragAndDrop.js';
import { createPointerDrag } from '$lib/utils/pointerDrag.js';
import { useLiveAnnouncer, type LiveAnnouncer } from '$lib/utils/useLiveAnnouncer.svelte.js';
import {
	createRovingRestoreVersion,
	useRovingRegistry
} from '$lib/utils/useRovingRegistry.svelte.js';
import { tick, untrack } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import * as D from './eventCalendar.date.js';
import * as Dr from './eventCalendar.drafts.js';
import type { ItemIndex } from './eventCalendar.items.js';
import type {
	EventCalendarModelBoundary as Boundary,
	EventCalendarState
} from './eventCalendar.state.svelte.js';
import { monthDayTarget, type DropTarget, type ResolvedTarget } from './eventCalendar.targets.js';
import type * as C from './eventCalendar.types.js';

type DateOnly = C.EventCalendarDateOnly;
type Item<T extends object> = C.EventCalendarItem<T>;
type MutSource = C.EventCalendarMutationSource;
type Occ<T extends object> = C.EventCalendarOccurrence<T>;
type Proposal<T extends object> = C.EventCalendarProposedUpdate<T>;
type Slot = C.EventCalendarSlot;
export type ItemOp = 'move' | 'resize-start' | 'resize-end';
type Reason = C.EventCalendarInteractionBlockedInfo<object>['reason'];
type DndData = Record<string, unknown>;
type DndPayload = { data: DndData; targets: DndData[]; x: number; y: number; cancelled?: boolean };
const toDndPayload = (
	p:
		| ElementEventPayloadMap['onDragStart']
		| ElementEventPayloadMap['onDrag']
		| ElementEventPayloadMap['onDropTargetChange']
		| ElementEventPayloadMap['onDrop'],
	cancelled?: boolean
): DndPayload => ({
	data: p.source.data,
	targets: p.location.current.dropTargets.map((t) => t.data),
	x: p.location.current.input.clientX,
	y: p.location.current.input.clientY,
	cancelled
});
type Status<T extends object> =
	| { type: 'mode'; source: 'keyboard' | 'single-pointer'; operation: ItemOp; occurrence: Occ<T> }
	| { type: 'proposal'; item: Item<T> }
	| { type: 'invalid' }
	| { type: 'commit' | 'revert' | 'cancel'; source: MutSource | 'drag-create'; item?: Item<T> };

export type AssistedStep = { dayDelta?: number; minuteDelta?: number; resourceDirection?: -1 | 1 };
type BaseG<T extends object> = {
	mode: 'pointer' | 'assisted';
	b: Boundary<T>;
	tKey: string | null;
	px: number;
	py: number;
};
export type ItemGesture<T extends object> = BaseG<T> & {
	kind: ItemOp;
	init: ItemOp;
	source: MutSource;
	occ: Occ<T>;
	res: Dr.Res<Proposal<T>>;
	offMs: number;
	offDays: number;
	sw?: number;
	sh?: number;
	sMinH?: number;
	ovf?: boolean;
	resId?: string;
};
type SlotGesture<T extends object> = BaseG<T> & {
	kind: 'slot-create';
	source: 'drag-create' | 'keyboard' | 'single-pointer';
	anchor: Slot;
	res: Dr.Res<Slot>;
};
type IntSrc = { kind: 'internal'; occKey: string; op: ItemOp; meta: Partial<ItemGesture<object>> };
export type AllDayInsertion = Readonly<{
	occurrenceKey: string;
	start: DateOnly;
	end: DateOnly;
	sortStart: number;
	sortEnd: number;
	priority: number;
}>;
export type TimeTarget = Readonly<{
	key: string;
	day: DateOnly;
	column: number;
	row: number;
	verticalOrder: number;
	kind: 'day-header' | 'all-day' | 'time-slot' | 'item';
	dropTarget?: DropTarget;
	itemKey?: string;
}>;

const MARK = 'entasis-event-calendar';
const EXT_MARK = `${MARK}-external-event`;

export const externalEvent =
	<T extends object = Record<never, never>>(createItem: () => Item<T>): Attachment<HTMLElement> =>
	(el) =>
		untrack(() =>
			draggable({
				element: el,
				getInitialData: () => ({ mark: EXT_MARK, item: createItem() }),
				onGenerateDragPreview: ({ nativeSetDragImage }) =>
					disableNativeDragPreview({ nativeSetDragImage })
			})
		);

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const resWith = <T>(p: T, r: Reason | null): Dr.Res<T> =>
	r ? Dr.rejectInt(r, p) : Dr.acceptInt(p);
const rejReason = <T>(r: Dr.Res<T>): Reason =>
	r.state === 'rejected' ? r.reason : 'invalid-target';
const isRejInv = <T>(r: Dr.Res<T>, k: string | null) =>
	k === null && r.state === 'rejected' && r.proposal === null && r.reason === 'invalid-target';

export class EventCalendarInteractionsController<T extends object, R extends object> {
	gesture = $state.raw<ItemGesture<T> | SlotGesture<T> | null>(null);
	private off: (() => void) | null = null;
	private scEl: HTMLElement | null = null;
	private scMode: C.EventCalendarScrollMode = 'contained';
	private scRaf: number | null = null;
	private supKey: string | null = null;
	private supSlot = false;
	private els = new Map<string, { el: HTMLElement; target: DropTarget }>();
	readonly slotHost: Attachment<HTMLElement>;
	private dRaf: number | null = null;
	private pubKey: string | null = null;
	private pDrag: { fb?: DropTarget; x: number; y: number } | null = null;
	private extSeq = 0;
	private didNativeCancel = false;

	constructor(private readonly c: EventCalendarState<T, R>) {
		this.slotHost = createPointerDrag({
			disabled: () => c.disabled || c.loading || !c.interactions.selectSlot,
			activation: () => c.createActivation,
			frameCoalesced: true,
			stopPropagation: true,
			canStart: (e) => this.ptrTarget(e) !== null,
			onStart: (p) => {
				const t = this.ptrTarget(p.event);
				if (!t) return false;
				this.resetPtrSlot();
				const anchor = Dr.slotFromTarget(this.resolveTarget(t, p.y, true), c.view, c.snapDuration);
				this.setSlotG(
					'drag-create',
					'pointer',
					anchor,
					resWith(anchor, c.validateSlot(anchor)),
					t.key,
					p.x,
					p.y
				);
				if (this.stale()) return false;
				this.startScroll();
				return true;
			},
			onMove: (p) => {
				this.moveSlotPtr(p.x, p.y);
				this.startScroll();
			},
			onEnd: (p) => {
				this.supSlot = true;
				setTimeout(() => (this.supSlot = false), 0);
				this.moveSlotPtr(p.x, p.y);
				this.finishSlot('drag-create');
			},
			onCancel: () => {
				if (this.slotG('drag-create')?.mode === 'pointer') this.cancel();
			}
		});
		$effect.pre(() => {
			const b = c.modelBoundary;
			untrack(() => {
				if (this.gesture && this.gesture.b !== b) this.cancel('stale');
			});
		});
	}

	get proposal() {
		const g = this.itemG();
		return g ? Dr.resProposal(g.res) : null;
	}
	get slot() {
		const g = this.slotG();
		return g ? Dr.resProposal(g.res) : null;
	}
	get isValid() {
		const g = this.gesture;
		return !g || g.res.state === 'pending' ? null : g.res.state === 'accepted';
	}
	get keySlotOn() {
		return this.slotG('keyboard')?.mode === 'assisted';
	}

	private clearDragRaf() {
		if (this.dRaf !== null) cancelAnimationFrame(this.dRaf);
		this.dRaf = this.pDrag = null;
	}

	private itemG(assisted = false, singlePtr = false) {
		const g = this.gesture;
		return g &&
			g.kind !== 'slot-create' &&
			(!assisted || g.mode === 'assisted') &&
			(!singlePtr || g.source === 'single-pointer')
			? g
			: null;
	}
	private slotG(src?: SlotGesture<T>['source']) {
		const g = this.gesture;
		return g?.kind === 'slot-create' && (!src || g.source === src) ? g : null;
	}
	private stale() {
		if (!this.gesture || this.gesture.b === this.c.modelBoundary) return false;
		this.cancel('stale');
		return true;
	}

	mount() {
		if (this.off) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key !== 'Escape' || !this.gesture) return;
			e.preventDefault();
			this.cancel();
			this.resetPtrSlot();
		};
		const onDragEnd = (e: DragEvent) => {
			if (e.dataTransfer?.dropEffect === 'none') this.didNativeCancel = true;
		};
		const stopMon = monitorForElements({
			canMonitor: ({ source }) => this.readSrc(source.data) !== null,
			onDragStart: (p) => {
				this.didNativeCancel = false;
				this.onDragStart(toDndPayload(p));
			},
			onDrag: (p) => this.onDrag(toDndPayload(p)),
			onDropTargetChange: (p) => this.onDrag(toDndPayload(p)),
			onDrop: (p) => {
				const cancelled = this.didNativeCancel;
				this.didNativeCancel = false;
				this.onDrop(toDndPayload(p, cancelled));
			}
		});
		document.addEventListener('keydown', onKey);
		window.addEventListener('dragend', onDragEnd, true);
		this.off = () => {
			stopMon();
			document.removeEventListener('keydown', onKey);
			window.removeEventListener('dragend', onDragEnd, true);
		};
	}

	destroy() {
		this.cancel();
		this.off?.();
		this.off = null;
	}

	cancel(reason?: 'stale') {
		const a = this.gesture;
		this.gesture = this.pubKey = null;
		this.clearDragRaf();
		this.stopScroll();
		if (!a) return;
		if (!reason)
			return this.c.a11y.onStatus({
				type: 'cancel',
				source: a.source,
				item: a.kind === 'slot-create' ? undefined : a.occ.item
			});
		const p =
			(a.kind === 'slot-create' ? Dr.resProposal(a.res) : Dr.resProposal(a.res)) ?? undefined;
		this.blocked({
			reason,
			source: a.source,
			...(a.kind === 'slot-create'
				? { slot: p as Slot | undefined }
				: { proposal: p as Proposal<T> | undefined })
		});
	}

	private setSlotG(
		source: SlotGesture<T>['source'],
		mode: 'pointer' | 'assisted',
		anchor: Slot,
		res: Dr.Res<Slot>,
		tKey: string | null = null,
		px = 0,
		py = 0
	) {
		this.gesture = {
			kind: 'slot-create',
			source,
			mode,
			anchor,
			res,
			b: this.c.modelBoundary,
			tKey,
			px,
			py
		};
	}

	startKeySlot(t: DropTarget) {
		const { c } = this;
		if (c.disabled || c.loading || !c.interactions.selectSlot || !c.interactions.keyboard)
			return false;
		this.resetPtrSlot();
		if (this.gesture) this.cancel();
		const anchor = Dr.slotFromTarget(t, c.view);
		const reason = c.validateSlot(anchor);
		if (reason) {
			this.blocked({ reason, source: 'keyboard', slot: anchor });
			return false;
		}
		this.setSlotG('keyboard', 'assisted', anchor, Dr.acceptInt(anchor), t.key);
		return true;
	}

	private setSlotPt(a: SlotGesture<T>, t: DropTarget, pt: Slot, px = a.px, py = a.py) {
		const slot = mergeSlots(a.anchor, pt);
		this.gesture = eqSlots(Dr.resProposal(a.res) ?? a.anchor, slot)
			? { ...a, px, py, tKey: t.key }
			: { ...a, res: resWith(slot, this.c.validateSlot(slot)), tKey: t.key, px, py };
	}

	moveKeySlot(t: DropTarget) {
		const a = this.slotG('keyboard');
		if (!a || (t.kind !== 'instant') !== a.anchor.allDay) return false;
		const pt = Dr.slotFromTarget(t, this.c.view);
		if (pt.resourceId !== a.anchor.resourceId) {
			this.cancel();
			return true;
		}
		this.setSlotPt(a, t, pt);
		return true;
	}

	finishSlot(source: 'keyboard' | 'drag-create') {
		const a = this.slotG(source === 'keyboard' ? 'keyboard' : undefined);
		if (!a) return false;
		if (this.stale()) return true;
		this.gesture = null;
		this.stopScroll();
		const slot = Dr.resProposal(a.res);
		if (a.res.state !== 'accepted' || !slot) {
			this.blocked({ reason: rejReason(a.res), source, slot: slot ?? a.anchor });
			return true;
		}
		this.applySlot(slot, source);
		if (source === 'keyboard') this.c.a11y.onStatus({ type: 'commit', source });
		return true;
	}

	clickSlot(
		t: DropTarget,
		view: C.EventCalendarView,
		event: MouseEvent,
		allowed = !this.c.disabled
	) {
		if (this.c.a11y.pickTarget(t) || this.supSlot || !allowed) return;
		(event.currentTarget as HTMLElement).focus();
		const slot = Dr.slotFromTarget(t, view);
		this.c.eventHandlers.onSlotClick?.({ slot: Dr.slotFromTarget(t, view), event });
		if (event.defaultPrevented) return this.resetPtrSlot();
		const { c } = this;
		const sel = (s: Slot) => c.select({ kind: 'slot', itemKey: null, slot: s });
		if (!c.interactions.singlePointer || !c.interactions.selectSlot) {
			this.resetPtrSlot();
			return sel(slot);
		}
		const a = this.slotG('single-pointer');
		if (!a || !sameSlotCtx(a.anchor, slot)) {
			if (this.gesture) this.cancel();
			this.setSlotG('single-pointer', 'assisted', slot, Dr.acceptInt(slot));
			return sel(slot);
		}
		this.gesture = null;
		if (a.b !== c.modelBoundary)
			return this.blocked({ reason: 'stale', source: 'single-pointer', slot });
		const range = mergeSlots(a.anchor, slot);
		const reason = c.validateSlot(range);
		if (reason) this.blocked({ reason, source: 'single-pointer', slot: range });
		else this.applySlot(range, 'single-pointer');
	}

	resetPtrSlot() {
		if (this.slotG('single-pointer')) this.gesture = null;
	}
	private applySlot(slot: Slot, source: SlotGesture<T>['source']) {
		this.c.select({ kind: 'slot', itemKey: null, slot });
		this.c.eventHandlers.onSelect?.({ slot, info: { source } });
	}
	syncSel(s: C.EventCalendarSelection | DropTarget) {
		if (this.c.selection.kind === null) return;
		this.resetPtrSlot();
		this.c.select(
			'key' in s ? { kind: 'slot', itemKey: null, slot: Dr.slotFromTarget(s, this.c.view) } : s
		);
	}
	clearSel() {
		this.resetPtrSlot();
		this.c.clearSelection();
	}

	skipClick = (k: string) => this.supKey === k;
	isDragging = (k: string) => this.itemG()?.occ.key === k;
	inOverflowDrag = (k: string) => {
		const g = this.itemG();
		return g?.occ.key === k && g.ovf === true;
	};
	canMove = (occ: Occ<T>) => this.canItem(occ, 'move');
	canResize = (occ: Occ<T>) => this.canItem(occ, 'resize-start');
	canAssist = (occ: Occ<T>, op: ItemOp, src: 'keyboard' | 'single-pointer') =>
		(src === 'keyboard' ? this.c.interactions.keyboard : this.c.interactions.singlePointer) &&
		this.canItem(occ, op);

	startAssist(occ: Occ<T>, op: ItemOp, source: 'keyboard' | 'single-pointer', resId?: string) {
		if (!this.canAssist(occ, op, source)) return false;
		this.resetPtrSlot();
		if (this.gesture) this.cancel();
		this.pubKey = null;
		this.gesture = this.mkItemG(op, source, 'assisted', occ, { resId });
		this.c.a11y.onStatus({ type: 'mode', source, operation: op, occurrence: occ });
		return true;
	}

	private setG(g: ItemGesture<T>) {
		this.pubProp((this.gesture = g));
	}

	stepAssist(step: AssistedStep) {
		const a = this.itemG(true);
		if (!a) return false;
		if (this.stale()) return true;
		const cur = Dr.resProposal(a.res)?.item ?? this.c.getOccurrencePlacementItem(a.occ);
		const resTgt =
			a.kind === 'move' && step.resourceDirection
				? Dr.assistedResTarget(this.c, cur, a.resId, step.resourceDirection)
				: null;
		let item: Item<T>;
		try {
			item = Dr.applyAssistedStep(this.c, cur, a.kind, step, a.resId);
		} catch (e) {
			if (!D.isDomainError(e)) throw e;
			this.setG({ ...a, res: Dr.rejectInt('invalid-target') });
			return true;
		}
		const p: Proposal<T> = {
			kind: a.kind,
			source: a.source,
			occurrence: a.occ,
			previousItem: a.occ.item,
			item
		};
		this.setG({
			...a,
			res: resWith(p, this.valProp(a, p, true)),
			...(resTgt ? { resId: resTgt.resourceId } : {})
		});
		return true;
	}

	private applyTarget(a: ItemGesture<T>, t: DropTarget, py: number, assisted: boolean, px = a.px) {
		const p = Dr.deriveProposal(this.c, a, this.resolveTarget(t, py));
		const op = p && p.kind !== 'update' ? p.kind : a.kind;
		if (!assisted && p && Dr.sameLiveProposal(this.c, a, p, op)) {
			this.gesture = { ...a, px, py, tKey: t.key };
			return this.gesture;
		}
		const next: ItemGesture<T> = {
			...a,
			kind: op,
			source: assisted ? a.source : (p?.source ?? a.source),
			res: p ? resWith(p, this.valProp(a, p, assisted)) : Dr.rejectInt('invalid-target'),
			tKey: t.key,
			...(assisted ? {} : { px, py })
		};
		this.setG(next);
		return next;
	}

	pickAssistTarget(t: DropTarget) {
		const a = this.itemG(true, true);
		if (!a) return false;
		if (this.applyTarget(a, t, Number.NaN, true).res.state === 'accepted') this.commitAssist();
		return true;
	}

	pickAssistPoint(x: number, y: number) {
		const a = this.itemG(true, true);
		if (!a) return false;
		const t = this.targetAt(x, y);
		if (t) return this.pickAssistTarget(t);
		this.setG({ ...a, res: Dr.rejectInt('invalid-target'), tKey: null, px: x, py: y });
		return true;
	}

	commitAssist() {
		const a = this.itemG(true);
		if (!a) return false;
		if (this.stale()) return true;
		this.finishItem(a, false);
		return true;
	}

	private finishItem(a: ItemGesture<T>, clearOnFail: boolean) {
		const p = Dr.resProposal(a.res);
		if (a.res.state !== 'accepted' || !p) {
			if (clearOnFail) this.gesture = this.pubKey = null;
			if (!clearOnFail || a.source !== 'external-drop' || a.tKey)
				this.blocked({ reason: rejReason(a.res), source: a.source, proposal: p ?? undefined });
			return;
		}
		try {
			this.c.commitProposal(p, a.b);
		} finally {
			this.pubKey = null;
			if (this.gesture?.b === a.b) this.gesture = null;
		}
	}

	isBadTarget = (k: string) => this.gesture?.res.state === 'rejected' && this.gesture.tKey === k;

	private acceptedPtr() {
		const g = this.itemG();
		if (
			typeof document === 'undefined' ||
			!g ||
			g.mode !== 'pointer' ||
			g.res.state !== 'accepted' ||
			!g.tKey
		)
			return null;
		const el = this.els.get(g.tKey)?.el;
		const target = el?.isConnected ? this.elTarget(el) : null;
		return el && target ? { g, el, target, item: g.res.proposal.item } : null;
	}

	dropRect() {
		const h = this.acceptedPtr();
		if (!h || (h.target.kind !== 'instant' && !h.target.resource && h.g.kind === 'move'))
			return null;
		const { g, target: t, item: it } = h;
		const box = (el: Element) => el.getBoundingClientRect();
		const isDate = t.kind === 'date';
		let rect: { left: number; top: number; width: number; height: number } | null = null;
		if (t.kind === 'instant' && !it.allDay) {
			const r = box(h.el);
			const [sDur, dur] = [
				t.end.getTime() - t.start.getTime(),
				it.end.getTime() - it.start.getTime()
			];
			if (dur > 0 && sDur > 0 && r.height > 0 && r.width > 0) {
				const px = r.height / sDur;
				const width = Math.max(2, r.width - 4);
				rect = {
					left: r.left + (r.width - width) / 2,
					top: r.top + (it.start.getTime() - t.start.getTime()) * px,
					width,
					height: Math.max(g.sMinH ?? 0, dur * px, 2)
				};
			}
		} else if (t.kind !== 'instant' && (it.allDay || isDate)) {
			const tz = this.c.timeZone;
			const day = it.allDay ? it.start : D.getZonedDay(it.start, tz);
			const resId = g.resId ?? this.c.resourceModel.resolveItemLeafIds(it)[0];
			const f = this.els.get(
				isDate
					? `month:${day}`
					: `${this.c.view}:all-day:${t.resource ? `resource:${resId ?? 'unassigned'}` : day}`
			)?.el;
			const el = f?.isConnected ? f : h.el;
			const r = box(el);
			if (r.height > 0 && r.width > 0) {
				const pr = el.parentElement ? box(el.parentElement) : r;
				const days = it.allDay
					? Math.max(1, D.civilDayDiff(it.start, it.end))
					: Dr.touchedDays(it.start, it.end, tz);
				const ins = isDate ? 6 : 2;
				const dw = Math.max(2, days * r.width - 4);
				const width = Math.min(
					g.kind === 'move' ? (g.sw ?? dw) : dw,
					Math.max(2, pr.width - ins * 2)
				);
				const height = Math.min(Math.max(2, g.sh ?? g.sMinH ?? 24), Math.max(2, r.height - 4));
				const minL = pr.left + ins;
				rect = {
					left: clamp(
						this.c.direction === 'rtl' ? r.right - width - ins : r.left + ins,
						minL,
						Math.max(minL, pr.right - width - ins)
					),
					top: r.top + (isDate ? Math.min(28, Math.max(2, r.height - height - 2)) : 2),
					width,
					height
				};
			}
		}
		if (!rect) return null;
		const root = h.el.closest<HTMLElement>('[data-event-calendar-part="root"]');
		if (!root) return { ...rect, clipPath: undefined as string | undefined };
		const rr = box(root);
		let [l, top] = [rr.left + root.clientLeft, rr.top + root.clientTop];
		let [r, b] = [l + root.clientWidth, top + root.clientHeight];
		const col = h.el.closest<HTMLElement>('[data-event-calendar-part="day-column"]');
		const clip = (el: HTMLElement | null) => {
			if (!el) return;
			const bx = box(el);
			[l, top, r, b] = [
				Math.max(l, bx.left),
				Math.max(top, bx.top),
				Math.min(r, bx.right),
				Math.min(b, bx.bottom)
			];
		};
		clip(col);
		if (col && this.scMode === 'contained' && this.scEl?.isConnected && this.scEl.contains(h.el))
			clip(this.scEl);
		const n = (v: number) => Math.max(0, v);
		return {
			...rect,
			clipPath: `inset(${n(top - rect.top)}px ${n(rect.left + rect.width - r)}px ${n(rect.top + rect.height - b)}px ${n(l - rect.left)}px)`
		};
	}

	allDayIns(): AllDayInsertion | null {
		const h = this.acceptedPtr();
		if (!h || h.g.kind !== 'move' || h.target.kind !== 'all-day' || h.target.resource) return null;
		const { item: it } = h;
		const tz = this.c.timeZone;
		return {
			occurrenceKey: h.g.occ.key,
			start: it.allDay ? it.start : D.getZonedDay(it.start, tz),
			end: it.allDay
				? it.end
				: D.addCivilDays(
						D.getZonedDay(new Date(Math.max(it.start.getTime(), it.end.getTime() - 1)), tz),
						1
					),
			sortStart: (it.allDay ? D.startOfZonedDay(it.start, tz) : it.start).getTime(),
			sortEnd: (it.allDay ? D.startOfZonedDay(it.end, tz) : it.end).getTime(),
			priority: it.priority ?? 0
		};
	}

	inSlotDraft(t: DropTarget) {
		const s = this.slot;
		if (!s || s.allDay !== (t.kind !== 'instant') || s.resourceId !== t.resource?.id) return false;
		if (s.allDay && t.kind !== 'instant') {
			const day = t.kind === 'date' ? t.date : t.day;
			return day >= s.start && day < s.end;
		}
		return !s.allDay && t.kind === 'instant' && t.start < s.end && s.start < t.end;
	}

	draggableItem(
		seg: C.EventCalendarSegment<T>,
		op: ItemOp,
		resId?: string
	): Attachment<HTMLElement> {
		const occ = seg.occurrence;
		return (el) =>
			untrack(() =>
				draggable({
					element: el,
					canDrag: () => this.canItem(occ, op),
					onGenerateDragPreview: ({ nativeSetDragImage }) =>
						disableNativeDragPreview({ nativeSetDragImage }),
					getInitialData: ({ input }) => {
						const r = el.getBoundingClientRect();
						const tz = this.c.timeZone;
						const sDays = occ.allDay
							? D.civilDayDiff(D.getZonedDay(seg.start, tz), D.getZonedDay(seg.end, tz))
							: 0;
						const rx = clamp((input.clientX - r.left) / Math.max(1, r.width), 0, 1);
						const ry = clamp((input.clientY - r.top) / Math.max(1, r.height), 0, 1);
						const move = op === 'move';
						return {
							mark: MARK,
							calId: this.c.instanceId,
							src: {
								kind: 'internal',
								occKey: occ.key,
								op,
								meta: {
									offMs:
										move && !occ.allDay
											? seg.start.getTime() -
												occ.start.getTime() +
												ry * (seg.end.getTime() - seg.start.getTime())
											: 0,
									offDays: move
										? (occ.allDay ? D.civilDayDiff(D.getZonedDay(occ.start, tz), seg.day) : 0) +
											Math.min(
												Math.max(0, sDays - 1),
												Math.floor((this.c.direction === 'rtl' ? 1 - rx : rx) * sDays)
											)
										: 0,
									sw: r.width || 1,
									sh: r.height || 1,
									sMinH: Number.parseFloat(getComputedStyle(el).minHeight) || 0,
									ovf: Boolean(el.closest('[data-event-calendar-overflow-content]')),
									resId
								}
							} satisfies IntSrc
						};
					}
				})
			);
	}

	registerTarget =
		(t: DropTarget, drop = false): Attachment<HTMLElement> =>
		(el) =>
			untrack(() => {
				this.els.set(t.key, { el, target: t });
				const stopDrop = drop
					? dropTargetForElements({
							element: el,
							canDrop: ({ source }) =>
								this.readSrc(source.data) !== null && !this.c.disabled && !this.c.loading,
							getData: () => ({ mark: MARK, calId: this.c.instanceId, target: t })
						})
					: null;
				return () => {
					stopDrop?.();
					if (this.els.get(t.key)?.el === el) this.els.delete(t.key);
				};
			});
	dropTarget = (t: DropTarget) => this.registerTarget(t, true);

	autoScroll(mode: C.EventCalendarScrollMode): Attachment<HTMLElement> {
		return (el) =>
			untrack(() => {
				this.scEl = el;
				this.scMode = mode;
				return () => {
					if (this.scEl === el) {
						this.scEl = null;
						this.stopScroll();
					}
				};
			});
	}

	private mkItemG(
		op: ItemOp,
		source: MutSource,
		mode: 'pointer' | 'assisted',
		occ: Occ<T>,
		extra?: Partial<ItemGesture<T>>
	): ItemGesture<T> {
		return {
			kind: op,
			init: op,
			source,
			mode,
			occ,
			res: Dr.pendingInt,
			b: this.c.modelBoundary,
			tKey: null,
			offMs: 0,
			offDays: 0,
			px: 0,
			py: 0,
			...extra
		};
	}

	private hitDrop = (p: DndPayload) => this.targetAt(p.x, p.y) ?? this.dropData(p.targets) ?? null;

	private onDragStart(p: DndPayload) {
		const src = this.readSrc(p.data);
		if (!src) return;
		const ext = src.kind === 'external';
		let occ: Occ<T> | null;
		if (ext) {
			const tz = this.c.timeZone;
			const it = src.item;
			void this.c.getCandidateOccurrences([it]);
			occ = {
				key: `external:${this.c.instanceId}:${++this.extSeq}:${it.id}`,
				item: it,
				start: it.allDay ? D.startOfZonedDay(it.start, tz) : it.start,
				end: it.allDay ? D.startOfZonedDay(it.end, tz) : it.end,
				allDay: it.allDay === true,
				isRecurring: it.recurrence !== undefined,
				originalStart: it.start instanceof Date ? new Date(it.start) : it.start
			};
		} else occ = this.c.getOccurrence(src.occKey);
		const op = ext ? 'move' : src.op;
		if (!occ || (!ext && !this.canItem(occ, op))) return;
		this.resetPtrSlot();
		this.pubKey = null;
		this.gesture = this.mkItemG(
			op,
			ext ? 'external-drop' : op === 'move' ? 'drag' : op,
			'pointer',
			occ,
			ext ? { px: p.x, py: p.y } : { px: p.x, py: p.y, ...src.meta }
		);
		if (!ext) this.startScroll();
		this.updateItem(this.hitDrop(p), p.x, p.y);
	}

	private onDrag(p: DndPayload) {
		const a = this.itemG();
		if (!a) return;
		const fb = this.dropData(p.targets);
		if (a.source === 'external-drop' && !a.tKey && !fb && this.dRaf === null) return;
		this.pDrag = { fb, x: p.x, y: p.y };
		if (this.dRaf !== null) return;
		this.dRaf = requestAnimationFrame(() => {
			this.dRaf = null;
			const d = this.pDrag;
			this.pDrag = null;
			if (!d) return;
			this.updateItem(this.targetAt(d.x, d.y) ?? d.fb ?? null, d.x, d.y);
			const g = this.itemG();
			if (g && g.source !== 'external-drop') this.startScroll();
		});
	}

	private onDrop(p: DndPayload) {
		this.clearDragRaf();
		this.stopScroll();
		const a = this.itemG();
		if (!a) return;
		this.supKey = a.occ.key;
		setTimeout(() => {
			if (this.supKey === a.occ.key) this.supKey = null;
		}, 0);
		if (p.cancelled) {
			this.gesture = this.pubKey = null;
			if (a.source !== 'external-drop' || a.tKey)
				this.c.a11y.onStatus({ type: 'cancel', source: a.source, item: a.occ.item });
			return;
		}
		this.updateItem(this.hitDrop(p), p.x, p.y);
		if (this.stale()) return;
		const cur = this.itemG();
		if (cur) this.finishItem(cur, true);
	}

	private updateItem(t: DropTarget | null, px: number, py: number) {
		const a = this.itemG();
		if (!a) return;
		if (a.source === 'external-drop') {
			if (t) this.startScroll();
			else this.stopScroll();
		}
		if (!t) {
			if (isRejInv(a.res, a.tKey)) {
				this.gesture = { ...a, px, py };
				return;
			}
			const next: ItemGesture<T> = {
				...a,
				res: Dr.rejectInt('invalid-target'),
				tKey: null,
				px,
				py
			};
			this.gesture = next;
			if (a.source !== 'external-drop') this.pubProp(next);
			return;
		}
		this.applyTarget(a, t, py, false, px);
	}

	private moveSlotPtr(px: number, py: number) {
		const a = this.slotG();
		if (!a) return;
		const t = this.targetAt(px, py);
		if (
			!t ||
			(t.kind !== 'instant') !== a.anchor.allDay ||
			t.resource?.id !== a.anchor.resourceId
		) {
			this.gesture = isRejInv(a.res, a.tKey)
				? { ...a, px, py }
				: { ...a, tKey: null, res: Dr.rejectInt<Slot>('invalid-target'), px, py };
			return;
		}
		this.setSlotPt(
			a,
			t,
			Dr.slotFromTarget(this.resolveTarget(t, py, true), this.c.view, this.c.snapDuration),
			px,
			py
		);
	}

	private valProp = (g: ItemGesture<T>, p: Proposal<T>, assisted: boolean) =>
		assisted && Dr.samePlacement(this.c, this.c.getOccurrencePlacementItem(g.occ), p.item)
			? 'invalid-target'
			: this.c.validateProposal(p);

	private canItem(occ: Occ<T>, op: ItemOp) {
		const { c } = this;
		const it = occ.item;
		return (
			!(
				c.disabled ||
				c.loading ||
				it.display === 'background' ||
				it.readOnly ||
				c.resourceModel.resolveItemLeafIds(it).some((id) => c.resourceModel.isReadOnly(id)) ||
				((occ.isRecurring || it.recurringItemId !== undefined) &&
					c.recurrenceOptions?.editScope === 'disabled')
			) &&
			(op === 'move'
				? c.interactions.drag && it.draggable !== false
				: c.interactions.resize && it.resizable !== false)
		);
	}

	private pubProp(g: ItemGesture<T>) {
		const p = Dr.resProposal(g.res);
		const ok = g.res.state === 'accepted' && p;
		const ep = (v: Date | DateOnly) => (v instanceof Date ? v.getTime() : v);
		const k = !ok
			? g.res.state === 'rejected'
				? `invalid:${g.res.reason}`
				: 'pending'
			: `p:${g.kind}:${p.item.allDay ? 1 : 0}:${ep(p.item.start)}:${ep(p.item.end)}:${this.c.resourceModel.resolveItemLeafIds(p.item).join(',')}`;
		if (k === this.pubKey) return;
		this.pubKey = k;
		this.c.a11y.onStatus(ok ? { type: 'proposal', item: p.item } : { type: 'invalid' });
	}

	private readSrc = (d: DndData): IntSrc | { kind: 'external'; item: Item<T> } | null =>
		d.mark === EXT_MARK && d.item && typeof d.item === 'object' && !Array.isArray(d.item)
			? { kind: 'external', item: d.item as Item<T> }
			: d.mark === MARK && d.calId === this.c.instanceId
				? (d.src as IntSrc)
				: null;
	private dropData = (ts: DndData[]) =>
		ts.find((r) => r.mark === MARK && r.calId === this.c.instanceId)?.target as
			DropTarget | undefined;
	private elTarget = (el: HTMLElement) =>
		this.els.get(el.dataset.eventCalendarTargetKey ?? '')?.target ?? null;

	private ptrTarget(e: PointerEvent) {
		if (e.target instanceof Element && e.target.closest('[data-event-calendar-part="item"]'))
			return null;
		for (const n of e.composedPath())
			if (n instanceof HTMLElement && n.dataset.calendarInstanceId === this.c.instanceId) {
				const t = this.elTarget(n);
				if (t) return t;
			}
		return this.targetAt(e.clientX, e.clientY);
	}

	private resolveTarget(t: DropTarget, y: number, doClamp = false): ResolvedTarget {
		if (t.kind !== 'instant') return t;
		const r = this.els.get(t.key)?.el.getBoundingClientRect();
		const ratio = r && Number.isFinite(y) ? clamp((y - r.top) / Math.max(1, r.height), 0, 1) : 0;
		let instant = D.snapInstant(
			new Date(t.start.getTime() + (t.end.getTime() - t.start.getTime()) * ratio),
			this.c.timeZone,
			this.c.snapDuration
		);
		if (doClamp)
			instant = new Date(
				clamp(instant.getTime(), t.start.getTime(), t.end.getTime() - this.c.snapDuration * 60_000)
			);
		return { kind: 'instant', instant, resource: t.resource };
	}

	private targetAt(x: number, y: number) {
		for (const hit of document.elementsFromPoint(x, y)) {
			if (
				!(hit instanceof HTMLElement) ||
				hit.dataset.calendarInstanceId !== this.c.instanceId ||
				!hit.dataset.eventCalendarTargetKey
			)
				continue;
			const r = hit.getBoundingClientRect();
			if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
				const t = this.elTarget(hit);
				if (t) return t;
			}
		}
		return null;
	}

	private blocked(info: C.EventCalendarInteractionBlockedInfo<T>) {
		this.c.eventHandlers.onInteractionBlocked?.(info);
		this.c.a11y.onStatus({ type: 'invalid' });
	}

	private startScroll() {
		if (this.scRaf !== null) return;
		const tick = () => {
			this.scRaf = null;
			const a = this.gesture;
			const page = this.scMode === 'page';
			const sc = page ? document.scrollingElement : this.scEl;
			if (!a || a.mode !== 'pointer' || !sc) return;
			const r = page
				? { top: 0, right: window.innerWidth, bottom: window.innerHeight, left: 0 }
				: sc.getBoundingClientRect();
			const [dy, dx] = [edgeAxis(a.py, r.top, r.bottom), edgeAxis(a.px, r.left, r.right)];
			if (!dy && !dx) return;
			const [pt, pl] = [sc.scrollTop, sc.scrollLeft];
			sc.scrollTop += dy;
			sc.scrollLeft += dx;
			if (sc.scrollTop === pt && sc.scrollLeft === pl) return;
			if (a.kind === 'slot-create') this.moveSlotPtr(a.px, a.py);
			else this.updateItem(this.targetAt(a.px, a.py), a.px, a.py);
			const cur = this.gesture;
			if (
				cur &&
				(cur.kind === 'slot-create' || cur.source !== 'external-drop' || cur.tKey) &&
				!this.scRaf
			)
				this.scRaf = requestAnimationFrame(tick);
		};
		this.scRaf = requestAnimationFrame(tick);
	}

	private stopScroll() {
		if (this.scRaf !== null) cancelAnimationFrame(this.scRaf);
		this.scRaf = null;
	}
}

const PLACE_FMT: Intl.DateTimeFormatOptions = {
	weekday: 'long',
	year: 'numeric',
	month: 'long',
	day: 'numeric',
	hour: 'numeric',
	minute: '2-digit',
	timeZoneName: 'shortOffset'
};
const OP_KEY: Record<string, ItemOp> = { m: 'move', s: 'resize-start', e: 'resize-end' };
const OP_ACT = {
	move: 'eventCalendarMoveAction',
	'resize-start': 'eventCalendarResizeStartAction',
	'resize-end': 'eventCalendarResizeEndAction'
} as const;
const DONE_MSG = {
	commit: 'eventCalendarMutationCommitted',
	revert: 'eventCalendarMutationReverted',
	cancel: 'eventCalendarMutationCancelled'
} as const;
const GEST_MSG = {
	move: 'eventCalendarMoveGesture',
	'resize-start': 'eventCalendarResizeStartGesture',
	'resize-end': 'eventCalendarResizeEndGesture',
	'slot-create': 'eventCalendarSelectRangeGesture'
} as const;

export class EventCalendarA11y<
	T extends object = Record<never, never>,
	R extends object = Record<never, never>
> {
	focusedDay = $state<DateOnly | null>(null);
	readonly liveRegionId: string;
	private readonly ann: LiveAnnouncer;
	private readonly fVer = createRovingRestoreVersion();
	private readonly oVer = createRovingRestoreVersion();
	private readonly dayReg = useRovingRegistry<DateOnly>({
		version: this.fVer,
		releaseWhen: 'focused',
		onRelease: (d) => {
			this.pDay = d;
		},
		restoreTarget: () => (this.pDay ? this.resDay(this.pDay) : null),
		onRestore: (d) => {
			this.focusedDay = d;
			this.pDay = null;
		}
	});
	private readonly tReg = useRovingRegistry<string>({
		version: this.fVer,
		releaseWhen: 'focused',
		onRelease: (k) => {
			this.pTime = this.tMap.get(k) ?? this.pTime;
		},
		restoreTarget: (k) => (this.fTime === k ? k : null),
		onRestore: () => {
			this.pTime = null;
		}
	});
	private readonly oReg = useRovingRegistry<string>({
		version: this.oVer,
		multiple: true,
		onRelease: (k) => {
			if (this.oKey === k) this.pOcc = k;
		},
		restoreTarget: (k) => (this.pOcc === k ? k : null),
		onRestore: (k) => {
			this.oKey = k;
			this.pOcc = null;
		}
	});
	private days: readonly DateOnly[] = [];
	private enDays = $state.raw<ReadonlySet<DateOnly>>(new Set());
	private cols = 1;
	private lead = 0;
	private pDay: DateOnly | null = null;
	private tList: readonly TimeTarget[] = [];
	private tMap = new Map<string, TimeTarget>();
	private fTime = $state<string | null>(null);
	private tAnchor: TimeTarget | null = null;
	private pTime: Pick<TimeTarget, 'column' | 'row' | 'kind'> | null = null;
	private life = 0;
	private oKey: string | null = null;
	private pOcc: string | null = null;
	private view: C.EventCalendarView | null = null;
	private prevCtx = '';
	private annRes = '';

	constructor(private readonly c: EventCalendarState<T, R>) {
		this.ann = useLiveAnnouncer(c.instanceId, 'status');
		this.liveRegionId = this.ann.regionId;
		$effect(() => {
			const it = this.moveResItem;
			if (!it) {
				this.annRes = '';
				return;
			}
			const tgt = c.resourceModel.resolveItemLeafIds(it).join(',') || 'unassigned';
			if (tgt === this.annRes) return;
			this.annRes = tgt;
			this.ann.announce(this.resMsg(it));
		});
	}

	private get moveResItem() {
		const inter = this.c.interaction;
		return this.c.view === 'resource' &&
			inter.gesture?.kind === 'move' &&
			inter.isValid &&
			inter.proposal
			? inter.proposal.item
			: null;
	}

	private page(d: -1 | 1) {
		const prev = this.c.date.getTime();
		if (d < 0) this.c.previous();
		else this.c.next();
		return prev !== this.c.date.getTime();
	}

	setView(v: C.EventCalendarView) {
		if (this.view === v) return;
		this.view = v;
		this.reset(false);
		this.pOcc = this.oKey;
	}

	pickTarget(t: DropTarget) {
		const k = this.assisted?.occ.key;
		if (!this.c.interaction.pickAssistTarget(t)) return false;
		if (!this.c.interaction.gesture && k) this.focusOcc(k);
		return true;
	}

	onItemKey(e: KeyboardEvent, occ: Occ<T>, allowResize = true, resId?: string, allowMove = true) {
		if (modKey(e)) return false;
		const [g, inter, k] = [this.assisted, this.c.interaction, e.key];
		if (!g) {
			const op = OP_KEY[k.toLowerCase()];
			if (
				!op ||
				(op === 'move' ? !allowMove : !allowResize) ||
				!inter.startAssist(occ, op, 'keyboard', resId)
			)
				return false;
			this.oKey = occ.key;
			e.preventDefault();
			return true;
		}
		if (g.occ.key !== occ.key) return false;
		if (k === 'Escape' || k === 'Enter') {
			e.preventDefault();
			if (k === 'Escape') inter.cancel();
			else inter.commitAssist();
			if (!inter.gesture) this.focusOcc(g.occ.key);
			return true;
		}
		if (!k.startsWith('Arrow')) return false;
		e.preventDefault();
		const horiz = k === 'ArrowLeft' || k === 'ArrowRight';
		const dir = arrowDir(k, this.c.direction);
		inter.stepAssist(
			this.c.view === 'resource' && g.init === 'move' && horiz
				? { resourceDirection: dir }
				: !(inter.proposal?.item.allDay ?? occ.allDay) && !horiz
					? { minuteDelta: dir * this.c.snapDuration }
					: { dayDelta: dir }
		);
		return true;
	}

	private reg = <K>(
		r: ReturnType<typeof useRovingRegistry<K>>,
		k: K,
		el: HTMLElement,
		sched: boolean,
		arg?: K
	) => {
		const off = r.register(k, el);
		if (sched) r.schedule(arg);
		return off;
	};
	regOcc = (k: string, el: HTMLElement) => this.reg(this.oReg, k, el, this.pOcc === k, k);
	regTime = (k: string, el: HTMLElement) =>
		this.reg(this.tReg, k, el, this.fTime === k && Boolean(this.pTime), k);
	regDay = (day: DateOnly, el: HTMLElement) => this.reg(this.dayReg, day, el, this.pDay === day);
	onOccFocus(k: string, day: DateOnly) {
		this.oKey = k;
		this.pOcc = null;
		this.focusedDay = day;
	}
	focusOcc(k = this.oKey) {
		if (!k) return;
		this.pOcc = k;
		this.oReg.schedule(k);
	}
	onOccRemoved(k: string) {
		if (this.oKey !== k) return;
		const [day, tt, v] = [this.focusedDay, this.tAnchor, this.life];
		this.oKey = this.pOcc = null;
		void tick().then(() => {
			if (v !== this.life) return;
			if (this.view === 'month' || this.view === 'agenda') {
				const d =
					this.view === 'agenda'
						? closestDay(
								this.days.filter((x) => this.enDays.has(x) && this.dayReg.has(x)),
								day
							)
						: this.resDay(day ?? this.days[0] ?? null);
				if (d) return this.focusDay(d);
			}
			const avail = this.tList.filter((t) => this.tReg.has(t.key));
			const t = tt ? avail.sort((a, b) => tDist(a, tt) - tDist(b, tt))[0] : avail[0];
			if (t) return this.focusTime(t);
			const root = this.findRoot();
			if (!root) return;
			if (!root.hasAttribute('tabindex')) root.tabIndex = -1;
			root.focus();
		});
	}

	setMonth(days: readonly DateOnly[], enDays: ReadonlySet<DateOnly>, cols: number, lead: number) {
		this.days = days;
		this.enDays = enDays;
		this.cols = Math.max(1, cols);
		this.lead = Math.max(0, lead);
		const next = this.resDay(this.pDay ?? this.focusedDay);
		if (next) this.focusedDay = next;
		if (this.pDay) {
			this.pDay = next;
			this.dayReg.schedule();
		}
	}

	setTimeGrid(targets: readonly TimeTarget[]) {
		this.tList = targets;
		this.tMap = new Map(targets.map((t) => [t.key, t]));
		const next =
			(this.fTime ? this.tMap.get(this.fTime) : undefined) ??
			(this.pTime ? this.nearestTime(this.pTime) : undefined) ??
			this.tList[0];
		this.fTime = next?.key ?? null;
		if (this.pTime && next) this.tReg.schedule(next.key);
	}

	setAgenda(days: readonly DateOnly[]) {
		this.days = days;
		this.enDays = new Set(days);
		const next = this.resDay(this.focusedDay);
		if (next) this.focusedDay = next;
	}

	timeTab = (k: string): 0 | -1 => (this.fTime === k ? 0 : -1);
	dayTab = (day: DateOnly): 0 | -1 =>
		this.enDays.has(day) && this.resDay(this.focusedDay) === day ? 0 : -1;

	onTimeFocus(k: string) {
		const t = this.tMap.get(k);
		if (!t) return;
		if (t.kind !== 'item') {
			this.oVer.bump();
			this.oKey = this.pOcc = null;
		}
		this.focusedDay = t.day;
		this.fTime = k;
		this.tAnchor = t;
		this.pTime = null;
	}

	onDayFocus(day: DateOnly) {
		if (!this.enDays.has(day)) return;
		this.oVer.bump();
		this.oKey = this.pOcc = this.pDay = null;
		this.focusedDay = day;
	}

	private slotKey(e: KeyboardEvent, el: HTMLElement | undefined, dt?: DropTarget): boolean | null {
		const inter = this.c.interaction;
		if (e.key === 'Escape' && !inter.keySlotOn) {
			e.preventDefault();
			inter.clearSel();
			el?.blur();
			return true;
		}
		if (inter.keySlotOn && e.key === 'Enter') {
			e.preventDefault();
			return inter.finishSlot('keyboard');
		}
		if (e.key === ' ' && dt) {
			e.preventDefault();
			return inter.startKeySlot(dt);
		}
		return null;
	}

	onTimeKey(e: KeyboardEvent, id: string) {
		const cur = !modKey(e) ? this.tMap.get(id) : undefined;
		if (!cur) return false;
		const common = this.slotKey(e, this.tReg.get(id), cur.dropTarget);
		if (common !== null) return common;
		const [inter, k] = [this.c.interaction, e.key];
		let target: TimeTarget | undefined;
		if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'Home' || k === 'End') {
			const cs = [...new Set(this.tList.map((t) => t.column))].sort((a, b) => a - b);
			const nc =
				k === 'Home'
					? cs[0]
					: k === 'End'
						? cs.at(-1)
						: cs[cs.indexOf(cur.column) + arrowDir(k, this.c.direction)];
			if (nc !== undefined) target = this.nearestTime({ ...cur, column: nc });
		} else if (k === 'ArrowUp' || k === 'ArrowDown') {
			const d = k === 'ArrowDown' ? 1 : -1;
			target = this.tList
				.filter((t) => t.column === cur.column && d * (t.verticalOrder - cur.verticalOrder) > 0)
				.sort((a, b) => d * (a.verticalOrder - b.verticalOrder))[0];
		} else if (k === 'PageUp' || k === 'PageDown') {
			this.pTime = cur;
			if (!this.page(k === 'PageDown' ? 1 : -1)) this.pTime = null;
			e.preventDefault();
			return true;
		} else return false;
		e.preventDefault();
		if (target) {
			this.focusTime(target);
			if (inter.keySlotOn && target.dropTarget) inter.moveKeySlot(target.dropTarget);
			else if (target.dropTarget) inter.syncSel(target.dropTarget);
			else if (target.itemKey) inter.syncSel({ kind: 'item', itemKey: target.itemKey, slot: null });
			else inter.clearSel();
		}
		return true;
	}

	onDayKey(e: KeyboardEvent, day: DateOnly) {
		const idx = !modKey(e) ? this.days.indexOf(day) : -1;
		if (idx < 0) return false;
		const common = this.slotKey(e, this.dayReg.get(day), monthDayTarget(day));
		if (common !== null) return common;
		const [inter, k] = [this.c.interaction, e.key];
		const step = (st: number) => {
			for (let i = idx + st; i >= 0 && i < this.days.length; i += st)
				if (this.enDays.has(this.days[i])) return this.days[i];
			return null;
		};
		let target: DateOnly | null;
		if (k === 'ArrowLeft' || k === 'ArrowRight') target = step(arrowDir(k, this.c.direction));
		else if (k === 'ArrowUp' || k === 'ArrowDown')
			target = step(k === 'ArrowDown' ? this.cols : -this.cols);
		else if (k === 'Home' || k === 'End') {
			const rs = Math.floor((idx + this.lead) / this.cols) * this.cols;
			const row = this.days
				.slice(Math.max(0, rs - this.lead), Math.min(this.days.length, rs + this.cols - this.lead))
				.filter((d) => this.enDays.has(d));
			target = (k === 'End' ? row.at(-1) : row[0]) ?? null;
		} else if (k === 'PageUp' || k === 'PageDown') {
			const dir = k === 'PageDown' ? 1 : -1;
			this.pDay = null;
			try {
				this.pDay = D.addCivilMonths(day, dir);
				if (!this.page(dir)) this.pDay = null;
				this.dayReg.schedule();
			} catch (err) {
				if (!D.isDomainError(err)) throw err;
			}
			e.preventDefault();
			return true;
		} else return false;
		if (!target) return true;
		e.preventDefault();
		this.focusDay(target);
		const t = monthDayTarget(target);
		if (inter.keySlotOn) inter.moveKeySlot(t);
		else inter.syncSel(t);
		return true;
	}

	get announcement() {
		return this.ann.message;
	}

	remapKeys(remap: (k: string) => string) {
		if (this.oKey) this.oKey = remap(this.oKey);
		if (this.pOcc) this.pOcc = remap(this.pOcc);
		const root = this.findRoot();
		const act = typeof document !== 'undefined' ? document.activeElement : null;
		const prev =
			root && act instanceof HTMLElement && root.contains(act)
				? act.closest<HTMLElement>('[data-occurrence-key]')?.dataset.occurrenceKey
				: undefined;
		const next = prev ? remap(prev) : prev;
		if (!root || !next || next === prev) return;
		const v = this.fVer.bump();
		queueMicrotask(() => {
			if (!this.fVer.isCurrent(v)) return;
			for (const c of root.querySelectorAll<HTMLElement>('[data-occurrence-key]'))
				if (c.dataset.occurrenceKey === next) {
					(c.querySelector<HTMLElement>('button') ?? c).focus();
					return;
				}
		});
	}

	reconcileFocus(ctx: string, idx: ItemIndex<T>) {
		const k = this.oKey;
		if (this.prevCtx && this.prevCtx !== ctx && k) {
			const occ = idx.getOccurrence(k);
			if (occ) {
				this.focusOcc(occ.key);
				this.ann.announce(this.c.messages.eventCalendarFocusRestored(occ.item.title));
			} else this.onOccRemoved(k);
		}
		this.prevCtx = ctx;
		if (k && !idx.getOccurrence(k)) this.onOccRemoved(k);
	}

	onStatus(s: Status<T>) {
		const m = this.c.messages;
		if (s.type === 'commit' || s.type === 'cancel') {
			const fk =
				this.assisted?.occ.key ??
				(s.source === 'keyboard' || s.source === 'single-pointer' ? this.oKey : null);
			if (fk) this.focusOcc(fk);
		}
		this.ann.announce(
			s.type === 'mode'
				? (s.source === 'keyboard' ? m.eventCalendarKeyboardMode : m.eventCalendarPointerMode)(
						m[OP_ACT[s.operation]],
						s.occurrence.item.title
					)
				: s.type === 'proposal'
					? m.eventCalendarProposedPlacement(this.placeLabel(s.item))
					: s.type === 'invalid'
						? m.eventCalendarMutationInvalid()
						: m[DONE_MSG[s.type]](s.item?.title ?? m.eventCalendarLabel)
		);
	}

	get interactionStatus() {
		const inter = this.c.interaction;
		const g = inter.gesture;
		if (!g) return '';
		const m = this.c.messages;
		const out = [
			m[GEST_MSG[g.kind]],
			inter.isValid ? m.eventCalendarValidTarget : m.eventCalendarInvalidTarget,
			m.eventCalendarTimeZone(this.c.timeZone)
		];
		if (inter.proposal?.occurrence?.isRecurring) out.unshift(m.eventCalendarRecurringEvent);
		if (this.moveResItem) out.push(this.resMsg(this.moveResItem));
		return out.join('. ');
	}

	destroy() {
		this.ann.reset();
		this.life += 1;
		this.reset(true);
	}

	private reset(full: boolean) {
		this.fVer.bump();
		this.oVer.bump();
		for (const r of [this.dayReg, this.tReg, this.oReg]) r.clear();
		this.days = this.tList = [];
		this.enDays = new Set();
		this.tMap.clear();
		this.pDay = this.fTime = this.pTime = null;
		if (full) {
			this.tAnchor = this.oKey = this.pOcc = this.view = null;
			this.prevCtx = this.annRes = '';
		}
	}

	private resLabel = (it: Item<T>) =>
		this.c.resourceModel
			.resolveItemLeafIds(it)
			.map((id) => this.c.resourceModel.resolveLeaf(id)?.title)
			.filter(Boolean)
			.join(', ');

	private placeLabel(it: Item<T>) {
		const base = it.allDay
			? `${it.start} – ${it.end}`
			: this.c.fmt(PLACE_FMT).formatRange(it.start, it.end);
		const rs =
			this.resLabel(it) ||
			(this.c.view === 'resource' ? this.c.messages.eventCalendarUnassignedResource : '');
		return rs ? `${base}, ${rs}` : base;
	}

	private resMsg = (it: Item<T>) =>
		this.c.messages.eventCalendarResourceMoveAnnouncement(
			this.resLabel(it) || this.c.messages.eventCalendarUnassignedResource
		);

	private get assisted() {
		const g = this.c.interaction.gesture;
		return g && g.kind !== 'slot-create' && g.mode === 'assisted' ? g : null;
	}
	private findRoot = (): HTMLElement | null =>
		typeof document === 'undefined'
			? null
			: (document
					.getElementById(this.liveRegionId)
					?.closest<HTMLElement>('[data-event-calendar-part="root"]') ?? null);
	private focusTime(t: TimeTarget) {
		const el = this.tReg.get(t.key);
		this.fTime = t.key;
		this.pTime = el ? null : t;
		if (el) el.focus();
		else this.tReg.schedule(t.key);
	}
	private nearestTime = (a: Pick<TimeTarget, 'column' | 'row' | 'kind'>) =>
		this.tList
			.filter((t) => t.column === a.column)
			.sort(
				(x, y) =>
					Math.abs(x.row - a.row) - Math.abs(y.row - a.row) ||
					kindRank(x.kind, a.kind) - kindRank(y.kind, a.kind)
			)[0];
	private focusDay(day: DateOnly) {
		const el = this.dayReg.get(day);
		this.pDay = el ? null : day;
		if (el) {
			this.focusedDay = day;
			el.focus();
		} else this.dayReg.schedule();
	}
	private resDay = (day: DateOnly | null) =>
		day && this.enDays.has(day)
			? day
			: closestDay(
					this.days.filter((d) => this.enDays.has(d)),
					day
				);
}

const closestDay = (list: DateOnly[], day: DateOnly | null) =>
	!list.length
		? null
		: !day
			? list[0]
			: list.reduce((b, cur) =>
					Math.abs(D.civilDayDiff(cur, day)) < Math.abs(D.civilDayDiff(b, day)) ? cur : b
				);
const mergeSlots = (a: Slot, b: Slot): Slot =>
	a.allDay !== b.allDay
		? a
		: ({
				view: b.view,
				allDay: a.allDay,
				start: a.start < b.start ? a.start : b.start,
				end: a.end > b.end ? a.end : b.end,
				resourceId: b.resourceId
			} as Slot);
const sameSlotCtx = (l: Slot, r: Slot) =>
	l.view === r.view && l.allDay === r.allDay && l.resourceId === r.resourceId;
const eqSlots = (l: Slot, r: Slot) =>
	sameSlotCtx(l, r) && Dr.sameEndpoint(l.start, r.start) && Dr.sameEndpoint(l.end, r.end);
const edgeAxis = (p: number, min: number, max: number) => {
	const d =
		p - min < 56 ? -(56 - Math.max(0, p - min)) : max - p < 56 ? 56 - Math.max(0, max - p) : 0;
	return d ? Math.sign(d) * Math.ceil((18 * Math.abs(d)) / 56) : 0;
};
const kindRank = (k: TimeTarget['kind'], pref: TimeTarget['kind']) =>
	k === pref ? 0 : k === 'time-slot' ? 1 : k === 'item' ? 2 : 3;
const tDist = (c: TimeTarget, r: TimeTarget) =>
	Math.abs(c.column - r.column) * 10_000 +
	Math.abs(c.row - r.row) * 100 +
	kindRank(c.kind, 'time-slot');
const arrowDir = (k: string, dir: 'ltr' | 'rtl'): -1 | 1 =>
	k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : (k === 'ArrowRight') !== (dir === 'rtl') ? 1 : -1;
const modKey = (e: KeyboardEvent) => e.altKey || e.ctrlKey || e.metaKey;
