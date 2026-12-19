<script lang="ts" generics="C extends KanbanCard, L extends KanbanLane">
	import { dotsSixVerticalIcon } from '../Icons/dotsSixVertical.js';
	import Slot from '../Slot/Slot.svelte';
	import { flip } from 'svelte/animate';
	import type { KanbanBoard, Target } from './kanban.board.svelte.js';
	import type { KanbanCard, KanbanColumnData, KanbanLane } from './kanban.props.js';

	let {
		board,
		column,
		columnIndex,
		lane = null
	}: {
		board: KanbanBoard<C, L>;
		column: KanbanColumnData<C>;
		columnIndex: number;
		lane?: L | null;
	} = $props();

	const c = $derived(board.cfg());
	const classes = $derived(c.classes);
	// svelte-ignore state_referenced_locally
	const target: Target = [column.id, lane?.id ?? null];
	// svelte-ignore state_referenced_locally
	const cell = board.useCell(target, () => column);
	const cards = $derived(cell.cards());
	const focusable = $derived(board.focusable());
	const hasOptions = $derived(focusable && cards.length > 0);
</script>

{#snippet cardGrip()}
	{#if c.cardHandle}
		<span data-dnd-handle class={classes.cardHandle()} aria-hidden="true">
			{@render dotsSixVerticalIcon({ class: 'size-4' })}
		</span>
	{/if}
{/snippet}

<div
	class={classes.list({ density: c.density })}
	role={hasOptions ? 'listbox' : undefined}
	aria-label={hasOptions ? board.cellLabel(target) : undefined}
	aria-multiselectable={hasOptions && c.selectionMode === 'multiple' ? 'true' : undefined}
	data-kanban-lane={lane?.id}
	{...board.cellEvents}
	{@attach cell.dnd.list}
>
	{#each cards as item, cardIndex (item.id)}
		{@const selected = board.isSelected(item.id)}
		{@const isDragging = item.id === cell.draggingId()}
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div
			class={classes.cardWrapper({
				dragging: isDragging || board.isCarried(item.id),
				focusable,
				selected,
				custom: !!c.card
			})}
			data-kanban-preview={!c.indicator && isDragging ? '' : undefined}
			data-kanban-card={focusable ? item.id : undefined}
			data-selected={selected ? '' : undefined}
			role={focusable ? 'option' : undefined}
			aria-selected={c.selectionMode !== 'none' ? selected : undefined}
			aria-describedby={c.keyboard ? board.instructionsId : undefined}
			tabindex={focusable ? (item.id === board.tabStopId() ? 0 : -1) : undefined}
			animate:flip={c.flip}
			{@attach cell.dnd.item(item)}
		>
			{#if c.card}
				<Slot
					render={c.card}
					payload={{
						card: item,
						column,
						index: cardIndex,
						columnIndex,
						isDragging,
						handle: cardGrip,
						selected,
						lane: lane ?? undefined
					}}
				/>
			{:else}
				<div class={classes.card({ density: c.density, handle: c.cardHandle, selected })}>
					{#if c.cardHandle}
						{@render cardGrip()}
						<div class="min-w-0 flex-1">
							<div class={classes.cardTitle()}>{item.title ?? item.id}</div>
							{#if item.description}<div
									class={classes.cardDescription({ clamp: (c.descriptionLines ?? 2) > 0 })}
								>
									{item.description}
								</div>{/if}
						</div>
					{:else}
						<div class={classes.cardTitle()}>{item.title ?? item.id}</div>
						{#if item.description}<div
								class={classes.cardDescription({ clamp: (c.descriptionLines ?? 2) > 0 })}
							>
								{item.description}
							</div>{/if}
					{/if}
				</div>
			{/if}
		</div>
	{/each}
	{#if c.empty && cards.length === 0}
		<Slot render={c.empty} payload={{ column }} class={classes.empty()} />
	{/if}
</div>
