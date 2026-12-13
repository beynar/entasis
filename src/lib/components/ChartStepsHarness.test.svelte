<script lang="ts">
	import Theme from './Theme/Theme.svelte';
	import NumberTicker from './NumberTicker/NumberTicker.svelte';
	import Button from './Button/Button.svelte';
	import Funnel from './Funnel/Funnel.svelte';
	import Waterfall from './Waterfall/Waterfall.svelte';
	let {
		enabled = true,
		showValues = true,
		reverse = false,
		webmcp = false
	}: { enabled?: boolean; showValues?: boolean; reverse?: boolean; webmcp?: boolean } = $props();
	let visitors = $state(1200);
	const stages = $derived([
		{ id: 'visits', label: 'Visits', value: visitors },
		{ id: 'paid', label: 'Paid', value: 300 }
	]);
</script>

<Theme {webmcp} reduceMotion>
	<div data-testid="series" style="width: 424px; padding: 16px; display:grid; gap:16px">
		<Button onclick={() => visitors++}>Add visitor</Button>
		<NumberTicker
			label="Visitors"
			value={visitors}
			locale="en"
			size="normal"
			format={webmcp ? undefined : { notation: 'compact' }}
		/>
		<Waterfall
			label="Revenue"
			locale="en"
			{showValues}
			tooltip={enabled}
			data={[
				{ id: 'open', label: 'Start', value: 40 },
				{ id: 'costs', label: 'Costs', value: -10 },
				{ id: 'subtotal', label: 'Subtotal', type: 'total' },
				{ id: 'refund', label: 'Refund', value: 5 },
				{ id: 'close', label: 'Total', type: 'total' }
			]}
		/>
		<Funnel
			label="Journey"
			locale="en"
			{showValues}
			tooltip={enabled}
			data={reverse ? stages.toReversed() : stages}
		/>
	</div>
</Theme>
