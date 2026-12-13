<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from 'entasis/button';
	import { Stack } from 'entasis/stack';
	import { HeatMap } from 'entasis/heat-map';
	import DocPage from '../../DocPage.svelte';
	import ComponentCard from '../../ComponentCard.svelte';
	import { createComponentControls } from '../../componentControls.svelte.js';
	const controls = createComponentControls([
		{
			name: 'hostWidth',
			type: 'slider',
			label: 'Container width',
			value: 512,
			min: 128,
			max: 720,
			step: 8,
			showValue: true
		},
		{ name: 'wrap', type: 'switch', label: 'Wrap columns', value: true },
		{ name: 'diverging', type: 'switch', label: 'Center at 6', value: false },
		{
			name: 'belowColor',
			type: 'segmented',
			label: 'Below center',
			value: 'danger',
			options: ['primary', 'secondary', 'success', 'warning', 'danger', 'info', 'neutral'],
			visible: (value) => value.diverging === true
		},
		{ name: 'tooltip', label: 'Tooltip', type: 'switch', value: true },
		{
			name: 'density',
			label: 'Spacing',
			type: 'segmented',
			value: 'normal',
			options: ['compact', 'normal', 'comfortable']
		},

		{
			name: 'size',
			type: 'segmented',
			label: 'Size',
			value: 'auto',
			options: ['auto', 'small', 'normal', 'large']
		},
		{
			name: 'color',
			type: 'segmented',
			label: 'Color',
			value: 'primary',
			options: ['primary', 'secondary', 'success', 'warning', 'danger', 'info', 'neutral']
		},
		{
			name: 'variant',
			type: 'segmented',
			label: 'Shape',
			value: 'square',
			options: ['square', 'flat', 'circle', 'diamond']
		},
		{ name: 'showLegend', type: 'switch', label: 'Legend', value: true }
	]);
	const size = $derived(controls.value.size === 'auto' ? undefined : controls.value.size);
	let offset = $state(0);
	const months = [
		'Jan',
		'Feb',
		'Mar',
		'Apr',
		'May',
		'Jun',
		'Jul',
		'Aug',
		'Sep',
		'Oct',
		'Nov',
		'Dec'
	];
	const shipments = [
		[6, null, 2, 0, 12, 8, 3, 5, 11, 17, 8, 20],
		[5, null, 8, 9, 3, 6, 8, 12, 3, 6, 0, 11]
	];
</script>

<DocPage
	title="HeatMap"
	subtitle="Compare values across rows and columns by color intensity."
	component="HeatMap"
	features={['Matrix data', 'Missing values', 'Accessible table']}
>
	<ComponentCard
		{controls}
		description="Resize the container to see the columns wrap into groups. Turn off Wrap columns to keep one scrollable table. Use the arrow keys to inspect cells across groups or tap a cell to keep its reading visible."
		code={`<HeatMap
  density="${controls.value.density}"
  wrap={${controls.value.wrap}}
  tooltip={${controls.value.tooltip}}${size ? `\n  size="${size}"` : ''}
  color="${controls.value.color}"${controls.value.diverging ? `\n  center={6}\n  belowColor="${controls.value.belowColor}"` : ''}
  variant="${controls.value.variant}"
  showLegend={${controls.value.showLegend}}
  label="Support requests by shift"
  columnLabels={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']}
  rowLabels={['06:00', '10:00', '14:00', '18:00', '22:00']}
  data={[
    [3, 5, 4, 8, 2, 0, 1],
    [9, 17, 14, 19, 6, 3, 2],
    [13, 10, 19, 11, 9, 4, 5],
    [6, 9, 8, 6, 10, 2, 4],
    [1, 2, 5, 2, 1, null, 0]
  ]}
/>`}
	>
		<div class="max-w-full min-w-0" style:width="{controls.value.hostWidth}px">
			<HeatMap
				{size}
				density={controls.value.density}
				wrap={controls.value.wrap}
				color={controls.value.color}
				center={controls.value.diverging ? 6 : undefined}
				belowColor={controls.value.belowColor}
				variant={controls.value.variant}
				showLegend={controls.value.showLegend}
				tooltip={controls.value.tooltip}
				label="Support requests by shift"
				columnLabels={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']}
				rowLabels={['06:00', '10:00', '14:00', '18:00', '22:00']}
				data={[
					[3, 5, 4, 8, 2, 0, 1],
					[9, 17, 14, 19, 6, 3, 2],
					[13, 10, 19, 11, 9, 4, 5],
					[6, 9, 8, 6, 10, 2, 4],
					[1, 2, 5, 2, 1, null, 0]
				]}
			/>
		</div>
	</ComponentCard>
	{#snippet examples()}
		<ComponentCard
			description="Diamonds use the base color below 5 and switch color at each threshold. The legend shows where each band starts."
			code={`<HeatMap
  label="Open incidents"
  tooltip="neutral"
  variant="diamond"
  density="comfortable"
  size="large"
  color="success"
  min={0}
  thresholds={[
    { value: 5, color: 'warning', label: 'Elevated' },
    { value: 10, color: 'danger', label: 'Critical' }
  ]}
  rowLabels={['API', 'Web', 'Mobile']}
  columnLabels={['Mon', 'Tue', 'Wed', 'Thu', 'Fri']}
  data={[[2, 4, 6, 12, 8], [5, 1, 3, 10, 4], [0, 3, 7, 5, 2]]}
/>`}
		>
			<div class="w-full max-w-lg min-w-0">
				<HeatMap
					label="Open incidents"
					tooltip="neutral"
					variant="diamond"
					density="comfortable"
					size="large"
					color="success"
					min={0}
					thresholds={[
						{ value: 5, color: 'warning', label: 'Elevated' },
						{ value: 10, color: 'danger', label: 'Critical' }
					]}
					rowLabels={['API', 'Web', 'Mobile']}
					columnLabels={['Mon', 'Tue', 'Wed', 'Thu', 'Fri']}
					data={[
						[2, 4, 6, 12, 8],
						[5, 1, 3, 10, 4],
						[0, 3, 7, 5, 2]
					]}
				/>
			</div>
		</ComponentCard>
		<ComponentCard
			description="Compact spacing and sharp corners turn a single color into a continuous intensity grid."
			code={`<HeatMap
  label="Hourly traffic"
  variant="flat"
  density="compact"
  color="info"
  data={[
    [0, 1, 3, 5, 4, 7, 8, 6, 3, 4, 2, 1],
    [1, 3, 4, 7, 9, 8, 6, 5, 2, 3, 1, 0],
    [0, 1, 2, 3, 5, 6, 4, 2, 4, 2, 1, 1]
  ]}
/>`}
		>
			<div class="w-full max-w-lg min-w-0">
				<HeatMap
					label="Hourly traffic"
					variant="flat"
					density="compact"
					color="info"
					data={[
						[0, 1, 3, 5, 4, 7, 8, 6, 3, 4, 2, 1],
						[1, 3, 4, 7, 9, 8, 6, 5, 2, 3, 1, 0],
						[0, 1, 2, 3, 5, 6, 4, 2, 4, 2, 1, 1]
					]}
				/>
			</div>
		</ComponentCard>

		<ComponentCard
			description="A dash marks a missing measurement. Zero keeps a faint color."
			code={`<HeatMap
  label="Weekly activity"
  min={0}
  max={10}
  variant="circle"
  color="success"
  rowLabels={['Web', 'Mobile', 'API']}
  data={[
    [0, 2, 4, 5, 6, 8, 10],
    [3, 4, null, 0, 4, 8, 9],
    [5, 7, 3, 6, 2, 9, 8]
  ]}
/>`}
		>
			<div class="w-full max-w-lg min-w-0">
				<HeatMap
					label="Weekly activity"
					min={0}
					max={10}
					variant="circle"
					color="success"
					rowLabels={['Web', 'Mobile', 'API']}
					data={[
						[0, 2, 4, 5, 6, 8, 10],
						[3, 4, null, 0, 4, 8, 9],
						[5, 7, 3, 6, 2, 9, 8]
					]}
				/>
			</div>
		</ComponentCard>
		<ComponentCard
			description="Zero is neutral. Negative and positive changes use separate color scales. Values above 20 keep their actual readings in the detail."
			code={`<HeatMap label="Change in weekly orders" center={0} min={-2} max={20}
  belowColor="danger" color="success"
  columnLabels={['Mon', 'Tue', 'Wed', 'Thu', 'Fri']}
  rowLabels={['Web', 'Store']}
  data={[[-2, -1, 0, 10, 20], [0, 5, 24, 10, 0]]}
/>`}
		>
			<div class="w-full max-w-lg min-w-0">
				<HeatMap
					label="Change in weekly orders"
					center={0}
					min={-2}
					max={20}
					belowColor="danger"
					color="success"
					columnLabels={['Mon', 'Tue', 'Wed', 'Thu', 'Fri']}
					rowLabels={['Web', 'Store']}
					data={[
						[-2, -1, 0, 10, 20],
						[0, 5, 24, 10, 0]
					]}
				/>
			</div>
		</ComponentCard>
		<ComponentCard
			description="Show six months at a time and keep the same scale between periods. February is missing from both series, so a column of gaps keeps March in place."
			code={`<script lang="ts">
  import { HeatMap } from 'entasis/heat-map';
  import { Button } from 'entasis/button';
  import { Stack } from 'entasis/stack';
  let offset = $state(0);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const shipments = [
    [6, null, 2, 0, 12, 8, 3, 5, 11, 17, 8, 20],
    [5, null, 8, 9, 3, 6, 8, 12, 3, 6, 0, 11]
  ];
${'</' + 'script>'}

<Stack gap="lg">
  <HeatMap label="Shipments" min={0} max={20}
    columnLabels={months.slice(offset, offset + 6)}
    rowLabels={['North', 'South']}
    data={shipments.map(row => row.slice(offset, offset + 6))}
  />
  <Button onclick={() => offset = offset === 0 ? 6 : 0}>
    {offset === 0 ? 'Show July to December' : 'Show January to June'}
  </Button>
</Stack>`}
		>
			<div class="w-full max-w-lg min-w-0">
				<Stack gap="lg">
					<HeatMap
						label="Shipments"
						min={0}
						max={20}
						columnLabels={months.slice(offset, offset + 6)}
						rowLabels={['North', 'South']}
						data={shipments.map((row) => row.slice(offset, offset + 6))}
					/>
					<Button onclick={() => (offset = offset === 0 ? 6 : 0)}>
						{offset === 0 ? 'Show July to December' : 'Show January to June'}
					</Button>
				</Stack>
			</div>
		</ComponentCard>
		<p class="text-neutral/70 text-sm">
			For a calendar view, named axes or a numeric color legend, try the matrix examples in <a
				href={resolve('/components/chart')}
				class="text-neutral underline"
			>
				Chart
			</a>.
		</p>
	{/snippet}
</DocPage>
