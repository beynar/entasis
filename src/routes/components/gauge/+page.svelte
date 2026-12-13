<script lang="ts">
	import { Stack } from 'entasis/stack';
	import { Gauge } from 'entasis/gauge';
	import DocPage from '../../DocPage.svelte';
	import ComponentCard from '../../ComponentCard.svelte';
	import { createComponentControls } from '../../componentControls.svelte.js';

	const controls = createComponentControls([
		{
			name: 'value',
			type: 'slider',
			label: 'Value',
			value: 64,
			min: 0,
			max: 100,
			step: 1,
			showValue: true
		},
		{
			name: 'variant',
			type: 'segmented',
			label: 'Variant',
			value: 'fill',
			options: ['fill', 'bands']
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
			type: 'segmented',
			label: 'Track',
			value: 'rounded',
			options: ['rounded', 'soft', 'flat']
		},
		{
			name: 'pointerType',
			type: 'segmented',
			label: 'Marker',
			value: 'ring',
			options: ['ring', 'pill', 'line'],
			visible: (v) => v.showPointer === true || v.variant === 'bands'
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
			value: 'value',
			options: ['value', 'percentage']
		},
		{
			name: 'tickCount',
			type: 'slider',
			label: 'Ticks',
			value: 9,
			min: 0,
			max: 19,
			step: 1,
			showValue: true
		},
		{
			name: 'showPointer',
			type: 'switch',
			label: 'Pointer',
			value: true,
			visible: (v) => v.variant === 'fill'
		},
		{ name: 'animatedNumber', type: 'switch', label: 'Animate value', value: true },
		{ name: 'showLimits', type: 'switch', label: 'Limits', value: true }
	]);
	const props = $derived({
		...controls.value,
		size: controls.value.size === 'auto' ? undefined : controls.value.size
	});
	const bands = [
		{ value: 30, color: 'warning' },
		{ value: 60, color: 'success' }
	] as const;
</script>

<DocPage
	title="Gauge"
	subtitle="Show a measurement on a semicircular scale."
	component="Gauge"
	features={['Color thresholds', 'Localized values', 'Reduced motion']}
>
	<ComponentCard
		{controls}
		description="Move the value slider to animate the digits. The gauge fills its container unless you choose a size."
		code={`<Gauge
	label="Score"
	value={${props.value}}
	variant="${props.variant}"
	indicatorStyle="${props.indicatorStyle}"
	trackVariant="${props.trackVariant}"
	pointerType="${props.pointerType}"${props.size ? `\n\tsize="${props.size}"` : ''}
	color="${props.color}"
	showIndicatorAs="${props.showIndicatorAs}"
	animatedNumber={${props.animatedNumber}}
	tickCount={${props.tickCount}}
	showPointer={${props.showPointer}}
	showLimits={${props.showLimits}}
	thresholds={[{ value: 75, color: 'warning' }, { value: 90, color: 'danger' }]}
/>`}
	>
		<div class="flex w-full max-w-sm justify-center">
			<Gauge
				label="Score"
				{...props}
				thresholds={[
					{ value: 75, color: 'warning' },
					{ value: 90, color: 'danger' }
				]}
			/>
		</div>
	</ComponentCard>
	{#snippet examples()}
		<ComponentCard
			title="Track and marker"
			description="Mix any track with any marker. These three gauges each fill one column."
			code={`<Gauge label="Rounded" value={64} color="primary" />
<Gauge label="Soft" value={64} color="primary" trackVariant="soft" pointerType="pill" />
<Gauge label="Flat" value={64} color="primary" trackVariant="flat" pointerType="line" />`}
		>
			<div class="gap-lg grid w-full max-w-3xl grid-cols-1 sm:grid-cols-3">
				<Gauge label="Rounded" value={64} color="primary" />
				<Gauge label="Soft" value={64} color="primary" trackVariant="soft" pointerType="pill" />
				<Gauge label="Flat" value={64} color="primary" trackVariant="flat" pointerType="line" />
			</div>
		</ComponentCard>
		<ComponentCard
			title="Color bands"
			description="Each threshold starts a new color at the specified value. The marker stays visible across all bands."
			code={`<Gauge size="large" label="Battery" value={26} color="danger" variant="bands"
	showIndicatorAs="percentage"
	thresholds={[{ value: 30, color: 'warning' }, { value: 60, color: 'success' }]} />`}
		>
			<Gauge
				size="large"
				label="Battery"
				value={26}
				color="danger"
				variant="bands"
				showIndicatorAs="percentage"
				thresholds={bands}
			/>
		</ComponentCard>
		<ComponentCard
			title="Large values"
			description="Narrow gauges can abbreviate large numbers. Hover over an abbreviated reading or limit to see the full number."
			code={`<Gauge size="small" value={1234567890} max={2000000000} label="Requests" color="info" />`}
		>
			<Gauge size="small" value={1234567890} max={2000000000} label="Requests" color="info" />
		</ComponentCard>
		<ComponentCard
			title="Custom range"
			description="Format the reading and both limits in the same unit."
			code={`<Gauge size="large" label="Temperature" value={18} min={-20} max={40} tickCount={5}
	color="info" format={{ style: 'unit', unit: 'celsius' }} />`}
		>
			<Gauge
				size="large"
				label="Temperature"
				value={18}
				min={-20}
				max={40}
				tickCount={5}
				color="info"
				format={{ style: 'unit', unit: 'celsius' }}
			/>
		</ComponentCard>
		<ComponentCard
			description="An unavailable sensor has no pointer. An overloaded sensor keeps its actual reading and shows which limit it crossed."
			code={`<script lang="ts">
  import { Gauge } from 'entasis/gauge';
  import { Stack } from 'entasis/stack';
${'</' + 'script>'}

<Stack gap="lg" align="center">
  <Gauge size="normal" label="Offline" min={20} value={null} />
  <Gauge size="normal" label="Load" value={120} max={100}
    thresholds={[{value: 90, color: 'danger', label: 'Overload'}]} />
</Stack>`}
		>
			<div class="w-full max-w-lg min-w-0">
				<Stack gap="lg" align="center">
					<Gauge size="normal" label="Offline" min={20} value={null} />
					<Gauge
						size="normal"
						label="Load"
						value={120}
						max={100}
						thresholds={[{ value: 90, color: 'danger', label: 'Overload' }]}
					/>
				</Stack>
			</div>
		</ComponentCard>
	{/snippet}
</DocPage>
