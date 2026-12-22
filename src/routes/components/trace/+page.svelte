<script lang="ts">
	import DocPage from '../../DocPage.svelte';
	import ComponentCard from '../../ComponentCard.svelte';
	import { createComponentControls } from '../../componentControls.svelte.js';
	import { densities, sizes } from '$lib/utils/tokens.js';
	import { Trace, type TraceItem } from 'entasis/trace';
	import { Button } from 'entasis/button';
	import { Slider } from 'entasis/slider';
	import { Stack } from 'entasis/stack';
	import { playIcon } from 'entasis/icons/play';
	import { pauseIcon } from 'entasis/icons/pause';
	import { arrowCounterClockwiseIcon } from 'entasis/icons/arrowCounterClockwise';

	const controls = createComponentControls([
		{
			name: 'view',
			label: 'View',
			type: 'segmented',
			value: 'timeline',
			options: ['steps', 'timeline']
		},
		{ name: 'size', type: 'segmented', label: 'Size', value: 'normal', options: sizes },
		{ name: 'density', type: 'segmented', label: 'Density', value: 'normal', options: densities },
		{ name: 'disabled', type: 'switch', label: 'Disabled', value: false }
	]);
	const duration = 8400;
	let start = $state<number>();
	let end = $state<number>();
	const sync = $derived<TraceItem[]>([
		{
			id: 'sync',
			label: 'Sync files',
			start: 0,
			end,
			status: start === undefined ? 'pending' : end === undefined ? 'running' : 'success'
		}
	]);
	function toggleSync() {
		if (start !== undefined && end === undefined) end = Date.now() - start;
		else {
			end = undefined;
			start = Date.now();
		}
	}
	const items: TraceItem[] = [
		{
			id: 'checkout',
			label: 'Fetch source',
			start: 0,
			end: 620,
			detail: 'Checked out the latest changes to main.'
		},
		{
			id: 'build',
			label: 'Build',
			start: 620,
			end: 4120,
			detail: 'Web and API built in parallel.',
			children: [
				{
					id: 'web',
					label: 'Web app',
					start: 650,
					end: 4120,
					detail: 'Generated 34 pages and 12 assets.'
				},
				{ id: 'api', label: 'API', start: 650, end: 2720, detail: 'Bundled 8 endpoints.' }
			]
		},
		{ id: 'checks', label: 'Run checks', start: 4120, end: 5480, detail: '64 checks passed.' },
		{
			id: 'publish',
			label: 'Publish',
			start: 5480,
			end: 6180,
			status: 'error',
			detail: 'The registry timed out. A second attempt follows after a short delay.'
		},
		{
			id: 'retry',
			label: 'Publish again',
			start: 6800,
			end: 8040,
			detail: 'Published on the second attempt.'
		},
		{
			id: 'ready',
			label: 'Verify deployment',
			start: 8040,
			end: duration,
			detail: 'All regions are serving the new build.'
		}
	];
	let selected = $state<string | null>(null);
	let elapsed = $state(duration);
	let playFrom = $state<number>();
	const playing = $derived(playFrom !== undefined);
	function togglePlayback() {
		if (elapsed >= duration) elapsed = 0;
		playFrom = playing ? undefined : performance.now() - elapsed;
	}
	$effect(() => {
		const origin = playFrom;
		if (origin === undefined) return;
		// Skip background frames and cap updates to the resolution of the readout.
		let frame = requestAnimationFrame(advance);
		function advance(now: number) {
			const next = Math.min(duration, now - origin!);
			if (next === duration || next - elapsed >= 50) elapsed = next;
			if (next === duration) playFrom = undefined;
			else frame = requestAnimationFrame(advance);
		}
		return () => cancelAnimationFrame(frame);
	});
	const orders: TraceItem[] = [
		{ id: 'received', label: 'Order received', start: 0, end: 50, detail: 'Order #2048, 2 items.' },
		{
			id: 'payment',
			label: 'Payment authorized',
			start: 50,
			end: 782,
			detail: 'Card ending in 0424.'
		},
		{ id: 'review', label: 'Manual review', start: 782, status: 'skipped' },
		{
			id: 'pack',
			label: 'Prepare shipment',
			start: 782,
			end: 4219,
			detail: 'Ready for collection.'
		}
	];
</script>

<DocPage
	title="Trace"
	component="Trace"
	subtitle="Inspect a run as a sequence of steps or as overlapping time intervals."
	features={[
		'Nested operations',
		'Shared time scale',
		'Live updates and replay',
		{ label: 'Keyboard inspection', test: 'a11y:trace.inspect' }
	]}
>
	<ComponentCard
		{controls}
		description="Replay this deployment, switch views during the run, or inspect the failed Publish step. The same clock drives every row."
		code={`<Trace
  label="Deployment"
  {items}
  bind:value={selected}
  {elapsed}
  duration={8400}
  view="${controls.value.view}"
  size="${controls.value.size}"
  density="${controls.value.density}"
  disabled={${controls.value.disabled}}
/>`}
	>
		<Stack gap="lg" class="w-full max-w-3xl min-w-0">
			<div class="gap-md flex flex-wrap items-center justify-between">
				<h3 class="font-semibold">Production deployment</h3>
				<span class="text-neutral/70 text-xs tabular-nums">
					{(elapsed / 1000).toFixed(2)} s / 8.40 s
				</span>
			</div>
			<Trace
				{items}
				label="Deployment"
				bind:value={selected}
				{elapsed}
				{duration}
				view={controls.value.view}
				size={controls.value.size}
				density={controls.value.density}
				disabled={controls.value.disabled}
			/>
			<div class="gap-md flex items-center">
				<Button
					size="small"
					variant="outline"
					prefix={playing ? pauseIcon : elapsed >= duration ? arrowCounterClockwiseIcon : playIcon}
					onclick={togglePlayback}
				>
					{playing ? 'Pause' : elapsed >= duration ? 'Replay' : 'Play'}
				</Button>
				<div class="min-w-0 flex-1">
					<Slider
						min={0}
						max={duration}
						step={10}
						value={elapsed}
						thumbLabels={['Playback position']}
						onValueChange={(v) => {
							playFrom = undefined;
							if (typeof v === 'number') elapsed = v;
						}}
					/>
				</div>
			</div>
		</Stack>
	</ComponentCard>
	{#snippet examples()}
		<ComponentCard
			title="Order processing"
			description="Use a custom detail snippet to show the business result. All times start when the order arrives."
			code={`<Trace label="Order processing" items={orders} defaultValue="payment">
  {#snippet detail({ item, status, duration })}
    <p>{item.detail ?? status} · {duration} ms</p>
  {/snippet}
</Trace>`}
		>
			<div class="w-full max-w-md">
				<Trace items={orders} label="Order processing" defaultValue="payment">
					{#snippet detail({ item, status, duration: ms })}
						<p>{item.detail ?? status} · {ms} ms</p>
					{/snippet}
				</Trace>
			</div>
		</ComponentCard>
		<ComponentCard
			title="A running operation"
			description="Pass an epoch timestamp to share a live clock. Adding the final end time stops the clock."
			code={`<Trace startedAt={start} items={[{
  id: 'sync', label: 'Sync files', start: 0, end,
  status: start === undefined ? 'pending' : end === undefined ? 'running' : 'success'
}]} />`}
		>
			<Stack gap="md" class="w-full max-w-md">
				<Trace startedAt={start} items={sync} />
				<div class="flex justify-center">
					<Button size="small" variant="outline" onclick={toggleSync}>
						{start === undefined ? 'Start sync' : end === undefined ? 'Finish sync' : 'Run again'}
					</Button>
				</div>
			</Stack>
		</ComponentCard>
	{/snippet}
</DocPage>
