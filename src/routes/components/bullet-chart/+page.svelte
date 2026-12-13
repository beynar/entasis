<script lang="ts">
	import { resolve } from '$app/paths';
	import { Stack } from 'entasis/stack';
	import { BulletChart } from 'entasis/bullet-chart';
	import DocPage from '../../DocPage.svelte';
	import ComponentCard from '../../ComponentCard.svelte';
	import { createComponentControls } from '../../componentControls.svelte.js';
	const controls = createComponentControls([
		{ name: 'showDelta', label: 'Gap to target', type: 'switch', value: true },
		{
			name: 'variant',
			label: 'Variant',
			type: 'segmented',
			value: 'marker',
			options: ['marker', 'bands', 'fill']
		},
		{
			name: 'trackStyle',
			label: 'Track style',
			type: 'segmented',
			value: 'subtle',
			options: ['subtle', 'striped', 'solid']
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
			label: 'Track shape',
			type: 'segmented',
			value: 'soft',
			options: ['rounded', 'soft', 'flat']
		},
		{
			name: 'pointerType',
			label: 'Target shape',
			type: 'segmented',
			value: 'line',
			options: ['line', 'ring', 'diamond']
		},
		{
			name: 'targetColor',
			label: 'Target color',
			type: 'segmented',
			value: 'neutral',
			options: ['primary', 'secondary', 'success', 'warning', 'danger', 'info', 'neutral']
		},
		{
			name: 'trackColor',
			label: 'First band',
			type: 'segmented',
			value: 'neutral',
			options: ['primary', 'secondary', 'success', 'warning', 'danger', 'info', 'neutral']
		},

		{
			name: 'size',
			type: 'segmented',
			label: 'Size',
			value: 'normal',
			options: ['small', 'normal', 'large']
		},
		{
			name: 'color',
			type: 'segmented',
			label: 'Color',
			value: 'primary',
			options: ['primary', 'secondary', 'success', 'warning', 'danger', 'info', 'neutral']
		},
		{
			name: 'value',
			type: 'slider',
			label: 'Value',
			value: 72,
			min: -20,
			max: 140,
			step: 1,
			showValue: true
		},
		{
			name: 'target',
			type: 'slider',
			label: 'Target',
			value: 85,
			min: -20,
			max: 140,
			step: 1,
			showValue: true
		},
		{ name: 'showLimits', type: 'switch', label: 'Limits', value: true }
	]);
</script>

<DocPage
	title="BulletChart"
	subtitle="Compare a reading with a target and colored performance bands."
	component="BulletChart"
	features={['Target marker', 'Color thresholds', 'Localized values']}
>
	<ComponentCard
		{controls}
		description={controls.value.variant === 'marker'
			? 'The triangle points to the reading. The goal stays on the scale, even when the two values match.'
			: 'Move the reading and target to see the gap between them.'}
		code={`<BulletChart
  variant="${controls.value.variant}"
  trackStyle="${controls.value.trackStyle}"
  indicatorStyle="${controls.value.indicatorStyle}"
  trackVariant="${controls.value.trackVariant}"
  pointerType="${controls.value.pointerType}"
  targetColor="${controls.value.targetColor}"
  trackColor="${controls.value.trackColor}"
  showDelta={${controls.value.showDelta}}
  size="${controls.value.size}"
  color="${controls.value.color}"
  value={${controls.value.value}}
  target={${controls.value.target}}
  showLimits={${controls.value.showLimits}}
  label="Revenue"
  format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
  thresholds={[
    { value: 40, color: 'info' },
    { value: 80, color: 'success' }
  ]}
/>`}
	>
		<div class="w-full max-w-lg min-w-0">
			<BulletChart
				{...controls.value}
				label="Revenue"
				format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
				thresholds={[
					{ value: 40, color: 'info' },
					{ value: 80, color: 'success' }
				]}
			/>
		</div>
	</ComponentCard>
	{#snippet examples()}
		<ComponentCard
			description="A hatched track with a rounded fill and contrasting target ring. The track, reading and goal each use a separate color."
			code={`<BulletChart
  label="Seats allocated"
  trackStyle="striped"
  value={68}
  target={80}
  variant="fill"
  trackVariant="rounded"
  pointerType="ring"
  color="info"
  trackColor="neutral"
  targetColor="primary"
/>`}
		>
			<div class="w-full max-w-lg min-w-0">
				<BulletChart
					label="Seats allocated"
					trackStyle="striped"
					value={68}
					target={80}
					variant="fill"
					trackVariant="rounded"
					pointerType="ring"
					color="info"
					trackColor="neutral"
					targetColor="primary"
				/>
			</div>
		</ComponentCard>
		<ComponentCard
			description="An inset bar shows response time across three bands. A diamond marks the service goal."
			code={`<BulletChart
  label="Response time"
  variant="bands"
  trackStyle="solid"
  value={145}
  target={120}
  max={300}
  format={{ style: 'unit', unit: 'millisecond' }}
  trackVariant="flat"
  pointerType="diamond"
  color="neutral"
  targetColor="info"
  trackColor="success"
  thresholds={[
    { value: 120, color: 'warning' },
    { value: 200, color: 'danger' }
  ]}
/>`}
		>
			<div class="w-full max-w-lg min-w-0">
				<BulletChart
					label="Response time"
					variant="bands"
					trackStyle="solid"
					value={145}
					target={120}
					max={300}
					format={{ style: 'unit', unit: 'millisecond' }}
					trackVariant="flat"
					pointerType="diamond"
					color="neutral"
					targetColor="info"
					trackColor="success"
					thresholds={[
						{ value: 120, color: 'warning' },
						{ value: 200, color: 'danger' }
					]}
				/>
			</div>
		</ComponentCard>

		<ComponentCard
			description="A scale that crosses zero"
			code={`<BulletChart label="Net growth" value={-8} target={12} min={-30} max={30} color="info" />`}
		>
			<div class="w-full max-w-lg min-w-0">
				<BulletChart label="Net growth" value={-8} target={12} min={-30} max={30} color="info" />
			</div>
		</ComponentCard>
		<ComponentCard
			description="Compare endpoints on a shared millisecond scale. A negative gap means a faster response. A slow endpoint keeps its measured latency above the maximum."
			code={`<script lang="ts">
  import { BulletChart } from 'entasis/bullet-chart';
  import { Stack } from 'entasis/stack';
${'</' + 'script>'}

<Stack gap="xl">
  {#each [{ name: 'Search', ms: 142 }, { name: 'Checkout', ms: 365 }] as endpoint (endpoint.name)}
    <BulletChart
      label={endpoint.name}
      value={endpoint.ms}
      target={200}
      max={300}
      showDelta
      format={{ style: 'unit', unit: 'millisecond' }}
      thresholds={[
        { value: 0, color: 'success', label: 'Within budget' },
        { value: 201, color: 'warning', label: 'Slow' },
        { value: 270, color: 'danger', label: 'Critical' }
      ]}
    />
  {/each}
</Stack>`}
		>
			<div class="w-full max-w-lg min-w-0">
				<Stack gap="xl">
					{#each [{ name: 'Search', ms: 142 }, { name: 'Checkout', ms: 365 }] as endpoint (endpoint.name)}
						<BulletChart
							label={endpoint.name}
							value={endpoint.ms}
							target={200}
							max={300}
							showDelta
							format={{ style: 'unit', unit: 'millisecond' }}
							thresholds={[
								{ value: 0, color: 'success', label: 'Within budget' },
								{ value: 201, color: 'warning', label: 'Slow' },
								{ value: 270, color: 'danger', label: 'Critical' }
							]}
						/>
					{/each}
				</Stack>
			</div>
		</ComponentCard>
		<p class="text-neutral/70 text-sm">
			For series that need more than one axis, see the layered examples in <a
				href={resolve('/components/chart')}
				class="text-neutral underline"
			>
				Chart
			</a>.
		</p>
	{/snippet}
</DocPage>
