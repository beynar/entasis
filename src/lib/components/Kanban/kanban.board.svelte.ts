// The board behind a Kanban: one place for what every input shares. A pointer drop, a keyboard
// drop and an agent's `move_card` all resolve through `check` (canDrag, accepts, limit) and
// `move` (one `columns` reassignment, one `onCardMove`), so the three can never disagree. It also
// owns the selection, the lanes' open state and the keyboard (roving focus, pick-up sessions and
// their announcements). Internal: the public surface is the Kanban props.
import { tick } from 'svelte';
import type { Messages } from '$lib/i18n/en.js';
import type { DndKeyboardDrag, DndListController } from '$lib/utils/useDndList.svelte.js';
import { useLiveAnnouncer } from '$lib/utils/useLiveAnnouncer.svelte.js';
import { createBindableValue } from '$lib/utils/state.svelte.js';
import { createOpenChangeDetails, type OpenChangeInit } from '$lib/utils/openChange.js';
import { createTypeahead } from '$lib/utils/typeahead.js';
import type {
	KanbanCard,
	KanbanCardMove,
	KanbanCardPlace,
	KanbanColumnData,
	KanbanLane,
	KanbanLaneApi,
	KanbanMovedCard,
	KanbanProps,
	KanbanSelectionMode
} from './kanban.props.js';

/** What the board reads from the component, through getters so it stays reactive. */
export type KanbanBoardOptions<C extends KanbanCard, L extends KanbanLane> = {
	readonly uid: string;
	readonly root: HTMLElement | null;
	readonly columns: KanbanColumnData<C>[];
	setColumns(next: KanbanColumnData<C>[]): void;
	/** The columns in rendered order (follows a column drag's preview). */
	readonly renderedColumns: KanbanColumnData<C>[];
	readonly lanes: L[] | undefined;
	readonly disabled: boolean;
	readonly keyboard: boolean;
	readonly selectionMode: KanbanSelectionMode;
	readonly selection: string[] | undefined;
	setSelection(next: string[]): void;
	readonly defaultSelection: string[] | undefined;
	readonly messages: Messages;
	readonly accepts: KanbanProps<C, L>['accepts'];
	readonly canDrag: KanbanProps<C, L>['canDrag'];
	readonly onCardMove: KanbanProps<C, L>['onCardMove'];
	readonly onSelectionChange: KanbanProps<C, L>['onSelectionChange'];
	readonly onLaneOpenChange: KanbanProps<C, L>['onLaneOpenChange'];
};

/** Where a card sits now. */
type CardLocation<C extends KanbanCard> = {
	card: C;
	column: KanbanColumnData<C>;
	/** The column's position in `columns`. */
	columnIndex: number;
	/** Position in the column's `cards`. */
	index: number;
	/** The lane it renders in (null without lanes). */
	laneId: string | null;
	/** Position among the column's cards of that lane (equals `index` without lanes). */
	laneIndex: number;
};

/** A drop target: a column, and its lane on a board with lanes. */
export type KanbanCellTarget = { columnId: string; laneId: string | null };

/** Why a target refuses: `full` (the column `limit`), `refused` (`accepts`), `missing` (no such card or column). */
export type KanbanCheck = 'ok' | 'full' | 'refused' | 'missing';

type CellController = DndListController & {
	pickUp: (itemId: string) => DndKeyboardDrag | null;
};

const cellKey = (columnId: string, laneId: string | null) =>
	laneId === null ? columnId : `${columnId}\u0000${laneId}`;

export class KanbanBoard<C extends KanbanCard, L extends KanbanLane> {
	readonly opts: KanbanBoardOptions<C, L>;

	/** Lanes are on with a non-empty `lanes` array. */
	readonly lanesOn = $derived.by(() => (this.opts.lanes?.length ?? 0) > 0);
	readonly #laneIds = $derived.by(
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- rebuilt as a whole per lanes snapshot
		() => new Set((this.opts.lanes ?? []).map((lane) => lane.id))
	);
	/** Cards take focus: with `keyboard`, or a selection mode (selection keys need focus). */
	readonly focusable = $derived.by(() => this.opts.keyboard || this.opts.selectionMode !== 'none');
	readonly selectable = $derived.by(() => this.opts.selectionMode !== 'none');

	/** Every card's current place, rebuilt when `columns` changes. */
	readonly #locations = $derived.by(() => {
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- rebuilt as a whole per columns snapshot
		const map = new Map<string, CardLocation<C>>();
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- local per-cell counters
		const laneCounts = new Map<string, number>();
		this.opts.columns.forEach((column, columnIndex) => {
			column.cards.forEach((card, index) => {
				const laneId = this.laneOf(card);
				const key = cellKey(column.id, laneId);
				const laneIndex = laneCounts.get(key) ?? 0;
				laneCounts.set(key, laneIndex + 1);
				map.set(card.id, { card, column, columnIndex, index, laneId, laneIndex });
			});
		});
		return map;
	});

	// --- Selection -------------------------------------------------------------------------------
	readonly #selection: { value: string[] };
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- rebuilt as a whole per selection snapshot
	readonly #selected = $derived.by(() => new Set(this.selection));
	#anchorId: string | null = null;

	// --- Drag carry ------------------------------------------------------------------------------
	/** Ids moving with the current drag, the dragged card first. Empty when no drag runs. */
	carried = $state.raw<string[]>([]);

	// --- Lanes -----------------------------------------------------------------------------------
	#laneOpen = $state<Record<string, boolean>>({});

	// --- Keyboard --------------------------------------------------------------------------------
	/** The card holding the board's tab stop (the last focused one). */
	activeId = $state<string | null>(null);
	#session: DndKeyboardDrag | null = null;
	#aim: (KanbanCellTarget & { index: number }) | null = null;
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- a registry of mounted lists, never rendered
	readonly #cells = new Map<string, CellController>();
	readonly announcer;
	readonly instructionsId: string;
	readonly #typeahead;
	#typeaheadCell: KanbanCellTarget | null = null;

	constructor(opts: KanbanBoardOptions<C, L>) {
		this.opts = opts;
		this.#selection = createBindableValue(
			() => opts.selection,
			(next) => opts.setSelection(next),
			() => opts.defaultSelection ?? []
		);
		this.announcer = useLiveAnnouncer(opts.uid, 'kanban-live');
		this.instructionsId = `${opts.uid}-kanban-instructions`;
		this.#typeahead = createTypeahead<C>({
			getItems: () => (this.#typeaheadCell ? this.cellCards(this.#typeaheadCell) : []),
			getText: (card) => this.cardElement(card.id)?.textContent ?? card.title ?? card.id,
			getCurrentIndex: () => {
				const cell = this.#typeaheadCell;
				if (!cell || !this.activeId) return -1;
				return this.cellCards(cell).findIndex((card) => card.id === this.activeId);
			},
			onMatch: (_index, card) => this.focusCard(card.id)
		});
	}

	// --- Model -----------------------------------------------------------------------------------

	/** The lane a card renders in: its `laneId` when it names a lane, else the first lane. */
	laneOf(card: C): string | null {
		if (!this.lanesOn) return null;
		if (card.laneId !== undefined && this.#laneIds.has(card.laneId)) return card.laneId;
		return this.opts.lanes![0].id;
	}

	locate(cardId: string): CardLocation<C> | undefined {
		return this.#locations.get(cardId);
	}

	column(columnId: string): KanbanColumnData<C> | undefined {
		return this.opts.columns.find((column) => column.id === columnId);
	}

	lane(laneId: string | null): L | undefined {
		if (laneId === null) return undefined;
		return this.opts.lanes?.find((lane) => lane.id === laneId);
	}

	/** The cards of one cell, in order: the column's cards, or those of one lane. */
	cellCards({ columnId, laneId }: KanbanCellTarget): C[] {
		const column = this.column(columnId);
		if (!column) return [];
		if (laneId === null || !this.lanesOn) return column.cards;
		return column.cards.filter((card) => this.laneOf(card) === laneId);
	}

	/** How many cards a lane holds across the board. */
	laneCount(laneId: string): number {
		let count = 0;
		for (const location of this.#locations.values()) if (location.laneId === laneId) count += 1;
		return count;
	}

	#movable(location: CardLocation<C>): boolean {
		if (this.opts.disabled) return false;
		return this.opts.canDrag?.({ card: location.card, column: location.column }) ?? true;
	}

	/**
	 * The cards a drag of `primaryId` carries: the movable selected cards, in board order with the
	 * dragged card included, when it is part of a multiple selection; else just the dragged card.
	 */
	carryFor(primaryId: string): string[] {
		if (
			this.opts.selectionMode !== 'multiple' ||
			!this.#selected.has(primaryId) ||
			this.#selected.size < 2
		) {
			return [primaryId];
		}
		const locations = this.selection
			.map((id) => this.#locations.get(id))
			.filter(
				(location): location is CardLocation<C> =>
					!!location && (location.card.id === primaryId || this.#movable(location))
			)
			.sort((a, b) => a.columnIndex - b.columnIndex || a.index - b.index);
		return locations.map((location) => location.card.id);
	}

	beginCarry(primaryId: string) {
		const ids = this.carryFor(primaryId);
		this.carried = [primaryId, ...ids.filter((id) => id !== primaryId)];
	}

	endCarry() {
		if (this.carried.length) this.carried = [];
	}

	/** Carried along by the current drag, the dragged card itself excepted. */
	isCarried(cardId: string): boolean {
		return this.carried.length > 1 && this.carried[0] !== cardId && this.carried.includes(cardId);
	}

	/** The cards that move with `primaryId` right now: the active carry, or a fresh one. */
	#moving(primaryId: string): string[] {
		if (this.carried[0] === primaryId) {
			const ids = this.carried.filter((id) => this.#locations.has(id));
			// Board order, as `carryFor` gives it.
			return ids.sort((a, b) => {
				const x = this.#locations.get(a)!;
				const y = this.#locations.get(b)!;
				return x.columnIndex - y.columnIndex || x.index - y.index;
			});
		}
		return this.carryFor(primaryId);
	}

	/** Whether `ids` may land in `target`: the column `limit`, then `accepts` for every card. */
	check(ids: readonly string[], target: KanbanCellTarget): KanbanCheck {
		const to = this.column(target.columnId);
		if (!to) return 'missing';
		const locations: CardLocation<C>[] = [];
		for (const id of ids) {
			const location = this.#locations.get(id);
			if (!location) return 'missing';
			locations.push(location);
		}
		const incoming = locations.filter((location) => location.column.id !== to.id).length;
		if (to.limit !== undefined && incoming > 0 && to.cards.length + incoming > to.limit) {
			return 'full';
		}
		const accepts = this.opts.accepts;
		if (!accepts) return 'ok';
		const toLane = this.lane(target.laneId);
		for (const location of locations) {
			const crossColumn = location.column.id !== to.id;
			const crossLane = this.lanesOn && location.laneId !== target.laneId;
			if (!crossColumn && !crossLane) continue;
			const payload = this.lanesOn
				? {
						card: location.card,
						from: location.column,
						to,
						fromLane: this.lane(location.laneId),
						toLane
					}
				: { card: location.card, from: location.column, to };
			if (!accepts(payload)) return 'refused';
		}
		return 'ok';
	}

	/** The drop check a cell's dnd list runs for a dragged card. */
	canDrop(primaryId: string, target: KanbanCellTarget): boolean {
		return this.check(this.#moving(primaryId), target) === 'ok';
	}

	#place(location: CardLocation<C>): KanbanCardPlace {
		if (!this.lanesOn) return { columnId: location.column.id, index: location.index };
		return {
			columnId: location.column.id,
			index: location.index,
			laneId: location.laneId ?? undefined,
			laneIndex: location.laneIndex
		};
	}

	/**
	 * Moves `primaryId` (with the cards it carries, unless `single`) so that it lands at `index`
	 * among the target cell's other cards, as ONE `columns` reassignment, then reports it through
	 * `onCardMove`. Carried cards land as one block, in board order. Returns the move, or null when
	 * nothing changed. Callers have checked the move already.
	 */
	move(
		primaryId: string,
		target: KanbanCellTarget & { index: number },
		{ single = false }: { single?: boolean } = {}
	): KanbanCardMove<C> | null {
		const ids = single ? [primaryId] : this.#moving(primaryId);
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- local to one move
		const moving = new Set(ids);
		const origins = ids
			.map((id) => this.#locations.get(id))
			.filter((location): location is CardLocation<C> => !!location);
		if (!origins.some((origin) => origin.card.id === primaryId)) return null;
		const toColumn = this.column(target.columnId);
		if (!toColumn) return null;
		const laneId = this.lanesOn ? target.laneId : null;

		// Where the block goes: before the first card that stays at or after `index` in the cell
		// (the dragged card left out, as `index` counts), else after the cell's last staying card.
		const cell = this.cellCards({ columnId: toColumn.id, laneId }).filter(
			(card) => card.id !== primaryId
		);
		let anchorBefore: string | null = null;
		for (let index = Math.max(0, target.index); index < cell.length; index += 1) {
			if (!moving.has(cell[index].id)) {
				anchorBefore = cell[index].id;
				break;
			}
		}
		const staying = cell.filter((card) => !moving.has(card.id));
		const anchorAfter = anchorBefore === null ? (staying.at(-1)?.id ?? null) : null;

		const movedCards = origins.map((origin) =>
			laneId !== null && origin.laneId !== laneId ? ({ ...origin.card, laneId } as C) : origin.card
		);
		const next = this.opts.columns.map((column) => {
			const touched = column.id === toColumn.id || column.cards.some((card) => moving.has(card.id));
			if (!touched) return column;
			const cards = column.cards.filter((card) => !moving.has(card.id));
			if (column.id !== toColumn.id) return { ...column, cards };
			let at = cards.length;
			if (anchorBefore !== null) at = cards.findIndex((card) => card.id === anchorBefore);
			else if (anchorAfter !== null) at = cards.findIndex((card) => card.id === anchorAfter) + 1;
			return { ...column, cards: [...cards.slice(0, at), ...movedCards, ...cards.slice(at)] };
		});

		// Where every moved card lands, read off the next state.
		const destination = next.find((column) => column.id === toColumn.id)!;
		const placeIn = (card: C): KanbanCardPlace => {
			const index = destination.cards.indexOf(card);
			if (!this.lanesOn) return { columnId: destination.id, index };
			const laneIndex = destination.cards
				.slice(0, index)
				.filter((other) => this.laneOf(other) === laneId).length;
			return { columnId: destination.id, index, laneId: laneId ?? undefined, laneIndex };
		};
		const cards: KanbanMovedCard<C>[] = origins.map((origin, position) => ({
			card: movedCards[position],
			from: this.#place(origin),
			to: placeIn(movedCards[position])
		}));
		const unchanged = cards.every(
			(entry) =>
				entry.from.columnId === entry.to.columnId &&
				entry.from.index === entry.to.index &&
				entry.from.laneId === entry.to.laneId
		);
		if (unchanged) return null;

		this.opts.setColumns(next);
		const primary = cards.find((entry) => entry.card.id === primaryId)!;
		const payload: KanbanCardMove<C> = {
			card: primary.card,
			from: primary.from,
			to: primary.to,
			columns: next,
			cards
		};
		this.opts.onCardMove?.(payload);
		return payload;
	}

	// --- Cells -----------------------------------------------------------------------------------

	/** A cell registers its dnd list so keyboard drags can aim at it. */
	registerCell(target: KanbanCellTarget, controller: CellController): () => void {
		const key = cellKey(target.columnId, target.laneId);
		this.#cells.set(key, controller);
		return () => {
			if (this.#cells.get(key) === controller) this.#cells.delete(key);
		};
	}

	#cell(target: KanbanCellTarget) {
		return this.#cells.get(cellKey(target.columnId, target.laneId));
	}

	// --- Selection -------------------------------------------------------------------------------

	get selection(): string[] {
		return this.#selection.value;
	}

	isSelected(cardId: string): boolean {
		return this.selectable && this.#selected.has(cardId);
	}

	#setSelection(next: string[]) {
		const current = this.selection;
		if (next.length === current.length && next.every((id, index) => id === current[index])) return;
		this.#selection.value = next;
		this.opts.onSelectionChange?.(next);
	}

	#toggle(cardId: string) {
		this.#anchorId = cardId;
		if (this.opts.selectionMode === 'single') {
			this.#setSelection(this.#selected.has(cardId) ? [] : [cardId]);
			return;
		}
		this.#setSelection(
			this.#selected.has(cardId)
				? this.selection.filter((id) => id !== cardId)
				: [...this.selection, cardId]
		);
	}

	/** Adds the cards from the anchor to `cardId` within one cell (just `cardId` across cells). */
	#extend(cardId: string) {
		if (this.opts.selectionMode === 'single') {
			this.#anchorId = cardId;
			this.#setSelection([cardId]);
			return;
		}
		const to = this.#locations.get(cardId);
		const from = this.#anchorId ? this.#locations.get(this.#anchorId) : undefined;
		let range = [cardId];
		if (to && from && from.column.id === to.column.id && from.laneId === to.laneId) {
			const cell = this.cellCards({ columnId: to.column.id, laneId: to.laneId });
			const [start, end] = [from.laneIndex, to.laneIndex].sort((a, b) => a - b);
			range = cell.slice(start, end + 1).map((card) => card.id);
		} else {
			this.#anchorId = cardId;
		}
		this.#setSelection([...this.selection, ...range.filter((id) => !this.#selected.has(id))]);
	}

	#selectCell(cardId: string) {
		if (this.opts.selectionMode !== 'multiple') return;
		const location = this.#locations.get(cardId);
		if (!location) return;
		const ids = this.cellCards({ columnId: location.column.id, laneId: location.laneId }).map(
			(card) => card.id
		);
		this.#setSelection([...this.selection, ...ids.filter((id) => !this.#selected.has(id))]);
		this.announcer.announce(this.opts.messages.kanbanSelectedCount(this.selection.length));
	}

	// --- Lanes -----------------------------------------------------------------------------------

	isLaneOpen(lane: L): boolean {
		return lane.open ?? this.#laneOpen[lane.id] ?? lane.defaultOpen ?? true;
	}

	/** The lanes in order, with only the open ones when `openOnly`. */
	#laneOrder(openOnly: boolean): (string | null)[] {
		if (!this.lanesOn) return [null];
		return this.opts
			.lanes!.filter((lane) => !openOnly || this.isLaneOpen(lane))
			.map((lane) => lane.id);
	}

	setLaneOpen(lane: L, index: number, open: boolean, init: OpenChangeInit = {}) {
		if (open === this.isLaneOpen(lane)) return;
		const details = createOpenChangeDetails({
			reason: init.event ? 'trigger-press' : 'imperative-action',
			...init
		});
		this.opts.onLaneOpenChange?.({ lane, index, open, details });
		if (details.isCanceled) return;
		if (!open && this.#aim?.laneId === lane.id) this.#cancelMove();
		if (lane.open === undefined) this.#laneOpen[lane.id] = open;
	}

	laneRowId(index: number): string {
		return `${this.opts.uid}-lane-${index}`;
	}

	laneApi(lane: L, index: number): KanbanLaneApi {
		const isOpen = () => this.isLaneOpen(lane);
		const controls = this.laneRowId(index);
		const set = (open: boolean, event?: Event) => this.setLaneOpen(lane, index, open, { event });
		return {
			get open() {
				return isOpen();
			},
			get triggerAttributes() {
				return { 'aria-expanded': isOpen() ? 'true' : 'false', 'aria-controls': controls } as const;
			},
			toggle: (event?: Event) => set(!isOpen(), event),
			setOpen: (open: boolean, event?: Event) => set(open, event)
		};
	}

	// --- Focus -----------------------------------------------------------------------------------

	/** The visible cards in reading order: open lanes, then rendered columns. */
	readonly #visibleIds = $derived.by(() => {
		if (!this.focusable) return [] as string[];
		const ids: string[] = [];
		for (const laneId of this.#laneOrder(true)) {
			for (const column of this.opts.renderedColumns) {
				for (const card of this.cellCards({ columnId: column.id, laneId })) ids.push(card.id);
			}
		}
		return ids;
	});

	/** The card that takes Tab: the last focused one while it is visible, else the first card. */
	readonly tabStopId = $derived.by(() => {
		const ids = this.#visibleIds;
		if (this.activeId !== null && ids.includes(this.activeId)) return this.activeId;
		return ids[0] ?? null;
	});

	cardElement(cardId: string): HTMLElement | null {
		const root = this.opts.root;
		if (!root) return null;
		for (const element of root.querySelectorAll<HTMLElement>(
			`[data-kanban-card="${CSS.escape(cardId)}"]`
		)) {
			if (element.closest('[data-kanban]') === root) return element;
		}
		return null;
	}

	async focusCard(cardId: string) {
		this.activeId = cardId;
		await tick();
		this.cardElement(cardId)?.focus();
	}

	#rtl(): boolean {
		const root = this.opts.root;
		return !!root && getComputedStyle(root).direction === 'rtl';
	}

	/** The card next to `cardId` for a navigation key, or null to stay. */
	#neighbour(cardId: string, key: string): string | null {
		const location = this.#locations.get(cardId);
		if (!location) return null;
		const here: KanbanCellTarget = { columnId: location.column.id, laneId: location.laneId };
		const cell = this.cellCards(here);
		const at = location.laneIndex;
		if (key === 'Home') return cell[0]?.id ?? null;
		if (key === 'End') return cell.at(-1)?.id ?? null;
		if (key === 'ArrowUp' || key === 'ArrowDown') {
			const step = key === 'ArrowDown' ? 1 : -1;
			const inCell = cell[at + step];
			if (inCell) return inCell.id;
			// Past the cell's edge: the nearest open lane below/above with cards, same column.
			const lanes = this.#laneOrder(true);
			for (
				let lane = lanes.indexOf(location.laneId) + step;
				lane >= 0 && lane < lanes.length;
				lane += step
			) {
				const cards = this.cellCards({ columnId: here.columnId, laneId: lanes[lane] });
				if (cards.length) return (step > 0 ? cards[0] : cards.at(-1)!).id;
			}
			return null;
		}
		const forward = (key === 'ArrowRight') !== this.#rtl();
		const columns = this.opts.renderedColumns;
		const step = forward ? 1 : -1;
		for (
			let column = columns.findIndex((candidate) => candidate.id === here.columnId) + step;
			column >= 0 && column < columns.length;
			column += step
		) {
			const cards = this.cellCards({ columnId: columns[column].id, laneId: here.laneId });
			if (cards.length) return cards[Math.min(at, cards.length - 1)].id;
		}
		return null;
	}

	// --- Events (delegated from each cell list) --------------------------------------------------

	#cardOf(target: EventTarget | null): HTMLElement | null {
		if (!(target instanceof Element)) return null;
		const card = target.closest<HTMLElement>('[data-kanban-card]');
		return card && card.closest('[data-kanban]') === this.opts.root ? card : null;
	}

	handleFocusIn = (event: FocusEvent) => {
		const card = this.#cardOf(event.target);
		if (card && card === event.target) this.activeId = card.getAttribute('data-kanban-card');
	};

	handleFocusOut = (event: FocusEvent) => {
		if (!this.#session) return;
		const next = event.relatedTarget;
		// A preview re-render drops focus to the body before it is put back on the card: decide once
		// the dust has settled.
		setTimeout(() => {
			if (!this.#session) return;
			const root = this.opts.root;
			const active = root?.ownerDocument.activeElement;
			if (next instanceof Node ? !root?.contains(next) : !root?.contains(active ?? null)) {
				this.#cancelMove();
			}
		}, 0);
	};

	handleClick = (event: MouseEvent) => {
		if (!this.selectable || event.defaultPrevented) return;
		const card = this.#cardOf(event.target);
		if (!card) {
			// A plain click on a cell's empty space clears the selection.
			if (!event.shiftKey && !event.metaKey && !event.ctrlKey && this.selection.length) {
				this.#setSelection([]);
			}
			return;
		}
		// Presses on the card's own controls are theirs.
		const control = (event.target as Element).closest(
			'button, a[href], input, select, textarea, label, [contenteditable="true"]'
		);
		if (control && control !== card && card.contains(control)) return;
		const id = card.getAttribute('data-kanban-card')!;
		if (event.metaKey || event.ctrlKey) this.#toggle(id);
		else if (event.shiftKey) this.#extend(id);
		else this.#anchorId = id;
	};

	handleKeydown = (event: KeyboardEvent) => {
		if (event.defaultPrevented || !this.focusable) return;
		const card = this.#cardOf(event.target);
		if (!card || card !== event.target) return;
		const id = card.getAttribute('data-kanban-card')!;
		if (this.#session && !this.#session.active) this.#endSession();
		if (this.#session) {
			this.#sessionKey(event);
			return;
		}
		const location = this.#locations.get(id);
		if (!location) return;
		const modifier = event.metaKey || event.ctrlKey;
		const plain = !modifier && !event.shiftKey && !event.altKey;

		if (this.selectable) {
			if (event.key === ' ' && modifier && !event.shiftKey && !event.altKey) {
				event.preventDefault();
				this.#toggle(id);
				return;
			}
			if (event.key === ' ' && event.shiftKey && !modifier && !event.altKey) {
				event.preventDefault();
				this.#extend(id);
				return;
			}
			if (event.key.toLowerCase() === 'a' && modifier && !event.shiftKey && !event.altKey) {
				event.preventDefault();
				this.#selectCell(id);
				return;
			}
			if (
				(event.key === 'ArrowUp' || event.key === 'ArrowDown') &&
				event.shiftKey &&
				!modifier &&
				!event.altKey
			) {
				event.preventDefault();
				const cell = this.cellCards({ columnId: location.column.id, laneId: location.laneId });
				const next = cell[location.laneIndex + (event.key === 'ArrowDown' ? 1 : -1)];
				if (!next) return;
				if (this.#anchorId === null || !this.#selected.has(this.#anchorId)) {
					this.#anchorId = id;
				}
				this.#extend(next.id);
				void this.focusCard(next.id);
				return;
			}
			if (event.key === 'Escape' && plain && this.selection.length) {
				event.preventDefault();
				this.#setSelection([]);
				this.announcer.announce(this.opts.messages.kanbanSelectedCount(0));
				return;
			}
		}
		if (!plain) return;

		this.#typeaheadCell = { columnId: location.column.id, laneId: location.laneId };
		if ((event.key === ' ' && !this.#typeahead.isTyping) || event.key === 'Enter') {
			if (!this.opts.keyboard) return;
			event.preventDefault();
			this.#pickUp(id);
			return;
		}
		if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
			event.preventDefault();
			const next = this.#neighbour(id, event.key);
			if (next) void this.focusCard(next);
			return;
		}
		if (this.#typeahead.handleKey(event)) event.preventDefault();
	};

	// --- Keyboard moves --------------------------------------------------------------------------

	#title(cardId: string): string {
		const card = this.#locations.get(cardId)?.card;
		return String(card?.title ?? cardId);
	}

	/** The target cell's label: its column, and lane on a board with lanes. */
	#cellLabel(target: KanbanCellTarget): string {
		const column = this.column(target.columnId)?.title ?? target.columnId;
		const lane = this.lane(target.laneId);
		return lane ? this.opts.messages.kanbanCellLabel(column, lane.title) : column;
	}

	/** Cards an aim at `target` counts, the dragged card left out (the `index` space). */
	#aimSize(target: KanbanCellTarget, primaryId: string): number {
		return this.cellCards(target).filter((card) => card.id !== primaryId).length;
	}

	#announcePlace(target: KanbanCellTarget, index: number, primaryId: string, prefix = '') {
		const t = this.opts.messages;
		const total = this.#aimSize(target, primaryId) + 1;
		const column = this.column(target.columnId)?.title ?? target.columnId;
		const lane = this.lane(target.laneId);
		const place = lane
			? t.kanbanPlaceInLane(column, lane.title, index + 1, total)
			: t.kanbanPlace(column, index + 1, total);
		this.announcer.announce(prefix ? `${prefix} ${place}` : place);
	}

	#pickUp(cardId: string) {
		const t = this.opts.messages;
		const location = this.#locations.get(cardId);
		if (!location) return;
		const here: KanbanCellTarget = { columnId: location.column.id, laneId: location.laneId };
		const session = this.#cell(here)?.pickUp(cardId) ?? null;
		if (!session) {
			this.announcer.announce(t.dragCannotMove(this.#title(cardId)));
			return;
		}
		this.#session = session;
		this.#aim = { ...here, index: location.laneIndex };
		const count = this.carried.length;
		this.#announcePlace(
			here,
			location.laneIndex,
			cardId,
			count > 1 ? t.kanbanPickedUpCards(count) : t.dragPickedUp(this.#title(cardId))
		);
	}

	#endSession() {
		this.#session = null;
		this.#aim = null;
	}

	#cancelMove() {
		const session = this.#session;
		if (!session) return;
		const id = session.source.itemId;
		this.#endSession();
		session.cancel();
		this.endCarry();
		this.announcer.announce(this.opts.messages.dragCancelled(this.#title(id)));
		void this.focusCard(id);
	}

	#dropMove() {
		const session = this.#session;
		if (!session) return;
		const id = session.source.itemId;
		const count = this.carried.length;
		this.#endSession();
		const landed = session.drop();
		this.endCarry();
		const t = this.opts.messages;
		if (!landed) {
			this.announcer.announce(t.dragCancelled(this.#title(id)));
		} else {
			const location = this.#locations.get(id);
			if (location) {
				this.#announcePlace(
					{ columnId: location.column.id, laneId: location.laneId },
					location.laneIndex,
					id,
					count > 1 ? t.kanbanDroppedCards(count) : t.dragDropped(this.#title(id))
				);
			}
		}
		void this.focusCard(id);
	}

	/** Aims the session at `index` of `target`; announces the new place, or why it was refused. */
	#aimAt(target: KanbanCellTarget, index: number): boolean {
		const session = this.#session!;
		const cell = this.#cell(target);
		const primaryId = session.source.itemId;
		if (!cell || !session.moveTo(cell, index)) return false;
		const clamped = Math.max(0, Math.min(index, this.#aimSize(target, primaryId)));
		this.#aim = { ...target, index: clamped };
		this.#announcePlace(target, clamped, primaryId);
		void this.focusCard(primaryId);
		return true;
	}

	#refusal(target: KanbanCellTarget): string {
		const t = this.opts.messages;
		const result = this.check(this.carried.length ? this.carried : [], target);
		return result === 'full'
			? t.kanbanColumnFull(this.column(target.columnId)?.title ?? target.columnId)
			: t.kanbanTargetRefused(this.#cellLabel(target));
	}

	/** Tries targets in order and aims at the first that takes the card; announces a refusal. */
	#aimFirst(targets: { target: KanbanCellTarget; index: (size: number) => number }[]) {
		const primaryId = this.#session!.source.itemId;
		let refused: KanbanCellTarget | null = null;
		for (const { target, index } of targets) {
			if (!this.#cell(target)) continue;
			if (this.#aimAt(target, index(this.#aimSize(target, primaryId)))) return;
			refused ??= target;
		}
		if (refused) this.announcer.announce(this.#refusal(refused));
		else if (this.#aim) this.#announcePlace(this.#aim, this.#aim.index, primaryId);
	}

	#sessionKey(event: KeyboardEvent) {
		const aim = this.#aim;
		const session = this.#session;
		if (!aim || !session) return;
		if (event.key === 'Tab') {
			this.#cancelMove();
			return;
		}
		if (event.metaKey || event.ctrlKey || event.altKey) return;
		const primaryId = session.source.itemId;
		const size = this.#aimSize(aim, primaryId);
		const lanes = this.#laneOrder(true);
		const laneAt = lanes.indexOf(aim.laneId);
		const lanesFrom = (step: number) => {
			const found: (string | null)[] = [];
			for (let lane = laneAt + step; lane >= 0 && lane < lanes.length; lane += step) {
				found.push(lanes[lane]);
			}
			return found;
		};
		switch (event.key) {
			case 'Escape':
				event.preventDefault();
				this.#cancelMove();
				return;
			case 'Enter':
			case ' ':
				event.preventDefault();
				this.#dropMove();
				return;
			case 'Home':
			case 'End':
				event.preventDefault();
				this.#aimAt(aim, event.key === 'Home' ? 0 : size);
				return;
			case 'ArrowUp':
			case 'ArrowDown': {
				event.preventDefault();
				const down = event.key === 'ArrowDown';
				if (down ? aim.index < size : aim.index > 0) {
					this.#aimAt(aim, aim.index + (down ? 1 : -1));
					return;
				}
				// Past the cell's edge: into the next open lane of the column.
				this.#aimFirst(
					lanesFrom(down ? 1 : -1).map((laneId) => ({
						target: { columnId: aim.columnId, laneId },
						index: (cellSize: number) => (down ? 0 : cellSize)
					}))
				);
				return;
			}
			case 'PageUp':
			case 'PageDown': {
				event.preventDefault();
				this.#aimFirst(
					lanesFrom(event.key === 'PageDown' ? 1 : -1).map((laneId) => ({
						target: { columnId: aim.columnId, laneId },
						index: (cellSize: number) => Math.min(aim.index, cellSize)
					}))
				);
				return;
			}
			case 'ArrowLeft':
			case 'ArrowRight': {
				event.preventDefault();
				const forward = (event.key === 'ArrowRight') !== this.#rtl();
				const columns = this.opts.renderedColumns;
				const at = columns.findIndex((column) => column.id === aim.columnId);
				const step = forward ? 1 : -1;
				const targets = [];
				for (let column = at + step; column >= 0 && column < columns.length; column += step) {
					targets.push({
						target: { columnId: columns[column].id, laneId: aim.laneId },
						index: (cellSize: number) => Math.min(aim.index, cellSize)
					});
				}
				this.#aimFirst(targets);
				return;
			}
		}
	}

	/** Cancels an open keyboard move (a pointer drag starting, the board unmounting). */
	cancelKeyboardMove() {
		if (this.#session) this.#cancelMove();
	}
}
