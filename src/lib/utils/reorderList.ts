// The items of one list put in another order by their grips, with a pointer: a line shows where the
// item would land, a copy of it follows the pointer. Lists that exchange items, or take their order
// from the keyboard, use `useDndList`.
import type { Attachment } from 'svelte/attachments';
import { dragSession } from './edgeScroll.js';
import { createPointerDrag } from './pointerDrag.js';

export type ReorderListOptions<T> = {
	items: () => T[];
	itemId: (item: T) => string;
	/** The attribute that carries the id on the element of an item, a child of the list. */
	attribute: string;
	axis: 'x' | 'y';
	disabled?: () => boolean;
	canDrag?: (item: T) => boolean;
	/** Called on release, when the item has another place. */
	onReorder: (items: T[], detail: { item: T; from: number; to: number }) => void;
};

const LINE = 2;
const float = (element: HTMLElement, style: string) => {
	element.inert = true;
	element.setAttribute('aria-hidden', 'true');
	element.style.cssText += `;position:fixed;z-index:2147483647;pointer-events:none;${style}`;
	return document.body.appendChild(element);
};

export const reorderList = <T>(options: ReorderListOptions<T>): Attachment<HTMLElement> => {
	const { attribute, axis } = options;
	const [start, end, size, crossStart, crossSize] =
		axis === 'y'
			? (['top', 'bottom', 'height', 'left', 'width'] as const)
			: (['left', 'right', 'width', 'top', 'height'] as const);

	return (list) => {
		const children = () => [...list.children] as HTMLElement[];
		const elementAt = (target: Element | null) =>
			children().find((child) => child.hasAttribute(attribute) && child.contains(target));
		const elementOf = (item: T | undefined) =>
			item === undefined
				? undefined
				: children().find((child) => child.getAttribute(attribute) === options.itemId(item));
		const indexOf = (id: string | null | undefined) =>
			options.items().findIndex((item) => options.itemId(item) === id);

		let dragged: { id: string; to: number; copy: HTMLElement; line: HTMLElement } | null = null;
		let x = 0;
		let y = 0;
		let stop: (() => void) | null = null;

		const aim = () => {
			if (!dragged) return;
			const { id, copy, line } = dragged;
			copy.style.transform = `translate(${x + 12}px, ${y + 8}px)`;
			const from = indexOf(id);
			// A row out of view comes back as another element.
			const source = elementOf(options.items()[from]);
			source?.setAttribute('data-dnd-dragging', 'true');

			// Beside the list, the item at the same height is the one aimed at. Beyond it, or over what
			// covers it, the last one stays.
			const box = list.getBoundingClientRect();
			const within = (at: number, low: number, high: number) =>
				Math.min(Math.max(at, Math.max(low, 0) + 1), high - 1);
			const over = elementAt(
				(list.getRootNode() as Document | ShadowRoot).elementFromPoint(
					within(x, box.left, Math.min(box.right, window.innerWidth)),
					within(y, box.top, Math.min(box.bottom, window.innerHeight))
				)
			);
			const index = indexOf(over?.getAttribute(attribute));
			if (over && index >= 0) {
				const rect = over.getBoundingClientRect();
				const beyond = (axis === 'y' ? y : x) >= rect[start] + rect[size] / 2;
				const reversed = axis === 'x' && getComputedStyle(list).direction === 'rtl';
				const gap = index + (beyond === reversed ? 0 : 1);
				dragged.to = gap > from ? gap - 1 : gap;

				const place = beyond ? rect[end] : rect[start];
				const other = elementOf(options.items()[beyond === reversed ? index - 1 : index + 1]);
				const near = other?.getBoundingClientRect()[beyond ? start : end] ?? place;
				line.style[start] = `${(place + near - LINE) / 2}px`;
				line.style[crossStart] = `${box[crossStart]}px`;
				line.style[crossSize] = `${box[crossSize]}px`;
				line.style.display = dragged.to === from ? 'none' : 'block';
			}
		};

		const release = () => {
			stop?.();
			stop = null;
			dragged?.copy.remove();
			dragged?.line.remove();
			dragged = null;
			for (const child of list.children) child.removeAttribute('data-dnd-dragging');
		};

		const drag = createPointerDrag<HTMLElement>({
			disabled: () => options.disabled?.() ?? false,
			canStart: ({ target }) => {
				const element = elementAt(target as Element);
				// A list inside an item has grips of its own.
				const grip = (target as Element).closest('[data-dnd-handle]');
				if (!element || grip?.closest(`[${attribute}]`) !== element) return false;
				const item = options.items()[indexOf(element.getAttribute(attribute))];
				return item !== undefined && (options.canDrag?.(item) ?? true);
			},
			shouldActivate: ({ deltaX, deltaY }) => Math.hypot(deltaX, deltaY) > 4,
			onStart: (payload) => {
				const element = elementAt(payload.startTarget as Element);
				const id = element?.getAttribute(attribute);
				if (!element || id == null) return false;
				const { width, height } = element.getBoundingClientRect();
				const { font, color } = getComputedStyle(element);
				const copy = float(
					element.cloneNode(true) as HTMLElement,
					`inset:0 auto auto 0;margin:0;width:${Math.min(width, 280)}px;height:${height}px;min-width:0;box-sizing:border-box;overflow:hidden;opacity:0.9;font:${font};color:${color};border-radius:var(--radius-md);background:var(--color-surface)`
				);
				copy.classList.add('lift-2');
				const line = float(
					document.createElement('div'),
					`${size}:${LINE}px;border-radius:9999px;background:var(--color-primary);display:none`
				);
				line.setAttribute('data-dnd-indicator', '');
				dragged = { id, to: indexOf(id), copy, line };
				stop = dragSession({
					element: list,
					pointer: () => (axis === 'y' ? [null, y] : [x, null]),
					onScroll: aim,
					onEscape: drag.cancel
				});
			},
			onMove: (payload) => {
				({ x, y } = payload);
				aim();
			},
			onEnd: () => {
				const items = [...options.items()];
				const from = indexOf(dragged?.id);
				const to = dragged?.to ?? from;
				release();
				if (from < 0 || to === from) return;
				const [item] = items.splice(from, 1);
				items.splice(to, 0, item);
				options.onReorder(items, { item, from, to });
			},
			onCancel: release
		});
		return drag(list);
	};
};
