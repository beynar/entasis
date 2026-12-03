<script lang="ts" generics="C extends KanbanCard, L extends KanbanLane">
	import type { KanbanToolSource } from './kanban.webmcp.js';
	import { useWebMCPExposure } from '$lib/utils/webmcp/webmcp.exposure.svelte.js';
	import { useDndList } from '$lib/utils/useDndList.svelte.js';
	import { useOverflowObserver } from '$lib/utils/useOverflowObserver.svelte.js';
	import { prefersReducedMotion } from '$lib/utils/motion.svelte.js';
	import { useKanbanTheme } from './kanban.theme.js';
	import KanbanColumn from './KanbanColumn.svelte';
	import KanbanLanes from './KanbanLanes.svelte';
	import { KanbanBoard } from './kanban.board.svelte.js';
	import type { KanbanView } from './kanban.view.js';
	import type { KanbanCard, KanbanColumnData, KanbanLane, KanbanProps } from './kanban.props.js';
	import { flip } from 'svelte/animate';
	import { cubicOut } from 'svelte/easing';
	import { useI18n } from '$lib/i18n/context.svelte.js';

	let {
		columns = $bindable([]),
		accepts,
		onCardMove,
		onColumnMove,
		onCardDragStart,
		onCardDragEnd,
		sortableColumns = true,
		disabled = false,
		canDrag,
		cardHandle = false,
		density = 'normal',
		columnHeight,
		indicator = false,
		animated = true,
		lanes,
		onLaneOpenChange,
		laneHeader,
		keyboard = false,
		selectionMode = 'none',
		selection = $bindable(),
		defaultSelection,
		onSelectionChange,
		ref = $bindable(null),
		tool,
		card,
		columnHeader,
		columnFooter,
		column: columnContent,
		empty,
		class: className,
		theme,
		...attachments
	}: KanbanProps<C, L> = $props();

	// Preview mode renders prospective arrays and uses FLIP to make room.
	// Indicator mode keeps the real arrays in place and delegates insertion-line
	// feedback to useDndList. Neither mode mutates bound state before drop.
	const enabled = $derived(animated && !prefersReducedMotion());
	const flipParams = $derived({ duration: enabled ? 180 : 0, easing: cubicOut });

	const uid = $props.id();
	const classes = $derived(useKanbanTheme(theme));
	const t = $derived(useI18n());

	const updateCards = (columnId: string, cards: C[]) => {
		columns = columns.map((column) => (column.id === columnId ? { ...column, cards } : column));
	};

	// Column reordering: a horizontal list over the columns themselves, dragged
	// by the column header (marked data-dnd-handle). Card lists reject this drag
	// automatically (different list id namespace). With lanes the list is the
	// shared header row.
	const columnsDnd = useDndList<KanbanColumnData<C>>({
		id: `${uid}-columns`,
		items: () => columns,
		axis: 'horizontal',
		handle: true,
		indicator: () => indicator,
		disabled: () => disabled || !sortableColumns,
		onReorder: (next, detail) => {
			columns = next;
			onColumnMove?.({ column: detail.item, from: detail.from, to: detail.to });
		}
	});

	// Prospective order for preview mode. Indicator mode renders `columns`
	// directly, so no column subtree moves before drop.
	const previewColumns = $derived.by(() => {
		const over = columnsDnd.over;
		if (!over) return columns;
		const list = columns.filter((c) => c.id !== over.source.itemId);
		const index = Math.min(over.index, list.length);
		const column = over.source.item as KanbanColumnData<C>;
		return [...list.slice(0, index), column, ...list.slice(index)];
	});
	const renderedColumns = $derived(indicator ? columns : previewColumns);
	const columnDraggingId = $derived(
		indicator
			? columnsDnd.dragging
			: (columnsDnd.over?.source.itemId ?? columnsDnd.dragging ?? null)
	);

	const board = new KanbanBoard<C, L>({
		uid,
		get root() {
			return ref;
		},
		get columns() {
			return columns;
		},
		setColumns(next) {
			columns = next;
		},
		get renderedColumns() {
			return renderedColumns;
		},
		get lanes() {
			return lanes;
		},
		get disabled() {
			return disabled;
		},
		get keyboard() {
			return keyboard;
		},
		get selectionMode() {
			return selectionMode;
		},
		get selection() {
			return selection;
		},
		setSelection(next) {
			selection = next;
		},
		get defaultSelection() {
			return defaultSelection;
		},
		get messages() {
			return t;
		},
		get accepts() {
			return accepts;
		},
		get canDrag() {
			return canDrag;
		},
		get onCardMove() {
			return onCardMove;
		},
		get onSelectionChange() {
			return onSelectionChange;
		},
		get onLaneOpenChange() {
			return onLaneOpenChange;
		}
	});

	const view: KanbanView<C, L> = {
		uid,
		get classes() {
			return classes;
		},
		get messages() {
			return t;
		},
		get indicator() {
			return indicator;
		},
		get density() {
			return density;
		},
		get cardHandle() {
			return cardHandle;
		},
		get disabled() {
			return disabled;
		},
		get keyboard() {
			return keyboard;
		},
		get selectionMode() {
			return selectionMode;
		},
		get sortableColumns() {
			return sortableColumns;
		},
		get columnHeight() {
			return columnHeight;
		},
		get flipParams() {
			return flipParams;
		},
		get canDrag() {
			return canDrag;
		},
		get onCardDragStart() {
			return onCardDragStart;
		},
		get onCardDragEnd() {
			return onCardDragEnd;
		},
		get card() {
			return card;
		},
		get columnHeader() {
			return columnHeader;
		},
		get columnFooter() {
			return columnFooter;
		},
		get column() {
			return columnContent;
		},
		get empty() {
			return empty;
		},
		get laneHeader() {
			return laneHeader;
		},
		updateCards
	};

	// The board scrolls horizontally once the columns outgrow it. A scroll container is only
	// reachable by keyboard when it is focusable (WCAG SCR34), so the root becomes a named
	// region with a tab stop exactly while it overflows — never a dead tab stop otherwise.
	// The MutationObserver inside the hook is what re-measures when columns or cards change.
	const overflow = useOverflowObserver({ axis: 'x' });
	const overflows = $derived(overflow.overflowing);

	useWebMCPExposure<KanbanToolSource>(() => import('./kanban.webmcp.js'), {
		get tool() {
			return tool;
		},
		// Out of agents' reach while it sits in a `data-webmcp-off` zone.
		get root() {
			return ref;
		},
		get label() {
			return t.kanbanBoard;
		},
		get columns() {
			return columns;
		},
		get lanes() {
			return board.lanesOn ? lanes : undefined;
		},
		laneOf(card) {
			return board.laneOf(card as C);
		},
		get disabled() {
			return disabled;
		},
		get canDrag() {
			return canDrag as KanbanToolSource['canDrag'];
		},
		check(card, to, laneId) {
			return board.check([card.id], { columnId: to.id, laneId });
		},
		move(card, to, laneId, index) {
			board.move(card.id, { columnId: to.id, laneId, index }, { single: true });
		}
	});
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
	bind:this={ref}
	class={classes.root({ className })}
	data-kanban={uid}
	data-density={density}
	role={overflows ? 'region' : undefined}
	aria-label={overflows ? t.kanbanBoard : undefined}
	tabindex={overflows ? 0 : undefined}
	{@attach overflow.attachment}
	{@attach board.lanesOn ? undefined : columnsDnd.list}
	{...attachments}
>
	{#if board.lanesOn}
		<KanbanLanes
			{board}
			{view}
			lanes={lanes!}
			columns={renderedColumns}
			draggingId={columnDraggingId}
			columnsList={columnsDnd.list}
			columnItem={columnsDnd.item}
		/>
	{:else}
		{#each renderedColumns as column, index (column.id)}
			<div
				class={classes.columnWrapper({ dragging: column.id === columnDraggingId })}
				animate:flip={flipParams}
				{@attach columnsDnd.item(column)}
			>
				<KanbanColumn {board} {view} {column} {index} />
			</div>
		{/each}
	{/if}{#if board.focusable}<span class="sr-only" {...board.announcer.regionAttrs}
			>{board.announcer.message}</span
		>{#if keyboard}<span id={board.instructionsId} hidden>{t.dragInstructions}</span>{/if}{/if}
</div>
