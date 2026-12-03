<script lang="ts">
	// A Kanban with bound `columns` and `selection`, for the keyboard, selection, drag and lanes
	// browser tests. The bound state is printed as JSON in `[data-testid]` outputs, so tests read
	// what the parent received; every other prop is forwarded.
	import Kanban from './Kanban.svelte';
	import type { KanbanCard, KanbanColumnData, KanbanLane, KanbanProps } from './kanban.props.js';

	type Card = KanbanCard & { title: string };
	let {
		initial,
		initialSelection = [],
		dir = 'ltr',
		...props
	}: {
		initial: KanbanColumnData<Card>[];
		initialSelection?: string[];
		dir?: 'ltr' | 'rtl';
	} & Omit<KanbanProps<Card, KanbanLane>, 'columns' | 'selection'> = $props();

	// svelte-ignore state_referenced_locally
	let columns = $state(structuredClone(initial));
	// svelte-ignore state_referenced_locally
	let selection = $state([...initialSelection]);
	const layout = $derived(
		columns.map((column) => ({
			id: column.id,
			cards: column.cards.map((card) => (card.laneId ? `${card.id}@${card.laneId}` : card.id))
		}))
	);
</script>

<div {dir} style="width: 960px">
	<button type="button">Before</button>
	<Kanban bind:columns bind:selection {...props} />
	<button type="button">After</button>
	<output data-testid="columns">{JSON.stringify(layout)}</output>
	<output data-testid="selection">{JSON.stringify(selection)}</output>
</div>
