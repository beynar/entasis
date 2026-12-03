<script lang="ts" generics="C extends KanbanCard, L extends KanbanLane">
	// The column header: the custom `columnHeader` slot, or dot + title + count. With
	// `sortableColumns` it is the column's drag handle.
	import Slot from '../Slot/Slot.svelte';
	import type { KanbanView } from './kanban.view.js';
	import type { KanbanCard, KanbanColumnData, KanbanLane } from './kanban.props.js';

	let {
		view,
		column,
		index
	}: { view: KanbanView<C, L>; column: KanbanColumnData<C>; index: number } = $props();
</script>

<div
	class={view.classes.columnHeader({ sortable: view.sortableColumns, density: view.density })}
	data-dnd-handle={view.sortableColumns ? '' : undefined}
>
	{#if view.columnHeader}
		<Slot render={view.columnHeader} payload={{ column, index }} />
	{:else}
		{#if column.color}
			<span class={view.classes.columnDot()} aria-hidden="true"></span>
		{/if}
		<span class={view.classes.columnTitle()}>{column.title}</span>
		<span class={view.classes.count()}>
			{column.cards.length}{column.limit !== undefined ? ` / ${column.limit}` : ''}
		</span>
	{/if}
</div>
