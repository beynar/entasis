<script lang="ts">
	import Theme from './Theme/Theme.svelte';
	import BulletChart from './BulletChart/BulletChart.svelte';
	import HeatMap from './HeatMap/HeatMap.svelte';
	import RadialBar from './RadialBar/RadialBar.svelte';
	let {
		enabled = true,
		amount = 72,
		shape = 'rounded',
		trackStyle,
		indicatorStyle,
		variant = 'bands'
	}: {
		enabled?: boolean;
		amount?: number;
		shape?: 'rounded' | 'flat' | 'soft';
		indicatorStyle?: 'subtle' | 'striped' | 'solid';
		trackStyle?: 'subtle' | 'striped' | 'solid';
		variant?: 'bands' | 'fill';
	} = $props();
</script>

<Theme>
	<div
		style="width: 460px; padding:24px; display:grid; gap:28px; background:white"
		data-testid="charts"
	>
		<button type="button">Before</button>
		<BulletChart
			label="Revenue"
			value={amount}
			target={85}
			trackVariant={shape}
			{trackStyle}
			{indicatorStyle}
			{variant}
			thresholds={[
				{ value: 0, color: 'danger' },
				{ value: 40, color: 'warning' },
				{ value: 80, color: 'success' }
			]}
		/>
		<HeatMap
			label="Issues"
			rowLabels={['API', 'Web']}
			columnLabels={['Mon', 'Tue']}
			data={[
				[3, 5],
				[0, null]
			]}
			tooltip={enabled}
		/>
		<RadialBar
			label="Goals"
			data={[
				{ id: 'a', label: 'Design', value: 45, max: 50 },
				{ id: 'b', label: 'Build', value: 25, color: 'success' }
			]}
			tooltip={enabled}
		/>
	</div>
</Theme>
