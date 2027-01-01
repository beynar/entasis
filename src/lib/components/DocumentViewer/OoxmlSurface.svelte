<script lang="ts">
	import DocumentPages from './DocumentPages.svelte';
	import OoxmlUnit from './OoxmlUnit.svelte';
	import { createDocumentSurfaceViewport } from './documentViewer.surfaceViewport.svelte.js';
	import { getOoxmlNaturalSize, type DocumentViewerState } from './documentViewer.state.svelte.js';

	type Classes = {
		surface: () => string;
		ooxmlPage: () => string;
		ooxmlCanvas: () => string;
		ooxmlTextLayer: () => string;
	};

	let { viewer, classes }: { viewer: DocumentViewerState; classes: Classes } = $props();

	const model = $derived(viewer.model?.kind === 'ooxml' ? viewer.model : null);
	const isPresentation = $derived(model?.format === 'pptx');
	const unitSizes = $derived.by(() =>
		model
			? Array.from({ length: viewer.totalPages }, (_, index) => getOoxmlNaturalSize(model, index))
			: []
	);
	const activeSize = $derived(unitSizes[viewer.page - 1] ?? unitSizes[0]);
	const fitSize = $derived.by(() => {
		if (viewer.mode !== 'scroll') return activeSize;
		return unitSizes.reduce(
			(largest, unitSize) => ({
				width: Math.max(largest.width, unitSize.width),
				height: Math.max(largest.height, unitSize.height)
			}),
			{ width: 0, height: 0 }
		);
	});

	const surface = createDocumentSurfaceViewport(() => viewer, {
		getFitSize: () => fitSize,
		getDocumentKey: () => unitSizes,
		observesHeight: () => viewer.fit === 'page'
	});
</script>

{#snippet page(index: number, scrolls: boolean)}
	{@const { width, height } = unitSizes[index]}
	{#if model}
		<OoxmlUnit
			{viewer}
			{model}
			{index}
			width={Math.max(1, Math.round(width * viewer.scale))}
			height={Math.max(1, Math.round(height * viewer.scale))}
			root={surface.container}
			virtualized={scrolls}
			horizontal={scrolls && surface.isHorizontal}
			{classes}
		/>
	{/if}
{/snippet}

<DocumentPages
	{viewer}
	{surface}
	class={classes.surface()}
	count={unitSizes.length}
	centered={isPresentation}
	{page}
/>
