import {
	autoScrollForElements,
	combine,
	draggable,
	dropTargetForElements,
	monitorForElements,
	pointerOutsideOfPreview,
	reorder,
	setCustomNativeDragPreview
} from '$lib/utils/pragmaticDragAndDrop.js';
import type { Attachment } from 'svelte/attachments';

export type DndAxis = 'vertical' | 'horizontal';
export type DndAutoScrollAxis = DndAxis | 'all';
export type DndEdge = 'top' | 'bottom' | 'left' | 'right';
export type DndIndicatorMode = boolean | 'custom';

export type DndSource<T = unknown> = {
	listId: string;
	itemId: string;
	index: number;
	item: T;
};

export type UseDndListOptions<T> = {
	id: string;
	items: () => T[];
	itemId?: (item: T) => string;
	onReorder?: (
		items: T[],
		detail: {
			item: T;
			from: number;
			to: number;
			targetItemId: string | null;
			targetEdge: DndEdge | null;
		}
	) => void;
	accepts?: (source: DndSource) => boolean;
	canDrop?: (source: DndSource) => boolean;
	onReceive?: (payload: { item: unknown; index: number; from: DndSource }) => void;
	onRemove?: (payload: { item: T; index: number; to: { listId: string } }) => void;
	axis?: DndAxis | (() => DndAxis);
	autoScrollAxis?: DndAutoScrollAxis | (() => DndAutoScrollAxis);
	handle?: boolean | (() => boolean);
	disabled?: () => boolean;
	canDrag?: (item: T) => boolean;
	onDragStart?: (payload: { item: T; index: number }) => void;
	onDragEnd?: (payload: { item: T; dropped: boolean }) => void;
	indicator?: DndIndicatorMode | (() => DndIndicatorMode);
};

export type DndOver = {
	index: number;
	source: DndSource;
	targetItemId: string | null;
	targetEdge: DndEdge | null;
};

export type DndKeyboardDrag<T = unknown> = {
	readonly source: DndSource<T>;
	readonly target: { readonly listId: string; readonly index: number };
	readonly active: boolean;
	canMoveTo(list: DndListController): boolean;
	moveTo(list: DndListController, index: number): boolean;
	drop(): boolean;
	cancel(): void;
};

const DND_MARK = Symbol.for('entasis-dnd');
const DND_OWNER = Symbol.for('entasis-dnd-owner');
const DND_KEYBOARD: unique symbol = Symbol.for('entasis-dnd-keyboard');

type DragLifecycle = {
	isCancelled: boolean;
	hasEnded: boolean;
	hasResolvedDrop: boolean;
	onEnd: (dropped: boolean) => void;
};
type ListDropOwner = {
	getOver: () => DndOver | null;
	clearDropState: () => void;
	applyDrop: (
		source: DragData,
		target: TargetData | ContainerData,
		overAtDrop: DndOver | null
	) => void;
};
type KeyboardTarget = {
	token: symbol;
	listId: string;
	owner: ListDropOwner;
	canAccept: (data: Record<string | symbol, unknown>) => boolean;
	size: () => number;
	aim: (index: number, source: DragData) => void;
	release: () => void;
};
export type DndListController = { readonly [DND_KEYBOARD]: KeyboardTarget };

type ItemData = DndSource & {
	[DND_MARK]: true;
	[DND_OWNER]: ListDropOwner;
	instance: symbol;
};
type DragData = ItemData & {
	autoScrollAxis: DndAutoScrollAxis;
	lifecycle: DragLifecycle;
};
type TargetData = ItemData & { edge: DndEdge; physicalEdge: DndEdge };
type ContainerData = {
	[DND_MARK]: true;
	[DND_OWNER]: ListDropOwner;
	instance: symbol;
	listId: string;
	container: true;
};
type DragCancellationSignal = Readonly<{
	instance: symbol;
	itemId: string;
	lifecycle: DragLifecycle;
}>;
type GapLine = { center: number; start: number; extent: number };

let openKeyboardDrag: { cancel: () => void } | null = null;
let indicatorEl: HTMLElement | null = null;

const THICKNESS = 2;
const rtlCache = new WeakMap<Element, boolean>();
const clippingCache = new WeakMap<
	Element,
	{ horizontal: readonly Element[]; vertical: readonly Element[] }
>();
// eslint-disable-next-line svelte/prefer-svelte-reactivity
const autoScrollRegistry = new Map<Element, { refs: number; cleanup: () => void }>();
// eslint-disable-next-line svelte/prefer-svelte-reactivity
const dragCancellationListeners = new Set<(signal: DragCancellationSignal) => void>();

const isMine = (data: Record<string | symbol, unknown>) => data[DND_MARK] === true;
const isAfter = (edge: DndEdge) => edge === 'bottom' || edge === 'right';
const isHorizLine = (edge: DndEdge) => edge === 'top' || edge === 'bottom';
const resolveOpt = <V>(opt: V | (() => V) | undefined, fallback: V): V =>
	typeof opt === 'function' ? (opt as () => V)() : (opt ?? fallback);

const endDrag = (lifecycle: DragLifecycle, dropped: boolean) => {
	if (lifecycle.hasEnded) return;
	lifecycle.hasEnded = true;
	lifecycle.onEnd(dropped);
};

const runDropSteps = (steps: ReadonlyArray<() => void>) => {
	const errors: unknown[] = [];
	for (const step of steps) {
		try {
			step();
		} catch (error) {
			errors.push(error);
		}
	}
	if (errors.length === 1) throw errors[0];
	if (errors.length > 1) throw new AggregateError(errors, 'Multiple drag-and-drop steps failed.');
};

const executeCrossListDrop = (source: DragData, target: TargetData | ContainerData) => {
	const { lifecycle } = source;
	if (lifecycle.hasResolvedDrop) return;
	lifecycle.hasResolvedDrop = true;
	const srcOwner = source[DND_OWNER];
	const dstOwner = target[DND_OWNER];
	const dstOver = dstOwner.getOver();
	runDropSteps([
		srcOwner.clearDropState,
		dstOwner.clearDropState,
		() => srcOwner.applyDrop(source, target, null),
		() => dstOwner.applyDrop(source, target, dstOver),
		() => endDrag(lifecycle, true)
	]);
};

const isRtl = (el: Element): boolean => {
	let v = rtlCache.get(el);
	if (v === undefined) {
		v = getComputedStyle(el).direction === 'rtl';
		rtlCache.set(el, v);
	}
	return v;
};

const physicalClosestEdge = (
	el: Element,
	input: { clientX: number; clientY: number },
	axis: DndAxis
): DndEdge => {
	const r = el.getBoundingClientRect();
	return axis === 'vertical'
		? input.clientY < r.top + r.height / 2
			? 'top'
			: 'bottom'
		: input.clientX < r.left + r.width / 2
			? 'left'
			: 'right';
};

const toLogicalEdge = (physical: DndEdge, el: Element, axis: DndAxis): DndEdge =>
	axis === 'horizontal' && isRtl(el)
		? physical === 'left'
			? 'right'
			: physical === 'right'
				? 'left'
				: physical
		: physical;

const ensureIndicator = (): HTMLElement => {
	indicatorEl ??= document.querySelector<HTMLElement>('[data-dnd-indicator]');
	if (indicatorEl?.isConnected) return indicatorEl;
	indicatorEl = document.createElement('div');
	indicatorEl.setAttribute('data-dnd-indicator', '');
	indicatorEl.style.cssText =
		'position:fixed;z-index:2147483647;pointer-events:none;background:var(--color-primary);border-radius:9999px;display:none';
	document.body.appendChild(indicatorEl);
	return indicatorEl;
};

const hideIndicator = () => {
	if (indicatorEl) indicatorEl.style.display = 'none';
};

const showIndicatorAt = (el: Element, edge: DndEdge, gap?: GapLine) => {
	const rect = el.getBoundingClientRect();
	const horiz = isHorizLine(edge);
	const line =
		gap ??
		(horiz
			? { center: edge === 'top' ? rect.top : rect.bottom, start: rect.left, extent: rect.width }
			: { center: edge === 'left' ? rect.left : rect.right, start: rect.top, extent: rect.height });
	let start = line.start;
	let end = start + line.extent;
	let ancestors = clippingCache.get(el);
	if (!ancestors) {
		const horizontal: Element[] = [];
		const vertical: Element[] = [];
		for (let anc = el.parentElement; anc; anc = anc.parentElement) {
			const s = getComputedStyle(anc);
			if (/auto|clip|hidden|scroll|overlay/.test(s.overflowX)) horizontal.push(anc);
			if (/auto|clip|hidden|scroll|overlay/.test(s.overflowY)) vertical.push(anc);
		}
		ancestors = { horizontal, vertical };
		clippingCache.set(el, ancestors);
	}
	for (const anc of horiz ? ancestors.horizontal : ancestors.vertical) {
		const r = anc.getBoundingClientRect();
		start = Math.max(start, horiz ? r.left : r.top);
		end = Math.min(end, horiz ? r.right : r.bottom);
	}
	if (end <= start) return hideIndicator();
	const s = ensureIndicator().style;
	s.display = 'block';
	const crossPos = `${line.center - THICKNESS / 2}px`;
	if (horiz) {
		s.left = `${start}px`;
		s.width = `${end - start}px`;
		s.height = `${THICKNESS}px`;
		s.top = crossPos;
	} else {
		s.top = `${start}px`;
		s.height = `${end - start}px`;
		s.width = `${THICKNESS}px`;
		s.left = crossPos;
	}
};

const nearestScrollable = (el: Element): Element | null => {
	for (let node: Element | null = el; node && node !== document.body; node = node.parentElement) {
		const s = getComputedStyle(node);
		if (/auto|scroll|overlay/.test(s.overflowY + s.overflowX)) return node;
	}
	return null;
};

const lockNativeScrollAxis = (el: Element, allowed: DndAutoScrollAxis): (() => void) => {
	if (allowed === 'all') return () => {};
	const scrollable = nearestScrollable(el);
	if (!(scrollable instanceof HTMLElement)) return () => {};
	const prop = allowed === 'horizontal' ? 'overflow-y' : 'overflow-x';
	const prev = scrollable.style.getPropertyValue(prop);
	const prio = scrollable.style.getPropertyPriority(prop);
	scrollable.style.setProperty(prop, 'hidden');
	return () =>
		prev ? scrollable.style.setProperty(prop, prev, prio) : scrollable.style.removeProperty(prop);
};

const registerAutoScroll = (el: Element): (() => void) => {
	const scrollable = nearestScrollable(el);
	if (!scrollable) return () => {};
	let entry = autoScrollRegistry.get(scrollable);
	if (!entry) {
		entry = {
			refs: 0,
			cleanup: autoScrollForElements({
				element: scrollable,
				canScroll: ({ source }) =>
					isMine(source.data) && !(source.data as DragData).lifecycle.isCancelled,
				getAllowedAxis: ({ source }) =>
					isMine(source.data) ? (source.data as DragData).autoScrollAxis : 'all'
			})
		};
		autoScrollRegistry.set(scrollable, entry);
	}
	entry.refs++;
	return () => {
		if (--entry!.refs === 0) {
			entry!.cleanup();
			autoScrollRegistry.delete(scrollable);
		}
	};
};

const rowsOf = (el: Element) =>
	[...el.querySelectorAll('[data-dnd-item]')].filter(
		(row) => row.closest('[data-dnd-list]') === el
	);

const computeGapLine = (a: DOMRect, b: DOMRect, horiz: boolean): GapLine | undefined => {
	const [cStart, cEnd, cSize, mStart, mEnd] = horiz
		? (['left', 'right', 'width', 'top', 'bottom'] as const)
		: (['top', 'bottom', 'height', 'left', 'right'] as const);
	const overlap = Math.min(a[cEnd], b[cEnd]) - Math.max(a[cStart], b[cStart]);
	if (overlap < Math.min(a[cSize], b[cSize]) / 2) return undefined;
	const [first, second] = a[mStart] <= b[mStart] ? [a, b] : [b, a];
	if (second[mStart] < first[mEnd]) return undefined;
	const start = Math.min(a[cStart], b[cStart]);
	return {
		center: (first[mEnd] + second[mStart]) / 2,
		start,
		extent: Math.max(a[cEnd], b[cEnd]) - start
	};
};

export const useDndList = <T>(options: UseDndListOptions<T>) => {
	const listId = options.id;
	const token = Symbol(listId);
	const axis = () => resolveOpt(options.axis, 'vertical');
	const autoScrollAxis = () => resolveOpt(options.autoScrollAxis, 'all');
	const indicatorMode = () => resolveOpt(options.indicator, true);
	const getId = (item: T): string =>
		options.itemId ? options.itemId(item) : String((item as { id: string | number }).id);

	let activeDrag = $state.raw<Readonly<{
		id: string;
		item: T;
		lifecycle: DragLifecycle;
		element: Element | null;
	}> | null>(null);
	let isOver = $state(false);
	let over = $state.raw<DndOver | null>(null);
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	const listElements = new Set<Element>();

	const setOver = (
		index: number,
		source: DragData,
		targetItemId: string | null = null,
		targetEdge: DndEdge | null = null
	) => {
		if (
			over &&
			over.index === index &&
			over.source.itemId === source.itemId &&
			over.targetItemId === targetItemId &&
			over.targetEdge === targetEdge
		) {
			return;
		}
		over = { index, source, targetItemId, targetEdge };
	};

	let monitorRefs = 0;
	let monitorCleanup: (() => void) | null = null;
	let nativeScrollUnlock: (() => void) | null = null;
	let keyboardSession: { close: () => void; cancel: () => void } | null = null;

	const unlockNativeScroll = () => {
		nativeScrollUnlock?.();
		nativeScrollUnlock = null;
	};
	const clearHover = () => {
		isOver = false;
		over = null;
		for (const el of listElements) el.removeAttribute('data-dnd-over');
		hideIndicator();
	};
	const clearCancelledHover = (signal: DragCancellationSignal) => {
		const src = over?.source as DragData | undefined;
		if (
			src &&
			src.instance === signal.instance &&
			src.itemId === signal.itemId &&
			src.lifecycle === signal.lifecycle
		) {
			clearHover();
		}
	};
	const clearDropState = () => {
		unlockNativeScroll();
		activeDrag?.element?.removeAttribute('data-dnd-dragging');
		activeDrag = null;
		clearHover();
	};

	const canAccept = (data: Record<string | symbol, unknown>): boolean => {
		if (!isMine(data) || options.disabled?.()) return false;
		const src = data as DragData;
		if (src.lifecycle.isCancelled) return false;
		if (src.instance !== token && !(options.accepts?.(src) ?? false)) return false;
		return options.canDrop?.(src) ?? true;
	};

	const resolveReorder = (from: number, index: number, edge: DndEdge): number | null => {
		let to = index + (isAfter(edge) ? 1 : 0);
		if (from < to) to -= 1;
		return to === from ? null : to;
	};

	const freshIndex = (items: T[], itemId: string) => items.findIndex((c) => getId(c) === itemId);

	const makeLifecycle = (itemData: T): DragLifecycle => ({
		isCancelled: false,
		hasEnded: false,
		hasResolvedDrop: false,
		onEnd: (dropped) => options.onDragEnd?.({ item: itemData, dropped })
	});

	const makeContainer = (ownerRef: ListDropOwner, instance: symbol, id: string): ContainerData => ({
		[DND_MARK]: true,
		[DND_OWNER]: ownerRef,
		instance,
		listId: id,
		container: true
	});

	const applyDrop = (
		src: DragData,
		targetData: TargetData | ContainerData,
		overAtDrop: DndOver | null
	) => {
		if (src.instance !== token && targetData.instance !== token) return;
		const items = options.items();
		if (targetData.instance === token) {
			if (src.instance === token) {
				const from = freshIndex(items, src.itemId);
				if (from === -1) return;
				let finish: number | null;
				if (overAtDrop) {
					finish = Math.min(overAtDrop.index, items.length - 1);
				} else if ('container' in targetData) {
					finish = resolveReorder(from, items.length - 1, 'bottom');
				} else {
					const ti = freshIndex(items, targetData.itemId);
					if (ti === -1) return;
					finish = resolveReorder(from, ti, targetData.edge);
				}
				if (finish === null || finish === from) return;
				const next = reorder({ list: [...items], startIndex: from, finishIndex: finish });
				const fallbackTarget = !overAtDrop && !('container' in targetData) ? targetData : null;
				options.onReorder?.(next, {
					item: items[from],
					from,
					to: finish,
					targetItemId: overAtDrop?.targetItemId ?? fallbackTarget?.itemId ?? null,
					targetEdge: overAtDrop?.targetEdge ?? fallbackTarget?.edge ?? null
				});
			} else {
				let to: number;
				if (overAtDrop) {
					to = Math.min(overAtDrop.index, items.length);
				} else if ('container' in targetData) {
					to = items.length;
				} else {
					const ti = freshIndex(items, targetData.itemId);
					if (ti === -1) return;
					to = Math.min(ti + (isAfter(targetData.edge) ? 1 : 0), items.length);
				}
				options.onReceive?.({ item: src.item, index: to, from: src });
			}
		} else if (src.instance === token) {
			const index = freshIndex(items, src.itemId);
			if (index !== -1) {
				options.onRemove?.({ item: items[index], index, to: { listId: targetData.listId } });
			}
		}
	};

	const owner: ListDropOwner = { getOver: () => over, clearDropState, applyDrop };

	const handleDrop = ({
		source,
		location
	}: {
		source: { data: Record<string | symbol, unknown> };
		location: { current: { dropTargets: Array<{ data: Record<string | symbol, unknown> }> } };
	}) => {
		if (!isMine(source.data)) return;
		const src = source.data as DragData;
		if (src.lifecycle.isCancelled) {
			if (src.instance === token) {
				clearDropState();
				endDrag(src.lifecycle, false);
			}
			return;
		}
		const targetData = location.current.dropTargets.find((t) => isMine(t.data))?.data as
			TargetData | ContainerData | undefined;
		if (targetData && src[DND_OWNER] !== targetData[DND_OWNER]) {
			executeCrossListDrop(src, targetData);
			return;
		}
		if (src.instance !== token) return;
		const overAtDrop = over;
		runDropSteps([
			clearDropState,
			() => {
				if (targetData) applyDrop(src, targetData, overAtDrop);
			},
			() => endDrag(src.lifecycle, targetData !== undefined)
		]);
	};

	const handleMonitorDrop: typeof handleDrop = (event) => {
		try {
			handleDrop(event);
		} catch (error) {
			queueMicrotask(() => {
				throw error;
			});
		}
	};

	const drawKeyboardIndicator = (index: number, source: DragData) => {
		if (indicatorMode() !== true) return hideIndicator();
		const el = [...listElements].find((c) => c.isConnected);
		if (!el) return hideIndicator();
		const items = options.items();
		const rows = rowsOf(el);
		const rowFor = (candidate: T | undefined) =>
			candidate === undefined
				? undefined
				: rows.find((r) => r.getAttribute('data-dnd-item') === getId(candidate));
		let row: Element | undefined;
		let after = false;
		if (source.instance === token) {
			const from = freshIndex(items, source.itemId);
			if (from === -1 || index === from) return hideIndicator();
			row = rowFor(items[index]);
			after = index > from;
		} else if (index < items.length) {
			row = rowFor(items[index]);
		} else {
			row = rowFor(items[items.length - 1]);
			after = true;
		}
		if (!row) return hideIndicator();
		row.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
		const vert = axis() === 'vertical';
		const edge: DndEdge = vert
			? after
				? 'bottom'
				: 'top'
			: after !== isRtl(el)
				? 'right'
				: 'left';
		showIndicatorAt(row, edge);
	};

	const keyboardTarget: KeyboardTarget = {
		token,
		listId,
		owner,
		canAccept,
		size: () => options.items().length,
		aim: (index, source) => {
			setOver(index, source);
			isOver = true;
			for (const el of listElements) el.setAttribute('data-dnd-over', 'true');
			drawKeyboardIndicator(index, source);
		},
		release: clearHover
	};

	const pickUp = (itemId: string): DndKeyboardDrag<T> | null => {
		if (options.disabled?.()) return null;
		const items = options.items();
		const index = freshIndex(items, itemId);
		if (index === -1) return null;
		const itemData = items[index];
		if (options.canDrag && !options.canDrag(itemData)) return null;
		openKeyboardDrag?.cancel();
		if (activeDrag) cancelActiveDrag(true);

		const element =
			[...listElements].flatMap(rowsOf).find((r) => r.getAttribute('data-dnd-item') === itemId) ??
			null;
		const lifecycle = makeLifecycle(itemData);
		const data: DragData = {
			[DND_MARK]: true,
			[DND_OWNER]: owner,
			instance: token,
			listId,
			itemId,
			index,
			item: itemData,
			autoScrollAxis: autoScrollAxis(),
			lifecycle
		};
		activeDrag = { id: itemId, item: itemData, lifecycle, element };
		element?.setAttribute('data-dnd-dragging', 'true');

		let aimed: KeyboardTarget = keyboardTarget;
		let aimedIndex = index;
		let active = true;
		const clearSession = () => {
			if (openKeyboardDrag === handle) openKeyboardDrag = null;
			if (keyboardSession === handle) keyboardSession = null;
		};
		const close = () => {
			if (!active) return;
			active = false;
			aimed.release();
			clearSession();
		};
		const handle = {
			close,
			cancel: () => {
				if (!active) return;
				close();
				clearDropState();
				endDrag(lifecycle, false);
			}
		};
		openKeyboardDrag = keyboardSession = handle;
		keyboardTarget.aim(index, data);
		options.onDragStart?.({ item: itemData, index });

		return {
			source: { listId, itemId, index, item: itemData },
			get target() {
				return { listId: aimed.listId, index: aimedIndex };
			},
			get active() {
				return active;
			},
			canMoveTo: (list) => active && !!list?.[DND_KEYBOARD]?.canAccept(data),
			moveTo: (list, nextIndex) => {
				const target = list?.[DND_KEYBOARD];
				if (!active || !target?.canAccept(data)) return false;
				const max = target.token === token ? target.size() - 1 : target.size();
				const clamped = Math.max(0, Math.min(Math.trunc(nextIndex), Math.max(0, max)));
				if (target !== aimed) aimed.release();
				aimed = target;
				aimedIndex = clamped;
				target.aim(clamped, data);
				return true;
			},
			drop: () => {
				if (!active) return false;
				const target = aimed;
				if (!target.canAccept(data)) {
					handle.cancel();
					return false;
				}
				const container = makeContainer(target.owner, target.token, target.listId);
				if (target.token === token) {
					const overAtDrop = over;
					close();
					runDropSteps([
						clearDropState,
						() => applyDrop(data, container, overAtDrop),
						() => endDrag(lifecycle, true)
					]);
				} else {
					active = false;
					clearSession();
					executeCrossListDrop(data, container);
					hideIndicator();
				}
				return true;
			},
			cancel: handle.cancel
		};
	};

	const list: Attachment = (element) => {
		element.setAttribute('data-dnd-list', listId);
		listElements.add(element);

		const drawContainerIndicator = (
			location: { current: { dropTargets: Array<{ element: Element }> } },
			source: { data: Record<string | symbol, unknown> }
		) => {
			if (location.current.dropTargets[0]?.element !== element) return;
			const draw = indicatorMode() === true;
			if (!draw) hideIndicator();
			const src = source.data as DragData;
			const items = options.items();
			if (src.instance === token) {
				const from = freshIndex(items, src.itemId);
				if (from !== -1) {
					const finish = resolveReorder(from, items.length - 1, 'bottom');
					if (finish === null) {
						setOver(from, src);
						if (draw) hideIndicator();
						return;
					}
					setOver(finish, src);
				}
			} else {
				setOver(items.length, src);
			}
			if (draw) {
				const rows = rowsOf(element);
				const last = rows[rows.length - 1];
				if (last) {
					const edge: DndEdge =
						axis() === 'vertical' ? 'bottom' : isRtl(element) ? 'left' : 'right';
					showIndicatorAt(last, edge);
				} else {
					hideIndicator();
				}
			}
		};

		if (monitorRefs++ === 0) {
			monitorCleanup = monitorForElements({
				canMonitor: ({ source }) => isMine(source.data),
				onDrop: handleMonitorDrop
			});
			dragCancellationListeners.add(clearCancelledHover);
		}
		const unregisterAutoScroll = registerAutoScroll(element);

		const cleanup = dropTargetForElements({
			element: element as HTMLElement,
			canDrop: ({ source }) => canAccept(source.data),
			getIsSticky: () => true,
			getData: () => makeContainer(owner, token, listId),
			onDragEnter: ({ location, source }) => {
				isOver = true;
				element.setAttribute('data-dnd-over', 'true');
				drawContainerIndicator(location, source);
			},
			onDrag: ({ location, source }) => drawContainerIndicator(location, source),
			onDragLeave: () => {
				isOver = false;
				over = null;
				element.removeAttribute('data-dnd-over');
				hideIndicator();
			},
			onDrop: () => {
				isOver = false;
				element.removeAttribute('data-dnd-over');
			}
		});

		return () => {
			cleanup();
			unregisterAutoScroll();
			unlockNativeScroll();
			const isLast = --monitorRefs === 0;
			if (isLast) {
				monitorCleanup?.();
				monitorCleanup = null;
				dragCancellationListeners.delete(clearCancelledHover);
			}
			listElements.delete(element);
			hideIndicator();
			element.removeAttribute('data-dnd-over');
			element.removeAttribute('data-dnd-list');
			if (isLast) cancelActiveDrag(true);
		};
	};

	const item =
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		(itemData: T, _index?: number): Attachment =>
			(element) => {
				const id = getId(itemData);
				element.setAttribute('data-dnd-item', id);

				const itemPayload = (): ItemData => ({
					[DND_MARK]: true,
					[DND_OWNER]: owner,
					instance: token,
					listId,
					itemId: id,
					index: freshIndex(options.items(), id),
					item: itemData
				});

				const gapCenter = (edge: DndEdge): GapLine | undefined => {
					const items = options.items();
					const ti = freshIndex(items, id);
					if (ti === -1) return undefined;
					const neighborItem = items[ti + (isAfter(edge) ? 1 : -1)];
					if (neighborItem === undefined) return undefined;
					const listEl = element.closest('[data-dnd-list]');
					if (!listEl) return undefined;
					const neighbor = [
						...listEl.querySelectorAll(`[data-dnd-item="${CSS.escape(getId(neighborItem))}"]`)
					].find((r) => r.closest('[data-dnd-list]') === listEl);
					return neighbor
						? computeGapLine(
								element.getBoundingClientRect(),
								neighbor.getBoundingClientRect(),
								isHorizLine(edge)
							)
						: undefined;
				};

				const drawItemIndicator = ({
					self,
					source,
					location
				}: {
					self: { data: Record<string | symbol, unknown> };
					source: { data: Record<string | symbol, unknown> };
					location: { current: { dropTargets: Array<{ element: Element }> } };
				}) => {
					if (location.current.dropTargets[0]?.element !== element) return;
					const mode = indicatorMode();
					const draw = mode === true;
					if (!draw) hideIndicator();
					const src = source.data as DragData;
					const data = self.data as TargetData;
					const items = options.items();
					if (src.instance === token && src.itemId === id) {
						if (mode !== false || !over) {
							const from = freshIndex(items, src.itemId);
							if (from !== -1) setOver(from, src, id, data.edge);
						}
						if (draw) hideIndicator();
						return;
					}
					const ti = freshIndex(items, id);
					if (src.instance === token) {
						const from = freshIndex(items, src.itemId);
						if (from === -1 || ti === -1) return;
						const finish = resolveReorder(from, ti, data.edge);
						if (finish === null) {
							setOver(from, src, id, data.edge);
							if (draw) hideIndicator();
							return;
						}
						setOver(finish, src, id, data.edge);
					} else if (ti !== -1) {
						setOver(Math.min(ti + (isAfter(data.edge) ? 1 : 0), items.length), src, id, data.edge);
					}
					if (draw) showIndicatorAt(element, data.physicalEdge, gapCenter(data.edge));
				};

				const cleanup = combine(
					draggable({
						element: element as HTMLElement,
						canDrag: ({ input }) => {
							if (options.disabled?.() || (options.canDrag && !options.canDrag(itemData)))
								return false;
							if (!resolveOpt(options.handle, false)) return true;
							const handle = element.querySelector('[data-dnd-handle]');
							const grabbed = document.elementFromPoint(input.clientX, input.clientY);
							return !!handle && !!grabbed && handle.contains(grabbed);
						},
						getInitialData: (): DragData => ({
							...itemPayload(),
							autoScrollAxis: autoScrollAxis(),
							lifecycle: makeLifecycle(itemData)
						}),
						onGenerateDragPreview: ({ nativeSetDragImage }) => {
							const rect = element.getBoundingClientRect();
							setCustomNativeDragPreview({
								nativeSetDragImage,
								getOffset: pointerOutsideOfPreview({ x: '12px', y: '8px' }),
								render: ({ container }) => {
									const clone = element.cloneNode(true) as HTMLElement;
									clone.style.cssText += `;position:relative;inset:auto;transform:none;width:${Math.min(rect.width, 280)}px;height:${rect.height}px;box-sizing:border-box;margin:0;overflow:hidden;pointer-events:none`;
									container.appendChild(clone);
								}
							});
						},
						onDragStart: ({ source }) => {
							openKeyboardDrag?.cancel();
							const dragData = source.data as DragData;
							activeDrag = { id, item: itemData, lifecycle: dragData.lifecycle, element };
							unlockNativeScroll();
							nativeScrollUnlock = lockNativeScrollAxis(element, autoScrollAxis());
							clippingCache.delete(element);
							const from = freshIndex(options.items(), id);
							if (from !== -1) setOver(from, dragData);
							element.setAttribute('data-dnd-dragging', 'true');
							options.onDragStart?.({ item: itemData, index: from });
						},
						onDrop: () => {
							unlockNativeScroll();
							if (activeDrag?.id === id) activeDrag = null;
							element.removeAttribute('data-dnd-dragging');
						}
					}),
					dropTargetForElements({
						element: element as HTMLElement,
						canDrop: ({ source }) => canAccept(source.data),
						getIsSticky: () => true,
						getData: ({ input }): TargetData => {
							const ax = axis();
							const physical = physicalClosestEdge(element, input, ax);
							return {
								...itemPayload(),
								edge: toLogicalEdge(physical, element, ax),
								physicalEdge: physical
							};
						},
						onDragEnter: (args) => {
							clippingCache.delete(element);
							drawItemIndicator(args);
						},
						onDrag: drawItemIndicator,
						onDragLeave: hideIndicator
					})
				);

				return () => {
					cleanup();
					if (activeDrag?.id === id) unlockNativeScroll();
					clippingCache.delete(element);
					element.removeAttribute('data-dnd-item');
					element.removeAttribute('data-dnd-dragging');
				};
			};

	const cancelActiveDrag = (finalize: boolean): boolean => {
		const drag = activeDrag;
		if (!drag) return false;
		keyboardSession?.close();
		const wasCancelled = drag.lifecycle.isCancelled;
		if (!wasCancelled) {
			drag.lifecycle.isCancelled = true;
			for (const listener of dragCancellationListeners) {
				listener({ instance: token, itemId: drag.id, lifecycle: drag.lifecycle });
			}
			activeDrag = { ...drag };
		}
		drag.element?.removeAttribute('data-dnd-dragging');
		drag.element?.closest('[data-dnd-list]')?.removeAttribute('data-dnd-over');
		over = null;
		isOver = false;
		hideIndicator();
		unlockNativeScroll();
		if (finalize) {
			activeDrag = null;
			endDrag(drag.lifecycle, false);
		}
		return !wasCancelled || finalize;
	};

	return {
		list,
		item,
		cancel: (): boolean => {
			if (keyboardSession) {
				keyboardSession.cancel();
				return true;
			}
			return cancelActiveDrag(false);
		},
		pickUp,
		[DND_KEYBOARD]: keyboardTarget,
		get dragging() {
			return activeDrag && !activeDrag.lifecycle.isCancelled ? activeDrag.id : null;
		},
		get isOver() {
			return isOver;
		},
		get over() {
			return over;
		}
	};
};
