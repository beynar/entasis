// The drag of an item of a list, within it or to another one. This module owns the gesture, finds
// what the pointer aims at and shows it; a list says what it holds, what it takes, and moves the
// items. The keyboard drives the same drag through `beginDrag`.
import { untrack } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import { hideDropLine, liftCopy, showDropLine, visibleBox, type DragCopy } from './dragCopy.js';
import { dragSession } from './edgeScroll.js';
import { createPointerDrag, type PointerDragActivation } from './pointerDrag.js';

export type DragPlace = {
	/** Where the item would be in the list, itself taken out of it. */
	index: number;
	/** The item aimed at, and on which side of it; the keyboard only knows the index. */
	id?: string;
	after?: boolean;
};

export type DragList<Source = unknown> = {
	name?: string;
	/** The attribute that carries the id on the element of an item. */
	attribute: string;
	/** Where the list is on the page: more than once, for a list shown twice. */
	elements: Set<HTMLElement>;
	axis: () => 'x' | 'y';
	/** The axes that may scroll. */
	scrolls?: () => 'x' | 'y' | 'both';
	ids: () => string[];
	/** Only what has `data-dnd-handle` drags. */
	grip: () => boolean;
	/** `line` shows where the item would land, `live` shows the item there, `none` leaves it to the list. */
	feedback: () => 'line' | 'live' | 'none';
	/** What is dragged, or `null` when this item stays where it is. */
	pick: (id: string) => Source | null;
	takes: (source: Source, own: boolean) => boolean;
	onStart?: (source: Source) => void;
	/** The place aimed at changed; `null` when the pointer went to another list, or let go. */
	onAim?: (place: DragPlace | null, source: Source, element: HTMLElement | undefined) => void;
	/** Moves the item, or puts it back without a `place`. Called once, on the list it comes from. */
	onEnd: (source: Source, to: { list: DragList<Source>; place: DragPlace } | null) => void;
};

/** A finger that rests this long on an item picks it up; one that moves first scrolls. */
const HOLD = 220;
const LIST = 'data-dnd-list';
const DRAGGING = 'data-dnd-dragging';
/** What answers to a press that moves by itself. */
const BUSY =
	'input,textarea,select,[contenteditable]:not([contenteditable="false"]),[draggable="true"]';

const lists = new WeakMap<Element, DragList>();

/** When a press on `grip` is a drag. A grip that never scrolls the page starts under a finger at once. */
export const gripActivation = (event: PointerEvent, grip: Element): PointerDragActivation => ({
	distancePx: 4,
	touchTolerancePx: 8,
	touchDelayMs:
		event.pointerType === 'touch' && getComputedStyle(grip).touchAction === 'none'
			? undefined
			: HOLD
});

/** The element of an item: the outermost one, as an item may hold a list of its own. */
const itemAt = (list: DragList, root: Element, target: Element | null) => {
	let found: HTMLElement | null = null;
	for (let node = target; node && node !== root; node = node.parentElement)
		if (node.hasAttribute(list.attribute)) found = node as HTMLElement;
	return found;
};

const itemsOf = (list: DragList, root: Element) =>
	[...root.querySelectorAll<HTMLElement>(`[${list.attribute}]`)].filter(
		(item) => item.parentElement?.closest(`[${LIST}]`) === root
	);

const itemOf = (list: DragList, root: Element | undefined, id: string | undefined) =>
	root && id !== undefined
		? itemsOf(list, root).find((item) => item.getAttribute(list.attribute) === id)
		: undefined;

export type ListDrag<Source = unknown> = {
	readonly source: Source;
	readonly list: DragList<Source>;
	readonly element: HTMLElement | undefined;
	readonly place: DragPlace;
	readonly active: boolean;
	aim: (list: DragList<Source>, place: DragPlace, element?: HTMLElement) => void;
	/** Ends it: with a drop, where it aims. Whether it landed: a list gone since takes nothing. */
	end: (drop: boolean) => boolean;
};

/** The only drag under way; starting another one puts its item back. */
let current: { home: unknown; stop: () => void } | null = null;

/** Starts a drag, aimed at the place the item has. `stop` ends what drives it, when another starts. */
export const beginDrag = <Source>(
	home: DragList<Source>,
	id: string,
	stop: () => void
): ListDrag<Source> | null => {
	const source = home.pick(id);
	if (source === null) return null;
	current?.stop();
	const own = { home, stop };
	current = own;
	const homeElement = [...home.elements].find((element) => element.isConnected);
	const homeList = home as DragList;
	const mark = (root = homeElement) => itemOf(homeList, root, id)?.setAttribute(DRAGGING, 'true');

	let list = home;
	let element = homeElement;
	let place: DragPlace = { index: home.ids().indexOf(id) };
	let active = true;

	const draw = () => {
		const { index } = place;
		const ids = list.ids();
		const from = list === home ? ids.indexOf(id) : -1;
		const last = ids.length - 1;
		const at = place.id ?? ids[Math.min(index, last)];
		const after = place.id === undefined ? (from < 0 ? index > last : index > from) : place.after!;
		const item = itemOf(list as DragList, element, at);
		if (list.feedback() !== 'line' || index === from || !item) return hideDropLine();
		if (place.id === undefined) item.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
		const beside = itemOf(list as DragList, element, ids[ids.indexOf(at) + (after ? 1 : -1)]);
		showDropLine(element!, item, after, beside ?? null, list.axis());
	};

	mark();
	home.onAim?.(place, source, element);
	home.onStart?.(source);

	return {
		source,
		get list() {
			return list;
		},
		get element() {
			return element;
		},
		get place() {
			return place;
		},
		get active() {
			return active;
		},
		aim: (next, at, root = [...next.elements].find((element) => element.isConnected)) => {
			if (!active) return;
			if (next !== list) list.onAim?.(null, source, element);
			list = next;
			element = root;
			place = at;
			list.onAim?.(place, source, element);
			// An item that went out of view comes back as another element.
			mark();
			draw();
		},
		end: (drop) => {
			if (!active) return false;
			active = false;
			if (current === own) current = null;
			hideDropLine();
			for (const root of home.elements)
				for (const item of root.querySelectorAll(`[${DRAGGING}]`)) item.removeAttribute(DRAGGING);
			list.onAim?.(null, source, element);
			const landed = drop && element?.isConnected !== false;
			home.onEnd(source, landed ? { list, place } : null);
			return landed;
		}
	};
};

/** What the list element carries: the gesture, for each of its items. */
export const listDrag = <Source>(
	home: DragList<Source>
): Attachment<HTMLElement> & { cancel: () => void } => {
	type Held = {
		drag: ListDrag<Source>;
		id: string;
		copy: DragCopy;
		x: number;
		y: number;
		/** Nothing under the pointer takes the item: a release puts it back. */
		refused: boolean;
		stop: () => void;
	};
	let held: Held | null = null;
	const own = home as DragList;

	const pressed = ({ target, currentTarget }: Event) => {
		const root = currentTarget as HTMLElement;
		const element = target as Element;
		const item = itemAt(own, root, element);
		// What is inside a list of its own is that list's to drag.
		if (!item || (element !== item && element.closest(`[${LIST}]`) !== root)) return null;
		const grip = home.grip() ? element.closest('[data-dnd-handle]') : item;
		if (!grip || !item.contains(grip)) return null;
		return { item, grip, id: item.getAttribute(home.attribute)! };
	};

	/** The list under the pointer; `null` when it refuses the item, `undefined` when there is none. */
	const listAt = ({ drag }: Held, hit: Element | null) => {
		const takes = (list: DragList) =>
			list.takes(drag.source, list === own) ? (list as DragList<Source>) : null;
		let refused = false;
		for (let node = hit; node; node = node.parentElement) {
			const list = lists.get(node);
			if (!list) continue;
			const taker = takes(list);
			if (taker) return [taker, node as HTMLElement] as const;
			refused ||= !node.contains(drag.element ?? null);
		}
		// Over an item of another list, as the header of a column: the list it holds.
		for (const node of hit?.closest(`[${own.attribute}]`)?.querySelectorAll(`[${LIST}]`) ?? []) {
			const list = lists.get(node);
			const taker = list && takes(list);
			if (taker) return [taker, node as HTMLElement] as const;
			refused = true;
		}
		return refused ? null : undefined;
	};

	const follow = () => {
		if (!held) return;
		const { drag, copy, id, x, y } = held;
		copy.move(x, y);
		// The list aimed at left the page: the item goes back to its own.
		if (drag.element?.isConnected === false) drag.aim(home, { index: home.ids().indexOf(id) });
		const page = (drag.element?.getRootNode() ?? document) as Document | ShadowRoot;
		const hit = page.elementsFromPoint(x, y).find((node) => !copy.element.contains(node)) ?? null;
		const found = listAt(held, hit);
		held.refused = found === null;
		copy.refuse(held.refused);
		if (found === null) return drag.aim(home, { index: home.ids().indexOf(id) });

		// Beside the lists, the last one aimed at stays.
		const [list, element] = found ?? [drag.list, drag.element];
		if (!element?.isConnected) return;
		const ids = list.ids();
		const from = list === home ? ids.indexOf(id) : -1;
		const vertical = list.axis() === 'y';
		const box = visibleBox(element) ?? element.getBoundingClientRect();
		const px = Math.min(Math.max(x, box.left), box.right);
		const py = Math.min(Math.max(y, box.top), box.bottom);
		// The page may name more than the list holds, as the header of the actions of a table.
		const holds = (node: Element) => {
			const name = node.getAttribute(list.attribute)!;
			return name === id || ids.includes(name);
		};
		let item = element.contains(hit) ? itemAt(list as DragList, element, hit) : null;
		if (!item || !holds(item)) {
			item = null;
			let nearest = Infinity;
			for (const other of itemsOf(list as DragList, element).filter(holds)) {
				const rect = other.getBoundingClientRect();
				const distance = Math.hypot(
					Math.max(rect.left - px, 0, px - rect.right),
					Math.max(rect.top - py, 0, py - rect.bottom)
				);
				if (distance < nearest) [nearest, item] = [distance, other];
			}
		}
		const over = item?.getAttribute(list.attribute);
		if (!item || over == null) return drag.aim(list, { index: 0 }, element);
		const rect = item.getBoundingClientRect();
		const rtl = !vertical && getComputedStyle(element).direction === 'rtl';
		const after = vertical
			? py >= rect.top + rect.height / 2
			: px >= rect.left + rect.width / 2 !== rtl;
		if (over === id) {
			// Over itself: where the list shows it, that is the place it already has there.
			const place = list.feedback() === 'live' && drag.list === list ? drag.place : null;
			return drag.aim(list, place ?? { index: Math.max(from, 0), id, after }, element);
		}
		const gap = ids.indexOf(over) + (after ? 1 : 0);
		drag.aim(list, { index: from >= 0 && from < gap ? gap - 1 : gap, id: over, after }, element);
	};

	const release = (drop: boolean) => {
		if (!held) return;
		const { drag, copy, id, refused, stop } = held;
		held = null;
		stop();
		const { list, element } = drag;
		let landed = false;
		try {
			landed = drag.end(drop && !refused);
		} finally {
			copy.land(
				() =>
					(landed && itemOf(list as DragList, element, id)) ||
					itemOf(
						own,
						[...home.elements].find((root) => root.isConnected),
						id
					)
			);
		}
	};

	const gesture = createPointerDrag<HTMLElement>({
		capture: 'on-activate',
		escape: true,
		suppressClick: true,
		canStart: (event) => {
			const press = !event.defaultPrevented && pressed(event);
			if (!press) return false;
			const busy = (event.target as Element).closest(BUSY);
			return !(busy && press.item.contains(busy)) && home.pick(press.id) !== null;
		},
		activation: (event) => gripActivation(event, pressed(event)!.grip),
		pressed: (event) => pressed(event)!.item,
		onStart: ({ node, startTarget, startX, startY }) => {
			const item = itemAt(own, node, startTarget as Element);
			const id = item?.getAttribute(home.attribute);
			if (!item || id == null) return false;
			// The copy is made first: it shows the item as it was, not as the drag leaves it.
			const copy = liftCopy(item, node, startX, startY, [home.attribute, LIST, DRAGGING]);
			const drag = beginDrag(home, id, gesture.cancel);
			if (!drag) {
				copy.element.remove();
				return false;
			}
			const stop = dragSession({
				element: () => held?.drag.element ?? node,
				pointer: () => {
					const axis = home.scrolls?.() ?? 'both';
					return [axis === 'y' ? null : held!.x, axis === 'x' ? null : held!.y];
				},
				onScroll: follow
			});
			held = { drag, id, copy, x: startX, y: startY, refused: false, stop };
		},
		onMove: ({ x, y }) => {
			if (!held) return;
			Object.assign(held, { x, y });
			follow();
		},
		onEnd: () => release(true),
		onCancel: () => release(false)
	});

	const attachment: Attachment<HTMLElement> = (node) =>
		untrack(() => {
			home.elements.add(node);
			lists.set(node, own);
			node.setAttribute(LIST, home.name ?? '');
			const detach = gesture(node);
			return () => {
				detach?.();
				lists.delete(node);
				node.removeAttribute(LIST);
				home.elements.delete(node);
				// A drag the keyboard drives has nothing left to show where it is.
				queueMicrotask(() => {
					if (current?.home === home && !home.elements.size) current.stop();
				});
			};
		});
	return Object.assign(attachment, { cancel: gesture.cancel });
};
