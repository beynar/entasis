<script lang="ts">
	import { Waterfall } from 'entasis/waterfall';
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
			name: 'sales',
			label: 'Sales',
			type: 'slider',
			value: 24,
			min: -48,
			max: 60,
			step: 1,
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
			label: 'Corners',
			type: 'segmented',
			value: 'soft',
			options: ['soft', 'rounded', 'flat']
		},
		{
			name: 'orientation',
			label: 'Orientation',
			type: 'segmented',
			value: 'auto',
			options: ['auto', 'vertical', 'horizontal']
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
		{
			name: 'increaseColor',
			label: 'Gain',
			type: 'segmented',
			value: 'success',
			options: ['primary', 'secondary', 'success', 'warning', 'danger', 'info', 'neutral']
		},
		{
			name: 'decreaseColor',
			label: 'Loss',
			type: 'segmented',
			value: 'danger',
			options: ['primary', 'secondary', 'success', 'warning', 'danger', 'info', 'neutral']
		},
		{ name: 'showConnectors', label: 'Connectors', type: 'switch', value: true },
		{ name: 'showValues', label: 'Values', type: 'switch', value: true },
		{ name: 'showBalance', label: 'Running balance', type: 'switch', value: true },
		{ name: 'tooltip', label: 'Tooltip', type: 'switch', value: true }
	]);
	const size = $derived(controls.value.size === 'auto' ? undefined : controls.value.size);
</script>

<DocPage
	title="Waterfall"
	subtitle="Trace how gains and losses turn an opening balance into a total."
	component="Waterfall"
	features={[
		'Running totals',
		'Negative balances',
		{ label: 'Keyboard navigation', test: 'a11y:chart-steps.navigation' }
	]}
>
	<ComponentCard
		{controls}
		description="Change sales to cross zero. Narrow the container to switch from columns to rows. Inspect a change to see the balance before and after it."
		code={`<Waterfall
  label="Monthly revenue"
  variant="${controls.value.variant}"
  shape="${controls.value.shape}"
  orientation="${controls.value.orientation}"${size ? `\n  size="${size}"` : ''}
  density="${controls.value.density}"
  color="${controls.value.color}"
  increaseColor="${controls.value.increaseColor}"
  decreaseColor="${controls.value.decreaseColor}"
  showConnectors={${controls.value.showConnectors}}
  showValues={${controls.value.showValues}}
  showBalance={${controls.value.showBalance}}
  tooltip={${controls.value.tooltip}}
  data={[
    { id: 'open', label: 'Start', value: 40 },
    { id: 'sales', label: 'Sales', value: ${controls.value.sales} },
    { id: 'upsell', label: 'Upsell', value: 12 },
    { id: 'churn', label: 'Churn', value: -16 },
    { id: 'close', label: 'Total', type: 'total' }
  ]}
/>`}
	>
		<div class="max-w-full min-w-0" style:width="{controls.value.hostWidth}px">
			<Waterfall
				label="Monthly revenue"
				variant={controls.value.variant}
				shape={controls.value.shape}
				orientation={controls.value.orientation}
				{size}
				density={controls.value.density}
				color={controls.value.color}
				increaseColor={controls.value.increaseColor}
				decreaseColor={controls.value.decreaseColor}
				showConnectors={controls.value.showConnectors}
				showValues={controls.value.showValues}
				showBalance={controls.value.showBalance}
				tooltip={controls.value.tooltip}
				data={[
					{ id: 'open', label: 'Start', value: 40 },
					{ id: 'sales', label: 'Sales', value: controls.value.sales },
					{ id: 'upsell', label: 'Upsell', value: 12 },
					{ id: 'churn', label: 'Churn', value: -16 },
					{ id: 'close', label: 'Total', type: 'total' }
				]}
			/>
		</div>
	</ComponentCard>
	{#snippet examples()}
		<ComponentCard
			description="A subtotal shows the balance without adding to it. Override one bar to highlight a particular expense."
			code={`<Waterfall
  label="Cash balance"
  color="primary"
  variant="striped"
  orientation="horizontal"
  shape="rounded"
  format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
  data={[
    { id: 1, label: 'Opening', value: 2400 },
    { id: 2, label: 'Rent', value: -3200, color: 'warning' },
    { id: 3, label: 'After rent', type: 'total' },
    { id: 4, label: 'Invoices', value: 4600 },
    { id: 5, label: 'Closing', type: 'total' }
  ]}
/>`}
		>
			<div class="w-full max-w-lg min-w-0">
				<Waterfall
					label="Cash balance"
					color="primary"
					variant="striped"
					orientation="horizontal"
					shape="rounded"
					format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
					data={[
						{ id: 1, label: 'Opening', value: 2400 },
						{ id: 2, label: 'Rent', value: -3200, color: 'warning' },
						{ id: 3, label: 'After rent', type: 'total' },
						{ id: 4, label: 'Invoices', value: 4600 },
						{ id: 5, label: 'Closing', type: 'total' }
					]}
				/>
			</div>
		</ComponentCard>
		<ComponentCard
			description="An absolute amount starts a new balance. Change colors and hide the dashed connectors for a compact comparison."
			code={`<Waterfall
  label="Stock by warehouse"
  variant="solid"
  increaseColor="info"
  decreaseColor="warning"
  shape="flat"
  showConnectors={false}
  density="compact"
  size="small"
  data={[
    { id: 'a', label: 'North', value: 7 },
    { id: 'in', label: 'Received', value: 4 },
    { id: 'b', label: 'South', type: 'absolute', value: 12 },
    { id: 'out', label: 'Shipped', value: -6 },
    { id: 'left', label: 'Left', type: 'total' }
  ]}
/>`}
		>
			<div class="w-full max-w-lg min-w-0">
				<Waterfall
					label="Stock by warehouse"
					variant="solid"
					increaseColor="info"
					decreaseColor="warning"
					shape="flat"
					showConnectors={false}
					density="compact"
					size="small"
					data={[
						{ id: 'a', label: 'North', value: 7 },
						{ id: 'in', label: 'Received', value: 4 },
						{ id: 'b', label: 'South', type: 'absolute', value: 12 },
						{ id: 'out', label: 'Shipped', value: -6 },
						{ id: 'left', label: 'Left', type: 'total' }
					]}
				/>
			</div>
		</ComponentCard>
		<ComponentCard
			description="For costs, savings are favorable. An unreported expense interrupts the balance until the next statement supplies a new opening amount."
			code={`<Waterfall label="Operating costs" showBalance
  increaseColor="danger" decreaseColor="success"
  format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
  data={[
    { id: 1, label: 'Budget', value: 30 },
    { id: 2, label: 'Expense', value: null },
    { id: 3, label: 'Estimate', type: 'total' },
    { id: 4, label: 'Statement', type: 'absolute', value: 12 },
    { id: 5, label: 'Savings', value: -2 },
    { id: 6, label: 'Final', type: 'total' }
  ]}
/>`}
		>
			<div class="w-full max-w-lg min-w-0">
				<Waterfall
					label="Operating costs"
					showBalance
					increaseColor="danger"
					decreaseColor="success"
					format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
					data={[
						{ id: 1, label: 'Budget', value: 30 },
						{ id: 2, label: 'Expense', value: null },
						{ id: 3, label: 'Estimate', type: 'total' },
						{ id: 4, label: 'Statement', type: 'absolute', value: 12 },
						{ id: 5, label: 'Savings', value: -2 },
						{ id: 6, label: 'Final', type: 'total' }
					]}
				/>
			</div>
		</ComponentCard>
	{/snippet}
</DocPage>
