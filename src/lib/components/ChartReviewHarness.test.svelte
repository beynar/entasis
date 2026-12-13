<script lang="ts">
	import Theme from './Theme/Theme.svelte';
	import { setI18n } from '../i18n/context.svelte.js';
	import { fr } from '../i18n/fr.js';
	import Gauge from './Gauge/Gauge.svelte';
	import BulletChart from './BulletChart/BulletChart.svelte';
	import HeatMap from './HeatMap/HeatMap.svelte';
	import Funnel from './Funnel/Funnel.svelte';
	import RadialBar from './RadialBar/RadialBar.svelte';
	import NumberTicker from './NumberTicker/NumberTicker.svelte';
	import Waterfall from './Waterfall/Waterfall.svelte';
	let {
		width = 360,
		dark = false,
		enabled = true
	}: { width?: number; dark?: boolean; enabled?: boolean } = $props();
	setI18n(fr);
	const stages = [
		{ id: 'a', label: 'Première étape', value: 98765432 },
		{ id: 'b', label: 'Deuxième étape', value: 0 },
		{ id: 'c', label: 'Reprise', value: 40 }
	];
</script>

<Theme forcedTheme={dark ? 'dark' : 'light'} reduceMotion>
	<div
		data-testid="review"
		dir={dark ? 'rtl' : 'ltr'}
		style:width="{width}px"
		style="font-size:125%;display:grid;grid-template-columns:minmax(0,1fr)"
	>
		<HeatMap
			label="Activité"
			data={[
				[4, null, 0],
				[1, 2, 3]
			]}
			rowLabels={['API', 'App']}
			columnLabels={['Lun', 'Mar', 'Mer']}
			thresholds={[{ value: 3, color: 'success', label: 'Actif' }]}
			tooltip={enabled}
		/>
		<RadialBar
			label="Bilan"
			centerMode="active"
			data={[
				{ id: 'one', label: 'Premier', value: 25 },
				{ id: 'two', label: 'Autre', value: 60, min: 20, max: 100 },
				{ id: 'three', label: 'Écart', value: 0, min: -40, max: 40 }
			]}
			tooltip={enabled}
		/>
		<BulletChart
			label="Chiffre d’affaires mensuel"
			value={9876543210}
			max={10000000}
			target={9876543211}
			showDelta
		/>
		<Waterfall
			label="Coûts"
			showBalance
			data={[
				...stages,
				{ id: 'missing', label: 'Inconnu', value: null },
				{ id: 'total', type: 'total', label: 'Total' }
			]}
			tooltip={enabled}
		/>
		<Funnel label="Étapes" showDelta data={stages} rate="previous" tooltip={enabled} />
		<Gauge label="Retard" value={null} min={10} />
		<NumberTicker label="Compte" value={9007199254740993123n} format={{ notation: 'compact' }} />
	</div>
</Theme>
