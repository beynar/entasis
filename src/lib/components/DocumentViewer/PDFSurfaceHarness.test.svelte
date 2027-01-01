<script lang="ts">
	// The PDF pages of a viewer, one at a time, without a document: only the page slide shows.
	import PDFSurface from './PDFSurface.svelte';
	import type { DocumentViewerState } from './documentViewer.state.svelte.js';

	let { page = 1, pageTransition = true }: { page?: number; pageTransition?: boolean } = $props();

	const viewer = {
		get page() {
			return page;
		},
		set page(value) {
			page = value;
		},
		scale: 1,
		rotation: 0,
		totalPages: 4,
		fit: null,
		mode: 'single',
		orientation: 'vertical',
		minScale: 0.25,
		maxScale: 4,
		resolvedAssets: { pdf: undefined },
		setSurfaceController() {},
		reportSurfaceError() {},
		completePdfLoad() {}
	} as unknown as DocumentViewerState;
	const slot = () => '';
	const classes = {
		surface: slot,
		single: slot,
		singlePage: () => 'pdf-page',
		scroller: slot,
		pages: slot,
		page: slot,
		canvas: slot,
		pageError: slot
	};
</script>

<PDFSurface {viewer} model={{ bytes: new Uint8Array() } as never} {classes} {pageTransition} />
