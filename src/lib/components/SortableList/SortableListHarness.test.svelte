<script lang="ts">
	// A SortableList with bound items, printed as JSON so tests read what the parent received.
	import SortableList from './SortableList.svelte';
	import type { SortableListProps } from './sortableList.props.js';

	type Item = { id: string; label: string };
	let {
		initial,
		dir = 'ltr',
		...props
	}: { initial: Item[]; dir?: 'ltr' | 'rtl' } & Omit<SortableListProps<Item>, 'items'> = $props();
	// svelte-ignore state_referenced_locally
	let items = $state(structuredClone(initial));
</script>

<div {dir}>
	<SortableList bind:items {...props} />
	<output data-testid="items">{items.map((item) => item.id).join(',')}</output>
</div>
