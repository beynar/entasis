<script lang="ts" generics="C extends KanbanCard, L extends KanbanLane">
	// One card list of the board: a whole column, or one column's cards in one lane. It owns the
	// list's drag and drop, renders the cards (live preview included) and forwards keyboard,
	// click and focus events to the board.
	import { useDndList } from '$lib/utils/useDndList.svelte.js';
	import { dotsSixVerticalIcon } from '../Icons/dotsSixVertical.js';
	import Slot from '../Slot/Slot.svelte';
	import { flip } from 'svelte/animate';
	import type { KanbanBoard } from './kanban.board.svelte.js';
	import type { KanbanView } from './kanban.view.js';
	import type { KanbanCard, KanbanColumnData, KanbanLane } from './kanban.props.js';

	let {
		board,
		view,
		column,
		columnIndex,
		lane = null
	}: {
		board: KanbanBoard<C, L>;
		view: KanbanView<C, L>;
		column: KanbanColumnData<C>;
		/** The column's rendered position (the preview position during a column drag). */
		columnIndex: number;
		/** The lane this cell belongs to, on a board with lanes. */
		lane?: L | null;
	} = $props();

	// The column and lane ids are stable for the lifetime of this instance (the parent keys each
	// cell by them), so they are safe to capture in the list id and the board registration.
	// svelte-ignore state_referenced_locally
	const target = { columnId: column.id, laneId: lane?.id ?? null };
	// svelte-ignore state_referenced_locally
	const boardId = view.uid;
	const listId =
		target.laneId === null
			? `${boardId}:${target.columnId}`
			: `${boardId}:${target.columnId}:${target.laneId}`;

	const cards = $derived(board.cellCards(target));

	const dnd = useDndList<C>({
		id: listId,
		items: () => cards,
		indicator: () => view.indicator,
		// Only cards from this board's lists — never other boards, never the board's own
		// column-reorder drag. The board then checks the limit and `accepts`, for the dragged card
		// and every card it carries.
		accepts: (source) => source.listId.startsWith(`${boardId}:`),
		canDrop: (source) => board.canDrop(source.itemId, target),
		disabled: () => view.disabled,
		handle: () => view.cardHandle,
		canDrag: (item) => view.canDrag?.({ card: item, column }) ?? true,
		onDragStart: ({ item, index }) => {
			board.beginCarry(item.id);
			view.onCardDragStart?.({ card: item, column, index });
		},
		onDragEnd: ({ item, dropped }) => {
			board.endCarry();
			view.onCardDragEnd?.({ card: item, dropped });
		},
		onReorder: (_next, detail) => {
			board.move(detail.item.id, { ...target, index: detail.to });
		},
		// The receiving list applies the WHOLE move (removal from the source included) as one
		// board-level reassignment.
		onReceive: ({ item, index }) => {
			board.move((item as C).id, { ...target, index });
		},
		// In-board transfers are handled atomically by the receiving list — this only acts when one
		// of our cards lands OUTSIDE the board.
		onRemove: ({ item, to }) => {
			if (to.listId.startsWith(`${boardId}:`)) return;
			view.updateCards(
				column.id,
				column.cards.filter((c) => c.id !== item.id)
			);
		}
	});

	$effect(() => board.registerCell(target, dnd));

	// Prospective card order for preview mode. Indicator mode renders the real cards unchanged and
	// uses the utility's insertion line instead.
	const previewCards = $derived.by(() => {
		let list = cards;
		if (dnd.dragging) list = list.filter((c) => c.id !== dnd.dragging);
		const over = dnd.over;
		if (over) {
			const item = over.source.item as C;
			const index = Math.min(over.index, list.length);
			list = [...list.slice(0, index), item, ...list.slice(index)];
		}
		return list;
	});
	const renderedCards = $derived(view.indicator ? cards : previewCards);
	const draggingId = $derived(view.indicator ? dnd.dragging : (dnd.over?.source.itemId ?? null));
	const focusable = $derived(board.focusable);
	const listLabel = $derived(
		lane ? view.messages.kanbanCellLabel(column.title, lane.title) : column.title
	);
</script>

<!-- The ready-made drag grip for cards: renders only in cardHandle mode, so custom card snippets
     can call it unconditionally. -->
{#snippet cardGrip()}
	{#if view.cardHandle}
		<span data-dnd-handle class={view.classes.cardHandle()} aria-hidden="true">
			{@render dotsSixVerticalIcon({ class: 'size-4' })}
		</span>
	{/if}
{/snippet}

<!-- The card list is a listbox once cards take focus (and hold any); the board handles its keys,
     clicks and focus. -->
<div
	class={view.classes.list({ density: view.density })}
	role={focusable && renderedCards.length ? 'listbox' : undefined}
	aria-label={focusable && renderedCards.length ? listLabel : undefined}
	aria-multiselectable={focusable && renderedCards.length && view.selectionMode === 'multiple'
		? 'true'
		: undefined}
	data-kanban-lane={lane?.id}
	onkeydown={board.handleKeydown}
	onclick={board.handleClick}
	onfocusin={board.handleFocusIn}
	onfocusout={board.handleFocusOut}
	{@attach dnd.list}
>
	{#each renderedCards as item, cardIndex (item.id)}
		{@const selected = board.isSelected(item.id)}
		<!-- The placeholder (the dragged card at its prospective slot) is still a dnd target:
		     hovering it keeps `over` stable, and the drop resolves from `over` anyway. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div
			class={view.classes.cardWrapper({
				dragging: item.id === draggingId || board.isCarried(item.id),
				focusable,
				selected,
				custom: !!view.card
			})}
			data-kanban-preview={!view.indicator && item.id === draggingId ? '' : undefined}
			data-kanban-card={focusable ? item.id : undefined}
			data-selected={selected ? '' : undefined}
			role={focusable ? 'option' : undefined}
			aria-selected={focusable && view.selectionMode !== 'none' ? selected : undefined}
			aria-describedby={focusable && view.keyboard ? board.instructionsId : undefined}
			tabindex={focusable ? (item.id === board.tabStopId ? 0 : -1) : undefined}
			animate:flip={view.flipParams}
			{@attach dnd.item(item)}
		>
			{#if view.card}
				<Slot
					render={view.card}
					payload={{
						card: item,
						column,
						index: cardIndex,
						columnIndex,
						isDragging: item.id === draggingId,
						handle: cardGrip,
						selected,
						lane: lane ?? undefined
					}}
				/>
			{:else}
				<div
					class={view.classes.card({ density: view.density, handle: view.cardHandle, selected })}
				>
					{#if view.cardHandle}
						{@render cardGrip()}
						<div class="min-w-0 flex-1">
							<div class={view.classes.cardTitle()}>{item.title ?? item.id}</div>
							{#if item.description}
								<div class={view.classes.cardDescription()}>{item.description}</div>
							{/if}
						</div>
					{:else}
						<div class={view.classes.cardTitle()}>{item.title ?? item.id}</div>
						{#if item.description}
							<div class={view.classes.cardDescription()}>{item.description}</div>
						{/if}
					{/if}
				</div>
			{/if}
		</div>
	{/each}
	{#if view.empty && renderedCards.length === 0}
		<Slot render={view.empty} payload={{ column }} class={view.classes.empty()} />
	{/if}
</div>
