<script lang="ts">
	import Theme from '../Theme/Theme.svelte';
	import Popover from './Popover.svelte';
	import HoverCard from '../HoverCard/HoverCard.svelte';
	import type { PopoverApi } from './popover.api.js';

	let {
		scenario,
		showFirst = true
	}: {
		scenario: 'multi-trigger-hover' | 'nested-hover-card-lazy';
		showFirst?: boolean;
	} = $props();

	const zero = { in: { duration: 0 }, out: { duration: 0 } };
</script>

<Theme>
	{#if scenario === 'multi-trigger-hover'}
		<Popover transition={zero} openOnHover delay={0} closeDelay={20}>
			{#snippet trigger(shared: PopoverApi<string>)}
				{#if showFirst}
					<button type="button" {@attach shared.triggerFor(() => 'row-1')}>Trigger 1</button>
				{/if}
				<button type="button" {@attach shared.triggerFor(() => 'row-2')}>Trigger 2</button>
			{/snippet}
			{#snippet children(shared: PopoverApi<string>)}
				<div>Shared hover body: {shared.payload}</div>
			{/snippet}
		</Popover>
	{:else}
		<HoverCard trigger="Outer trigger" transition={zero} delay={0} closeDelay={30}>
			<p>Outer body</p>
			<HoverCard trigger="Inner trigger" transition={zero} delay={0} closeDelay={30}>
				<p>Inner body</p>
			</HoverCard>
		</HoverCard>
	{/if}
</Theme>
