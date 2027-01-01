// A row of a list moved by its grip. It follows the pointer while the others make room, and the value
// changes once, on release. Escape puts it back.
import { cubicOut } from 'svelte/easing';
import { dragSession } from '$lib/utils/edgeScroll.js';
import { prefersReducedMotion } from '$lib/utils/motion.svelte.js';
import { createPointerDrag } from '$lib/utils/pointerDrag.js';

type RowDragOptions = {
	disabled: () => boolean;
	/** The ids of the rows, in the order of the value. */
	ids: () => string[];
	move: (from: number, to: number) => void;
};

/** The others make room in this time, and the row let go joins its place in the same one. */
const DURATION = 180;

export class JsonRowDrag {
	#options: RowDragOptions;
	/** The row being dragged. */
	id = $state<string | null>(null);
	/** Where it would land. */
	#to = $state(0);
	/** How far it is from that place, in pixels. */
	offset = $state(0);
	#row: HTMLElement | null = null;
	/** From the top of the row to the pointer that holds it. */
	#held = 0;
	#pointer = 0;
	#stop: (() => void) | null = null;

	constructor(options: RowDragOptions) {
		this.#options = options;
	}

	/** The ids in the order shown: with the dragged row where it would land. */
	readonly order = $derived.by(() => {
		const ids = this.#options.ids();
		const { id } = this;
		// The list may have changed meanwhile, and the row be gone from it.
		if (id === null || !ids.includes(id)) return ids;
		const others = ids.filter((other) => other !== id);
		return [...others.slice(0, this.#to), id, ...others.slice(this.#to)];
	});

	readonly flip = (id: string) => ({
		duration: id === this.id || prefersReducedMotion() ? 0 : DURATION,
		easing: cubicOut
	});

	/**
	 * For the list: a row changes place in the page as it is dragged, and would lose the pointer if
	 * its own grip held it.
	 */
	readonly list = createPointerDrag<HTMLUListElement>({
		capture: 'on-activate',
		escape: true,
		suppressClick: true,
		disabled: () => this.#options.disabled(),
		// A list inside a row has grips of its own.
		canStart: ({ target, currentTarget }) =>
			(target as Element).closest('[data-dnd-handle]')?.closest('ul') === currentTarget,
		pressed: ({ target }) => (target as Element).closest('li')!,
		shouldActivate: ({ deltaX, deltaY }) => Math.hypot(deltaX, deltaY) > 4,
		onStart: ({ node, startTarget, startY, y }) => {
			const row = (startTarget as Element).closest('li');
			if (!row) return false;
			const id = this.#options.ids()[[...node.children].indexOf(row)];
			if (id === undefined) return false;
			this.#row = row;
			this.#held = startY - row.getBoundingClientRect().top;
			this.#pointer = y;
			this.#place();
			this.id = id;
			this.#stop = dragSession({
				element: () => row,
				pointer: () => [null, this.#pointer],
				onScroll: this.#place
			});
		},
		onMove: ({ y }) => {
			this.#pointer = y;
			this.#place();
		},
		onEnd: () => {
			const ids = this.#options.ids();
			const from = ids.indexOf(this.id!);
			const to = Math.min(this.#to, ids.length - 1);
			this.#release();
			if (from >= 0) this.#options.move(from, to);
		},
		onCancel: () => this.#release()
	});

	/**
	 * Reads the rows as they are laid out, whatever is moving on screen: the dragged one goes after
	 * each row whose middle its top has passed.
	 */
	#place = () => {
		const row = this.#row;
		const list = row?.parentElement;
		if (!row || !list) return;
		const room = list.offsetHeight - row.offsetHeight;
		const y = this.#pointer - this.#held - list.getBoundingClientRect().top;
		const top = Math.min(Math.max(y, 0), room);
		let place = 0;
		let start = 0;
		let above = 0;
		for (const other of list.children as HTMLCollectionOf<HTMLElement>) {
			if (other === row) continue;
			const height = other.offsetHeight;
			if (top > above + height / 2) {
				place++;
				start = above + height;
			}
			above += height;
		}
		this.#to = place;
		this.offset = top - start;
	};

	#release() {
		this.#stop?.();
		this.#stop = null;
		const content = this.#row?.firstElementChild;
		if (content && this.offset && !prefersReducedMotion())
			content.animate([{ transform: `translateY(${this.offset}px)` }, { transform: 'none' }], {
				duration: DURATION,
				easing: 'cubic-bezier(0.33, 1, 0.68, 1)'
			});
		this.#row = null;
		this.id = null;
		this.offset = 0;
	}
}
