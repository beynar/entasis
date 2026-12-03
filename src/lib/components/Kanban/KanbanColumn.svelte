<script lang="ts" generics="C extends KanbanCard, L extends KanbanLane">
	// One column of a board without lanes: header, card list and footer inside the column shell,
	// or the `column` slot's own arrangement of them.
	import Slot from '../Slot/Slot.svelte';
	import KanbanCell from './KanbanCell.svelte';
	import KanbanColumnHeader from './KanbanColumnHeader.svelte';
	import type { KanbanBoard } from './kanban.board.svelte.js';
	import type { KanbanView } from './kanban.view.js';
	import type { KanbanCard, KanbanColumnData, KanbanLane } from './kanban.props.js';

	let {
		board,
		view,
		column,
		index
	}: {
		board: KanbanBoard<C, L>;
		view: KanbanView<C, L>;
		column: KanbanColumnData<C>;
		/** The column's position on the board — the preview position while a column drag is in
		 * flight. */
		index: number;
	} = $props();
</script>

<div
	class={view.classes.column()}
	style:height={view.columnHeight}
	data-color={column.color ?? 'primary'}
	data-kanban-column={column.id}
>
	{#snippet header()}
		<KanbanColumnHeader {view} {column} {index} />
	{/snippet}

	<!-- The dnd-wired card list: drop target, selected feedback, animations. The column snippet
	     renders this wherever cards should live. -->
	{#snippet items()}
		<KanbanCell {board} {view} {column} columnIndex={index} />
	{/snippet}

	{#snippet footer()}
		{#if view.columnFooter}
			<Slot
				render={view.columnFooter}
				payload={{ column, index }}
				class={view.classes.footer({ density: view.density })}
			/>
		{/if}
	{/snippet}

	{#if view.column}
		<Slot render={view.column} payload={{ column, index, header, items, footer }} />
	{:else}
		{@render header()}
		{@render items()}
		{@render footer()}
	{/if}
</div>
