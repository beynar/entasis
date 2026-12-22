<script lang="ts">
	import ComponentCard from '../../ComponentCard.svelte';
	import DocPage from '../../DocPage.svelte';
	import { TimeInput } from 'entasis/time-input';
	import { Form } from 'entasis/form';
	import { densities, sizes } from '$lib/utils/tokens.js';
	import { createComponentControls } from '../../componentControls.svelte.js';

	let openingTime = $state<number | null>(540);
	const controls = createComponentControls([
		{
			name: 'size',
			type: 'segmented',
			label: 'Size',
			value: 'normal',
			options: sizes
		},
		{
			name: 'density',
			type: 'segmented',
			label: 'Density',
			value: 'normal',
			options: densities
		},
		{
			name: 'labelPosition',
			type: 'segmented',
			label: 'Label',
			value: 'top',
			options: ['top', 'left']
		},
		{ name: 'disabled', type: 'switch', label: 'Disabled', value: false },
		{ name: 'readOnly', type: 'switch', label: 'Read only', value: false }
	]);
</script>

<DocPage
	title="Time input"
	subtitle="Type a time or roll each segment into place."
	component="TimeInput"
	features={[
		'Wheel picker',
		'Masked entry',
		'HH:MM or HH:MM:SS formats',
		'Value as minutes/seconds/ms since midnight',
		'Per-segment min/max constraints'
	]}
>
	<ComponentCard
		{controls}
		description="Click the field to type, or press ↓ to focus the hour wheel. Tab moves to minutes and Escape returns to the field."
		code={`<TimeInput
	as="minuteSinceMidnight"
	size="${controls.value.size}"
	density="${controls.value.density}"
	labelPosition="${controls.value.labelPosition}"
	disabled={${controls.value.disabled}}
	readOnly={${controls.value.readOnly}}
	mobileSheet
	label="Opening time"
	description="When the store opens on weekdays"
	bind:value={openingTime}
/>`}
	>
		<div class="w-full max-w-md">
			<TimeInput
				as="minuteSinceMidnight"
				size={controls.value.size}
				density={controls.value.density}
				labelPosition={controls.value.labelPosition}
				disabled={controls.value.disabled}
				readOnly={controls.value.readOnly}
				mobileSheet
				label="Opening time"
				description="When the store opens on weekdays"
				bind:value={openingTime}
			/>
		</div>
	</ComponentCard>

	{#snippet examples()}
		<ComponentCard
			title="Bounds"
			description="Hours stop at 08 and 18. Minutes wrap independently."
			code={`<TimeInput label="Appointment" as="minuteSinceMidnight" defaultValue={570}
	minValues={{ hours: 8 }} maxValues={{ hours: 18 }} />`}
		>
			<div class="w-full max-w-md">
				<TimeInput
					as="minuteSinceMidnight"
					defaultValue={570}
					label="Appointment"
					minValues={{ hours: 8 }}
					maxValues={{ hours: 18 }}
				/>
			</div>
		</ComponentCard>

		<ComponentCard
			title="Seconds and AM/PM"
			description="The popover follows the segments in the mask."
			code={`<TimeInput label="Start time" as="secondSinceMidnight" defaultValue={48905} format="HH:MM:SS AA" />`}
		>
			<div class="w-full max-w-md">
				<TimeInput
					as="secondSinceMidnight"
					label="Start time"
					defaultValue={48905}
					format="HH:MM:SS AA"
				/>
			</div>
		</ComponentCard>

		<ComponentCard
			title="Sizes"
			description="Small, normal, and large time inputs."
			code={`<div class="grid w-full max-w-md gap-6">
	<TimeInput label="Small" size="small" />
	<TimeInput label="Normal" size="normal" />
	<TimeInput label="Large" size="large" />
</div>`}
		>
			<div class="grid w-full max-w-md gap-6">
				<TimeInput label="Small" size="small" />
				<TimeInput label="Normal" size="normal" />
				<TimeInput label="Large" size="large" />
			</div>
		</ComponentCard>

		<ComponentCard description="Using type: 'time' inside a Form">
			<div class="w-full max-w-md">
				<Form
					inputs={{
						time: {
							type: 'time',
							label: 'Time',
							format: 'HH:MM',
							placeholder: 'HH:MM',
							required: true
						}
					}}
					onSubmit={(data) => {
						console.log('Form submitted:', data);
					}}
				/>
			</div>
		</ComponentCard>
	{/snippet}
</DocPage>
