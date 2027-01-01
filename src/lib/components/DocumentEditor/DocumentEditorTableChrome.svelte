<!--
	A table's chrome (Notion's), wired to v9's headless table commands: a row's or a column's grip
	(drag to reorder, click for its menu), that menu, or the `+` under or beside the table.
-->
<script lang="ts">
	import {
		addTableColumn,
		addTableRow,
		deleteTableColumn,
		deleteTableRow,
		moveTableColumn,
		moveTableRow,
		type BlockId,
		type Editor
	} from 'edytor/core';
	import { dragSession } from '$lib/utils/edgeScroll.js';
	import { createPointerDrag } from '$lib/utils/pointerDrag.js';
	import { useListNavigation } from '$lib/utils/useListNavigation.svelte.js';
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import { plusIcon } from '../Icons/plus.js';
	import { dotsSixVerticalIcon } from '../Icons/dotsSixVertical.js';
	import { dotsSixIcon } from '../Icons/dotsSix.js';
	import DocumentEditorRowIcon from './DocumentEditorRowIcon.svelte';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { focusOnMount, keepFocus, type ChromeAnchor } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';
	import { tableRowName } from './documentEditor.words.js';

	let {
		editor,
		tableId,
		tableEl = null,
		rowId,
		rowIndex = 0,
		colIndex = 0,
		kind = 'row',
		mode = 'menu',
		anchor = null,
		onOpenMenu,
		onDragChange,
		onClose
	}: {
		editor: Editor;
		tableId: BlockId;
		tableEl?: HTMLElement | null;
		rowId?: BlockId;
		rowIndex?: number;
		colIndex?: number;
		kind?: 'row' | 'column';
		mode?: 'grip' | 'menu' | 'add';
		anchor?: ChromeAnchor | null;
		onOpenMenu?: (trigger: HTMLElement) => void;
		onDragChange?: (dragging: boolean) => void;
		onClose?: () => void;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const uid = $props.id();

	const column = $derived(kind === 'column');
	const index = $derived(column ? colIndex : rowIndex);
	const menuName = $derived(column ? t.documentEditorColumnMenu : t.documentEditorRowMenu);
	const add = $derived(column ? addTableColumn : addTableRow);
	const move = $derived(column ? moveTableColumn : moveTableRow);

	// ── Reordering by the grip ──────────────────────────────────────────────
	/** How far from the table a row or a column can still be dropped, in px. */
	const REACH = 48;
	let dragging = $state(false);
	/** The place of the line where it would land. */
	let line = $state<string | null>(null);
	let slot = -1;
	let pointer = { x: 0, y: 0 };
	let faded: HTMLElement[] = [];
	let stop: (() => void) | undefined;

	/** The cells of each row, or of each column: a row has no box of its own. */
	const lanes = () => {
		const rows = [...tableEl!.querySelectorAll('[data-edytor-type="tableRow"]')].map((row) => [
			...row.querySelectorAll<HTMLElement>('[data-edytor-type="tableCell"]')
		]);
		return column ? (rows[0] ?? []).map((_, at) => rows.flatMap((row) => row[at] ?? [])) : rows;
	};

	const aim = () => {
		slot = -1;
		line = null;
		const { x, y } = pointer;
		const box = tableEl!.getBoundingClientRect();
		const beside = x < box.left - REACH || x > box.right + REACH;
		if (beside || y < box.top - REACH || y > box.bottom + REACH) return;
		const rtl = getComputedStyle(tableEl!).direction === 'rtl';
		const [start, end] = !column
			? (['top', 'bottom'] as const)
			: rtl
				? (['right', 'left'] as const)
				: (['left', 'right'] as const);
		// A cell covered by a merged one is not drawn.
		const boxes = lanes().map((lane) =>
			lane.find((cell) => cell.offsetWidth)?.getBoundingClientRect()
		);
		const edges = [...boxes.map((lane) => lane?.[start]), boxes.at(-1)?.[end]];
		const distances = edges.map((edge) => Math.abs((column ? x : y) - (edge ?? Infinity)));
		const nearest = distances.indexOf(Math.min(...distances));
		const edge = edges[nearest];
		if (edge === undefined || nearest === index || nearest === index + 1) return;
		slot = nearest;
		line = column
			? `left:${edge - 2}px;top:${box.top}px;width:4px;height:${box.height}px`
			: `top:${edge - 2}px;left:${box.left}px;height:4px;width:${box.width}px`;
	};

	const release = () => {
		stop?.();
		for (const cell of faded) cell.style.removeProperty('opacity');
		faded = [];
		line = null;
		dragging = false;
		onDragChange?.(false);
	};

	const drag = createPointerDrag<HTMLElement>({
		disabled: () => editor.readonly || !tableEl,
		escape: true,
		suppressClick: true,
		shouldActivate: ({ deltaX, deltaY }) => Math.hypot(deltaX, deltaY) >= 4,
		onStart: () => {
			dragging = true;
			onDragChange?.(true);
			document.getSelection()?.removeAllRanges();
			faded = lanes()[index] ?? [];
			for (const cell of faded) cell.style.opacity = '0.45';
			stop = dragSession({
				element: () => (column && faded[0]) || tableEl!,
				pointer: () => (column ? [pointer.x, null] : [null, pointer.y]),
				onScroll: aim
			});
		},
		onMove: (payload) => {
			pointer = payload;
			aim();
		},
		onEnd: () => {
			const to = slot;
			release();
			if (to >= 0) move(editor, tableId, index, to);
		},
		onCancel: () => dragging && release()
	});

	// ── The menu ────────────────────────────────────────────────────────────
	const count = $derived.by(() => {
		const rows = editor.doc.children(tableId);
		return column ? (rows[0] ? editor.doc.children(rows[0]).length : 0) : rows.length;
	});

	/** The first column is on the right. */
	const mirrored = $derived(
		column && !!tableEl && getComputedStyle(tableEl).direction === 'rtl' ? 1 : 0
	);
	const backward = $derived({
		disabled: index <= 0,
		run: () => move(editor, tableId, index, index - 1)
	});
	const forward = $derived({
		disabled: index >= count - 1,
		run: () => move(editor, tableId, index, index + 2)
	});

	type MenuAction = { id: string; danger?: boolean; disabled?: boolean; run: () => void };
	const items = $derived<MenuAction[]>([
		{
			id: column ? 'insert-left' : 'insert-above',
			run: () => add(editor, tableId, index + mirrored)
		},
		{
			id: column ? 'insert-right' : 'insert-below',
			run: () => add(editor, tableId, index + 1 - mirrored)
		},
		{ id: column ? 'move-left' : 'move-up', ...(mirrored ? forward : backward) },
		{ id: column ? 'move-right' : 'move-down', ...(mirrored ? backward : forward) },
		{
			id: column ? 'delete-column' : 'delete-row',
			danger: true,
			run: () => {
				if (column) deleteTableColumn(editor, tableId, index);
				else if (rowId) deleteTableRow(editor, rowId);
			}
		}
	]);

	const pick = (id: string) => {
		items.find((item) => item.id === id)?.run();
		onClose?.();
	};

	const nav = useListNavigation({
		values: () => items.filter((item) => !item.disabled).map((item) => item.id),
		idPrefix: uid,
		onSelect: pick
	});

	const onMenuKeyDown = (event: KeyboardEvent) => {
		if (event.key !== 'Escape' && event.key !== ' ') return nav.onKeydown(event);
		event.preventDefault();
		if (event.key === 'Escape') onClose?.();
		else if (nav.highlighted) pick(nav.highlighted);
	};
</script>

{#if mode === 'grip'}
	<button
		type="button"
		class={classes.tableGrip({ kind })}
		data-edytor-table-grip={kind}
		data-dragging={dragging ? 'true' : undefined}
		aria-label={menuName}
		onmousedown={keepFocus}
		onclick={(event) => onOpenMenu?.(event.currentTarget)}
		{@attach drag}
	>
		{@render (column ? dotsSixIcon : dotsSixVerticalIcon)({ size: '0.875rem' })}
	</button>
	{#if line}
		<!-- In the top layer, where `fixed` means the window even inside what is transformed. -->
		<div
			popover="manual"
			{@attach (node) => node.showPopover()}
			class="pointer-events-none fixed inset-auto m-0 rounded-sm border-0 p-0"
			style="background:var(--edytor-table-drop-color);{line}"
			data-edytor-table-drop-line={kind}
		></div>
	{/if}
{:else if mode === 'menu'}
	<DocumentEditorFloating anchor={() => anchor} offset={4}>
		{#snippet children(floating)}
			<div
				{...floating}
				class={[classes.menu({ width: 'auto' }), 'p-xs']}
				data-document-editor-menu="table"
				data-open=""
				data-testid="table-menu"
				role="menu"
				tabindex="-1"
				aria-label={menuName}
				onmousedown={keepFocus}
				onkeydown={onMenuKeyDown}
				aria-activedescendant={nav.activeDescendant}
				{...focusOnMount}
			>
				{#each items as item (item.id)}
					{@const highlighted = nav.highlighted === item.id}
					<MenuOption
						role="menuitem"
						size={ui.size}
						density="compact"
						color={item.danger && highlighted ? 'danger' : 'neutral'}
						{highlighted}
						disabled={item.disabled}
						attrs={{
							id: nav.optionId(item.id),
							'data-testid': `table-menu-${item.id}`,
							onmousemove: (event: MouseEvent) =>
								!item.disabled && nav.pointerHighlight(item.id, event)
						}}
						onclick={() => pick(item.id)}
					>
						<DocumentEditorRowIcon id={item.id} />
						<span class="truncate">{tableRowName(t, item.id)}</span>
					</MenuOption>
				{/each}
			</div>
		{/snippet}
	</DocumentEditorFloating>
{:else if mode === 'add'}
	{@const label = column ? t.documentEditorAddColumn : t.documentEditorAddRow}
	<button
		type="button"
		class={classes.tableAdd()}
		data-edytor-table-add={kind}
		aria-label={label}
		title={label}
		onmousedown={keepFocus}
		onclick={() => add(editor, tableId)}
	>
		{@render plusIcon({ size: '0.875rem' })}
	</button>
{/if}
