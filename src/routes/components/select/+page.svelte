<script lang="ts">
	import ComponentCard from '../../ComponentCard.svelte';
	import DocPage from '../../DocPage.svelte';
	import { Select, type SelectItems } from 'entasis/select';
	import { Form } from 'entasis/form';
	import { circleDashedIcon } from 'entasis/icons/circleDashed';
	import { circleHalfIcon } from 'entasis/icons/circleHalf';
	import { checkCircleIconFill } from 'entasis/icons/checkCircle';
	import { Button } from 'entasis/button';
	import { densities, sizes } from '$lib/utils/tokens.js';
	import { createComponentControls } from '../../componentControls.svelte.js';

	const statuses = [
		{ value: 'planned', label: 'Planned' },
		{ value: 'active', label: 'In progress' },
		{ value: 'done', label: 'Done' }
	];

	const roles = [
		{ value: 'admin', label: 'Administrator' },
		{ value: 'editor', label: 'Editor' },
		{ value: 'viewer', label: 'Viewer', disabled: true },
		{ value: 'guest', label: 'Guest' }
	];

	const timezones: SelectItems = [
		{
			label: 'Europe',
			items: [
				{ value: 'paris', label: 'Paris (CET)' },
				{ value: 'london', label: 'London (GMT)' },
				{ value: 'berlin', label: 'Berlin (CET)' }
			]
		},
		{
			label: 'America',
			items: [
				{ value: 'nyc', label: 'New York (EST)' },
				{ value: 'la', label: 'Los Angeles (PST)' },
				{ value: 'sao-paulo', label: 'São Paulo (BRT)', disabled: true }
			]
		},
		{
			label: 'Asia',
			items: [
				{ value: 'tokyo', label: 'Tokyo (JST)' },
				{ value: 'singapore', label: 'Singapore (SGT)' }
			]
		}
	];

	const countries = [
		'Argentina',
		'Australia',
		'Austria',
		'Belgium',
		'Brazil',
		'Canada',
		'Chile',
		'China',
		'Colombia',
		'Denmark',
		'Egypt',
		'Finland',
		'France',
		'Germany',
		'Greece',
		'India',
		'Indonesia',
		'Ireland',
		'Italy',
		'Japan',
		'Kenya',
		'Mexico',
		'Morocco',
		'Netherlands',
		'New Zealand',
		'Nigeria',
		'Norway',
		'Peru',
		'Poland',
		'Portugal',
		'South Korea',
		'Spain',
		'Sweden',
		'Switzerland',
		'Thailand',
		'Turkey',
		'United Kingdom',
		'United States',
		'Vietnam'
	].map((label) => ({ value: label.toLowerCase().replaceAll(' ', '-'), label }));

	let value = $state<string | null>(null);
	let timezone = $state<string | null>(null);
	let country = $state<string | null>('japan');
	let toppings = $state<string[]>(['basil']);
	let clearableRole = $state<string | null>('editor');
	let controlledOpen = $state(false);
	let openLog = $state<string[]>([]);
	let submitted = $state('');

	const pizzaToppings = [
		{ value: 'olives', label: 'Olives' },
		{ value: 'basil', label: 'Basil' },
		{ value: 'mushrooms', label: 'Mushrooms' },
		{ value: 'ham', label: 'Ham' },
		{ value: 'pineapple', label: 'Pineapple', disabled: true }
	];

	const phoneCountries = [
		{ value: 'FR', label: 'France' },
		{ value: 'DE', label: 'Germany' },
		{ value: 'ES', label: 'Spain' },
		{ value: 'US', label: 'United States' }
	];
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
		{ name: 'readOnly', type: 'switch', label: 'Read only', value: false },
		{ name: 'filter', type: 'switch', label: 'Search', value: false },
		{ name: 'alignItemWithTrigger', type: 'switch', label: 'Align item', value: true }
	]);
</script>

<DocPage
	title="Select"
	subtitle="Choose one or more options from a list, with optional search."
	component="Select"
	features={[
		'Styling hooks: data-popup-open and data-disabled on the trigger, data-highlighted, data-selected and data-disabled on options (selectDataAttributes)',
		{ label: 'role=combobox + listbox ARIA pattern', test: 'a11y:select.aria' },
		{ label: 'Arrow keys, Enter, Escape navigation', test: 'a11y:select.keyboard' },
		'Opens over the trigger on the selected option',
		'Grouped options with separators',
		{ label: 'Search across groups while keeping previous selections', test: 'a11y:select.filter' },
		{ label: 'Listbox owns only options and groups', test: 'a11y:select.listbox-children' },
		'Bindable value with field validation',
		{ label: 'Virtual focus stays on trigger', test: 'a11y:select.virtual-focus' },
		{
			label: 'Type to pick, also on the closed trigger; Space continues a search',
			test: 'a11y:select.typeahead'
		},
		{
			label: 'Multiple selection that stays open, one hidden input per value',
			test: 'a11y:select.multiple'
		},
		{ label: 'Read-only: browse the list, keep the value', test: 'a11y:select.read-only' },
		{ label: 'Browser autofill and native required validation', test: 'a11y:select.autofill' },
		{
			label: 'Touch opens a dropdown; mouse and keyboard align over the trigger',
			test: 'a11y:select.touch-dropdown'
		},
		{
			label: 'Open state with onOpenChange reasons that can cancel',
			test: 'a11y:select.open-change'
		}
	]}
>
	<ComponentCard
		{controls}
		description="Pick a role for a team member"
		code={`<Select
	size="${controls.value.size}"
	density="${controls.value.density}"
	labelPosition="${controls.value.labelPosition}"
	disabled={${controls.value.disabled}}
	filter={${controls.value.filter}}
	readOnly={${controls.value.readOnly}}${controls.value.alignItemWithTrigger ? '' : '\n\talignItemWithTrigger={false}'}
	mobileSheet
	label="Role"
	description="Controls what this member can see and do"
	placeholder="Select a role"
	items={[
		{ value: 'admin', label: 'Administrator' },
		{ value: 'editor', label: 'Editor' },
		{ value: 'viewer', label: 'Viewer', disabled: true },
		{ value: 'guest', label: 'Guest' }
	]}
	bind:value
/>`}
	>
		<div class="w-full max-w-md">
			<Select
				size={controls.value.size}
				density={controls.value.density}
				labelPosition={controls.value.labelPosition}
				disabled={controls.value.disabled}
				filter={controls.value.filter}
				readOnly={controls.value.readOnly}
				alignItemWithTrigger={controls.value.alignItemWithTrigger}
				mobileSheet
				label="Role"
				description="Controls what this member can see and do"
				placeholder="Select a role"
				items={roles}
				bind:value
			/>
		</div>
	</ComponentCard>

	{#snippet examples()}
		<ComponentCard
			title="Custom option content"
			description="The item snippet adds a status icon to each option. Search, keyboard navigation and the trigger use the same text label."
			code={`<script lang="ts">
	import { Select } from 'entasis/select';
	import { circleDashedIcon } from 'entasis/icons/circleDashed';
	import { circleHalfIcon } from 'entasis/icons/circleHalf';
	import { checkCircleIconFill } from 'entasis/icons/checkCircle';

	const statuses = [
		{ value: 'planned', label: 'Planned' },
		{ value: 'active', label: 'In progress' },
		{ value: 'done', label: 'Done' }
	];
</scr${'ipt'}>

<Select label="Status" items={statuses} defaultValue="active" filter>
	{#snippet item(option)}
		<span class="flex items-center gap-md">
			{#if option.value === 'done'}
				{@render checkCircleIconFill({ size: 16, class: 'text-success' })}
			{:else if option.value === 'active'}
				{@render circleHalfIcon({ size: 16, class: 'text-info' })}
			{:else}
				{@render circleDashedIcon({ size: 16, class: 'text-neutral/70' })}
			{/if}
			{option.label}
		</span>
	{/snippet}
</Select>`}
		>
			<div class="w-full max-w-md">
				<Select label="Status" items={statuses} defaultValue="active" filter>
					{#snippet item(option)}
						<span class="gap-md flex items-center">
							{#if option.value === 'done'}
								{@render checkCircleIconFill({ size: 16, class: 'text-success' })}
							{:else if option.value === 'active'}
								{@render circleHalfIcon({ size: 16, class: 'text-info' })}
							{:else}
								{@render circleDashedIcon({ size: 16, class: 'text-neutral/70' })}
							{/if}
							{option.label}
						</span>
					{/snippet}
				</Select>
			</div>
		</ComponentCard>

		<ComponentCard
			title="Search within groups"
			description="Type “tok” and press Enter to add Tokyo. Clear the search to see all time zones again. Paris stays selected throughout."
			code={`<Select
	label="Time zones"
	multiple
	filter={{ placeholder: 'Find a city' }}
	items={timezones}
	defaultValue={['paris']}
/>`}
		>
			<div class="w-full max-w-md">
				<Select
					label="Time zones"
					multiple
					filter={{ placeholder: 'Find a city' }}
					items={timezones}
					defaultValue={['paris']}
				/>
			</div>
		</ComponentCard>

		<ComponentCard
			description="Opens over the trigger with the selected option on the value, like a native select. A list taller than the viewport is capped and pre-scrolled so the option still lands on the trigger; scroll to reach the rest."
			code={`<Select label="Country" placeholder="Select a country" items={countries} bind:value={country} />`}
		>
			<div class="w-full max-w-md">
				<Select
					label="Country"
					placeholder="Select a country"
					items={countries}
					bind:value={country}
				/>
			</div>
		</ComponentCard>

		<ComponentCard
			description="A single-choice select with a placeholder and a disabled option (Viewer)"
		>
			<div class="w-full max-w-md">
				<Select label="Role" placeholder="Select a role" items={roles} bind:value />
				{#if value}
					<p class="text-neutral/70 mt-2 text-xs">Selected: {value}</p>
				{/if}
			</div>
		</ComponentCard>

		<ComponentCard
			description="Flat options and labelled groups can be mixed; separators render between groups"
		>
			<div class="w-full max-w-md">
				<Select
					label="Timezone"
					placeholder="Select a timezone"
					items={timezones}
					bind:value={timezone}
				/>
				{#if timezone}
					<p class="text-neutral/70 mt-2 text-xs">Selected: {timezone}</p>
				{/if}
			</div>
		</ComponentCard>

		<ComponentCard description="Bare options mixed with a group, separators disabled">
			<div class="w-full max-w-md">
				<Select
					label="Assignee"
					placeholder="Pick an assignee"
					separators={false}
					items={[
						{ value: 'me', label: 'Assign to me' },
						{ value: 'unassigned', label: 'Unassigned' },
						{
							label: 'Team',
							items: [
								{ value: 'ada', label: 'Ada Lovelace' },
								{ value: 'grace', label: 'Grace Hopper' }
							]
						}
					]}
				/>
			</div>
		</ComponentCard>

		<ComponentCard
			title="Sizes"
			description="Small, normal, and large selects."
			code={`<div class="grid w-full max-w-md gap-6">
	<Select size="small" label="Small" placeholder="Select a role" items={roles} />
	<Select size="normal" label="Normal" placeholder="Select a role" items={roles} />
	<Select size="large" label="Large" placeholder="Select a role" items={roles} />
</div>`}
		>
			<div class="grid w-full max-w-md gap-6">
				<Select size="small" label="Small" placeholder="Select a role" items={roles} />
				<Select size="normal" label="Normal" placeholder="Select a role" items={roles} />
				<Select size="large" label="Large" placeholder="Select a role" items={roles} />
			</div>
		</ComponentCard>

		<ComponentCard description="A default value and a disabled state">
			<div class="grid w-full max-w-md gap-6">
				<Select label="Role" items={roles} value="editor" />
				<Select label="Role" placeholder="Unavailable" items={roles} disabled />
			</div>
		</ComponentCard>

		<ComponentCard
			description="Multiple selection: the list stays open while options are toggled, and the trigger lists two labels and counts the rest. Enter and Space toggle the highlighted option."
			code={`<Select
	multiple
	label="Toppings"
	items={toppingOptions}
	bind:value={toppings}
/>`}
		>
			<div class="w-full max-w-md">
				<Select
					multiple
					label="Toppings"
					placeholder="Pick toppings"
					items={pizzaToppings}
					clearable
					bind:value={toppings}
				/>
				<p class="text-neutral/70 mt-2 text-xs">Selected: {JSON.stringify(toppings)}</p>
			</div>
		</ComponentCard>

		<ComponentCard
			description="formatValue writes the trigger text from the selected options (given in item order)"
			code={`<Select
	multiple
	label="Toppings"
	items={toppingOptions}
	formatValue={(options) => options.length + ' toppings'}
	defaultValue={['olives', 'ham']}
/>`}
		>
			<div class="w-full max-w-md">
				<Select
					multiple
					label="Toppings"
					items={pizzaToppings}
					formatValue={(options) => `${options.length} toppings`}
					defaultValue={['olives', 'ham']}
				/>
			</div>
		</ComponentCard>

		<ComponentCard
			description="Read-only: the list opens and can be browsed with the arrow keys, but nothing can be chosen. The value is still submitted by a native form."
			code={`<Select label="Role" readOnly items={roles} defaultValue="editor" />`}
		>
			<div class="w-full max-w-md">
				<Select label="Role" readOnly items={roles} defaultValue="editor" />
			</div>
		</ComponentCard>

		<ComponentCard
			description="Clearable: a button next to the trigger empties the selection and returns focus to the trigger"
			code={`<Select label="Role" clearable items={roles} bind:value={role} />`}
		>
			<div class="w-full max-w-md">
				<Select label="Role" clearable items={roles} bind:value={clearableRole} />
			</div>
		</ComponentCard>

		<ComponentCard
			description="A native form: required blocks the submit until a country is chosen, autocomplete lets the browser fill the country by its value or its name, and the value posts under name."
			code={`<form onsubmit={submit}>
	<Select
		label="Ship to"
		name="country"
		autocomplete="country"
		required
		items={countries}
	/>
	<Button type="submit">Submit</Button>
</form>`}
		>
			<form
				class="grid w-full max-w-md gap-4"
				onsubmit={(event) => {
					event.preventDefault();
					submitted = JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)));
				}}
			>
				<Select
					label="Ship to"
					name="country"
					autocomplete="country"
					required
					placeholder="Select a country"
					items={phoneCountries}
				/>
				<div class="flex items-center gap-3">
					<Button type="submit">Submit</Button>
					{#if submitted}
						<output class="text-neutral/70 text-xs">{submitted}</output>
					{/if}
				</div>
			</form>
		</ComponentCard>

		<ComponentCard
			description="An id on the Select lets a label elsewhere on the page name it: clicking the label focuses the trigger without opening the list."
			code={`<label for="plan-select">Plan</label>
<Select id="plan-select" items={plans} />`}
		>
			<div class="grid w-full max-w-md gap-2">
				<label for="plan-select" class="text-sm font-medium">Plan</label>
				<Select id="plan-select" placeholder="Choose a plan" items={roles} />
			</div>
		</ComponentCard>

		<ComponentCard
			description="Open state: bind open to control the list, and onOpenChange to see why it changed (or cancel it) before it happens."
			code={`<Select
	label="Role"
	items={roles}
	bind:open
	onOpenChange={(open, details) => log(open, details.reason)}
/>`}
		>
			<div class="grid w-full max-w-md gap-3">
				<Select
					label="Role"
					items={roles}
					bind:open={controlledOpen}
					onOpenChange={(next, details) => {
						openLog = [
							`${next ? 'open' : 'close'}: ${details.reason} (${details.interaction})`,
							...openLog
						].slice(0, 4);
					}}
				/>
				<div class="flex items-center gap-3">
					<Button size="small" onclick={() => (controlledOpen = !controlledOpen)}>
						{controlledOpen ? 'Close' : 'Open'} from outside
					</Button>
					<span class="text-neutral/70 text-xs">open = {controlledOpen}</span>
				</div>
				<ul class="text-neutral/70 text-xs">
					{#each openLog as entry, index (index)}
						<li>{entry}</li>
					{/each}
				</ul>
			</div>
		</ComponentCard>

		<ComponentCard description="Using type: 'select' inside a Form">
			<div class="w-full max-w-md">
				<Form
					inputs={{
						role: {
							type: 'select',
							label: 'Role',
							placeholder: 'Select a role',
							required: true,
							items: roles
						}
					}}
					onSubmit={(data) => {
						console.log('Form submitted:', data);
					}}
				/>
			</div>
		</ComponentCard>

		<ComponentCard description="Using type: 'select-multiple' inside a Form: the value is an array">
			<div class="w-full max-w-md">
				<Form
					inputs={{
						toppings: {
							type: 'select-multiple',
							label: 'Toppings',
							placeholder: 'Pick toppings',
							required: true,
							items: pizzaToppings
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
