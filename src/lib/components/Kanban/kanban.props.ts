import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { Colors, Density } from '$lib/types/theme.js';
import type { WithAttachments } from '$lib/types/props.js';
import type { Slot } from '$lib/components/Slot/slot.js';
import type { KanbanThemeProps } from './kanban.theme.js';
import type { WebMCPToolProp } from '$lib/utils/webmcp/webmcp.types.js';
import type { OpenChangeDetails } from '$lib/utils/openChange.js';

/** Minimal card shape; extend it with your own fields and render them via the
 * card snippet. Only `id` is required — `title`/`description` feed the DEFAULT
 * card renderer (which falls back to `id` without a title). */
export type KanbanCard = {
	/** Stable unique id of the card (across the whole board). */
	id: string;
	/** Title rendered by the default card; falls back to `id`. */
	title?: string;
	/** Muted second line rendered by the default card. */
	description?: string;
	/**
	 * The swimlane the card sits in, on a board with `lanes`. A card whose `laneId` is missing or
	 * names no lane shows in the first lane. A move into another lane writes the new id here.
	 * Ignored without `lanes`.
	 */
	laneId?: string;
};

/** One swimlane: a row of the board crossing every column. */
export type KanbanLane = {
	/** Stable unique id of the lane; cards point at it with `laneId`. */
	id: string;
	/** Lane title, shown by the default lane header. */
	title: string;
	/**
	 * Whether the lane is expanded. Set it to control the lane yourself (update it from
	 * `onLaneOpenChange`); leave it out to let the board keep the state, starting from
	 * `defaultOpen`.
	 */
	open?: boolean;
	/**
	 * Initial expanded state when `open` is omitted.
	 * @default true
	 */
	defaultOpen?: boolean;
};

/** Expands and collapses one lane, for a custom `laneHeader`. */
export interface KanbanLaneApi {
	/** Whether the lane is expanded. */
	readonly open: boolean;
	/**
	 * `aria-expanded` and `aria-controls` for the element that toggles the lane: spread them on
	 * your button (`<button {...api.triggerAttributes} onclick={api.toggle}>`).
	 */
	readonly triggerAttributes: { 'aria-expanded': 'true' | 'false'; 'aria-controls': string };
	/** Expands a collapsed lane and collapses an expanded one. Pass the DOM event when there is one. */
	toggle(event?: Event): void;
	/** Expands (`true`) or collapses (`false`) the lane. Pass the DOM event when there is one. */
	setOpen(open: boolean, event?: Event): void;
}

/** Payload passed to the `laneHeader` slot. */
export type KanbanLanePayload<L extends KanbanLane = KanbanLane> = {
	/** The lane being rendered. */
	lane: L;
	/** The lane's position. */
	index: number;
	/** How many cards the lane holds, across every column. */
	count: number;
	/** Whether the lane is expanded. */
	open: boolean;
	/** Expands and collapses the lane. */
	api: KanbanLaneApi;
};

/** Where a card was or went in a move. */
export type KanbanCardPlace = {
	columnId: string;
	/** Position in the column's `cards` array (the data `bind:columns` holds). */
	index: number;
	/** The lane, on a board with `lanes`. */
	laneId?: string;
	/** Position among the column's cards of that lane, on a board with `lanes`. */
	laneIndex?: number;
};

/** One card of a move, with where it was and where it went. */
export type KanbanMovedCard<C extends KanbanCard = KanbanCard> = {
	/** The card as it is after the move (its `laneId` updated after a lane change). */
	card: C;
	from: KanbanCardPlace;
	to: KanbanCardPlace;
};

/**
 * Which cards can be selected: `none` (the default), one at a time, or several at once.
 */
export type KanbanSelectionMode = 'none' | 'single' | 'multiple';

export type KanbanColumnData<C extends KanbanCard = KanbanCard> = {
	/** Stable unique id of the column. */
	id: string;
	/** Column title. */
	title: string;
	/** Cards in the column, in order. */
	cards: C[];
	/** Optional color accent (dot next to the title, driven by tokens). */
	color?: Colors;
	/** Maximum number of cards; a full column rejects incoming drops. */
	limit?: number;
};

/** Payload passed to the `card` slot for each rendered card. */
export type KanbanCardPayload<C extends KanbanCard = KanbanCard> = {
	/** The card being rendered. */
	card: C;
	/** The column the card belongs to. */
	column: KanbanColumnData<C>;
	/** The card's rendered position (follows the live preview unless `indicator` is on). */
	index: number;
	/** The column's rendered position. */
	columnIndex: number;
	/** True for the dragged card. */
	isDragging: boolean;
	/** Ready-made drag grip; renders nothing unless `cardHandle` is on. */
	handle: Snippet;
	/** True while the card is in `selection` (always false with `selectionMode="none"`). */
	selected: boolean;
	/** The lane the card renders in, on a board with `lanes`. */
	lane?: KanbanLane;
};

/** Payload passed to the `columnHeader` and `columnFooter` slots. */
export type KanbanColumnPayload<C extends KanbanCard = KanbanCard> = {
	/** The column being rendered. */
	column: KanbanColumnData<C>;
	/** The column's rendered position. */
	index: number;
};

/** Payload passed to the `column` slot, which composes a whole column. */
export type KanbanColumnContentPayload<C extends KanbanCard = KanbanCard> =
	KanbanColumnPayload<C> & {
		/** The default column header. */
		header: Snippet;
		/** The dnd-wired card list. */
		items: Snippet;
		/** The default column footer. */
		footer: Snippet;
	};

/** Payload passed to the `empty` slot of a column with no cards. */
export type KanbanEmptyPayload<C extends KanbanCard = KanbanCard> = {
	/** The empty column. */
	column: KanbanColumnData<C>;
};

export type KanbanCardMove<C extends KanbanCard = KanbanCard> = {
	/** The card that was dragged or moved (as it is after the move). */
	card: C;
	/**
	 * Where `card` was: its column and its index there. With `lanes`, also `laneId` and
	 * `laneIndex`.
	 */
	from: KanbanCardPlace;
	/** Where `card` went, in the same terms as `from`. */
	to: KanbanCardPlace;
	/** The board state after the move — the same array `bind:columns` receives. */
	columns: KanbanColumnData<C>[];
	/**
	 * Every card that moved, in board order, `card` included. One entry for a single move;
	 * several when `card` was part of a multiple `selection`, which moves along with it.
	 */
	cards: KanbanMovedCard<C>[];
};

export type KanbanColumnMove<C extends KanbanCard = KanbanCard> = {
	column: KanbanColumnData<C>;
	from: number;
	to: number;
};

/** What `accepts` decides on. */
export type KanbanAcceptsPayload<
	C extends KanbanCard = KanbanCard,
	L extends KanbanLane = KanbanLane
> = {
	card: C;
	from: KanbanColumnData<C>;
	to: KanbanColumnData<C>;
	/** The lane the card leaves, on a board with `lanes`. */
	fromLane?: L;
	/** The lane the card would enter, on a board with `lanes`. */
	toLane?: L;
};

/** What `onLaneOpenChange` receives, before the lane opens or closes. */
export type KanbanLaneOpenChange<L extends KanbanLane = KanbanLane> = {
	lane: L;
	index: number;
	/** The requested state. */
	open: boolean;
	/** Why (`trigger-press` from the header, `imperative-action` from `api.setOpen()` without an event); `details.cancel()` keeps the lane as it is. */
	details: OpenChangeDetails;
};

export type KanbanProps<
	C extends KanbanCard = KanbanCard,
	L extends KanbanLane = KanbanLane
> = WithAttachments<
	HTMLAttributes<HTMLDivElement> & {
		/**
		 * The board data. Bindable — the component reassigns it on card and
		 * column moves.
		 */
		columns: KanbanColumnData<C>[];
		/** How this appears to AI agents under `<Theme webmcp>`: nothing to set for it to work, options to refine it, `false` to keep it from agents. */
		tool?: WebMCPToolProp;
		/**
		 * Move policy for cards crossing columns. Return false to reject (no
		 * indicator, drop ignored). Column `limit` is enforced on top of this.
		 * Defaults to allowing every move. With `lanes` it is also asked when a card changes lane
		 * inside its column (`from === to`), and receives `fromLane` and `toLane`. When a multiple
		 * `selection` moves together, every card is asked and one refusal refuses the move.
		 */
		accepts?: (payload: KanbanAcceptsPayload<C, L>) => boolean;
		/**
		 * Called once per completed card move (same-column reorders included), pointer, keyboard or
		 * agent, after `columns` was reassigned — `payload.columns` is the new state. `cards` lists
		 * every card that moved (several when a selection moved together).
		 */
		onCardMove?: (payload: KanbanCardMove<C>) => void;
		/** Called when a column is reordered by dragging its header. */
		onColumnMove?: (payload: KanbanColumnMove<C>) => void;
		/** A card drag started (a pointer drag, or a keyboard pick-up). */
		onCardDragStart?: (payload: { card: C; column: KanbanColumnData<C>; index: number }) => void;
		/** A card drag ended (drop or cancel), after state updates. `dropped` is true when it landed on an accepting column. */
		onCardDragEnd?: (payload: { card: C; dropped: boolean }) => void;
		/**
		 * Swimlanes: rows crossing every column, under one shared header row. Each card names its
		 * lane with `laneId` (cards without a known one show in the first lane), and moving a card
		 * into another lane rewrites its `laneId` in `columns`. A column `limit` counts the column's
		 * cards across all lanes (a WIP limit), so a lane change inside a column is never refused
		 * by it. The board stays one scroll container; give it a height to scroll lanes under the
		 * sticky header row. `columnHeight` and the `column` slot do not apply with lanes.
		 */
		lanes?: L[];
		/**
		 * Called before a lane expands or collapses; `details.cancel()` keeps it as it is. For a
		 * lane with `open` set, update `open` here (the board does not).
		 */
		onLaneOpenChange?: (payload: KanbanLaneOpenChange<L>) => void;
		/**
		 * Custom lane header, replacing the default toggle (chevron, title, count). It receives the
		 * lane, its index, its card count, whether it is open and an `api` to toggle it: render a
		 * button with `{...api.triggerAttributes}` and `onclick={api.toggle}`.
		 */
		laneHeader?: Slot<KanbanLanePayload<L>>;
		/**
		 * Cards take focus and move with the keyboard: the board becomes one tab stop, the arrow keys
		 * move between cards, Space or Enter picks the focused card up, the arrow keys then choose
		 * its column (left/right, mirrored right to left), position (up/down, Home/End) and lane
		 * (up/down past the ends, Page Up/Page Down), Space or Enter drops it and Escape puts it back.
		 * Every step is announced. A keyboard move is held to `disabled`, `canDrag`, `accepts` and
		 * `limit`, and reports through `onCardMove`, as a drag is. Each column (each lane cell with
		 * `lanes`) becomes a listbox of cards: keep interactive controls out of cards.
		 * @default false
		 */
		keyboard?: boolean;
		/**
		 * Whether cards can be selected. ⌘/Ctrl-click toggles a card, Shift-click adds the range from
		 * the last clicked card within its column; with the keyboard, Ctrl/⌘+Space toggles,
		 * Shift+Space and Shift+Arrow add a range, Ctrl/⌘+A selects the column and Escape clears.
		 * Dragging (or keyboard-moving) a selected card moves every selected card with it. A plain
		 * click leaves the selection alone, so card activation is unaffected.
		 * @default 'none'
		 */
		selectionMode?: KanbanSelectionMode;
		/** Bindable ids of the selected cards, in the order they were selected. */
		selection?: string[];
		/** Initially selected card ids when `selection` is omitted. */
		defaultSelection?: string[];
		/** Called after a person changes the selection, with the new ids. Parent updates stay silent. */
		onSelectionChange?: (selection: string[]) => void;
		/**
		 * Columns can be reordered by dragging their header.
		 * @default true
		 */
		sortableColumns?: boolean;
		/**
		 * Disables all dragging — cards and columns render but cannot move.
		 * @default false
		 */
		disabled?: boolean;
		/** Per-card drag gate, checked when a drag is attempted. Return false to keep the card in place. */
		canDrag?: (payload: { card: C; column: KanbanColumnData<C> }) => boolean;
		/**
		 * Cards drag only from an element marked `data-dnd-handle` instead of the
		 * whole card — for cards with interactive content (buttons, links). The
		 * default card renders a grip; custom card snippets must mark their own
		 * handle element.
		 * @default false
		 */
		cardHandle?: boolean;
		/**
		 * Spacing token: header/list/card paddings and gaps. `normal` matches the
		 * previous fixed spacing.
		 * Inherits `Theme.defaultDensity`.
		 */
		density?: Density;
		/**
		 * Fixed column height (any CSS length, e.g. '28rem'). Card lists scroll
		 * inside it, and auto-scroll when a drag hovers near their edges — so
		 * cards can be dropped anywhere in a long column. Columns stretch to the tallest by default. Pass `auto` for individual heights.
		 */
		columnHeight?: string;
		/** Minimum column width (CSS length, default 17rem). Columns share all remaining space. */
		columnMinWidth?: string;
		/** Lines in a default card description. Pass 0 for the entire description. @default 2 */
		descriptionLines?: number;
		/** Let a full-width board scroll across its page gutters, keeping the outer columns aligned. */
		bleed?: boolean;
		/** Show navigation buttons on the sides with more columns. @default false */
		scrollButtons?: boolean;
		/** Fade the edges that have more content. @default false */
		scrollFade?: boolean;
		/**
		 * Keep cards and columns in place while dragging and show the shared
		 * insertion line instead of the default live placeholder preview.
		 * @default false
		 */
		indicator?: boolean;
		/**
		 * Animate FLIP movement in the live preview and the final settling after a
		 * drop. The bound state only changes at drop. Disabled automatically when
		 * the Theme reports reduced motion.
		 * @default true
		 */
		animated?: boolean;
		/** Custom card renderer; the default renders title + description. `index`
		 * is the card's rendered position and `columnIndex` the column's rendered
		 * position (both follow the live preview unless `indicator` is enabled);
		 * `isDragging` identifies the dragged card. `handle` is the
		 * ready-made drag grip (marked data-dnd-handle) — render it wherever the
		 * grip belongs; it renders nothing unless `cardHandle` is on. `selected`
		 * is true for a selected card, and `lane` is its lane on a board with lanes. */
		card?: Slot<KanbanCardPayload<C>>;
		/** Custom column header; the default renders dot + title + count. `index`
		 * is the column's rendered position (follows the live preview unless
		 * `indicator` is enabled). */
		columnHeader?: Slot<KanbanColumnPayload<C>>;
		/** Rendered below the card list (e.g. an "Add card" button). */
		columnFooter?: Slot<KanbanColumnPayload<C>>;
		/**
		 * Full column composition. Receives the column data plus the ready-made
		 * `header`, `items` and `footer` snippets — `items` is the dnd-wired card
		 * list (drop target and selected feedback mode included): render it
		 * wherever cards should live and build any chrome around it, without
		 * recoding the drag machinery. Replaces the default header/items/footer
		 * layout inside the column shell.
		 */
		column?: Slot<KanbanColumnContentPayload<C>>;
		/** Rendered inside an empty column's list (nothing renders by default —
		 * the list keeps its min-height and hover tint as the drop area). */
		empty?: Slot<KanbanEmptyPayload<C>>;
		/** Additional classes for the board container. */
		class?: string;
		/** Bindable reference to the board's root element. */
		ref?: HTMLElement | null;
		/** Theme overrides for the board parts. */
		theme?: KanbanThemeProps;
	}
>;
