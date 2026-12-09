<script lang="ts">
	// A DndGrid with a bound `value` and `api`, for the browser tests. The bound layout is printed
	// as JSON in `[data-testid="layout"]`, so tests read what the parent received; the change
	// reasons go to `[data-testid="reasons"]`. Every other prop is forwarded.
	import Theme from '../Theme/Theme.svelte';
	import DndGrid from './DndGrid.svelte';
	import type { DndGridApi, DndGridItem, DndGridProps } from './dndGrid.props.js';

	let {
		initial,
		second,
		secondProps = {},
		onApi,
		dir = 'ltr',
		webmcp = false,
		...props
	}: {
		initial: DndGridItem[];
		/** A second grid of the same `group`, for transfers. */
		second?: DndGridItem[];
		/** More props for the second grid. */
		secondProps?: Partial<DndGridProps>;
		/** Receives the first grid's `api`. */
		onApi?: (api: DndGridApi) => void;
		dir?: 'ltr' | 'rtl';
		/** `<Theme webmcp>`. */
		webmcp?: boolean;
	} & Omit<DndGridProps, 'value' | 'api'> = $props();

	// svelte-ignore state_referenced_locally
	let value = $state(structuredClone(initial));
	// svelte-ignore state_referenced_locally
	let other = $state(structuredClone(second ?? []));
	let api = $state<DndGridApi>();
	let reasons = $state<string[]>([]);
	$effect(() => {
		if (api) onApi?.(api);
	});
	const brief = (layout: DndGridItem[]) =>
		layout.map(({ id, x, y, w, h, at }) => ({ id, x, y, w, h, ...(at ? { at } : {}) }));
</script>

<Theme {webmcp}>
	<div {dir} style="width: 600px">
		<button type="button">Before</button>
		<DndGrid
			bind:value
			bind:api
			columns={6}
			rowHeight={40}
			gap={10}
			animated={false}
			{...props}
			onItemChange={(details) => {
				reasons = [...reasons, details.reason];
				props.onItemChange?.(details);
			}}
		/>
		{#if second}
			<div style="height: 40px"></div>
			<DndGrid
				bind:value={other}
				columns={6}
				rowHeight={40}
				gap={10}
				animated={false}
				group={props.group}
				data-testid="second"
				{...secondProps}
			/>
		{/if}
		<button type="button">After</button>
		<output data-testid="layout">{JSON.stringify(brief(value))}</output>
		<output data-testid="other">{JSON.stringify(brief(other))}</output>
		<output data-testid="reasons">{JSON.stringify(reasons)}</output>
		<button
			type="button"
			data-testid="add"
			onclick={() => api?.add({ id: 'new', label: 'New', w: 2, h: 1 })}
		>
			Add
		</button>
	</div>
</Theme>
