<script lang="ts">
	import { WheelPicker } from 'entasis/wheel-picker';
	import { TimeInput } from 'entasis/time-input';
	import { colors, sizes } from '$lib/utils/tokens.js';
	import ComponentCard from '../../ComponentCard.svelte';
	import DocPage from '../../DocPage.svelte';
	import { createComponentControls } from '../../componentControls.svelte.js';

	const months = [
		'January',
		'February',
		'March',
		'April',
		'May',
		'June',
		'July',
		'August',
		'September',
		'October',
		'November',
		'December'
	];
	let selectedMonth = $state('September');
	const years = Array.from({ length: 151 }, (_, i) => 1950 + i);
	let year = $state(2026);
	let month = $state('September');
	let day = $state(18);
	const days = $derived(
		Array.from({ length: new Date(year, months.indexOf(month) + 1, 0).getDate() }, (_, i) => i + 1)
	);
	$effect(() => {
		if (day > days.length) day = days.length;
	});

	const durations = [5, 10, 15, 20, 25, 30, 45, 60, 90].map((value) => ({
		value,
		label: value + ' min'
	}));
	let duration = $state(25);

	const controls = createComponentControls([
		{
			name: 'variant',
			type: 'segmented',
			label: 'Band',
			value: 'soft',
			options: ['soft', 'outline']
		},
		{ name: 'size', type: 'segmented', label: 'Size', value: 'normal', options: sizes },
		{ name: 'color', type: 'segmented', label: 'Color', value: 'neutral', options: colors },
		{
			name: 'visibleCount',
			type: 'slider',
			label: 'Visible rows',
			value: 7,
			min: 3,
			max: 11,
			step: 2,
			showValue: true
		},
		{ name: 'loop', type: 'switch', label: 'Loop', value: true },
		{ name: 'readOnly', type: 'switch', label: 'Read only', value: false },
		{ name: 'disabled', type: 'switch', label: 'Disabled', value: false }
	]);
</script>

<DocPage
	title="Wheel picker"
	subtitle="Roll through an ordered list and snap a value into the center band."
	component="WheelPicker"
	features={[
		'Momentum scrolling',
		'Looping',
		'Virtualized rows',
		{ label: 'Keyboard and typeahead', test: 'a11y:wheel-picker.listbox' }
	]}
>
	<ComponentCard
		{controls}
		description="Drag, scroll or tap a month. Use the arrow keys to move one row at a time."
		code={`<script lang="ts">
  import { WheelPicker } from 'entasis/wheel-picker';
  const months = ${JSON.stringify(months)};
  let month = $state('September');
</${'script'}>

<WheelPicker
  label="Month"
  items={months}
  bind:value={month}
  size="${controls.value.size}"
  variant="${controls.value.variant}"
  color="${controls.value.color}"
  visibleCount={${controls.value.visibleCount}}
  loop={${controls.value.loop}}
  disabled={${controls.value.disabled}}
  readOnly={${controls.value.readOnly}}
/>`}
	>
		<div class="border-neutral-muted bg-surface-raised p-md w-full max-w-52 rounded-md border">
			<WheelPicker label="Month" items={months} bind:value={selectedMonth} {...controls.value} />
		</div>
	</ComponentCard>

	{#snippet examples()}
		<ComponentCard
			title="Date"
			description="Roll the month or year to update the number of days, including leap years."
			code={`<script lang="ts">
  import { WheelPicker } from 'entasis/wheel-picker';
  const months = ${JSON.stringify(months)};
  const years = Array.from({ length: 151 }, (_, i) => 1950 + i);
  let year = $state(2026);
  let month = $state('September');
  let day = $state(18);
  const days = $derived(Array.from(
    { length: new Date(year, months.indexOf(month) + 1, 0).getDate() },
    (_, i) => i + 1
  ));
  $effect(() => { if (day > days.length) day = days.length; });
</${'script'}>

<div class="grid grid-cols-[2fr_1fr_1.3fr] gap-xs">
  <WheelPicker label="Month" items={months} bind:value={month} loop />
  <WheelPicker label="Day" items={days} bind:value={day} loop />
  <WheelPicker label="Year" items={years} bind:value={year} />
</div>`}
		>
			<div class="gap-lg grid w-full max-w-sm">
				<output class="text-center font-medium tabular-nums">{month} {day}, {year}</output>
				<div
					class="border-neutral-muted bg-surface-raised gap-xs p-md grid grid-cols-[2fr_1fr_1.3fr] rounded-md border"
				>
					<WheelPicker label="Month" items={months} bind:value={month} loop />
					<WheelPicker label="Day" items={days} bind:value={day} loop />
					<WheelPicker label="Year" items={years} bind:value={year} />
				</div>
			</div>
		</ComponentCard>
		<ComponentCard
			title="Labels and values"
			description="The labels include the unit while the selected value stays numeric."
			code={`<WheelPicker label="Duration" color="primary" variant="outline"
  items={[5,10,15,20,25,30,45,60,90].map(value => ({ value, label: value + ' min' }))}
  bind:value={duration} />`}
		>
			<div class="gap-md grid w-full max-w-48">
				<WheelPicker
					label="Duration"
					color="primary"
					variant="outline"
					items={durations}
					bind:value={duration}
				/>
				<output class="text-neutral/70 text-center text-sm tabular-nums">Value · {duration}</output>
			</div>
		</ComponentCard>
		<ComponentCard
			title="Time input"
			description="Open the clock to pick the hour and minute."
			code={`<TimeInput label="Start time" as="minuteSinceMidnight" defaultValue={570} />`}
		>
			<div class="w-full max-w-xs">
				<TimeInput label="Start time" as="minuteSinceMidnight" defaultValue={570} />
			</div>
		</ComponentCard>
	{/snippet}
</DocPage>
