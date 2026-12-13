<script lang="ts">
	import { Funnel } from 'entasis/funnel';
	import DocPage from '../../DocPage.svelte';
	import ComponentCard from '../../ComponentCard.svelte';
	import { createComponentControls } from '../../componentControls.svelte.js';

	const controls = createComponentControls([
		{
			name: 'hostWidth',
			label: 'Container width',
			type: 'slider',
			value: 512,
			min: 128,
			max: 800,
			step: 8,
			showValue: true
		},
		{
			name: 'signups',
			label: 'Signups',
			type: 'slider',
			value: 960,
			min: 0,
			max: 2400,
			step: 10,
			showValue: true
		},
		{
			name: 'variant',
			label: 'Style',
			type: 'segmented',
			value: 'soft',
			options: ['soft', 'solid', 'striped']
		},
		{
			name: 'shape',
			label: 'Shape',
			type: 'segmented',
			value: 'tapered',
			options: ['tapered', 'rounded', 'flat']
		},
		{
			name: 'align',
			label: 'Align',
			type: 'segmented',
			value: 'center',
			options: ['center', 'start']
		},
		{
			name: 'labelPosition',
			label: 'Labels',
			type: 'segmented',
			value: 'auto',
			options: ['auto', 'end', 'top']
		},
		{
			name: 'rate',
			label: 'Conversion',
			type: 'segmented',
			value: 'first',
			options: ['first', 'previous', 'none']
		},
		{
			name: 'size',
			label: 'Size',
			type: 'segmented',
			value: 'auto',
			options: ['auto', 'small', 'normal', 'large']
		},
		{
			name: 'density',
			label: 'Spacing',
			type: 'segmented',
			value: 'normal',
			options: ['compact', 'normal', 'comfortable']
		},
		{
			name: 'color',
			label: 'Color',
			type: 'segmented',
			value: 'primary',
			options: ['primary', 'secondary', 'success', 'warning', 'danger', 'info', 'neutral']
		},
		{ name: 'showValues', label: 'Values', type: 'switch', value: true },
		{ name: 'showDelta', label: 'Step change', type: 'switch', value: true },
		{ name: 'tooltip', label: 'Tooltip', type: 'switch', value: true }
	]);
	const size = $derived(controls.value.size === 'auto' ? undefined : controls.value.size);
</script>

<DocPage
	title="Funnel"
	subtitle="Compare stage counts and conversion rates across a sequence."
	component="Funnel"
	features={[
		'Stage conversion',
		'Responsive labels',
		{ label: 'Keyboard navigation', test: 'a11y:chart-steps.navigation' }
	]}
>
	<ComponentCard
		{controls}
		description="Change signups and switch between conversion from the first and previous stages. Inspect a conversion to see which counts it compares."
		code={`<Funnel
  label="Customer journey"
  variant="${controls.value.variant}"
  shape="${controls.value.shape}"
  align="${controls.value.align}"
  labelPosition="${controls.value.labelPosition}"
  rate="${controls.value.rate}"${size ? `\n  size="${size}"` : ''}
  density="${controls.value.density}"
  color="${controls.value.color}"
  showValues={${controls.value.showValues}}
  showDelta={${controls.value.showDelta}}
  tooltip={${controls.value.tooltip}}
  data={[
    { id: 'visits', label: 'Visits', value: 2400 },
    { id: 'signup', label: 'Signups', value: ${controls.value.signups} },
    { id: 'orders', label: 'Purchases', value: 240 }
  ]}
/>`}
	>
		<div class="max-w-full min-w-0" style:width="{controls.value.hostWidth}px">
			<Funnel
				label="Customer journey"
				variant={controls.value.variant}
				shape={controls.value.shape}
				align={controls.value.align}
				labelPosition={controls.value.labelPosition}
				rate={controls.value.rate}
				{size}
				density={controls.value.density}
				color={controls.value.color}
				showValues={controls.value.showValues}
				showDelta={controls.value.showDelta}
				tooltip={controls.value.tooltip}
				data={[
					{ id: 'visits', label: 'Visits', value: 2400 },
					{ id: 'signup', label: 'Signups', value: controls.value.signups },
					{ id: 'orders', label: 'Purchases', value: 240 }
				]}
			/>
		</div>
	</ComponentCard>
	{#snippet examples()}
		<ComponentCard
			description="Compare each stage with its predecessor. Use a different role for the final outcome and align rounded bars to the leading edge."
			code={`<Funnel
  label="Hiring pipeline"
  shape="rounded"
  align="start"
  color="info"
  rate="previous"
  labelPosition="top"
  density="comfortable"
  size="small"
  data={[
    { id: 1, label: 'Applications', value: 320 },
    { id: 2, label: 'Interviews', value: 184 },
    { id: 3, label: 'Offers', value: 65 },
    { id: 4, label: 'Hires', value: 48, color: 'success' }
  ]}
/>`}
		>
			<div class="w-full max-w-lg min-w-0">
				<Funnel
					label="Hiring pipeline"
					shape="rounded"
					align="start"
					color="info"
					rate="previous"
					labelPosition="top"
					density="comfortable"
					size="small"
					data={[
						{ id: 1, label: 'Applications', value: 320 },
						{ id: 2, label: 'Interviews', value: 184 },
						{ id: 3, label: 'Offers', value: 65 },
						{ id: 4, label: 'Hires', value: 48, color: 'success' }
					]}
				/>
			</div>
		</ComponentCard>
		<ComponentCard
			description="Flat bars preserve the width of every count, including an increase. Hide conversion rates for independent volumes."
			code={`<Funnel
  label="Weekly reach"
  shape="flat"
  variant="striped"
  color="secondary"
  rate="none"
  density="compact"
  format={{ notation: 'compact' }}
  data={[
    { id: 'm', label: 'Monday', value: 18100 },
    { id: 't', label: 'Tuesday', value: 23400 },
    { id: 'w', label: 'Wednesday', value: 12800, color: 'warning' }
  ]}
/>`}
		>
			<div class="w-full max-w-lg min-w-0">
				<Funnel
					label="Weekly reach"
					shape="flat"
					variant="striped"
					color="secondary"
					rate="none"
					density="compact"
					format={{ notation: 'compact' }}
					data={[
						{ id: 'm', label: 'Monday', value: 18100 },
						{ id: 't', label: 'Tuesday', value: 23400 },
						{ id: 'w', label: 'Wednesday', value: 12800, color: 'warning' }
					]}
				/>
			</div>
		</ComponentCard>
		<ComponentCard
			description="A stage with zero purchases stays empty. New purchases after zero have a count change and an undefined conversion rate. Use flat, start-aligned bars when counts often rise again."
			code={`<Funnel label="Orders by week" align="start" shape="flat" rate="previous" showDelta
  data={[
    { id: 1, label: 'Week 1', value: 100 },
    { id: 2, label: 'Week 2', value: 80 },
    { id: 3, label: 'Week 3', value: 60 },
    { id: 4, label: 'Paused', value: 0 },
    { id: 5, label: 'Reopened', value: 50 }
  ]}
/>`}
		>
			<div class="w-full max-w-lg min-w-0">
				<Funnel
					label="Orders by week"
					align="start"
					shape="flat"
					rate="previous"
					showDelta
					data={[
						{ id: 1, label: 'Week 1', value: 100 },
						{ id: 2, label: 'Week 2', value: 80 },
						{ id: 3, label: 'Week 3', value: 60 },
						{ id: 4, label: 'Paused', value: 0 },
						{ id: 5, label: 'Reopened', value: 50 }
					]}
				/>
			</div>
		</ComponentCard>
	{/snippet}
</DocPage>
