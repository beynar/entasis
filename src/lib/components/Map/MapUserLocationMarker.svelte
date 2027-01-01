<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = { location: en.location, user: en.user };
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { mapElement } from './map-marker-attachment.js';
	import type { MapUserLocation, MapUserLocationSnippetArg } from './map-types.js';
	import type { MapLibreMap, MapLibreMarkerConstructor } from './maplibre-types.js';

	type Props = {
		map: MapLibreMap;
		Marker: MapLibreMarkerConstructor;
		location: MapUserLocation;
		content?: Snippet<[MapUserLocationSnippetArg]>;
	};

	let { map, Marker, location, content }: Props = $props();

	let snippetArg = $derived({ ...location, map });
	const t = $derived(useScopedI18n(I18N));

	const attachMarker = mapElement('center', () => ({ map, Marker, lngLat: location.lngLat }));
</script>

<div {@attach attachMarker} data-slot="map-user-location" class="flex items-center justify-center">
	{#if content}
		{@render content(snippetArg)}
	{:else}
		<div
			role="img"
			aria-label={`${t.user} ${t.location}`}
			class="relative flex size-8 items-center justify-center rounded-full"
		>
			<span class="bg-primary absolute inline-flex size-full animate-ping rounded-full opacity-35"
			></span>
			<span class="bg-primary/20 absolute size-7 rounded-full"></span>
			<span class="border-surface bg-primary lift-3 relative size-4 rounded-full border-2"></span>
		</div>
	{/if}
</div>
