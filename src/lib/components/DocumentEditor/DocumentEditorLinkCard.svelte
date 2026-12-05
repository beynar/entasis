<!--
	The card under a hovered link (Notion's), for `createToolbarPlugin({ card })`: the link's URL
	with Open, Edit and Remove, just below the link. Its host cancels each press, so none takes the
	editor's focus, and its top padding bridges the link and the card for the pointer.
-->
<script lang="ts">
	import type { ToolbarController } from 'edytor';
	import Button from '../Button/Button.svelte';
	import { linkIcon } from '../Icons/link.js';
	import { arrowSquareOutIcon } from '../Icons/arrowSquareOut.js';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { dom } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let { controller }: { controller: ToolbarController } = $props();
	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
</script>

<DocumentEditorFloating
	anchor={() => controller.cardAnchor}
	offset={0}
	surface={classes.surface({ size: ui.size })}
>
	{#snippet children(floating)}
		<div
			{...floating}
			class={classes.toolbar({ class: 'ps-sm max-w-md' })}
			data-testid="link-card"
			data-document-editor-link-card
			data-open=""
			data-edytor-link-card
			role="toolbar"
			aria-label={t.documentEditorLink}
		>
			<span class={classes.linkUrl()} title={controller.hoveredHref}>
				<span class="shrink-0" aria-hidden="true">{@render linkIcon({ size: '1rem' })}</span>
				<span class="truncate">{controller.hoveredHref}</span>
			</span>
			<Button
				variant="ghost"
				size="small"
				squared
				tool={false}
				label={t.documentEditorOpenLink}
				onclick={() => controller.openHovered()}
				{@attach dom({ 'data-testid': 'link-card-open', title: t.documentEditorOpenLink })}
			>
				{@render arrowSquareOutIcon({ size: '1rem' })}
			</Button>
			<Button
				variant="ghost"
				size="small"
				tool={false}
				onclick={() => controller.editHovered()}
				{@attach dom({ 'data-testid': 'link-card-edit', title: t.documentEditorEditLink })}
				>{t.documentEditorEdit}</Button
			>
			<Button
				variant="ghost"
				size="small"
				tool={false}
				onclick={() => controller.removeHovered()}
				{@attach dom({ 'data-testid': 'link-card-remove', title: t.documentEditorRemoveLink })}
				>{t.documentEditorRemove}</Button
			>
		</div>
	{/snippet}
</DocumentEditorFloating>
