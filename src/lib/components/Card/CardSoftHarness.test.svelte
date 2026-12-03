<script lang="ts">
	// A soft Card holding what a dashboard tile puts in one: a title, a description, body copy in
	// secondary ink, a primary-muted tile, an outline Button and Chip, and a Meter track.
	import Theme from '../Theme/Theme.svelte';
	import Button from '../Button/Button.svelte';
	import Chip from '../Chip/Chip.svelte';
	import Meter from '../Meter/Meter.svelte';
	import Card from './Card.svelte';
	import type { Colors } from '$lib/types/theme.js';

	let {
		color = 'neutral',
		variant = 'soft',
		scheme = 'light'
	}: {
		color?: Colors;
		variant?: 'solid' | 'outline' | 'soft' | 'ghost';
		scheme?: 'light' | 'dark';
	} = $props();
</script>

<Theme forcedTheme={scheme}>
	<div data-testid="page" class="bg-surface p-xl" style="width: 420px">
		<Card {color} {variant}>
			{#snippet title()}<span data-testid="title">Revenue</span>{/snippet}
			{#snippet description()}<span data-testid="description">Last 30 days</span>{/snippet}
			<div data-testid="content">
				<h3 data-testid="heading">12 480</h3>
				<p data-testid="body" class="text-neutral/70">Up from last month.</p>
				<div data-testid="tile" class="bg-primary-muted size-8 rounded-md"></div>
				<span data-testid="button"><Button variant="outline">Export</Button></span>
				<span data-testid="chip"><Chip variant="outline">Draft</Chip></span>
				<div data-testid="meter"><Meter value={40} /></div>
			</div>
		</Card>
	</div>
</Theme>
