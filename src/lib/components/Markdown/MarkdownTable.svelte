<script lang="ts">
	// A table with what can be done with it. Full screen is a `fullScreen` Dialog drawing the same
	// cells again, as in Mermaid: the layer stack, the focus trap, the scroll lock and Escape are its own.
	import type { Snippet } from 'svelte';
	import { usePinnedScroll, type TableToken } from 'svelte-streamdown/core';
	import IconSwap from '$lib/transitions/IconSwap.svelte';
	import { useClipboard } from '$lib/utils/useClipboard.svelte.js';
	import Button from '../Button/Button.svelte';
	import Dialog from '../Dialog/Dialog.svelte';
	import { arrowsOutIcon } from '../Icons/arrowsOut.js';
	import { checkIcon } from '../Icons/check.js';
	import { copyIcon } from '../Icons/copy.js';
	import { downloadSimpleIcon } from '../Icons/downloadSimple.js';
	import { warningCircleIcon } from '../Icons/warningCircle.js';
	import PopupMenu from '../PopupMenu/PopupMenu.svelte';
	import type { MarkdownDocument } from './markdown.document.js';
	import { saveFile, tableAs, TABLE_FILES, type MarkdownTableFormat } from './markdown.table.js';

	let {
		doc,
		token,
		style,
		children
	}: {
		doc: MarkdownDocument;
		token: TableToken;
		/** Plays the animation of a block, when there is one. */
		style?: string;
		children: Snippet;
	} = $props();

	const controls = $derived(doc.streamdown.controls);
	const labels = $derived(doc.labels.controls);
	const icons = $derived(doc.streamdown.icons);

	let table = $state.raw<HTMLTableElement>();
	let expanded = $state(false);
	const clipboard = useClipboard();

	const read = (format: MarkdownTableFormat) =>
		tableAs(format, token, table!, controls.tableCsvSeparator);

	const download = (format: MarkdownTableFormat) => {
		const { extension, type } = TABLE_FILES[format];
		const name = controls.tableDownloadFilename;
		saveFile(`${typeof name === 'function' ? name(token) : name}.${extension}`, read(format), type);
	};

	const menu = (choose: (format: MarkdownTableFormat) => void) => ({
		items: (
			[
				['markdown', labels.tableFormatMarkdown],
				['html', labels.tableFormatHtml],
				['csv', labels.tableFormatCsv],
				['tsv', labels.tableFormatTsv]
			] as const
		).map(([format, title]) => ({
			type: 'option' as const,
			title,
			onclick: () => choose(format)
		}))
	});

	const button = { variant: 'ghost', color: 'neutral', size: 'small', squared: true } as const;

	const pinned = usePinnedScroll({
		get maxHeight() {
			return doc.streamdown.tableMaxHeight;
		},
		get content() {
			return token.raw;
		}
	});
</script>

{#snippet copied()}
	<IconSwap swapped={clipboard.copied || clipboard.failed} pulse>
		{#snippet from()}{@render (icons?.copy ?? copyIcon)()}{/snippet}
		{#snippet to()}{@render (clipboard.failed
				? warningCircleIcon
				: (icons?.check ?? checkIcon))()}{/snippet}
	</IconSwap>
{/snippet}

{#if controls.tableCopy || controls.tableDownload || controls.tableFullscreen}
	<div class={doc.styles.table.buttons}>
		{#if controls.tableDownload}
			<PopupMenu
				trigger={{
					...button,
					label: labels.downloadTable,
					prefix: icons?.download ?? downloadSimpleIcon
				}}
				position="bottom-end"
				menu={menu(download)}
			/>
		{/if}
		{#if controls.tableCopy}
			<PopupMenu
				tool={false}
				trigger={{
					...button,
					color: clipboard.failed ? 'danger' : 'neutral',
					label: clipboard.copied ? labels.copiedTable : labels.copyTable,
					prefix: copied
				}}
				position="bottom-end"
				menu={menu((format) => void clipboard.copy(read(format)))}
			/>
			<span class="sr-only" aria-live="polite">{clipboard.copied ? labels.copiedTable : ''}</span>
		{/if}
		{#if controls.tableFullscreen}
			<Button
				{...button}
				type="button"
				tool={false}
				label={labels.tableFullscreen}
				onclick={() => (expanded = true)}
				prefix={icons?.fullscreen ?? arrowsOutIcon}
			/>
		{/if}
	</div>
{/if}

<div
	data-slot="markdown-table"
	{style}
	class={doc.styles.table.base}
	style:max-height={doc.streamdown.tableMaxHeight}
	style:overflow-y={doc.streamdown.tableMaxHeight ? 'auto' : undefined}
	{@attach pinned}
>
	<table bind:this={table} class={doc.styles.table.table}>{@render children()}</table>
</div>

{#if controls.tableFullscreen}
	<Dialog type="fullScreen" bind:open={expanded} closable title={labels.table}>
		<div class={doc.styles.table.expanded}>
			<table class={doc.styles.table.table}>{@render children()}</table>
		</div>
	</Dialog>
{/if}
