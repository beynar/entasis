<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = {
		copied: en.copied,
		fullscreen: en.fullscreen,
		markdownBlockedUrl: en.markdownBlockedUrl,
		markdownCaution: en.markdownCaution,
		markdownCopyTable: en.markdownCopyTable,
		markdownDownloadTable: en.markdownDownloadTable,
		markdownFootnote: en.markdownFootnote,
		markdownImageBlocked: en.markdownImageBlocked,
		markdownImageNoDescription: en.markdownImageNoDescription,
		markdownImportant: en.markdownImportant,
		markdownLinkBlocked: en.markdownLinkBlocked,
		markdownNextSource: en.markdownNextSource,
		markdownNote: en.markdownNote,
		markdownPreviousSource: en.markdownPreviousSource,
		markdownTable: en.markdownTable,
		markdownTip: en.markdownTip,
		markdownWarning: en.markdownWarning,
		taskComplete: en.taskComplete,
		taskIncomplete: en.taskIncomplete
	};
</script>

<script lang="ts">
	// svelte-streamdown reads the text, entasis draws it: `createStreamdown` cuts it into blocks and
	// closes what is still being written, `MarkdownBlock` draws one of them.
	import type { Attachment } from 'svelte/attachments';
	import { createStreamdown, type Theme } from 'svelte-streamdown/core';
	import type { MarkdownDocument, MarkdownLabels } from './markdown.document.js';
	import type { MarkdownProps } from './markdown.props.js';
	import { markdownStyles, useMarkdownTheme } from './markdown.theme.js';
	import MarkdownBlock from './MarkdownBlock.svelte';

	let { size = 'normal', class: className, theme, ...rest }: MarkdownProps = $props();

	const classes = $derived(useMarkdownTheme(theme));
	const styles = $derived(markdownStyles(size));
	const t = $derived(useScopedI18n(I18N));
	const labels: MarkdownLabels = $derived({
		taskComplete: t.taskComplete,
		taskIncomplete: t.taskIncomplete,
		footnote: t.markdownFootnote,
		alert: {
			note: t.markdownNote,
			tip: t.markdownTip,
			important: t.markdownImportant,
			warning: t.markdownWarning,
			caution: t.markdownCaution,
			...rest.translations?.alert
		},
		controls: {
			table: t.markdownTable,
			copyTable: t.markdownCopyTable,
			copiedTable: t.copied,
			downloadTable: t.markdownDownloadTable,
			tableFormatMarkdown: 'Markdown',
			tableFormatHtml: 'HTML',
			tableFormatCsv: 'CSV',
			tableFormatTsv: 'TSV',
			tableFullscreen: t.fullscreen,
			previousCitation: t.markdownPreviousSource,
			nextCitation: t.markdownNextSource,
			blockedUrl: t.markdownBlockedUrl,
			linkBlocked: t.markdownLinkBlocked,
			imageBlocked: t.markdownImageBlocked,
			imageNoDescription: t.markdownImageNoDescription,
			...rest.translations?.controls
		}
	});

	const streamdown = createStreamdown(rest, {
		// For a component of the app, or streamdown's own Math, which read it from `useStreamdown()`.
		get theme() {
			return styles as unknown as Theme;
		}
	});

	const doc: MarkdownDocument = {
		streamdown,
		get styles() {
			return styles;
		},
		get labels() {
			return labels;
		},
		get size() {
			return size;
		},
		get mdx() {
			return rest.mdx as MarkdownDocument['mdx'];
		}
	};

	// The props are streamdown's options too: only these are attributes of the element.
	const attributes = $derived(
		Object.fromEntries(
			Reflect.ownKeys(rest)
				.filter((key) => typeof key === 'symbol' || key.startsWith('data-'))
				.map((key) => [key, (rest as Record<PropertyKey, unknown>)[key]])
		) as Record<symbol, Attachment<HTMLElement>>
	);
</script>

<!-- `inline` draws one line in the type of what holds it: a span, its root theme kept, no scale. -->
<svelte:element
	this={rest.inline ? 'span' : 'div'}
	class={classes.root({ size, inline: Boolean(rest.inline), className })}
	{...attributes}
>
	{#each streamdown.blocks as source, index (index)}<MarkdownBlock
			{doc}
			{source}
			static={rest.static}
			inline={rest.inline}
			live={index === streamdown.blocks.length - 1}
			incomplete={streamdown.incomplete && index === streamdown.blocks.length - 1}
		/>{/each}
</svelte:element>
