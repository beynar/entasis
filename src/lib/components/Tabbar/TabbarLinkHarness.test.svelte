<script lang="ts">
	import Tabs from '../Tabs/Tabs.svelte';
	import type { TabItem } from './tabbar.props.js';

	let {
		items,
		value = 'Overview',
		activateOnFocus = true,
		onValueChange
	}: {
		items: TabItem[];
		value?: string;
		activateOnFocus?: boolean;
		onValueChange?: (payload: { value: string }) => void;
	} = $props();
</script>

<Tabs
	{items}
	{value}
	tabbar={{ activateOnFocus }}
	onValueChange={(payload) => onValueChange?.({ value: payload.value })}
>
	{#snippet children({ item })}
		<div data-testid="active-panel">Panel {typeof item === 'string' ? item : item.label}</div>
	{/snippet}
</Tabs>
