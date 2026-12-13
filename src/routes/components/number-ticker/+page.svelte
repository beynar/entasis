<script lang="ts">
	import { NumberTicker } from 'entasis/number-ticker';
	import DocPage from '../../DocPage.svelte';
	import ComponentCard from '../../ComponentCard.svelte';
	import { createComponentControls } from '../../componentControls.svelte.js';
	import { Button } from 'entasis/button';
	import { Stack } from 'entasis/stack';
	let visitors = $state(12849);
	const min = 9800;
	const max = 13200;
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
			name: 'value',
			label: 'Visitors',
			type: 'slider',
			value: 12999,
			min,
			max,
			step: 1,
			showValue: true
		},
		{
			name: 'variant',
			label: 'Style',
			type: 'segmented',
			value: 'soft',
			options: ['soft', 'solid', 'outline']
		},
		{ name: 'split', label: 'Split flap', type: 'switch', value: true },
		{
			name: 'trend',
			label: 'Direction',
			type: 'segmented',
			value: 'auto',
			options: ['auto', 'up', 'down', 'nearest']
		},
		{
			name: 'duration',
			label: 'Duration (ms)',
			type: 'slider',
			value: 650,
			min: 0,
			max: 1500,
			step: 50,
			showValue: true
		},
		{ name: 'animated', label: 'Animate', type: 'switch', value: true },
		{ name: 'continuous', label: 'Continuous', type: 'switch', value: false },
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
		}
	]);
	const size = $derived(controls.value.size === 'auto' ? undefined : controls.value.size);
</script>

<DocPage
	title="NumberTicker"
	subtitle="Display a live count with split-flap or rolling digits."
	component="NumberTicker"
	features={['Split flaps', 'Localized numbers', 'Reduced motion']}
>
	<ComponentCard
		{controls}
		description="Press +1 to see the carry from 12,999 to 13,000 travel from right to left. Press −1 to count back."
		code={`<NumberTicker
  label="Live visitors"
  value={${controls.value.value}}
  variant="${controls.value.variant}"
  split={${controls.value.split}}
  trend="${controls.value.trend}"
  duration={${controls.value.duration}}
  animated={${controls.value.animated}}
  continuous={${controls.value.continuous}}${size ? `\n  size="${size}"` : ''}
  density="${controls.value.density}"
  color="${controls.value.color}"
/>`}
	>
		<Stack gap="lg" width={controls.value.hostWidth} maxWidth="100%" class="min-w-0">
			<NumberTicker
				label="Live visitors"
				value={controls.value.value}
				variant={controls.value.variant}
				split={controls.value.split}
				trend={controls.value.trend}
				duration={controls.value.duration}
				animated={controls.value.animated}
				continuous={controls.value.continuous}
				{size}
				density={controls.value.density}
				color={controls.value.color}
			/>
			<Stack orientation="horizontal" justify="center" gap="sm">
				<Button
					size="small"
					variant="outline"
					label="Remove one visitor"
					disabled={controls.value.value <= min}
					onclick={() => controls.setValue('value', controls.value.value - 1)}
				>
					−1
				</Button>
				<Button
					size="small"
					variant="outline"
					label="Add one visitor"
					disabled={controls.value.value >= max}
					onclick={() => controls.setValue('value', controls.value.value + 1)}
				>
					+1
				</Button>
			</Stack>
		</Stack>
	</ComponentCard>
	{#snippet examples()}
		<ComponentCard
			description="Add a visitor mid-flip. Each update continues from the current position."
			code={`<script lang="ts">
  import { NumberTicker } from 'entasis/number-ticker';
  import { Button } from 'entasis/button';
  import { Stack } from 'entasis/stack';

  let visitors = $state(12849);
${'</' + 'script>'}

<Stack gap="lg" align="center">
  <NumberTicker label="Visitors" value={visitors} color="primary" />
  <Button onclick={() => visitors++}>Add visitor</Button>
</Stack>`}
		>
			<div class="w-full max-w-sm min-w-0">
				<Stack gap="lg" align="center">
					<NumberTicker label="Visitors" value={visitors} color="primary" />
					<Button onclick={() => visitors++}>Add visitor</Button>
				</Stack>
			</div>
		</ComponentCard>
		<ComponentCard
			description="Leading zeros keep the number of wheels fixed. Disable split to roll the digits."
			code={`<NumberTicker
  label="Tickets issued"
  value={42}
  variant="solid"
  color="neutral"
  split={false}
  density="compact"
  format={{ minimumIntegerDigits: 6, useGrouping: false }}
/>`}
		>
			<div class="w-full max-w-lg min-w-0">
				<NumberTicker
					label="Tickets issued"
					value={42}
					variant="solid"
					color="neutral"
					split={false}
					density="compact"
					format={{ minimumIntegerDigits: 6, useGrouping: false }}
				/>
			</div>
		</ComponentCard>
		<ComponentCard
			description="Use a smaller size and a currency format. The currency symbol and separator stay outside the wheels."
			code={`<NumberTicker
  label="Donations"
  value={38501.7}
  locale="fr-FR"
  format={{ style: 'currency', currency: 'EUR' }}
  color="success"
  size="normal"
  variant="outline"
/>`}
		>
			<div class="w-full max-w-lg min-w-0">
				<NumberTicker
					label="Donations"
					value={38501.7}
					locale="fr-FR"
					format={{ style: 'currency', currency: 'EUR' }}
					color="success"
					size="normal"
					variant="outline"
				/>
			</div>
		</ComponentCard>
		<ComponentCard
			description="Use compact notation to show a large count with one decimal place."
			code={`<NumberTicker
  label="Total views"
  value={945735041}
  color="info"
  format={{ notation: 'compact', maximumFractionDigits: 1 }}
/>`}
		>
			<div class="w-full max-w-lg min-w-0">
				<NumberTicker
					label="Total views"
					value={945735041}
					color="info"
					format={{ notation: 'compact', maximumFractionDigits: 1 }}
				/>
			</div>
		</ComponentCard>
	{/snippet}
</DocPage>
