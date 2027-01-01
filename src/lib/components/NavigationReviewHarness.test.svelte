<script lang="ts">
	// Harness for `navigationReview.browser.test.ts`.
	import { createRawSnippet } from 'svelte';
	import Pagination from './Pagination/Pagination.svelte';
	import Resizable from './Resizable/Resizable.svelte';
	import SegmentedControl from './SegmentedControl/SegmentedControl.svelte';
	import Sidebar from './Sidebar/Sidebar.svelte';
	import Stepper from './Stepper/Stepper.svelte';
	import Theme from './Theme/Theme.svelte';
	import Timeline from './Timeline/Timeline.svelte';

	let {
		scenario,
		dir = 'ltr',
		width = 600,
		step = 0
	}: {
		scenario: 'pages' | 'steps' | 'panels' | 'sidebar' | 'segments' | 'timeline';
		dir?: 'ltr' | 'rtl';
		width?: number;
		step?: number;
	} = $props();

	const panel = (text: string) => createRawSnippet(() => ({ render: () => `<p>${text}</p>` }));
</script>

<Theme>
	<div {dir} style:width="{width}px" style:padding={scenario === 'pages' ? '0 32px' : undefined}>
		{#if scenario === 'pages'}
			<Pagination totalPages={20} defaultValue={10} />
		{:else if scenario === 'steps'}
			<Stepper items={['one', 'two', 'three']} value={step}>
				{#snippet children({ item })}<p>Panel {item}</p>{/snippet}
			</Stepper>
		{:else if scenario === 'panels'}
			<div style="height: 200px">
				<Resizable
					panels={[
						{ id: 'a', defaultSize: 50, content: panel('A') },
						{ id: 'b', defaultSize: 50, content: panel('B') }
					]}
				/>
			</div>
		{:else if scenario === 'sidebar'}
			<Sidebar
				items={[{ label: 'Workspace', items: [{ label: 'Inbox', href: '#inbox' }] }]}
				resizable
				defaultOpen
				frame="contained"
			>
				<p>Page content</p>
			</Sidebar>
		{:else if scenario === 'segments'}
			<SegmentedControl
				defaultValue="day"
				items={[
					{ value: 'day', label: 'Day' },
					{ value: 'week', label: 'Week' }
				]}
			/>
		{:else}
			<Timeline
				selectable
				items={[
					{ id: 'a', title: 'First', href: '#a' },
					{ id: 'b', title: 'Second', href: '#b' }
				]}
			/>
		{/if}
	</div>
</Theme>
