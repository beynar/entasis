<!--
	The card under a hovered link (Notion's): the link's URL with Open, Edit and Remove, just below
	the link.
-->
<script lang="ts">
	import type { VirtualElement } from '@floating-ui/dom';
	import Button from '../Button/Button.svelte';
	import { linkIcon } from '../Icons/link.js';
	import { arrowSquareOutIcon } from '../Icons/arrowSquareOut.js';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { dom, keepFocus } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let {
		href,
		anchor,
		onEdit,
		onRemove
	}: {
		href: string;
		anchor: Element | VirtualElement | null;
		onEdit?: () => void;
		onRemove?: () => void;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);

	const openLink = () => {
		if (href && typeof window !== 'undefined') {
			window.open(href, '_blank', 'noopener,noreferrer');
		}
	};
</script>

<DocumentEditorFloating
	anchor={() => anchor}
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
			onmousedown={keepFocus}
		>
			<span class={classes.linkUrl()} title={href}>
				<span class="shrink-0" aria-hidden="true">{@render linkIcon({ size: '1rem' })}</span>
				<span class="truncate">{href}</span>
			</span>
			<Button
				type="button"
				variant="ghost"
				size="small"
				squared
				tool={false}
				label={t.documentEditorOpenLink}
				onclick={openLink}
				{@attach dom({ 'data-testid': 'link-card-open', title: t.documentEditorOpenLink })}
			>
				{@render arrowSquareOutIcon({ size: '1rem' })}
			</Button>
			{#if onEdit}
				<Button
					type="button"
					variant="ghost"
					size="small"
					tool={false}
					onclick={onEdit}
					{@attach dom({ 'data-testid': 'link-card-edit', title: t.documentEditorEditLink })}
				>
					{t.documentEditorEdit}
				</Button>
			{/if}
			{#if onRemove}
				<Button
					type="button"
					variant="ghost"
					size="small"
					tool={false}
					onclick={onRemove}
					{@attach dom({ 'data-testid': 'link-card-remove', title: t.documentEditorRemoveLink })}
				>
					{t.documentEditorRemove}
				</Button>
			{/if}
		</div>
	{/snippet}
</DocumentEditorFloating>
