<script lang="ts">
	import { resolve } from '$app/paths';
	import { BulletChart } from 'entasis/bullet-chart';
	import { Stack } from 'entasis/stack';
	import { RadialBar } from 'entasis/radial-bar';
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
		{
			name: 'centerMode',
			type: 'segmented',
			label: 'Center reading',
			value: 'active',
			options: ['first', 'active']
		},
		{ name: 'tooltip', label: 'Tooltip', type: 'switch', value: true },
		{
			name: 'variant',
			label: 'Variant',
			type: 'segmented',
			value: 'full',
			options: ['full', 'arc']
		},
		{
			name: 'indicatorStyle',
			type: 'segmented',
			label: 'Progress style',
			value: 'subtle',
			options: ['subtle', 'striped', 'solid']
		},
		{
			name: 'trackVariant',
			label: 'Ends',
			type: 'segmented',
			value: 'rounded',
			options: ['rounded', 'flat']
		},
		{
			name: 'thickness',
			label: 'Thickness',
			type: 'segmented',
			value: 'normal',
			options: ['thin', 'normal', 'thick']
		},
		{ name: 'showTrack', label: 'Track', type: 'switch', value: true },
		{
			name: 'trackColor',
			label: 'Track color',
			type: 'segmented',
			value: 'neutral',
			options: ['primary', 'secondary', 'success', 'warning', 'danger', 'info', 'neutral']
		},

		{
			name: 'move',
			type: 'slider',
			value: 420,
			min: 0,
			max: 500,
			step: 5,
			label: 'Move',
			showValue: true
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
			name: 'showIndicatorAs',
			type: 'segmented',
			label: 'Indicator',
			value: 'percentage',
			options: ['value', 'percentage']
		},
		{ name: 'showLegend', type: 'switch', label: 'Legend', value: true },
		{ name: 'showValue', type: 'switch', label: 'Center', value: true }
	]);
	const size = $derived(controls.value.size === 'auto' ? undefined : controls.value.size);
</script>

<DocPage
	title="RadialBar"
	subtitle="Compare progress toward several goals in concentric rings."
	component="RadialBar"
	features={['Independent ranges', 'Animated rings', 'Accessible meters']}
>
	<ComponentCard
		{controls}
		description="Resize the container to move the legend below the rings. Hover a ring or focus the dial and use the arrow keys to inspect each value."
		code={`<RadialBar
  variant="${controls.value.variant}"
  indicatorStyle="${controls.value.indicatorStyle}"
  trackVariant="${controls.value.trackVariant}"
  thickness="${controls.value.thickness}"
  showTrack={${controls.value.showTrack}}
  trackColor="${controls.value.trackColor}"
  tooltip={${controls.value.tooltip}}${size ? `\n  size="${size}"` : ''}
  color="${controls.value.color}"
  showIndicatorAs="${controls.value.showIndicatorAs}"
  showLegend={${controls.value.showLegend}}
  centerMode="${controls.value.centerMode}"
  showValue={${controls.value.showValue}}
  label="Daily goals"
  data={[
    { id: 'move', label: 'Move', value: ${controls.value.move}, max: 500 },
    { id: 'exercise', label: 'Exercise', value: 18, max: 30, color: 'success' },
    { id: 'stand', label: 'Stand', value: 5, max: 12, color: 'warning' }
  ]}
/>`}
	>
		<div class="max-w-full min-w-0" style:width="{controls.value.hostWidth}px">
			<RadialBar
				variant={controls.value.variant}
				indicatorStyle={controls.value.indicatorStyle}
				trackVariant={controls.value.trackVariant}
				thickness={controls.value.thickness}
				showTrack={controls.value.showTrack}
				trackColor={controls.value.trackColor}
				tooltip={controls.value.tooltip}
				{size}
				color={controls.value.color}
				showIndicatorAs={controls.value.showIndicatorAs}
				showLegend={controls.value.showLegend}
				centerMode={controls.value.centerMode}
				showValue={controls.value.showValue}
				label="Daily goals"
				data={[
					{ id: 'move', label: 'Move', value: controls.value.move, max: 500 },
					{ id: 'exercise', label: 'Exercise', value: 18, max: 30, color: 'success' },
					{ id: 'stand', label: 'Stand', value: 5, max: 12, color: 'warning' }
				]}
			/>
		</div>
	</ComponentCard>
	{#snippet examples()}
		<ComponentCard
			description="Thick arcs with flat ends. Each series has its own color over a shared blue track."
			code={`<RadialBar
  label="Launch readiness"
  tooltip="primary"
  variant="arc"
  trackVariant="flat"
  thickness="thick"
  trackColor="info"
  showIndicatorAs="percentage"
  data={[
    { id: 'design', label: 'Design', value: 94, color: 'success' },
    { id: 'build', label: 'Build', value: 76, color: 'primary' },
    { id: 'qa', label: 'Testing', value: 48, color: 'warning' }
  ]}
/>`}
		>
			<div class="w-full max-w-lg min-w-0">
				<RadialBar
					label="Launch readiness"
					tooltip="primary"
					variant="arc"
					trackVariant="flat"
					thickness="thick"
					trackColor="info"
					showIndicatorAs="percentage"
					data={[
						{ id: 'design', label: 'Design', value: 94, color: 'success' },
						{ id: 'build', label: 'Build', value: 76, color: 'primary' },
						{ id: 'qa', label: 'Testing', value: 48, color: 'warning' }
					]}
				/>
			</div>
		</ComponentCard>
		<ComponentCard
			description="Thin rounded rings without background tracks. The second ring overrides the chart color."
			code={`<RadialBar
  label="Storage usage"
  thickness="thin"
  showTrack={false}
  color="info"
  format={{ style: 'unit', unit: 'gigabyte' }}
  data={[
    { id: 'disk', label: 'Local', value: 74 },
    { id: 'cloud', label: 'Cloud', value: 52, color: 'secondary' }
  ]}
/>`}
		>
			<div class="w-full max-w-lg min-w-0">
				<RadialBar
					label="Storage usage"
					thickness="thin"
					showTrack={false}
					color="info"
					format={{ style: 'unit', unit: 'gigabyte' }}
					data={[
						{ id: 'disk', label: 'Local', value: 74 },
						{ id: 'cloud', label: 'Cloud', value: 52, color: 'secondary' }
					]}
				/>
			</div>
		</ComponentCard>

		<ComponentCard
			description="One ring with a formatted reading"
			code={`<RadialBar
  label="Storage"
  showLegend={false}
  color="info"
  format={{ style: 'unit', unit: 'gigabyte' }}
  data={[{ id: 'disk', label: 'Used', value: 64, max: 128 }]}
/>`}
		>
			<div class="w-full max-w-lg min-w-0">
				<RadialBar
					label="Storage"
					showLegend={false}
					color="info"
					format={{ style: 'unit', unit: 'gigabyte' }}
					data={[{ id: 'disk', label: 'Used', value: 64, max: 128 }]}
				/>
			</div>
		</ComponentCard>
		<ComponentCard
			description="Inspect each ring with the keyboard, pointer or touch. The center follows the selected series. A reading of 60 is halfway between 20 and 100."
			code={`<RadialBar label="Operating ranges" centerMode="active" color="info"
  data={[
    { id: 'rpm', label: 'Fan speed', value: 25 },
    { id: 'power', label: 'Power', value: 60, min: 20, max: 100 },
    { id: 'error', label: 'Deviation', value: 0, min: -40, max: 40 }
  ]}
/>`}
		>
			<div class="w-full max-w-lg min-w-0">
				<RadialBar
					label="Operating ranges"
					centerMode="active"
					color="info"
					data={[
						{ id: 'rpm', label: 'Fan speed', value: 25 },
						{ id: 'power', label: 'Power', value: 60, min: 20, max: 100 },
						{ id: 'error', label: 'Deviation', value: 0, min: -40, max: 40 }
					]}
				/>
			</div>
		</ComponentCard>
		<ComponentCard
			description="For a longer list, compare exact readings in rows with explicit units and targets. Each scale represents its own physical range."
			code={`<script lang="ts">
  import { RadialBar } from 'entasis/radial-bar';
  import { BulletChart } from 'entasis/bullet-chart';
  import { Stack } from 'entasis/stack';
${'</' + 'script>'}

<Stack gap="xl">
  <BulletChart label="Fan speed" value={60} min={20} max={100} target={70}
    format={{ style: 'unit', unit: 'percent' }} />
  <BulletChart label="Temperature" value={0} min={-40} max={40} target={5}
    format={{ style: 'unit', unit: 'celsius' }} />
</Stack>`}
		>
			<div class="w-full max-w-lg min-w-0">
				<Stack gap="xl">
					<BulletChart
						label="Fan speed"
						value={60}
						min={20}
						max={100}
						target={70}
						format={{ style: 'unit', unit: 'percent' }}
					/>
					<BulletChart
						label="Temperature"
						value={0}
						min={-40}
						max={40}
						target={5}
						format={{ style: 'unit', unit: 'celsius' }}
					/>
				</Stack>
			</div>
		</ComponentCard>
		<p class="text-neutral/70 text-sm">
			For a polar plot with axes, stacked series or a radar chart, explore <a
				href={resolve('/components/chart')}
				class="text-neutral underline"
			>
				Chart
			</a>.
		</p>
	{/snippet}
</DocPage>
