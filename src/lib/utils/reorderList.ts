// The items of one list put in another order by their grips. Lists that exchange items, show the new
// order during the drag, or take it from the keyboard, use `useDndList`.
import type { Attachment } from 'svelte/attachments';
import { listDrag } from './listDrag.js';

export type ReorderListOptions<T> = {
	items: () => T[];
	itemId: (item: T) => string;
	/** The attribute that carries the id on the element of an item. */
	attribute: string;
	axis: 'x' | 'y';
	disabled?: () => boolean;
	canDrag?: (item: T) => boolean;
	/** Called on release, when the item has another place. */
	onReorder: (items: T[], detail: { item: T; from: number; to: number }) => void;
};

export const reorderList = <T>(options: ReorderListOptions<T>): Attachment<HTMLElement> => {
	const { attribute, axis, items, itemId } = options;
	const ids = () => items().map(itemId);
	return listDrag<string>({
		attribute,
		elements: new Set(),
		axis: () => axis,
		scrolls: () => axis,
		ids,
		grip: () => true,
		feedback: () => 'line',
		pick: (id) => {
			const item = items()[ids().indexOf(id)];
			return item === undefined || options.disabled?.() || options.canDrag?.(item) === false
				? null
				: id;
		},
		takes: (_, own) => own,
		onEnd: (id, to) => {
			const next = [...items()];
			const from = ids().indexOf(id);
			if (!to || from < 0 || to.place.index === from) return;
			const [item] = next.splice(from, 1);
			next.splice(to.place.index, 0, item);
			options.onReorder(next, { item, from, to: to.place.index });
		}
	});
};
