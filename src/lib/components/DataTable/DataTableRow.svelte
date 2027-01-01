<script lang="ts" module>
	import type { Messages } from '$lib/i18n/en.js';
	import * as en from '$lib/i18n/en.messages.js';
	import { CELL_CONTENT_I18N } from './DataTableCellContent.svelte';

	/** The English words shown here; the owner, which resolves `t`, spreads them into its own. */
	export const TABLE_ROW_I18N = {
		...CELL_CONTENT_I18N,
		dataTableMoveRow: en.dataTableMoveRow,
		dataTableRowReorderPaused: en.dataTableRowReorderPaused,
		dataTableSelectRow: en.dataTableSelectRow
	};

	type TableRowMessages = Pick<Messages, keyof typeof TABLE_ROW_I18N>;
</script>

<script lang="ts" generics="TData">
	import type { Attachment } from 'svelte/attachments';
	import Slot from '../Slot/Slot.svelte';
	import DataTableCellContent from './DataTableCellContent.svelte';
	import DataTableSelectionCheckbox from './DataTableSelectionCheckbox.svelte';
	import { dataTableEditor } from './dataTable.lazy.js';
	import { dotsSixVerticalIcon } from '../Icons/dotsSixVertical.js';
	import {
		DATA_TABLE_ACTIONS_COLUMN,
		DATA_TABLE_DRAG_COLUMN,
		DATA_TABLE_SELECTION_COLUMN,
		type DataTableModel
	} from './dataTable.model.svelte.js';
	import type { DataTableColumnInstance, DataTableRowInstance } from './dataTable.table.js';
	import type { DataTableClasses } from './dataTable.theme.js';
	import type { DataTableCellPayload, DataTableProps } from './dataTable.props.js';

	let {
		row,
		rowIndex,
		ariaRowIndex,
		columns,
		allColumns,
		columnIndexMap,
		firstDataColumnId,
		pinnedCellLayouts,
		t,
		gridTemplate,
		model,
		classes,
		density,
		interactionMode,
		getRowAttrs,
		getCellAttrs,
		measureAttachment,
		detailMeasureAttachment,
		reorder,
		onNavigate
	}: {
		row: DataTableRowInstance<TData>;
		rowIndex: number;
		ariaRowIndex: number;
		columns: DataTableColumnInstance<TData>[];
		allColumns: DataTableColumnInstance<TData>[];
		columnIndexMap: Map<string, number>;
		firstDataColumnId: string | undefined;
		pinnedCellLayouts: Map<
			string,
			{ side: 'left' | 'right' | false; boundary: 'left' | 'right' | 'none'; offset: number }
		>;
		t: TableRowMessages;
		gridTemplate: string;
		model: DataTableModel<TData>;
		classes: DataTableClasses;
		density: 'compact' | 'normal' | 'comfortable';
		interactionMode: 'table' | 'grid';
		getRowAttrs: DataTableProps<TData>['getRowAttrs'];
		getCellAttrs: DataTableProps<TData>['getCellAttrs'];
		measureAttachment?: Attachment<HTMLElement>;
		detailMeasureAttachment?: Attachment<HTMLElement>;
		/** The row's drag registration, with `sortableRows`. */
		/** Whether rows reorder now, whether this one may move, and its keyboard move. */
		reorder?: {
			active: boolean;
			canDrag: boolean;
			move: (target: 'previous' | 'next' | 'first' | 'last') => void;
		};
		onNavigate: (rowIndex: number, columnIndex: number, event: KeyboardEvent) => void;
	} = $props();

	const formatPlainValue = (value: unknown) => {
		if (value === null || value === undefined) return '';
		if (value instanceof Date) return value.toLocaleDateString();
		if (typeof value === 'object') return JSON.stringify(value);
		return String(value);
	};

	const rowPayload = $derived.by(() => {
		void [model.state.rowSelection, model.state.expanded];
		return model.getRowPayload(row);
	});
	const rowSelected = $derived.by(() => {
		return !!model.state.rowSelection[row.id];
	});
	const rowExpanded = $derived.by(() => {
		return !!model.state.expanded[row.id];
	});
	const cells = $derived(row.getVisibleCells());
	const cellsById = $derived(new Map(cells.map((entry) => [entry.column.id, entry])));
	// A group row's `original` is one of its members, which says nothing about the group.
	const rowAttrs = $derived(row.getIsGrouped() ? undefined : getRowAttrs?.(row.original as TData));

	// A group row's grouped cell lets its label run on (unless pinned: it would cover what scrolls
	// under it); its aggregated cells paint over that label.
	const groupRole = (
		cell: (typeof cells)[number] | undefined,
		pinned: boolean
	): 'label' | 'aggregate' | 'none' => {
		if (!cell || !row.getIsGrouped()) return 'none';
		if (cell.getIsGrouped()) return pinned ? 'none' : 'label';
		if (!model.isCellAggregated(cell)) return 'none';
		// Only a column that aggregates has something to show here; an empty cell leaves the label clear.
		const config = model.getColumnConfig(cell.column.id);
		return config?.aggregation !== undefined || config?.aggregatedCell !== undefined
			? 'aggregate'
			: 'none';
	};

	const cellPayload = (
		columnId: string,
		cell: (typeof cells)[number] | undefined
	): DataTableCellPayload<TData> | undefined => {
		if (!cell) return undefined;
		return {
			...rowPayload,
			columnId,
			value: model.getCellValue(row, columnId),
			aggregated: model.isCellAggregated(cell),
			grouped: cell.getIsGrouped(),
			groupSize: row.getIsGrouped() ? row.subRows.length : 0,
			startEditing: () => model.startEditing(row, columnId)
		};
	};

	const handleCellKeydown = (
		event: KeyboardEvent,
		column: DataTableColumnInstance<TData>,
		columnIndex: number
	) => {
		if (interactionMode !== 'grid') return;
		if (event.target !== event.currentTarget) {
			// An open editor has its own Escape, and lets one through for a list it holds.
			const editing = model.editing?.row.id === row.id && model.editing.columnId === column.id;
			if (event.key === 'Escape' && !editing) {
				event.preventDefault();
				event.stopPropagation();
				(event.currentTarget as HTMLElement).focus();
			}
			return;
		}
		// Alt with a navigation key is a browser or system shortcut (Alt+Left is Back), as in every
		// other keyboard list, and DataTable binds no action to it.
		if (
			!event.altKey &&
			[
				'Tab',
				'ArrowLeft',
				'ArrowRight',
				'ArrowUp',
				'ArrowDown',
				'Home',
				'End',
				'PageUp',
				'PageDown'
			].includes(event.key)
		) {
			onNavigate(rowIndex, columnIndex, event);
			return;
		}
		if (event.key === ' ' && column.id === DATA_TABLE_SELECTION_COLUMN) {
			event.preventDefault();
			if (!model.props.disabled && row.getCanSelect()) row.toggleSelected();
			return;
		}
		if (event.key !== 'Enter' && event.key !== 'F2') return;
		event.preventDefault();
		if (model.getColumnConfig(column.id)?.editor) {
			model.startEditing(row, column.id);
			return;
		}
		const control = (event.currentTarget as HTMLElement).querySelector<HTMLElement>(
			'button, input, select, textarea, [tabindex]:not([tabindex="-1"])'
		);
		if (control) control.focus();
		else if (event.key === 'Enter' && activatesFrom(column.id)) activate(event);
	};

	const handleCellClick = (
		event: MouseEvent,
		rowIndex: number,
		columnIndex: number,
		columnId: string
	) => {
		const target = event.target;
		const interactive =
			target instanceof Element
				? target.closest(
						'a[href], button, input, select, textarea, label, [contenteditable], [tabindex]:not([tabindex="-1"])'
					)
				: null;
		const onControl = !!interactive && interactive !== event.currentTarget;
		if (interactionMode === 'grid') {
			model.moveFocusedCell(rowIndex, columnIndex);
			if (!onControl) (event.currentTarget as HTMLElement).focus();
		}
		// A click that ends a text selection is the reader copying a value, not opening the row.
		const selecting = !(window.getSelection()?.isCollapsed ?? true);
		if (!onControl && !selecting && activatesFrom(columnId)) activate(event);
	};

	// The selection and actions columns own their clicks; group rows expand rather than open.
	const activatable = $derived(
		!!model.props.onRowActivate && !model.props.disabled && !row.getIsGrouped()
	);
	const activatesFrom = (columnId: string) =>
		activatable &&
		columnId !== DATA_TABLE_DRAG_COLUMN &&
		columnId !== DATA_TABLE_SELECTION_COLUMN &&
		columnId !== DATA_TABLE_ACTIONS_COLUMN &&
		model.editing?.row.id !== row.id;

	const MOVE_KEYS: Record<string, 'previous' | 'next' | 'first' | 'last'> = {
		ArrowUp: 'previous',
		ArrowDown: 'next',
		Home: 'first',
		End: 'last'
	};
	// The grip moves its row with the keyboard; the keys stay with it rather than moving grid focus.
	const moveWithKeyboard = (event: KeyboardEvent) => {
		const target = MOVE_KEYS[event.key];
		if (!target || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		event.preventDefault();
		event.stopPropagation();
		if (reorder?.active && reorder.canDrag) reorder.move(target);
	};
	const activate = (event: MouseEvent | KeyboardEvent) =>
		model.props.onRowActivate?.({ ...rowPayload, event });
	const handleRowFocusIn = (event: FocusEvent) => {
		const target = event.target;
		const cellEl = target instanceof Element ? target.closest('td[data-grid-column]') : null;
		if (!cellEl || cellEl.closest('tr') !== event.currentTarget) return;
		const colAttr = cellEl.getAttribute('data-grid-column');
		if (colAttr !== null) model.moveFocusedCell(rowIndex, Number(colAttr));
	};
</script>

<tr
	{...rowAttrs}
	aria-rowindex={ariaRowIndex}
	aria-level={row.depth ? row.depth + 1 : undefined}
	aria-expanded={row.getCanExpand() ? rowExpanded : undefined}
	aria-selected={row.getCanSelect() ? rowSelected : undefined}
	data-index={rowIndex}
	data-row-id={row.id}
	data-grid-row={rowIndex}
	data-selected={rowSelected}
	class={classes.row({ density, grouped: row.getIsGrouped(), activatable })}
	style:grid-template-columns={gridTemplate}
	onfocusin={handleRowFocusIn}
	{@attach measureAttachment}
>
	{#each columns as column (column.id)}
		{@const allIndex = columnIndexMap.get(column.id) ?? -1}
		{@const cell = cellsById.get(column.id)}
		{@const config = model.getColumnConfig(column.id)}
		{@const pinnedCell = pinnedCellLayouts.get(column.id)}
		{@const pinning = pinnedCell?.side || false}
		{@const gridColumn = allIndex + 1 + (pinning === 'right' ? 1 : 0)}
		{@const isRovingCell =
			interactionMode === 'grid' &&
			model.focusedCell.row === rowIndex &&
			model.focusedCell.column === allIndex}
		{@const isFocused = isRovingCell && model.hasFocusedCell}
		{@const isEditing = model.editing?.row.id === row.id && model.editing.columnId === column.id}
		{@const cellAttrs = row.getIsGrouped()
			? undefined
			: getCellAttrs?.({ row: row.original as TData, columnId: column.id })}
		{@const hasEditor = !!config?.editor}
		<td
			{...cellAttrs}
			role={interactionMode === 'grid' ? 'gridcell' : undefined}
			aria-colindex={allIndex + 1}
			tabindex={interactionMode === 'grid' ? (isRovingCell ? 0 : -1) : undefined}
			data-grid-column={allIndex}
			data-column-id={column.id}
			data-focused={isFocused || undefined}
			class={classes.cell({
				density,
				align:
					config?.align ??
					(column.id === DATA_TABLE_SELECTION_COLUMN || column.id === DATA_TABLE_DRAG_COLUMN
						? 'center'
						: 'start'),
				pinned: !!pinning,
				focused: isFocused,
				editing: isEditing,
				group: groupRole(cell, !!pinning),
				class: [
					config?.class,
					column.id === DATA_TABLE_SELECTION_COLUMN ? classes.selectionCell() : '',
					column.id === DATA_TABLE_DRAG_COLUMN ? classes.rowDragCell() : '',
					column.id === DATA_TABLE_ACTIONS_COLUMN ? classes.actionsCell() : '',
					classes.pinnedBoundary({ side: pinnedCell?.boundary ?? 'none' })
				]
					.filter(Boolean)
					.join(' ')
			})}
			style:grid-column={gridColumn}
			style:position={pinning ? 'sticky' : undefined}
			style:inset-inline-start={pinning === 'left' ? `${pinnedCell?.offset ?? 0}px` : undefined}
			style:inset-inline-end={pinning === 'right' ? `${pinnedCell?.offset ?? 0}px` : undefined}
			title={column.id === DATA_TABLE_DRAG_COLUMN && reorder && !reorder.active
				? t.dataTableRowReorderPaused
				: undefined}
			onmousedown={hasEditor
				? (event) => {
						if (event.detail > 1) event.preventDefault();
					}
				: undefined}
			onclick={interactionMode === 'grid' || activatable
				? (event) => handleCellClick(event, rowIndex, allIndex, column.id)
				: undefined}
			onkeydown={interactionMode === 'grid'
				? (event) => handleCellKeydown(event, column, allIndex)
				: undefined}
			ondblclick={hasEditor
				? (event) => {
						event.preventDefault();
						model.startEditing(row, column.id);
					}
				: undefined}
		>
			{#if column.id === DATA_TABLE_DRAG_COLUMN}
				<button
					type="button"
					data-dnd-handle
					disabled={!reorder?.active || !reorder.canDrag}
					class={classes.rowDragHandle()}
					aria-label={t.dataTableMoveRow(rowIndex + 1)}
					aria-keyshortcuts="ArrowUp ArrowDown Home End"
					onkeydown={moveWithKeyboard}
				>
					{@render dotsSixVerticalIcon({ class: 'size-4', 'aria-hidden': 'true' })}
				</button>
			{:else if column.id === DATA_TABLE_SELECTION_COLUMN}
				<DataTableSelectionCheckbox
					label={t.dataTableSelectRow(rowIndex + 1)}
					value={rowSelected}
					disabled={model.props.disabled || !row.getCanSelect()}
					onValueChange={(checked) => row.toggleSelected(checked)}
					{classes}
				/>
			{:else if column.id === DATA_TABLE_ACTIONS_COLUMN}
				{#if typeof model.props.rowActions === 'function'}
					{@render model.props.rowActions(rowPayload)}
				{:else if model.props.rowActions}
					{model.props.rowActions}
				{/if}
			{:else if isEditing && dataTableEditor.current}
				{@const DataTableEditor = dataTableEditor.current.default}
				<DataTableEditor {row} columnId={column.id} {model} {classes} {density} />
			{:else if cell && config}
				{#if !model.props.cell && !config.cell && !cell.getIsGrouped() && !model.isCellAggregated(cell) && !cell.getIsPlaceholder() && !(cell.column.id === firstDataColumnId && row.getCanExpand() && !row.getIsGrouped())}
					<span class={classes.cellContent()}>
						{formatPlainValue(model.getCellValue(row, column.id))}
					</span>
				{:else}
					{@const payload = cellPayload(column.id, cell)}
					{#if payload}
						<DataTableCellContent
							{row}
							{cell}
							{payload}
							{config}
							{firstDataColumnId}
							{rowExpanded}
							{model}
							{classes}
							{t}
							spill={groupRole(cell, !!pinning) === 'label'}
						/>
					{/if}
				{/if}
			{/if}
		</td>
	{/each}
</tr>

{#if rowExpanded && model.props.expandedContent && !row.getIsGrouped()}
	<tr
		aria-rowindex={ariaRowIndex + 1}
		data-detail-for={rowIndex}
		class={classes.detailRow()}
		style:grid-template-columns={gridTemplate}
		{@attach detailMeasureAttachment}
	>
		<td
			role={interactionMode === 'grid' ? 'gridcell' : undefined}
			aria-colindex={interactionMode === 'grid' ? 1 : undefined}
			aria-colspan={interactionMode === 'grid' ? allColumns.length : undefined}
			colspan={allColumns.length}
			class={classes.detailCell({ density })}
			style:grid-column="1 / -1"
		>
			<Slot render={model.props.expandedContent} payload={rowPayload} />
		</td>
	</tr>
{/if}
