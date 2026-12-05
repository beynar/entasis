<!--
	A table's chrome (Notion's), for `createTablePlugin({ grip, menu, add })`: a row's or a column's
	grip (drag to move, click for its menu), that menu, or the `+` under or beside the table. The
	grip's drag, keys and ARIA, the menu's keys, id and role, and each row's ARIA are edytor's.
-->
<script lang="ts">
	import type { TableAddPayload, TableChrome, TableGripPayload } from 'edytor';
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import { plusIcon } from '../Icons/plus.js';
	import { dotsSixVerticalIcon } from '../Icons/dotsSixVertical.js';
	import { dotsSixIcon } from '../Icons/dotsSix.js';
	import DocumentEditorRowIcon from './DocumentEditorRowIcon.svelte';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { keepFocus } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';
	import { tableRowName } from './documentEditor.words.js';

	let { grip, menu, add }: { grip?: TableGripPayload; menu?: TableChrome; add?: TableAddPayload } =
		$props();
	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const menuName = (kind: string | undefined) =>
		kind === 'column' ? t.documentEditorColumnMenu : t.documentEditorRowMenu;
</script>

{#if grip}
	<button
		type="button"
		class={classes.tableGrip({ kind: grip.kind })}
		data-edytor-table-grip={grip.kind}
		data-dragging={grip.dragging ? 'true' : undefined}
		aria-label={menuName(grip.kind)}
		{@attach grip.grip}
	>
		{#if grip.kind === 'column'}
			{@render dotsSixIcon({ size: '0.875rem' })}
		{:else}
			{@render dotsSixVerticalIcon({ size: '0.875rem' })}
		{/if}
	</button>
{:else if menu}
	<DocumentEditorFloating
		anchor={() => menu.anchor}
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
				aria-label={menuName(menu.menu?.kind)}
				onmousedown={keepFocus}
				{@attach menu.popup}
				{@attach menu.keys}
			>
				{#each menu.items as item (item.item.id)}
					<MenuOption
						size={ui.size}
						density="compact"
						color={item.danger && item.selected ? 'danger' : 'neutral'}
						highlighted={item.selected}
						disabled={item.disabled}
						attrs={{ 'data-testid': `table-menu-${item.item.id}`, onmousemove: item.select }}
						onclick={item.run}
						{@attach item.option}
					>
						<DocumentEditorRowIcon id={item.item.id} />
						<span class="truncate">{tableRowName(t, item.item.id)}</span>
					</MenuOption>
				{/each}
			</div>
		{/snippet}
	</DocumentEditorFloating>
{:else if add}
	{@const label = add.kind === 'row' ? t.documentEditorAddRow : t.documentEditorAddColumn}
	<button
		type="button"
		class={classes.tableAdd()}
		data-edytor-table-add={add.kind}
		aria-label={label}
		title={label}
		onmousedown={keepFocus}
		onclick={add.add}
	>
		{@render plusIcon({ size: '0.875rem' })}
	</button>
{/if}
