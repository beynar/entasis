<script lang="ts">
	import Theme from '../Theme/Theme.svelte';
	import Dialog from '../Dialog/Dialog.svelte';
	import EventCalendar from './EventCalendar.svelte';
	import type { EventCalendarItem } from './eventCalendar.types.js';

	let {
		inDialog = false,
		width = 760,
		onAttach
	}: {
		inDialog?: boolean;
		width?: number;
		onAttach?: (el: HTMLElement) => void;
	} = $props();

	let dialogOpen = $state(true);
	let view = $state<'month' | 'week' | 'day' | 'agenda'>('month');
	let date = $state(new Date('2026-07-15T10:00:00.000Z'));

	let items = $state<EventCalendarItem[]>(
		Array.from({ length: 6 }, (_, i) => ({
			id: `ev-${i + 1}`,
			title: `Event ${i + 1}`,
			allDay: true,
			start: '2026-07-15',
			end: '2026-07-16'
		}))
	);

	const probeAttach = (el: HTMLElement) => {
		onAttach?.(el);
	};
</script>

<Theme>
	{#if inDialog}
		<Dialog bind:open={dialogOpen} title="Calendar modal">
			<div style="width: 680px; height: 480px;">
				<EventCalendar
					bind:items
					bind:view
					bind:date
					timeZone="UTC"
					showDatePicker
					month={{ maxItemsPerCell: 2 }}
					{@attach probeAttach}
				/>
			</div>
		</Dialog>
	{:else}
		<div style="width: {width}px; height: 520px;">
			<EventCalendar
				bind:items
				bind:view
				bind:date
				timeZone="UTC"
				showDatePicker
				month={{ maxItemsPerCell: 2 }}
				{@attach probeAttach}
			/>
		</div>
	{/if}
</Theme>
