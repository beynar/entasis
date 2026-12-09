import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { Colors, Density } from '$lib/types/theme.js';
import type { WithAttachments } from '$lib/types/props.js';
import type { Slot } from '$lib/components/Slot/slot.js';
import type { WebMCPToolProp } from '$lib/utils/webmcp/webmcp.types.js';
import type { DndGridThemeProps } from './dndGrid.theme.js';
import type {
	DndGridCollision,
	DndGridCompact,
	DndGridConstraint,
	DndGridDeriveFn,
	DndGridHandle,
	DndGridItem,
	DndGridRect
} from './dndGrid.engine.js';
import type { DndGridOptimizeOptions } from './dndGrid.optimize.js';

export type {
	DndGridBreakpointEntry,
	DndGridCollision,
	DndGridCompact,
	DndGridConstraint,
	DndGridConstraintContext,
	DndGridDeriveFn,
	DndGridHandle,
	DndGridItem,
	DndGridRect
} from './dndGrid.engine.js';
export type {
	DndGridOptimizeOptions,
	DndGridOptimizeScore,
	DndGridOptimizeStrategy,
	DndGridOptimizeWeights
} from './dndGrid.optimize.js';

/** Visual style of the background cell guides. */
export type DndGridGuideVariant = 'cells' | 'lines' | 'dots';

/** A fixed number, or a map from minimum grid width in px to a value (e.g. `{ 0: 1, 640: 6, 1024: 12 }`). */
export type DndGridResponsiveValue = number | Readonly<Record<number, number>>;

/** Why the layout changed. */
export type DndGridChangeReason =
	/** A person or an agent moved an item (pointer or keyboard). */
	| 'move'
	/** A person or an agent resized an item. */
	| 'resize'
	/** Something dragged from outside the page or the grid was dropped (`onDrop`). */
	| 'drop'
	/** `api.add`. */
	| 'add'
	/** `api.remove`, or the item snippet's `remove`. */
	| 'remove'
	/** `api.update`. */
	| 'update'
	/** An item dragged out of this grid landed in another grid of the same `group`. */
	| 'transfer-out'
	/** An item dragged from another grid of the same `group` landed here. */
	| 'transfer-in';

export type DndGridChangeDetails<I extends DndGridItem = DndGridItem> = {
	reason: DndGridChangeReason;
	/** The item that moved, was resized, added, dropped, transferred or removed, as it is now. */
	item: I;
	/** The new layout, as `onValueChange` receives it. */
	value: I[];
	/** The column count the change was made at (with responsive `columns`, the current one). */
	columns: number;
};

/** Where the gesture came from. */
export type DndGridSource = 'pointer' | 'keyboard';

export type DndGridDragPayload<I extends DndGridItem = DndGridItem> = {
	/** The item, at the place it started from. */
	item: I;
	/** The place it would land on now (at the start: where it is). */
	target: DndGridRect;
	/** The layout as it would be after a drop here. */
	layout: I[];
	source: DndGridSource;
};

export type DndGridDragEndPayload<I extends DndGridItem = DndGridItem> = DndGridDragPayload<I> & {
	/** False when the gesture was cancelled (Escape, Tab, or released where nothing changes). */
	dropped: boolean;
};

export type DndGridResizePayload<I extends DndGridItem = DndGridItem> = DndGridDragPayload<I> & {
	/** The edge or corner being dragged (`bottom-end` from the keyboard). */
	handle: DndGridHandle;
};

export type DndGridResizeEndPayload<I extends DndGridItem = DndGridItem> =
	DndGridResizePayload<I> & { dropped: boolean };

export type DndGridDropPayload<I extends DndGridItem = DndGridItem> = DndGridRect & {
	/** The drop event: read what was dragged from `event.dataTransfer`. */
	event: DragEvent;
	/** The layout with the dropped item's place made (without the item). */
	layout: I[];
};

export type DndGridItemPayload<I extends DndGridItem = DndGridItem> = {
	item: I;
	/** Position in reading order (by row, then column). */
	index: number;
	/** Active column count at the grid's current width. */
	columns: number;
	/** Being dragged with the pointer. */
	dragging: boolean;
	/** Being resized with the pointer. */
	resizing: boolean;
	/** Picked up with the keyboard. */
	grabbed: boolean;
	/** The item can be dragged (not `static`, `readOnly` or `draggable: false`). */
	draggable: boolean;
	/**
	 * The ready-made drag grip (`data-dnd-grid-handle`): render it where the grip belongs. With
	 * `handle` on, the item drags only from it (or from any element you mark `data-dnd-grid-handle`).
	 */
	handle: Snippet;
	/** Removes the item from the layout (reason `remove`). */
	remove: () => void;
};

export type DndGridPlaceholderPayload<I extends DndGridItem = DndGridItem> = {
	/** The item being moved or resized, or `null` for something dragged from outside. */
	item: I | null;
	/** Where it would land. */
	rect: DndGridRect;
};

export type DndGridResizeHandlePayload<I extends DndGridItem = DndGridItem> = {
	handle: DndGridHandle;
	item: I;
};

/** An item to add: its place is optional (the first free place fits it in). */
export type DndGridNewItem<I extends DndGridItem = DndGridItem> = Omit<I, 'x' | 'y'> &
	Partial<Pick<I, 'x' | 'y'>>;

/** What `bind:api` gives. */
export type DndGridApi<I extends DndGridItem = DndGridItem> = {
	/** The layout shown now, at the current column count. */
	readonly layout: readonly I[];
	/** The current column count. */
	readonly columns: number;
	/**
	 * Adds an item. Without `x` and `y` it takes the first free place; with them, the items there
	 * are pushed. Returns the item as placed, or `null` when it does not fit (`maxRows`, `block`).
	 */
	add: (item: DndGridNewItem<I>) => I | null;
	/** Removes an item. Returns false when there is no such item. */
	remove: (id: string) => boolean;
	/**
	 * Changes an item (fields, place or size); a new place or size pushes what it lands on.
	 * Returns false when there is no such item or the change does not fit.
	 */
	update: (id: string, patch: Partial<I>) => boolean;
	/** The first free place for a `w` × `h` item, or `null` when none is left. */
	findSpace: (size: { w: number; h: number }) => { x: number; y: number } | null;
	/**
	 * Automagically packs items to eliminate holes and (unless `resize: false`) balances and
	 * expands item sizes to fill leftover gaps, respecting `static`, `draggable`, `resizable`,
	 * `minW`/`maxW`/`minH`/`maxH`, `maxRows` and constraints. Fires `onValueChange` when changed.
	 */
	optimize: (options?: DndGridOptimizeOptions) => Promise<I[]>;
	/**
	 * Clears user-owned responsive overrides (`at[cols]`) for a specific column count, or for all
	 * narrower breakpoints when omitted, so they derive cleanly from wider breakpoints again.
	 */
	reset: (columns?: number) => void;
	/** Whether the given column count (default: the active one) has user-owned overrides in `at`. */
	isOwned: (columns?: number) => boolean;
	/** Moves focus to an item. */
	focus: (id: string) => void;
};

export type DndGridProps<I extends DndGridItem = DndGridItem> = WithAttachments<
	Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'children' | 'ondrop'> & {
		/**
		 * The layout: one entry per item, `{ id, x, y, w, h }` in cells, plus your own fields.
		 * Bindable; reassigned once per finished gesture, never during it.
		 */
		value?: I[];
		/** The initial layout when `value` is not bound. */
		defaultValue?: I[];
		/** After a person, an agent or `api` changed the layout. Parent updates stay silent. */
		onValueChange?: (value: I[]) => void;
		/** With `onValueChange`: which item changed and why (moved, resized, dropped, …). */
		onItemChange?: (details: DndGridChangeDetails<I>) => void;

		/**
		 * The number of columns (default 12), or a map from a minimum grid width in px to a column
		 * count: `{ 0: 1, 640: 6, 1024: 12 }`. The widest count is where items' own `x`, `y`, `w`,
		 * `h` apply; narrower counts read `item.at[count]` or cascade-derive via row-flow.
		 */
		columns?: DndGridResponsiveValue;
		/** Height of one row, in px, or a breakpoint map `{ 0: 56, 768: 64 }`. Default 64. */
		rowHeight?: DndGridResponsiveValue;
		/** Space between cells, in px, or a breakpoint map `{ 0: 8, 768: 12 }`. Default from `density`. */
		gap?: DndGridResponsiveValue;
		/** Custom derivation strategy for narrower responsive breakpoints (defaults to row-flow). */
		derive?: DndGridDeriveFn<I>;
		/** Spacing scale: the gap (unless `gap` is set) and the default item's padding. */
		density?: Density;
		/** The most rows the grid holds; moves and resizes stop there. Default unbounded. */
		maxRows?: number;
		/** How items pack after a change. Default `vertical`. */
		compact?: DndGridCompact;
		/** What happens when an item lands on another. Default `push`. */
		collision?: DndGridCollision;
		/** Rules every moved or resized item obeys (`dndGridSnap`, `dndGridRegion`, `dndGridAspectRatio` or your own). */
		constraints?: readonly DndGridConstraint[];
		/** The resize handles of every item. Default `['bottom-end']`. */
		resizeHandles?: readonly DndGridHandle[];
		/** Items can be dragged. Default true. */
		draggable?: boolean;
		/** Items can be resized. Default true. */
		resizable?: boolean;
		/**
		 * Nothing moves or resizes: no handles, no drags, no drops; items stay focusable and the
		 * keyboard says they cannot move.
		 */
		readOnly?: boolean;
		/**
		 * Items drag only from an element marked `data-dnd-grid-handle` (the item payload's
		 * `handle`), for items full of controls. Pass `'touch'` to require the grip only on touch
		 * pointers (keeping vertical page scroll smooth) while allowing free drag with a mouse.
		 * Default false: the whole item drags, except from buttons, links, fields and
		 * `[data-dnd-grid-cancel]`.
		 */
		handle?: boolean | 'touch';
		/** Item chrome: a raised surface (default) or nothing, for items that bring their own card. */
		variant?: 'surface' | 'plain';
		/** Semantic color for the drop indicator placeholder and keyboard-grabbed ring. */
		color?: Colors;
		/** The cell guides: while an item moves (default), always, or never. */
		guides?: 'interacting' | 'always' | 'none';
		/** How guides are drawn: rounded cells (default), continuous gap-centered hairlines, or intersection dots. */
		guideVariant?: DndGridGuideVariant;
		/** Items glide to their new place. Default true; off under reduced motion. */
		animated?: boolean;
		/** Scroll the page (or the scrolling ancestor) while dragging near its edge. Default true. */
		autoScroll?: boolean;
		/** Accessible name of the grid. Default "Grid layout" in the active locale. */
		label?: string;

		/**
		 * Grids sharing a group name trade items: drag one out of this grid and drop it in another.
		 * The source reports `onItemChange` with `transfer-out`, the target `transfer-in`.
		 */
		group?: string;
		/** Whether this grid takes an item dragged from another grid of its `group`. Default yes. */
		accepts?: (payload: { item: DndGridItem }) => boolean;

		/**
		 * Whether this grid takes what is being dragged over it from outside (native drag and
		 * drop: files, a palette of widgets): `false` refuses, `true` takes it as a 2 × 2 item, or
		 * give its size. Without it, nothing from outside drops in.
		 */
		acceptDrop?: (event: DragEvent) => boolean | { w: number; h: number };
		/**
		 * Something from outside was dropped at `x`, `y` with size `w` × `h`. Return the new item
		 * (any new `id` and fields) to add it, or nothing to add it yourself. Its place and size
		 * default to the drop's; a `w` and `h` of its own (read from the dropped data, which
		 * `acceptDrop` cannot see) win, and what it lands on makes room.
		 */
		onDrop?: (
			payload: DndGridDropPayload<I>
		) => (Omit<I, keyof DndGridRect> & Partial<DndGridRect>) | null | undefined | void;

		/** A drag began (pointer or keyboard pick-up). */
		onDragStart?: (payload: DndGridDragPayload<I>) => void;
		/** The drag aims at a new place. */
		onDrag?: (payload: DndGridDragPayload<I>) => void;
		/** The drag ended, after `value` changed. */
		onDragEnd?: (payload: DndGridDragEndPayload<I>) => void;
		/** A resize began. */
		onResizeStart?: (payload: DndGridResizePayload<I>) => void;
		/** The resize aims at a new size. */
		onResize?: (payload: DndGridResizePayload<I>) => void;
		/** The resize ended, after `value` changed. */
		onResizeEnd?: (payload: DndGridResizeEndPayload<I>) => void;
		/** The column count changed (responsive `columns`). */
		onColumnsChange?: (columns: number) => void;

		/** An item's content: a string, or a snippet. Default: the item's `label` or `id`. */
		item?: Slot<DndGridItemPayload<I>>;
		/** Replaces the drop placeholder drawn where the item would land. */
		placeholder?: Snippet<[DndGridPlaceholderPayload<I>]>;
		/** Replaces the look of each resize handle (the handle element stays the grid's). */
		resizeHandle?: Snippet<[DndGridResizeHandlePayload<I>]>;
		/** Shown when the layout is empty. */
		empty?: Slot;

		/** Bindable: add, remove, update and focus items, find free space. */
		api?: DndGridApi<I>;
		/** How this appears to AI agents under `<Theme webmcp>`: nothing to set for it to work, options to refine it, `false` to keep it from agents. */
		tool?: WebMCPToolProp;
		/** Bindable reference to the grid's root element. */
		ref?: HTMLElement | null;
		/** Classes for the root element. */
		class?: string;
		/** Theme overrides for the grid's parts (`root`, `item`, `placeholder`, `handle`, …). */
		theme?: DndGridThemeProps;
	}
>;
