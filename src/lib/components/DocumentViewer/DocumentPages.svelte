<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = { documentPages: en.documentPages, documentSlides: en.documentSlides };
</script>

<script lang="ts">
	// The scrolling pages of a document, or its one page on show, whatever draws a page.
	import type { Snippet } from 'svelte';
	import ScrollArea from '../ScrollArea/ScrollArea.svelte';
	import { documentViewerScrollAreaTheme } from './documentViewer.theme.js';
	import type { createDocumentSurfaceViewport } from './documentViewer.surfaceViewport.svelte.js';
	import type { DocumentViewerState } from './documentViewer.state.svelte.js';

	let {
		viewer,
		surface,
		class: className,
		count,
		centered,
		page
	}: {
		viewer: DocumentViewerState;
		surface: ReturnType<typeof createDocumentSurfaceViewport>;
		class: string;
		/** How many pages there are to draw: none until the document is read. */
		count: number;
		/** Centers the one page on show in the height left (slides). */
		centered: boolean;
		/** Draws one page; `scrolls` when the others are laid out around it. */
		page: Snippet<[index: number, scrolls: boolean]>;
	} = $props();
	const t = $derived(useScopedI18n(I18N));
</script>

<ScrollArea
	bind:viewportRef={surface.container}
	class={className}
	type="hover"
	label={viewer.unit === 'slide' ? t.documentSlides : t.documentPages}
	onscroll={surface.schedulePageSync}
	theme={documentViewerScrollAreaTheme}
>
	{#if count > 0}
		{#if viewer.mode === 'single'}
			<div
				class="flex min-h-full min-w-full justify-center p-4 {centered
					? 'items-center'
					: 'items-start'}"
			>
				{@render page(viewer.page <= count ? viewer.page - 1 : 0, false)}
			</div>
		{:else}
			<div
				class="flex gap-4 p-4 {surface.isHorizontal
					? 'h-full w-max flex-row items-start'
					: 'min-w-full flex-col items-center'}"
			>
				{#each { length: count }, index (index)}
					{@render page(index, true)}
				{/each}
			</div>
		{/if}
	{/if}
</ScrollArea>
