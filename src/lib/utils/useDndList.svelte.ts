import type { Attachment } from 'svelte/attachments';
import { beginDrag, listDrag, type DragList, type DragPlace, type ListDrag } from './listDrag.js';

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

const LIST: unique symbol = Symbol('dnd-list');

/** What the lists of a page say to each other. */
type Peer = DragList<DndSource> & {
	name: string;
	receive: (source: DndSource, index: number) => void;
};
export type DndListController = { readonly [LIST]: Peer };

const resolve = <V>(option: V | (() => V) | undefined, fallback: V): V =>
	typeof option === 'function' ? (option as () => V)() : (option ?? fallback);

/**
 * Makes the children of a container draggable, sortable and droppable across lists, with two
 * attachments: `list` on the container, `item(value)` on each child.
 */
export const useDndList = <T>(options: UseDndListOptions<T>) => {
	const listId = options.id;
	const getId = (item: T): string =>
		options.itemId ? options.itemId(item) : String((item as { id: string | number }).id);
	const indexOf = (id: string) => options.items().findIndex((item) => getId(item) === id);
	const vertical = () => resolve(options.axis, 'vertical') === 'vertical';

	let dragging = $state.raw<string | null>(null);
	let over = $state.raw<DndOver | null>(null);

	const edgeOf = ({ id, after }: DragPlace): DndEdge | null =>
		id === undefined ? null : vertical() ? (after ? 'bottom' : 'top') : after ? 'right' : 'left';

	const self: Peer = {
		name: listId,
		attribute: 'data-dnd-item',
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- read by the gesture only
		elements: new Set(),
		axis: () => (vertical() ? 'y' : 'x'),
		scrolls: () =>
			(({ all: 'both', vertical: 'y', horizontal: 'x' }) as const)[
				resolve(options.autoScrollAxis, 'all')
			],
		ids: () => options.items().map(getId),
		grip: () => resolve(options.handle, false),
		feedback: () => {
			const mode = resolve(options.indicator, true);
			return mode === true ? 'line' : mode ? 'none' : 'live';
		},
		pick: (itemId) => {
			const index = indexOf(itemId);
			const item = options.items()[index];
			return index < 0 || options.disabled?.() || options.canDrag?.(item) === false
				? null
				: { listId, itemId, index, item };
		},
		takes: (source, own) =>
			!options.disabled?.() &&
			(own || (options.accepts?.(source) ?? false)) &&
			(options.canDrop?.(source) ?? true),
		onStart: (source) => {
			dragging = source.itemId;
			options.onDragStart?.({ item: source.item as T, index: source.index });
		},
		onAim: (place, source, element) => {
			for (const list of self.elements)
				if (place && list === element) list.setAttribute('data-dnd-over', 'true');
				else list.removeAttribute('data-dnd-over');
			if (!place) {
				over = null;
				return;
			}
			const { index, id: targetItemId = null } = place;
			const targetEdge = edgeOf(place);
			if (
				over?.source !== source ||
				over.index !== index ||
				over.targetItemId !== targetItemId ||
				over.targetEdge !== targetEdge
			)
				over = { index, source, targetItemId, targetEdge };
		},
		onEnd: (source, to) => {
			dragging = null;
			// Taken out of the list meanwhile, there is nothing left to move.
			const dropped = to !== null && indexOf(source.itemId) >= 0;
			try {
				if (dropped) move(source, to.list as Peer, to.place);
			} finally {
				options.onDragEnd?.({ item: source.item as T, dropped });
			}
		},
		receive: (source, index) =>
			options.onReceive?.({
				item: source.item,
				index: Math.min(index, options.items().length),
				from: source
			})
	};

	const move = (source: DndSource, to: Peer, place: DragPlace) => {
		const items = [...options.items()];
		const from = indexOf(source.itemId);
		if (to !== self) {
			try {
				options.onRemove?.({ item: items[from], index: from, to: { listId: to.name } });
			} finally {
				to.receive(source, place.index);
			}
			return;
		}
		const index = Math.min(place.index, items.length - 1);
		if (index === from) return;
		const [item] = items.splice(from, 1);
		items.splice(index, 0, item);
		options.onReorder?.(items, {
			item,
			from,
			to: index,
			targetItemId: place.id ?? null,
			targetEdge: edgeOf(place)
		});
	};

	const gesture = listDrag(self);
	let keyboard: ListDrag<DndSource> | null = null;

	const pickUp = (itemId: string): DndKeyboardDrag<T> | null => {
		const drag = beginDrag<DndSource>(self, itemId, () => drag?.end(false));
		if (!drag) return null;
		keyboard = drag;
		drag.aim(self, drag.place);
		const canMoveTo = (list?: DndListController) =>
			drag.active && !!list?.[LIST].takes(drag.source, list[LIST] === self);
		return {
			source: drag.source as DndSource<T>,
			get target() {
				return { listId: drag.list.name!, index: drag.place.index };
			},
			get active() {
				return drag.active;
			},
			canMoveTo,
			moveTo: (list, index) => {
				if (!canMoveTo(list)) return false;
				const target = list[LIST];
				const last = target.ids().length - (target === self ? 1 : 0);
				drag.aim(target, { index: Math.max(0, Math.min(Math.trunc(index), last)) });
				return true;
			},
			drop: () => {
				if (!drag.active) return false;
				return drag.end(drag.list.takes(drag.source, drag.list === self));
			},
			cancel: () => void drag.end(false)
		};
	};

	return {
		list: gesture as Attachment<HTMLElement>,
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		item: (value: T, _index?: number): Attachment<HTMLElement> => {
			const id = getId(value);
			return (element) => {
				element.setAttribute('data-dnd-item', id);
				return () => element.removeAttribute('data-dnd-item');
			};
		},
		/** Puts the dragged item back. */
		cancel: (): boolean => {
			if (dragging === null) return false;
			gesture.cancel();
			keyboard?.end(false);
			return true;
		},
		pickUp,
		[LIST]: self,
		get dragging() {
			return dragging;
		},
		get isOver() {
			return over !== null;
		},
		get over() {
			return over;
		}
	};
};
