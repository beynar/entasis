<!--
	The block menu (Notion's), for `createBlockMenuPlugin({ menu })`: a search field, the block's
	actions, Turn into and Color with their flyouts. The field's keys (`keys`), the menu's id, role
	and publication to the view's root (`popup`, `flyoutMenu`) and a row's role, id and checked
	state (`option(index, flyout)`) are the controller's attachments.
-->
<script lang="ts">
	import { createAttachmentKey } from 'svelte/attachments';
	import type { BlockMenuAction, BlockMenuColor, BlockMenuController, KindRow } from 'edytor';
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import TextInput from '../Form/TextInput/TextInput.svelte';
	import Separator from '../Separator/Separator.svelte';
	import { caretRightIcon } from '../Icons/caretRight.js';
	import { checkIcon } from '../Icons/check.js';
	import DocumentEditorRowIcon from './DocumentEditorRowIcon.svelte';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { PALETTE, keepFocus } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let { controller }: { controller: BlockMenuController } = $props();
	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const rows = $derived(controller.rows);
	const keysKey = createAttachmentKey();
	/** The menu's element: its flyout stands beside it. */
	let menuNode = $state<HTMLElement>();

	type Row = BlockMenuAction | KindRow | BlockMenuColor;
	/** A row's shape: a colour (`field`), a kind (`value`), or an action. */
	const shape = (row: Row) => ('field' in row ? 'color' : 'value' in row ? 'kind' : 'action');

	/**
	 * The heading over row `index` where its group starts: Turn into over the kinds, Color over the
	 * colours (in the Color flyout, one per field).
	 */
	const heading = (list: Row[], index: number, flyout: boolean) => {
		const [row, before] = [list[index]!, list[index - 1]];
		const group = (of: Row) => (flyout && 'field' in of ? of.field : shape(of));
		if (shape(row) === 'action' || (before && group(before) === group(row))) return;
		if (!('field' in row)) return t.documentEditorTurnInto;
		if (!flyout) return t.documentEditorColor;
		return row.field === 'color' ? t.documentEditorTextColor : t.documentEditorBackgroundColor;
	};

	/** The role the controller's `option` gives a row (kept so the two never disagree). */
	const roleOf = (row: Row) =>
		'field' in row
			? 'menuitemradio'
			: 'value' in row || row.checked === undefined
				? 'menuitem'
				: 'menuitemcheckbox';

	const isHighlighted = (index: number, flyout: boolean) =>
		(flyout ? controller.flyoutIndex : controller.index) === index;

	const select = (index: number, flyout: boolean) =>
		flyout ? (controller.flyoutIndex = index) : (controller.index = index);

	/** Hovering makes a row the keyboard's (an action's also opens or closes its flyout). */
	const hover = (row: Row, index: number, flyout: boolean) => () => {
		select(index, flyout);
		if (shape(row) !== 'action' || flyout) return;
		const action = row as BlockMenuAction;
		if (action.submenu) {
			if (controller.flyout !== action.submenu) controller.openFlyout(action.submenu);
		} else controller.flyout = false;
	};

	/** A colour row's swatch colour: the theme's block colour token, Notion's light value behind it. */
	const swatch = (row: BlockMenuColor) => {
		if (row.value === null) return undefined;
		const light = PALETTE.find(({ name }) => name === row.value);
		const fallback = row.field === 'color' ? light?.text : light?.background;
		return `var(--edytor-${row.field}-${row.value}, ${fallback ?? 'currentColor'})`;
	};
</script>

{#snippet list(list: Row[], flyout: boolean)}
	{#each list as row, index (`${shape(row)}:${row.id}`)}
		{@const title = heading(list, index, flyout)}
		{@const highlighted = isHighlighted(index, flyout)}
		{#if title}<div class={classes.menuHeading()} role="presentation">{title}</div>{/if}
		{#if row.id === 'delete' || row.id === 'duplicate'}
			<Separator class="my-xs" />
		{/if}
		<MenuOption
			role={roleOf(row)}
			size={ui.size}
			density="compact"
			color={'danger' in row && row.danger && highlighted ? 'danger' : 'neutral'}
			{highlighted}
			data-testid={'value' in row ? undefined : `block-menu-${row.id}`}
			attrs={{
				'data-field': 'field' in row ? row.field : undefined,
				'data-current':
					'field' in row
						? String(controller.isCurrentColor(row))
						: 'value' in row && flyout
							? String(row === controller.currentKind)
							: undefined,
				'data-checked':
					'checked' in row && row.checked !== undefined ? String(row.checked) : undefined,
				'data-submenu': 'submenu' in row && row.submenu ? 'true' : undefined,
				onmousemove: hover(row, index, flyout)
			}}
			onclick={() => {
				select(index, flyout);
				controller.run(row);
			}}
			{@attach controller.option(index, flyout)}
		>
			{#if 'field' in row}
				<span
					class={classes.swatch()}
					style:color={row.field === 'color' ? swatch(row) : undefined}
					style:background={row.field === 'background' ? swatch(row) : undefined}
					aria-hidden="true">{row.field === 'color' ? 'A' : ''}</span
				>
			{:else}
				<DocumentEditorRowIcon id={'value' in row ? row.id : row.icon} />
			{/if}
			<span class="truncate">{row.label}</span>
			{#if 'submenu' in row && row.submenu}
				<span class={classes.rowHint()} aria-hidden="true"
					>{@render caretRightIcon({ size: '1em' })}</span
				>
			{:else if 'checked' in row && row.checked !== undefined}
				<span class={classes.toggle({ on: row.checked })} aria-hidden="true"></span>
			{:else if ('field' in row && controller.isCurrentColor(row)) || ('value' in row && flyout && row === controller.currentKind)}
				<span class={classes.rowHint({ class: 'text-neutral' })} aria-hidden="true"
					>{@render checkIcon({ size: '1em' })}</span
				>
			{:else if 'hint' in row && row.hint}
				<span class={classes.rowHint()}>{row.hint}</span>
			{/if}
		</MenuOption>
	{/each}
{/snippet}

<DocumentEditorFloating
	anchor={() => controller.anchor}
	position="right-start"
	surface={classes.surface({ size: ui.size })}
>
	{#snippet children(floating)}
		<div
			{...floating}
			class={classes.menu({ width: 'block' })}
			data-testid="block-menu"
			data-document-editor-menu="block"
			data-open=""
			data-edytor-block-menu
			tabindex="-1"
			role="presentation"
			onmousedown={keepFocus}
			{@attach (node: HTMLElement) => {
				menuNode = node;
			}}
		>
			<div class={classes.menuField()}>
				<TextInput
					size="small"
					placeholder={t.documentEditorBlockSearch}
					value={controller.query}
					onValueChange={(value) => controller.search(value ?? '')}
					inputAttrs={{
						'aria-label': t.documentEditorBlockSearchLabel,
						autocomplete: 'off',
						[keysKey]: controller.keys
					}}
				/>
			</div>
			<div
				class={classes.menuList()}
				role="menu"
				aria-label={t.documentEditorBlockMenu}
				{@attach controller.popup}
			>
				{#if !controller.query}
					<div class={classes.menuHeading()} role="presentation">
						{controller.currentKind?.label ?? t.documentEditorBlock}
					</div>
				{/if}
				{@render list(rows, false)}
				{#if rows.length === 0}
					<div class={classes.menuEmpty()} role="presentation">{t.documentEditorNoResults}</div>
				{/if}
			</div>
		</div>
	{/snippet}
</DocumentEditorFloating>
<!-- The open flyout: a new element for each (its id, name and opening), beside the menu. -->
{#each controller.flyout ? [controller.flyout] : [] as flyout (flyout)}
	<DocumentEditorFloating
		anchor={() => menuNode}
		position="right-start"
		offset={4}
		surface={classes.surface({ size: ui.size })}
	>
		{#snippet children(floating)}
			<div
				{...floating}
				class={classes.menu({ width: 'flyout' })}
				data-document-editor-menu="block-flyout"
				data-open=""
				data-testid="block-menu-flyout"
				role="menu"
				tabindex="-1"
				aria-label={flyout === 'color' ? t.documentEditorColor : t.documentEditorTurnInto}
				onmousedown={keepFocus}
				{@attach controller.flyoutMenu}
			>
				<div class={classes.menuList()} role="presentation">
					{@render list(controller.flyoutRows, true)}
				</div>
			</div>
		{/snippet}
	</DocumentEditorFloating>
{/each}
