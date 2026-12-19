<script lang="ts">
	import Tabbar from './Tabbar.svelte';
	let {
		page,
		indicatorKey,
		defer = false
	}: { page: string; indicatorKey?: string; defer?: boolean } = $props();
	const items = [
		{ label: 'Overview', value: 'overview' },
		{ label: 'Team', value: 'team' }
	];
</script>

{#key page}
	<Tabbar
		{indicatorKey}
		{items}
		value={page}
		onValueChange={({ value }) => {
			if (!defer) page = value;
		}}
	/>
{/key}
