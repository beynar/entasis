<script lang="ts">
	import { Button } from 'entasis/button';
	import { Command, type CommandGroup } from 'entasis/command';
	import { bookOpenIcon } from 'entasis/icons/bookOpen';
	import { calculatorIcon } from 'entasis/icons/calculator';
	import { calendarIcon } from 'entasis/icons/calendar';
	import { creditCardIcon } from 'entasis/icons/creditCard';
	import { gearIcon } from 'entasis/icons/gear';
	import { magnifyingGlassIcon } from 'entasis/icons/magnifyingGlass';
	import { rocketIcon } from 'entasis/icons/rocket';
	import { smileyIcon } from 'entasis/icons/smiley';
	import { userIcon } from 'entasis/icons/user';
	import ComponentCard from '../../ComponentCard.svelte';
	import { createComponentControls } from '../../componentControls.svelte.js';
	import DocPage from '../../DocPage.svelte';
	import { densities, sizes } from '$lib/utils/tokens.js';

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
		}
	]);

	let lastSelected = $state('nothing yet');
	let destination = $state<string | null>(null);
	const folders: CommandGroup[] = [
		{
			heading: 'Project',
			items: [
				{
					label: 'Move to',
					value: 'move',
					icon: rocketIcon,
					children: [
						{
							heading: 'Workspace',
							items: [
								{
									label: 'Design',
									value: 'design',
									children: [
										{
											items: [
												{ label: 'Illustrations', value: 'Illustrations' },
												{ label: 'Typography', value: 'Typography' }
											]
										}
									]
								},
								{ label: 'Engineering', value: 'Engineering' }
							]
						}
					]
				},
				{
					label: 'Favorites',
					value: 'favorites',
					icon: bookOpenIcon,
					children: async ({ signal }) => {
						const { default: groups } = await import('./favorites.js');
						signal.throwIfAborted();
						return groups;
					}
				},
				{ label: 'Inbox', value: 'Inbox', icon: calendarIcon }
			]
		}
	];

	const groups: CommandGroup[] = [
		{
			heading: 'Suggestions',
			items: [
				{ value: 'calendar', label: 'Calendar', icon: calendarIcon },
				{ value: 'search-emoji', label: 'Search Emoji', icon: smileyIcon },
				{ value: 'calculator', label: 'Calculator', icon: calculatorIcon, disabled: true },
				{ value: 'launch', label: 'Launch', icon: rocketIcon, keywords: ['deploy', 'ship'] }
			]
		},
		{
			heading: 'Settings',
			items: [
				{ value: 'profile', label: 'Profile', icon: userIcon, shortcut: '⌘P' },
				{ value: 'billing', label: 'Billing', icon: creditCardIcon, shortcut: '⌘B' },
				{ value: 'settings', label: 'Settings', icon: gearIcon, shortcut: '⌘S' }
			]
		},
		{
			heading: 'Help',
			items: [{ value: 'docs', label: 'Documentation', icon: bookOpenIcon, href: '/docs' }]
		}
	];
</script>

<DocPage
	title="Command"
	subtitle="A searchable, keyboard-navigable command palette — inline or as a ⌘K dialog."
	component="Command"
	features={[
		{ label: 'Listbox + combobox ARIA wiring', test: 'a11y:command.aria' },
		{ label: 'aria-expanded follows the results', test: 'a11y:command.expanded' },
		{ label: 'Result counts announced politely', test: 'a11y:command.live-region' },
		'Arrow, Home, End, Enter navigation',
		'Optional dialog mode with ⌘K shortcut and onOpenChange(open, details)',
		'bind:open, bind:value, and bind:search',
		'Best answers first, with the matching letters marked',
		'Finds abbreviations and typing slips when nothing matches',
		'Keyword-aware, case- and accent-insensitive filtering, with an optional limit'
	]}
>
	<ComponentCard
		{controls}
		description="Type to filter: “set” puts Settings first, and “calender” or “prfl” still find their command. Navigate with ↑ and ↓ and press Enter to select. Calculator is disabled."
		class="max-w-md"
		code={`<Command
	items={[
		{
			heading: 'Suggestions',
			items: [
				{ value: 'calendar', label: 'Calendar' },
				{ value: 'search-emoji', label: 'Search Emoji' },
				{ value: 'calculator', label: 'Calculator', disabled: true },
				{ value: 'launch', label: 'Launch', keywords: ['deploy', 'ship'] }
			]
		},
		{
			heading: 'Settings',
			items: [
				{ value: 'profile', label: 'Profile', shortcut: '⌘P' },
				{ value: 'billing', label: 'Billing', shortcut: '⌘B' },
				{ value: 'settings', label: 'Settings', shortcut: '⌘S' }
			]
		},
		{
			heading: 'Help',
			items: [{ value: 'docs', label: 'Documentation', href: '/docs' }]
		}
	]}
	size="${controls.value.size}"
	density="${controls.value.density}"
	onSelect={(value) => console.log(value)}
/>`}
	>
		<div class="border-neutral-muted w-full rounded-md border">
			<Command
				items={groups}
				size={controls.value.size}
				density={controls.value.density}
				onSelect={(value) => (lastSelected = value)}
			/>
		</div>
		<p class="text-neutral text-center text-sm" aria-live="polite">
			Last selected: <span class="font-medium">{lastSelected}</span>
		</p>
	</ComponentCard>

	{#snippet examples()}
		<ComponentCard
			title="Subcommands"
			description="Open Move to, then Design. Use Escape or the breadcrumbs to go back. Favorites loads only when you open it."
			class="max-w-md"
			code={`<Command items={[{ items: [{
  label: 'Move to', value: 'move',
  children: [{ items: [
    { label: 'Design', value: 'design', children: [{ items: [
      { label: 'Illustrations', value: 'Illustrations' },
      { label: 'Typography', value: 'Typography' }
    ] }] },
    { label: 'Engineering', value: 'Engineering' }
  ] }]
}, {
  label: 'Favorites', value: 'favorites',
  children: async ({ signal }) => {
    const { default: groups } = await import('./favorites.js');
    signal.throwIfAborted();
    return groups;
  }
}, { label: 'Inbox', value: 'Inbox' }] }]} bind:value={destination} />`}
		>
			<div class="ring-color w-full rounded-md ring-1">
				<Command items={folders} bind:value={destination} />
			</div>
			<p class="text-neutral/70 text-sm" aria-live="polite">
				{destination ? 'Moved to ' + destination : 'Choose a destination'}
			</p>
		</ComponentCard>
		<ComponentCard
			description="Dialog mode — click the trigger or press ⌘K to open it."
			class="max-w-md"
		>
			<Command dialog shortcut="k" items={groups} onSelect={(value) => (lastSelected = value)}>
				{#snippet trigger({ open })}
					<Button variant="outline" onclick={() => open()}>
						{@render magnifyingGlassIcon({ size: 16 })}
						Search commands...
						<span class="text-neutral/70 ml-2 text-xs tracking-widest">⌘K</span>
					</Button>
				{/snippet}
				{#snippet footer({ close })}
					<div
						class="border-neutral-muted text-neutral/70 mt-1 flex items-center gap-3 border-t px-3 py-2 text-xs"
					>
						<span>↵ Select</span>
						<span>↑↓ Navigate</span>
						<button class="ml-auto hover:underline" onclick={() => close()}>Esc Close</button>
					</div>
				{/snippet}
			</Command>
			<p class="text-neutral text-center text-sm">
				Last selected: <span class="font-medium">{lastSelected}</span>
			</p>
		</ComponentCard>

		<ComponentCard
			title="Limit and highlight"
			description="limit shows at most four items; autoHighlight={false} leaves nothing highlighted until an arrow key moves it, and loop='input' returns to the input past the last item."
			class="max-w-md"
			code={`<Command items={groups} limit={4} autoHighlight={false} loop="input" />`}
		>
			<div class="border-neutral-muted w-full rounded-md border">
				<Command items={groups} limit={4} autoHighlight={false} loop="input" />
			</div>
		</ComponentCard>
	{/snippet}
</DocPage>
