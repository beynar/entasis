<script lang="ts">
	// Lab page: the controls that take the default or selected colour, to see which ones a brand
	// preset leaves black. Not linked anywhere.
	import { Pagination } from 'entasis/pagination';
	import { Progress } from 'entasis/progress';
	import { RadioInput } from 'entasis/radio-input';
	import { SegmentedControl } from 'entasis/segmented-control';
	import { Slider } from 'entasis/slider';
	import { Stack } from 'entasis/stack';
	import { Tabbar } from 'entasis/tabbar';

	let plan = $state('pro');
	let level = $state(40);
	let tab = $state('Overview');
	let pill = $state('Overview');
	let view = $state<'list' | 'grid'>('list');
	let page = $state(3);
</script>

<div class="bg-surface-canvas text-neutral min-h-screen">
	<Stack gap="xl" class="py-lg mx-auto w-full max-w-[640px]">
		<RadioInput
			label="Plan"
			bind:value={plan}
			items={[
				{ value: 'free', label: 'Free' },
				{ value: 'pro', label: 'Pro' }
			]}
		/>
		<Slider label="Level" bind:value={level} />
		<Progress value={60} label="Upload" showValue />
		<Tabbar items={['Overview', 'Analytics', 'Settings']} bind:value={tab} />
		<Tabbar items={['Overview', 'Analytics', 'Settings']} bind:value={pill} variant="pill" />
		<SegmentedControl
			items={[
				{ value: 'list', label: 'List' },
				{ value: 'grid', label: 'Grid' }
			]}
			bind:value={view}
		/>
		<Pagination bind:value={page} totalPages={8} />
	</Stack>
</div>
