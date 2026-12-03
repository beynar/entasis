<script lang="ts" generics="C extends KanbanCard, L extends KanbanLane">
	// A board with swimlanes: one grid whose column tracks the shared header row, every lane row
	// and the footer row reuse (each a subgrid), inside the board's single scroll container. The
	// header row is the column-reorder list, and every lane row follows its rendered order.
	import type { Attachment } from 'svelte/attachments';
	import { flip } from 'svelte/animate';
	import Slot from '../Slot/Slot.svelte';
	import { caretDownIcon } from '../Icons/caretDown.js';
	import { openStateAttributes } from '$lib/utils/stateAttributes.js';
	import KanbanCell from './KanbanCell.svelte';
	import KanbanColumnHeader from './KanbanColumnHeader.svelte';
	import type { KanbanBoard } from './kanban.board.svelte.js';
	import type { KanbanView } from './kanban.view.js';
	import type { KanbanCard, KanbanColumnData, KanbanLane } from './kanban.props.js';

	let {
		board,
		view,
		lanes,
		columns,
		draggingId,
		columnsList,
		columnItem
	}: {
		board: KanbanBoard<C, L>;
		view: KanbanView<C, L>;
		lanes: L[];
		/** The columns in rendered order. */
		columns: KanbanColumnData<C>[];
		/** The column being dragged (dimmed in every row). */
		draggingId: string | null;
		columnsList: Attachment;
		columnItem: (column: KanbanColumnData<C>) => Attachment;
	} = $props();

	const tracks = $derived(
		`repeat(${columns.length}, minmax(var(--kanban-column-min, 15rem), var(--kanban-column-max, 20rem)))`
	);
</script>

<div class={view.classes.lanes()} style:grid-template-columns={tracks}>
	<div class={view.classes.headerRow()} {@attach columnsList}>
		{#each columns as column, index (column.id)}
			<div
				class={view.classes.columnWrapper({ dragging: column.id === draggingId })}
				animate:flip={view.flipParams}
				{@attach columnItem(column)}
			>
				<div
					class={view.classes.column()}
					data-color={column.color ?? 'primary'}
					data-kanban-column={column.id}
				>
					<KanbanColumnHeader {view} {column} {index} />
				</div>
			</div>
		{/each}
	</div>

	{#each lanes as lane, laneIndex (lane.id)}
		{@const open = board.isLaneOpen(lane)}
		{@const api = board.laneApi(lane, laneIndex)}
		{@const count = board.laneCount(lane.id)}
		<div
			class={view.classes.laneHeader()}
			data-kanban-lane-header={lane.id}
			{...openStateAttributes(open)}
		>
			{#if view.laneHeader}
				<Slot render={view.laneHeader} payload={{ lane, index: laneIndex, count, open, api }} />
			{:else}
				<button
					type="button"
					class={view.classes.laneToggle()}
					{...api.triggerAttributes}
					onclick={(event) => api.toggle(event)}
				>
					{@render caretDownIcon({ class: view.classes.laneChevron({ open }) })}
					<span class={view.classes.columnTitle()}>{lane.title}</span>
					<span class={view.classes.count()}>{count}</span>
				</button>
			{/if}
		</div>
		<div
			id={board.laneRowId(laneIndex)}
			class={view.classes.laneRow()}
			data-kanban-lane={lane.id}
			hidden={!open}
			{...openStateAttributes(open)}
		>
			{#if open}
				{#each columns as column, index (column.id)}
					<div
						class={view.classes.columnWrapper({ dragging: column.id === draggingId })}
						animate:flip={view.flipParams}
					>
						<div
							class={view.classes.column({ class: 'h-full' })}
							data-color={column.color ?? 'primary'}
							data-kanban-column={column.id}
						>
							<KanbanCell {board} {view} {column} columnIndex={index} {lane} />
						</div>
					</div>
				{/each}
			{/if}
		</div>
	{/each}

	{#if view.columnFooter}
		<div class={view.classes.laneRow()}>
			{#each columns as column, index (column.id)}
				<div class={view.classes.columnWrapper()} animate:flip={view.flipParams}>
					<Slot
						render={view.columnFooter}
						payload={{ column, index }}
						class={view.classes.footer({ density: view.density })}
					/>
				</div>
			{/each}
		</div>
	{/if}
</div>
