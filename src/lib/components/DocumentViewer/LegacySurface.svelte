<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = {
		pageIndex: en.pageIndex,
		slideIndex: en.slideIndex
	};
</script>

<script lang="ts">
	import DocumentPages from './DocumentPages.svelte';
	import { createDocumentSurfaceViewport } from './documentViewer.surfaceViewport.svelte.js';
	import type { DocumentViewerState } from './documentViewer.state.svelte.js';

	type Classes = { surface: () => string; legacyPage: () => string };
	let { viewer, classes }: { viewer: DocumentViewerState; classes: Classes } = $props();
	const t = $derived(useScopedI18n(I18N));
	const model = $derived(viewer.model?.kind === 'legacy' ? viewer.model : null);
	const units = $derived(model?.units ?? []);
	const isSlide = $derived(model?.format === 'ppt');
	const baseWidth = $derived(isSlide ? 960 : 816);
	const baseHeight = $derived(isSlide ? 540 : 1056);

	const surface = createDocumentSurfaceViewport(() => viewer, {
		getFitSize: () => (model ? { width: baseWidth, height: baseHeight } : null),
		getDocumentKey: () => model
	});

	const getSegments = (text: string) => {
		const query = viewer.query.trim();
		if (!query) return [{ text, match: false }];
		const needle = query.toLowerCase();
		const parts: Array<{ text: string; match: boolean }> = [];
		let offset = 0;
		for (;;) {
			const index = text.toLowerCase().indexOf(needle, offset);
			if (index === -1) break;
			if (index > offset) parts.push({ text: text.slice(offset, index), match: false });
			parts.push({ text: text.slice(index, index + query.length), match: true });
			offset = index + query.length;
		}
		if (offset < text.length) parts.push({ text: text.slice(offset), match: false });
		return parts.length ? parts : [{ text, match: false }];
	};
</script>

{#snippet page(index: number)}
	{@const unit = units[index]}
	<article
		class={classes.legacyPage()}
		style:width="{Math.round(baseWidth * viewer.scale)}px"
		style:min-height="{Math.round(baseHeight * viewer.scale)}px"
		style:font-size="{viewer.scale}em"
		data-document-unit={index + 1}
		aria-label={viewer.unit === 'slide' ? t.slideIndex(index + 1) : t.pageIndex(index + 1)}
	>
		{#if unit.title}
			<h2 class="mb-6 text-2xl font-semibold">{unit.title}</h2>
		{/if}
		{#each getSegments(unit.text) as segment, segmentIndex (segmentIndex)}
			{#if segment.match}<mark>{segment.text}</mark>{:else}{segment.text}{/if}
		{/each}
	</article>
{/snippet}

<DocumentPages
	{viewer}
	{surface}
	class={classes.surface()}
	count={units.length}
	centered={isSlide}
	{page}
/>
