<script lang="ts">
	// The sources a bracket names: the first one in the line of the text, all of them in the bubble.
	import { citationSources, type CitationSource, type CitationToken } from 'svelte-streamdown/core';
	import { transitionSize } from '$lib/attachments/transitionSize.js';
	import { fso } from '$lib/transitions/transition.js';
	import Button from '../Button/Button.svelte';
	import { caretLeftIcon } from '../Icons/caretLeft.js';
	import { caretRightIcon } from '../Icons/caretRight.js';
	import type { MarkdownDocument } from './markdown.document.js';
	import MarkdownBlock from './MarkdownBlock.svelte';
	import MarkdownNote from './MarkdownNote.svelte';

	let { doc, token, style }: { doc: MarkdownDocument; token: CitationToken; style?: string } =
		$props();

	const snippets = $derived(doc.streamdown.snippets);
	const styles = $derived(doc.styles.inlineCitation);
	const labels = $derived(doc.labels.controls);
	const sources = $derived(citationSources(token, doc.streamdown.sources));
	const first = $derived(sources[0]);
	// `www.` takes room in the line and names nothing.
	const name = $derived(
		first && (first.url?.host.replace(/^www\./, '') ?? first.title ?? first.key)
	);

	let step = $state(0);
	let direction = $state(1);
	// The list shrinks when the app replaces its sources.
	const current = $derived(Math.min(step, sources.length - 1));
	const go = (by: 1 | -1) => {
		direction = by;
		step = current + by;
	};
	const button = { variant: 'ghost', color: 'neutral', size: 'small', squared: true } as const;
	const resize = transitionSize();
	const fly = fso();
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- the addresses are those of the sources, not routes of the app -->
{#snippet address({ title, url, favicon }: CitationSource, part: 'list' | 'carousel')}
	{#if favicon}<img src={favicon} alt={title ?? url!.host} class={styles[part].favicon} />{/if}
	<!-- Without the query: it says nothing to a reader, and can be long. -->
	<span class="min-w-0 truncate">{url!.host}{url!.pathname === '/' ? '' : url!.pathname}</span>
{/snippet}

{#snippet list()}
	<div class={styles.list.base}>
		{#each sources as found (found.key)}
			{#if snippets.inlineCitationContent}
				{@render snippets.inlineCitationContent({
					source: found.source,
					key: found.key,
					token,
					children: nothing
				})}
			{:else}
				<a
					class={styles.list.item}
					href={found.url?.href}
					target="_blank"
					rel="noopener noreferrer"
				>
					{#if found.title}<span class={styles.list.title}>{found.title}</span>{/if}
					{#if found.url}
						<span class={styles.list.url}>{@render address(found, 'list')}</span>
					{/if}
				</a>
			{/if}
		{/each}
	</div>
{/snippet}

{#snippet nothing()}{/snippet}

{#snippet carousel()}
	{#if sources.length > 1}
		<div class={styles.carousel.header}>
			<span class={styles.carousel.stepCounter} dir="ltr" aria-live="polite">
				{current + 1} / {sources.length}
			</span>
			<div class={styles.carousel.buttons}>
				<Button
					{...button}
					type="button"
					tool={false}
					focusableWhenDisabled
					disabled={current === 0}
					label={labels.previousCitation}
					onclick={() => go(-1)}
					prefix={doc.streamdown.icons?.chevronLeft ?? caretLeftIcon}
				/>
				<Button
					{...button}
					type="button"
					tool={false}
					focusableWhenDisabled
					disabled={current === sources.length - 1}
					label={labels.nextCitation}
					onclick={() => go(1)}
					prefix={doc.streamdown.icons?.chevronRight ?? caretRightIcon}
				/>
			</div>
		</div>
	{/if}
	{@const found = sources[current]}
	<div {@attach resize}>
		{#key current}
			<div class="[&>:last-child]:mb-0" in:fly={{ x: direction * 12, opacity: 0 }}>
				{#if snippets.inlineCitationContent}
					{@render snippets.inlineCitationContent({
						source: found.source,
						key: found.key,
						token,
						children: nothing
					})}
				{:else}
					{#if found.title}<div class={styles.carousel.title}>{found.title}</div>{/if}
					{#if found.url}
						<a
							class={styles.carousel.url}
							href={found.url.href}
							target="_blank"
							rel="noopener noreferrer"
						>
							{@render address(found, 'carousel')}
						</a>
					{/if}
					{#if found.content}<MarkdownBlock {doc} source={found.content} quiet />{/if}
				{/if}
			</div>
		{/key}
	</div>
{/snippet}

{#if first}
	<MarkdownNote label={name ?? first.key} class={styles.preview} {style}>
		{#snippet mark()}
			{#if snippets.inlineCitationPreview}
				{@render snippets.inlineCitationPreview({ token, children: nothing })}
			{:else}
				<span class="truncate leading-normal">{name}</span>{#if sources.length > 1}<span
						class="shrink-0 whitespace-pre"
					>
						{` +${sources.length - 1}`}
					</span>{/if}
			{/if}
		{/snippet}
		{#snippet children(popover)}
			{#if snippets.inlineCitationPopover}
				{@render snippets.inlineCitationPopover({
					token,
					children: nothing,
					isOpen: popover.isOpen
				})}
			{:else if doc.streamdown.inlineCitationsMode === 'carousel'}
				{@render carousel()}
			{:else}
				{@render list()}
			{/if}
		{/snippet}
	</MarkdownNote>
{:else}
	<!-- No key names a source: the bracket stays as written, `[123]`. -->
	{token.raw ?? `[${token.keys.join(', ')}]`}
{/if}
