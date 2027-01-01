<script lang="ts">
	// Harness for `displayReview.browser.test.ts`.
	import I18n from '$lib/i18n/I18n.svelte';
	import { fr } from '$lib/i18n/fr.js';
	import type { MapLibreMap } from '$lib/components/Map/maplibre-types.js';
	import Alert from './Alert/Alert.svelte';
	import Card from './Card/Card.svelte';
	import Chart from './Chart/Chart.svelte';
	import Globe from './Globe/Globe.svelte';
	import type { GlobeProps, GlobeScrollTo } from './Globe/globe.props.js';
	import MapViewport from './Map/MapViewport.svelte';
	import Marquee from './Marquee/Marquee.svelte';
	import Meter from './Meter/Meter.svelte';
	import Theme from './Theme/Theme.svelte';

	type Row = { x: number; y: number; group: string };

	let {
		scenario,
		steps = [20],
		legend = true,
		colored = true,
		rows = [
			{ x: 1, y: 3, group: 'First' },
			{ x: 2, y: 5, group: 'First' },
			{ x: 1, y: 2, group: 'Second' },
			{ x: 2, y: 4, group: 'Second' }
		],
		globe,
		viewport
	}: {
		scenario: 'meter' | 'card' | 'alert' | 'marquee' | 'chart' | 'globe' | 'viewport';
		steps?: number[];
		legend?: boolean;
		/** One color per group, which is what a legend is about. */
		colored?: boolean;
		rows?: Row[];
		globe?: GlobeProps;
		viewport?: {
			map: MapLibreMap;
			center: [number, number];
			minZoom?: number;
			bounds?: [number, number, number, number];
			markerBounds?: [number, number, number, number];
		};
	} = $props();

	let checked = $state(false);
	let submitted = $state(0);
	let scrollTo = $state<GlobeScrollTo>();
</script>

<Theme>
	{#if scenario === 'meter'}
		<Meter value={steps.map((value) => ({ value, label: `Step ${value}`, position: 'bottom' }))} />
	{:else if scenario === 'card'}
		<Card href="#card" title="Card">
			<label>Pick <input type="checkbox" bind:checked /></label>
			<form
				onsubmit={(event) => {
					event.preventDefault();
					submitted += 1;
				}}
			>
				<button>Send</button>
			</form>
			<p>Text</p>
			<output>{checked} {submitted}</output>
		</Card>
	{:else if scenario === 'alert'}
		<Alert title="Closed for now" dismissible disabled />
	{:else if scenario === 'marquee'}
		<div dir="rtl" style="width: 300px">
			<Marquee fade={false}><div style="width: 200px">Text</div></Marquee>
		</div>
	{:else if scenario === 'chart'}
		<I18n locale="fr" catalogs={{ fr }} manageDocument={false}>
			<Chart
				data={rows}
				marks={[{ type: 'series', x: 'x', y: 'y', series: colored ? 'group' : undefined }]}
				x={{ scale: { type: 'linear' } }}
				y={{ scale: { type: 'linear' } }}
				viewport={{ transition: false }}
				legend={legend ? { interactive: true } : undefined}
				label="Chart"
			/>
		</I18n>
	{:else if scenario === 'globe'}
		<Globe {...globe} bind:scrollTo />
		<button onclick={() => scrollTo?.(0, 90)}>Go</button>
	{:else if scenario === 'viewport' && viewport}
		<MapViewport
			map={viewport.map}
			isMapLoaded
			center={viewport.center}
			zoom={3}
			minZoom={viewport.minZoom}
			bounds={viewport.bounds ?? null}
			markerBounds={viewport.markerBounds ?? null}
			fitMarkersOnMount
		/>
	{/if}
</Theme>
