<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = { clusterOfMarkers: en.clusterOfMarkers };
</script>

<script lang="ts" generics="TData = unknown">
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { on } from 'svelte/events';
	import { cx as cn } from '$lib/utils/cva/index.js';
	import { mapElement } from './map-marker-attachment.js';
	import { removeMapClusterHull, syncMapClusterHull } from './map-cluster-hull.js';
	import { toMapError } from './map-errors.js';
	import type { MapClusterSnippetArg } from './map-types.js';
	import type { MapLibreMap, MapLibreMarkerConstructor } from './maplibre-types.js';

	type Props<TData = unknown> = {
		map: MapLibreMap;
		Marker: MapLibreMarkerConstructor;
		cluster: MapClusterSnippetArg<TData>;
		content?: Snippet<[MapClusterSnippetArg<TData>]>;
		zoomOnClick: boolean;
		onClusterClick?: (cluster: MapClusterSnippetArg<TData>) => void;
		onError?: (error: Error) => void;
	};

	let { map, Marker, cluster, content, zoomOnClick, onClusterClick, onError }: Props<TData> =
		$props();
	const t = $derived(useScopedI18n(I18N));

	let lngLat = $derived(cluster.coordinates);
	let defaultClusterClass = $derived(getDefaultClusterClass(cluster.count));

	function getDefaultClusterClass(count: number): string {
		if (count >= 100) {
			return 'size-14 bg-danger text-danger-contrast ring-danger/25';
		}

		if (count >= 25) {
			return 'size-12 bg-primary text-primary-contrast ring-primary/25';
		}

		return 'size-10 bg-surface text-neutral ring-primary/30';
	}

	function handleClusterClick(event: MouseEvent): void {
		event.stopPropagation();
		onClusterClick?.(cluster);

		if (zoomOnClick) {
			cluster.expand();
		}
	}

	function handleClusterMouseEnter(): void {
		try {
			syncMapClusterHull(map, cluster.markers);
		} catch (error) {
			onError?.(toMapError(error, 'Failed to draw map cluster hull.'));
		}
	}

	function handleClusterMouseLeave(): void {
		try {
			removeMapClusterHull(map);
		} catch (error) {
			onError?.(toMapError(error, 'Failed to clear map cluster hull.'));
		}
	}

	const attachMarker = mapElement('center', () => ({ map, Marker, lngLat }));
	// On the node itself, below the map: the map must not take the press for its own.
	const attachEvents: Attachment<HTMLDivElement> = (node) => {
		const offClick = on(node, 'click', handleClusterClick);
		const offEnter = on(node, 'mouseenter', handleClusterMouseEnter);
		const offLeave = on(node, 'mouseleave', handleClusterMouseLeave);
		return () => {
			offClick();
			offEnter();
			offLeave();
			handleClusterMouseLeave();
		};
	};
</script>

<div
	{@attach attachMarker}
	{@attach attachEvents}
	data-slot="map-cluster-marker"
	class="flex items-center justify-center"
>
	{#if content}
		{@render content(cluster)}
	{:else}
		<button
			type="button"
			class={cn(
				'border-surface focus-visible:ring-focus/50 lift-3 flex items-center justify-center rounded-full border-2 text-sm font-semibold tabular-nums ring-4 transition-transform outline-none hover:scale-105',
				defaultClusterClass
			)}
			aria-label={t.clusterOfMarkers(cluster.count)}
		>
			{cluster.count}
		</button>
	{/if}
</div>
