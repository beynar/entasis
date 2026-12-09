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
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import { plusIcon } from '../Icons/plus.js';
	import { dotsSixVerticalIcon } from '../Icons/dotsSixVertical.js';
	import { dotsSixIcon } from '../Icons/dotsSix.js';
	import DocumentEditorRowIcon from './DocumentEditorRowIcon.svelte';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { keepFocus, type ChromeAnchor } from './documentEditor.chrome.js';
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

	let selectedIndex = $state(0);
	let dragging = $state(false);
	let suppressClick = false;

	const menuName = $derived(
		kind === 'column' ? t.documentEditorColumnMenu : t.documentEditorRowMenu
	);

	const startGripDrag = (event: PointerEvent) => {
		if (event.button !== 0 || editor.readonly || !tableEl) return;
		const doc = tableEl.ownerDocument;
		const startX = event.clientX;
		const startY = event.clientY;
		const sourceIdx = kind === 'column' ? colIndex : rowIndex;
		let active = false;
		let dropSlot = -1;
		let lineEl: HTMLElement | null = null;
		const dimmedEls: HTMLElement[] = [];

		const cleanup = (commit: boolean) => {
			doc.removeEventListener('pointermove', onMove);
			doc.removeEventListener('pointerup', onUp);
			doc.removeEventListener('pointercancel', onCancel);
			doc.removeEventListener('keydown', onKey);
			lineEl?.remove();
			lineEl = null;
			for (const el of dimmedEls.splice(0)) el.style.removeProperty('opacity');
			doc.body?.style.removeProperty('user-select');
			doc.body?.style.removeProperty('cursor');
			if (active) {
				active = false;
				dragging = false;
				onDragChange?.(false);
				suppressClick = true;
				setTimeout(() => {
					suppressClick = false;
				}, 100);
				if (commit && dropSlot >= 0 && dropSlot !== sourceIdx && dropSlot !== sourceIdx + 1) {
					if (kind === 'column') moveTableColumn(editor, tableId, sourceIdx, dropSlot);
					else moveTableRow(editor, tableId, sourceIdx, dropSlot);
				}
			}
		};

		const onMove = (e: PointerEvent) => {
			if (!active) {
				if (Math.hypot(e.clientX - startX, e.clientY - startY) < 4) return;
				active = true;
				dragging = true;
				onDragChange?.(true);
				doc.body?.style.setProperty('user-select', 'none');
				doc.body?.style.setProperty('cursor', 'grabbing');
				try {
					doc.getSelection()?.removeAllRanges();
				} catch {
					// Ignore selection errors
				}
				const rows = Array.from(
					tableEl.querySelectorAll<HTMLElement>('[data-edytor-type="tableRow"]')
				);
				if (kind === 'column') {
					for (const r of rows) {
						const cell = r.querySelectorAll<HTMLElement>('[data-edytor-type="tableCell"]')[
							sourceIdx
						];
						if (cell) {
							cell.style.opacity = '0.45';
							dimmedEls.push(cell);
						}
					}
				} else if (rows[sourceIdx]) {
					rows[sourceIdx]!.style.opacity = '0.45';
					dimmedEls.push(rows[sourceIdx]!);
				}
				lineEl = doc.createElement('div');
				lineEl.setAttribute('data-edytor-table-drop-line', kind);
				doc.body?.appendChild(lineEl);
			}

			const tr = tableEl.getBoundingClientRect();
			const rows = Array.from(
				tableEl.querySelectorAll<HTMLElement>('[data-edytor-type="tableRow"]')
			);
			if (!rows.length || !lineEl) return;

			const pad = 48;
			const outside =
				e.clientX < tr.left - pad ||
				e.clientX > tr.right + pad ||
				e.clientY < tr.top - pad ||
				e.clientY > tr.bottom + pad;
			if (outside) {
				dropSlot = -1;
				lineEl.style.display = 'none';
				return;
			}

			if (kind === 'column') {
				const firstCells = Array.from(
					rows[0]!.querySelectorAll<HTMLElement>('[data-edytor-type="tableCell"]')
				);
				if (!firstCells.length) return;
				const rects = firstCells.map((c) => c.getBoundingClientRect());
				const boundaries: number[] = [rects[0]!.left];
				for (let i = 0; i < rects.length - 1; i++) {
					boundaries.push((rects[i]!.right + rects[i + 1]!.left) / 2);
				}
				boundaries.push(rects[rects.length - 1]!.right);
				let bestSlot = 0;
				let bestDist = Infinity;
				for (let i = 0; i < boundaries.length; i++) {
					const d = Math.abs(e.clientX - boundaries[i]!);
					if (d < bestDist) {
						bestDist = d;
						bestSlot = i;
					}
				}
				dropSlot = bestSlot;
				if (bestSlot === sourceIdx || bestSlot === sourceIdx + 1) {
					lineEl.style.display = 'none';
					return;
				}
				const x = boundaries[bestSlot]!;
				lineEl.style.cssText =
					`position:fixed;display:block;left:${x - 2}px;top:${tr.top}px;width:4px;height:${Math.max(16, tr.height)}px;` +
					'background:var(--edytor-table-drop-color,rgba(35,131,226,0.65));border-radius:2px;pointer-events:none;z-index:50;';
			} else {
				const rects = rows.map((r) => r.getBoundingClientRect());
				const boundaries: number[] = [rects[0]!.top];
				for (let i = 0; i < rects.length - 1; i++) {
					boundaries.push((rects[i]!.bottom + rects[i + 1]!.top) / 2);
				}
				boundaries.push(rects[rects.length - 1]!.bottom);
				let bestSlot = 0;
				let bestDist = Infinity;
				for (let i = 0; i < boundaries.length; i++) {
					const d = Math.abs(e.clientY - boundaries[i]!);
					if (d < bestDist) {
						bestDist = d;
						bestSlot = i;
					}
				}
				dropSlot = bestSlot;
				if (bestSlot === sourceIdx || bestSlot === sourceIdx + 1) {
					lineEl.style.display = 'none';
					return;
				}
				const y = boundaries[bestSlot]!;
				lineEl.style.cssText =
					`position:fixed;display:block;left:${tr.left}px;top:${y - 2}px;width:${Math.max(16, tr.width)}px;height:4px;` +
					'background:var(--edytor-table-drop-color,rgba(35,131,226,0.65));border-radius:2px;pointer-events:none;z-index:50;';
			}
		};

		const onUp = () => cleanup(true);
		const onCancel = () => cleanup(false);
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape' && active) {
				e.preventDefault();
				cleanup(false);
			}
		};

		doc.addEventListener('pointermove', onMove);
		doc.addEventListener('pointerup', onUp);
		doc.addEventListener('pointercancel', onCancel);
		doc.addEventListener('keydown', onKey);
	};

	type MenuAction = {
		id: string;
		danger?: boolean;
		disabled?: boolean;
		run: () => void;
	};

	const rowCount = $derived(editor.doc.children(tableId).length);
	const colCount = $derived.by(() => {
		const rows = editor.doc.children(tableId);
		return rows.length ? editor.doc.children(rows[0]!).length : 0;
	});

	const items = $derived<MenuAction[]>(
		kind === 'row'
			? [
					{
						id: 'insert-above',
						run: () => {
							addTableRow(editor, tableId, rowIndex);
							onClose?.();
						}
					},
					{
						id: 'insert-below',
						run: () => {
							addTableRow(editor, tableId, rowIndex + 1);
							onClose?.();
						}
					},
					{
						id: 'move-up',
						disabled: rowIndex <= 0,
						run: () => {
							moveTableRow(editor, tableId, rowIndex, rowIndex - 1);
							onClose?.();
						}
					},
					{
						id: 'move-down',
						disabled: rowIndex >= rowCount - 1,
						run: () => {
							moveTableRow(editor, tableId, rowIndex, rowIndex + 2);
							onClose?.();
						}
					},
					{
						id: 'delete-row',
						danger: true,
						run: () => {
							if (rowId) deleteTableRow(editor, rowId);
							onClose?.();
						}
					}
				]
			: [
					{
						id: 'insert-left',
						run: () => {
							addTableColumn(editor, tableId, colIndex);
							onClose?.();
						}
					},
					{
						id: 'insert-right',
						run: () => {
							addTableColumn(editor, tableId, colIndex + 1);
							onClose?.();
						}
					},
					{
						id: 'move-left',
						disabled: colIndex <= 0,
						run: () => {
							moveTableColumn(editor, tableId, colIndex, colIndex - 1);
							onClose?.();
						}
					},
					{
						id: 'move-right',
						disabled: colIndex >= colCount - 1,
						run: () => {
							moveTableColumn(editor, tableId, colIndex, colIndex + 2);
							onClose?.();
						}
					},
					{
						id: 'delete-column',
						danger: true,
						run: () => {
							deleteTableColumn(editor, tableId, colIndex);
							onClose?.();
						}
					}
				]
	);

	const onMenuKeyDown = (event: KeyboardEvent) => {
		if (!items.length) return;
		if (event.key === 'ArrowDown') {
			event.preventDefault();
			selectedIndex = (selectedIndex + 1) % items.length;
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			selectedIndex = (selectedIndex - 1 + items.length) % items.length;
		} else if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			const item = items[selectedIndex];
			if (item && !item.disabled) item.run();
		} else if (event.key === 'Escape') {
			event.preventDefault();
			onClose?.();
		}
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
		onpointerdown={startGripDrag}
		onclick={(e) => {
			if (suppressClick) return;
			onOpenMenu?.(e.currentTarget as HTMLElement);
		}}
	>
		{#if kind === 'column'}
			{@render dotsSixIcon({ size: '0.875rem' })}
		{:else}
			{@render dotsSixVerticalIcon({ size: '0.875rem' })}
		{/if}
	</button>
{:else if mode === 'menu'}
	<DocumentEditorFloating
		anchor={() => anchor}
		offset={4}
		surface={classes.surface({ size: ui.size })}
	>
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
				{@attach (node: HTMLElement) => node.focus({ preventScroll: true })}
			>
				{#each items as item, index (item.id)}
					<MenuOption
						size={ui.size}
						density="compact"
						color={item.danger && selectedIndex === index ? 'danger' : 'neutral'}
						highlighted={selectedIndex === index}
						disabled={item.disabled}
						attrs={{
							'data-testid': `table-menu-${item.id}`,
							onmousemove: () => (selectedIndex = index)
						}}
						onclick={item.run}
					>
						<DocumentEditorRowIcon id={item.id} />
						<span class="truncate">{tableRowName(t, item.id)}</span>
					</MenuOption>
				{/each}
			</div>
		{/snippet}
	</DocumentEditorFloating>
{:else if mode === 'add'}
	{@const label = kind === 'row' ? t.documentEditorAddRow : t.documentEditorAddColumn}
	<button
		type="button"
		class={classes.tableAdd()}
		data-edytor-table-add={kind}
		aria-label={label}
		title={label}
		onmousedown={keepFocus}
		onclick={() =>
			kind === 'row' ? addTableRow(editor, tableId) : addTableColumn(editor, tableId)}
	>
		{@render plusIcon({ size: '0.875rem' })}
	</button>
{/if}
