<script lang="ts">
	import { ResourceList, type ResourceListSection } from 'entasis/resource-list';
	import { Chip } from 'entasis/chip';
	import { Empty } from 'entasis/empty';
	import { Button } from 'entasis/button';
	import { trashIcon } from 'entasis/icons/trash';
	import { archiveIcon } from 'entasis/icons/archive';
	import { envelopeSimpleIcon } from 'entasis/icons/envelopeSimple';
	import { userIcon } from 'entasis/icons/user';
	import { folderIcon } from 'entasis/icons/folder';
	import DocPage from '../../DocPage.svelte';
	import ComponentCard from '../../ComponentCard.svelte';
	import { createComponentControls } from '../../componentControls.svelte.js';

	const controls = createComponentControls([
		{
			name: 'variant',
			type: 'segmented',
			label: 'Variant',
			value: 'bordered',
			options: ['bordered', 'surface', 'plain']
		},
		{
			name: 'selectionMode',
			type: 'segmented',
			label: 'Selection',
			value: 'multiple',
			options: ['none', 'single', 'multiple']
		},
		{
			name: 'size',
			type: 'segmented',
			label: 'Size',
			value: 'normal',
			options: ['small', 'normal', 'large']
		},
		{
			name: 'density',
			type: 'segmented',
			label: 'Density',
			value: 'normal',
			options: ['compact', 'normal', 'comfortable']
		},
		{
			name: 'color',
			type: 'segmented',
			label: 'Color',
			value: 'primary',
			options: ['primary', 'secondary', 'success', 'warning', 'danger', 'info', 'neutral']
		},
		{ name: 'dividers', type: 'switch', label: 'Dividers', value: true },
		{ name: 'showSectionCounts', type: 'switch', label: 'Counts', value: true },
		{ name: 'loading', type: 'switch', label: 'Loading', value: false },
		{ name: 'disabled', type: 'switch', label: 'Disabled', value: false }
	]);

	let heroSelected = $state<string[]>(['mina']);
	let heroActive = $state<string | null>('jules');
	let lastEvent = $state('None yet');
	let addedCounter = $state(0);

	const initialTeamSections = (): ResourceListSection[] => [
		{
			id: 'design',
			label: 'Design',
			collapsible: true,
			items: [
				{
					id: 'jules',
					label: 'Jules Allen',
					description: 'Design Lead',
					avatar: { name: 'Jules Allen' },
					meta: 'Paris',
					status: { color: 'success', label: 'Available' },
					actions: [
						{
							id: 'message',
							label: 'Send message',
							icon: envelopeSimpleIcon,
							onSelect: ({ item }) => (lastEvent = `Messaged ${item.label}`)
						},
						{
							id: 'remove',
							label: 'Remove from team',
							icon: trashIcon,
							color: 'danger',
							onSelect: ({ item }) => {
								removeMembers([item.id]);
								lastEvent = `Removed ${item.label}`;
							}
						}
					]
				},
				{
					id: 'mina',
					label: 'Mina Kim',
					description: 'Product Designer',
					avatar: { name: 'Mina Kim' },
					meta: 'Seoul',
					status: { color: 'success', label: 'Available' },
					actions: [
						{
							id: 'message',
							label: 'Send message',
							icon: envelopeSimpleIcon,
							onSelect: ({ item }) => (lastEvent = `Messaged ${item.label}`)
						},
						{
							id: 'remove',
							label: 'Remove from team',
							icon: trashIcon,
							color: 'danger',
							onSelect: ({ item }) => {
								removeMembers([item.id]);
								lastEvent = `Removed ${item.label}`;
							}
						}
					]
				},
				{
					id: 'sam',
					label: 'Sam Rivera',
					description: 'Brand Designer',
					avatar: { name: 'Sam Rivera' },
					meta: 'Madrid',
					status: { color: 'warning', label: 'Away' },
					actions: [
						{
							id: 'message',
							label: 'Send message',
							icon: envelopeSimpleIcon,
							onSelect: ({ item }) => (lastEvent = `Messaged ${item.label}`)
						},
						{
							id: 'remove',
							label: 'Remove from team',
							icon: trashIcon,
							color: 'danger',
							onSelect: ({ item }) => {
								removeMembers([item.id]);
								lastEvent = `Removed ${item.label}`;
							}
						}
					]
				}
			]
		},
		{
			id: 'engineering',
			label: 'Engineering',
			collapsible: true,
			items: [
				{
					id: 'ada',
					label: 'Ada Lovelace',
					description: 'Staff Engineer',
					avatar: { name: 'Ada Lovelace' },
					meta: 'London',
					status: { color: 'success', label: 'Available' }
				},
				{
					id: 'linus',
					label: 'Linus Park',
					description: 'Frontend Engineer',
					avatar: { name: 'Linus Park' },
					meta: 'Berlin',
					disabled: true,
					status: { color: 'neutral', label: 'On leave' }
				}
			]
		}
	];

	let teamSections = $state<ResourceListSection[]>(initialTeamSections());

	const removeMembers = (ids: string[]) => {
		const drop = new Set(ids);
		teamSections = teamSections.map((section) => ({
			...section,
			items: section.items.filter((item) => !drop.has(item.id))
		}));
		heroSelected = heroSelected.filter((id) => !drop.has(id));
	};

	const addSampleMember = () => {
		addedCounter += 1;
		const id = `new-member-${addedCounter}`;
		const name = `Alex Mercer #${addedCounter}`;
		teamSections = teamSections.map((section) =>
			section.id === 'design'
				? {
						...section,
						items: [
							{
								id,
								label: name,
								description: 'Product Designer',
								avatar: { name },
								meta: 'Lyon',
								status: { color: 'info', label: 'New' },
								actions: [
									{
										id: 'remove',
										label: 'Remove from team',
										icon: trashIcon,
										color: 'danger',
										onSelect: () => {
											removeMembers([id]);
											lastEvent = `Removed ${name}`;
										}
									}
								]
							},
							...section.items
						]
					}
				: section
		);
		lastEvent = `Added ${name}`;
	};

	const resetTeam = () => {
		teamSections = initialTeamSections();
		heroSelected = ['mina'];
		heroActive = 'jules';
		lastEvent = 'Reset demo';
	};

	let inboxSelected = $state<string[]>(['msg-1', 'msg-2']);
	let inboxStatus = $state('');
	const initialInboxItems = () => [
		{
			id: 'msg-1',
			label: 'Q4 roadmap review',
			description: 'Draft notes and timeline attached for Friday sync.',
			icon: envelopeSimpleIcon,
			meta: '10:24',
			status: { color: 'primary' as const, srLabel: 'Unread' }
		},
		{
			id: 'msg-2',
			label: 'Design tokens release v0.32',
			description: 'All semantic color checks passed across 164 components.',
			icon: envelopeSimpleIcon,
			meta: '09:15',
			status: { color: 'success' as const, srLabel: 'Verified' }
		},
		{
			id: 'msg-3',
			label: 'Billing invoice #4821',
			description: 'Your monthly usage statement is ready to download.',
			icon: envelopeSimpleIcon,
			meta: 'Yesterday'
		}
	];
	let inboxItems = $state(initialInboxItems());

	const workspaceFiles = [
		{
			id: 'brief',
			label: 'Product brief',
			description: 'Updated 2 hours ago',
			icon: folderIcon,
			meta: '12 KB'
		},
		{
			id: 'spec',
			label: 'Keyboard contract',
			description: 'Updated yesterday',
			icon: folderIcon,
			meta: '28 KB'
		},
		{
			id: 'audit',
			label: 'Accessibility audit',
			description: 'Updated Oct 14',
			icon: folderIcon,
			meta: '44 KB'
		}
	];

	const heroCode = $derived(`<script lang="ts">
	import { ResourceList, type ResourceListSection } from 'entasis/resource-list';
	import { archiveIcon } from 'entasis/icons/archive';
	import { trashIcon } from 'entasis/icons/trash';

	let selected = $state<string[]>(['mina']);
	let activeId = $state<string | null>('jules');

	const sections: ResourceListSection[] = [
		{
			id: 'design',
			label: 'Design',
			count: '3 people',
			collapsible: true,
			items: [
				{ id: 'jules', label: 'Jules Allen', description: 'Design Lead', meta: 'Paris', status: { color: 'success', label: 'Available' } },
				{ id: 'mina', label: 'Mina Kim', description: 'Product Designer', meta: 'Seoul', status: { color: 'success', label: 'Available' } },
				{ id: 'sam', label: 'Sam Rivera', description: 'Brand Designer', meta: 'Madrid', status: { color: 'warning', label: 'Away' } }
			]
		}
	];
${'</' + 'script>'}

<ResourceList
	label="Team directory"
	variant="${controls.value.variant}"
	selectionMode="${controls.value.selectionMode}"
	size="${controls.value.size}"
	density="${controls.value.density}"
	color="${controls.value.color}"${controls.value.dividers ? '' : '\n\tdividers={false}'}${controls.value.showSectionCounts ? '' : '\n\tshowSectionCounts={false}'}${controls.value.loading ? '\n\tloading' : ''}${controls.value.disabled ? '\n\tdisabled' : ''}
	{activeId}
	bind:value={selected}
	onActivate={({ item }) => (activeId = item.id)}
	bulkActions={[
		{ id: 'archive', label: 'Archive', icon: archiveIcon, onSelect: ({ ids }) => console.log(ids) },
		{ id: 'remove', label: 'Remove', icon: trashIcon, color: 'danger', onSelect: ({ ids }) => console.log(ids) }
	]}
	{sections}
/>`);
</script>

<DocPage
	title="ResourceList"
	subtitle="Group interactive records into sections with selection, keyboard navigation, bulk actions, and row menus."
	component="ResourceList"
	features={[
		'Grouped sections',
		'Multi-select & range',
		'Row & bulk actions',
		{ label: 'APG keyboard & RTL', test: 'a11y:resource-list.apg' }
	]}
>
	<ComponentCard
		{controls}
		description="Use Arrow keys, Home/End, typeahead, Space to select, Shift+Click for cross-section ranges, and ArrowRight to enter row actions."
		code={heroCode}
	>
		<div class="gap-sm flex w-full max-w-2xl flex-col">
			<ResourceList
				label="Team directory"
				variant={controls.value.variant}
				selectionMode={controls.value.selectionMode}
				size={controls.value.size}
				density={controls.value.density}
				color={controls.value.color}
				dividers={controls.value.dividers}
				showSectionCounts={controls.value.showSectionCounts}
				loading={controls.value.loading}
				disabled={controls.value.disabled}
				activeId={heroActive}
				bind:value={heroSelected}
				onActivate={({ item }) => {
					heroActive = item.id;
					lastEvent = `Opened ${item.label}`;
				}}
				bulkActions={[
					{
						id: 'archive',
						label: 'Archive',
						icon: archiveIcon,
						onSelect: ({ ids }) => {
							lastEvent = `Archived ${ids.length} member(s)`;
						}
					},
					{
						id: 'remove',
						label: 'Remove',
						icon: trashIcon,
						color: 'danger',
						onSelect: ({ ids }) => {
							removeMembers(ids);
							lastEvent = `Removed ${ids.length} member(s)`;
						}
					}
				]}
				sections={teamSections}
			/>
			<div class="gap-sm flex flex-wrap items-center justify-between">
				<p class="text-neutral/70 text-xs">
					Last event: <span class="text-neutral font-medium">{lastEvent}</span>
				</p>
				<div class="gap-xs flex items-center">
					<Button size="small" variant="outline" onclick={addSampleMember}>Add member</Button>
					<Button size="small" variant="ghost" onclick={resetTeam}>Reset</Button>
				</div>
			</div>
		</div>
	</ComponentCard>

	{#snippet examples()}
		<ComponentCard
			title="Inbox with bulk actions"
			description="Flat multi-select list with Shift+Click range selection, Cmd/Ctrl+A, and a bulk action bar."
			code={`<script lang="ts">
	import { ResourceList } from 'entasis/resource-list';
	import { archiveIcon } from 'entasis/icons/archive';
	import { trashIcon } from 'entasis/icons/trash';

	let selected = $state<string[]>(['msg-1', 'msg-2']);
${'</' + 'script>'}

<ResourceList
	label="Inbox"
	selectionMode="multiple"
	bind:value={selected}
	items={messages}
	bulkActions={[
		{ id: 'archive', label: 'Archive', icon: archiveIcon, onSelect: ({ ids }) => console.log(ids) },
		{ id: 'delete', label: 'Delete', icon: trashIcon, color: 'danger', onSelect: ({ ids }) => console.log(ids) }
	]}
/>`}
		>
			<div class="gap-sm flex w-full max-w-xl flex-col">
				<ResourceList
					label="Inbox"
					selectionMode="multiple"
					bind:value={inboxSelected}
					items={inboxItems}
					bulkActions={[
						{
							id: 'archive',
							label: 'Archive',
							icon: archiveIcon,
							onSelect: ({ ids }) => {
								const drop = new Set(ids);
								inboxItems = inboxItems.filter((item) => !drop.has(item.id));
								inboxStatus = `Archived ${ids.join(', ')}`;
								inboxSelected = [];
							}
						},
						{
							id: 'delete',
							label: 'Delete',
							icon: trashIcon,
							color: 'danger',
							onSelect: ({ ids }) => {
								const drop = new Set(ids);
								inboxItems = inboxItems.filter((item) => !drop.has(item.id));
								inboxStatus = `Deleted ${ids.join(', ')}`;
								inboxSelected = [];
							}
						}
					]}
				/>
				<div class="gap-sm flex items-center justify-between">
					{#if inboxStatus}
						<p class="text-neutral/70 text-xs">{inboxStatus}</p>
					{:else}
						<span></span>
					{/if}
					{#if inboxItems.length < 3}
						<Button
							size="small"
							variant="ghost"
							onclick={() => {
								inboxItems = initialInboxItems();
								inboxSelected = ['msg-1', 'msg-2'];
								inboxStatus = '';
							}}
						>
							Restore messages
						</Button>
					{/if}
				</div>
			</div>
		</ComponentCard>

		<ComponentCard
			title="Narrow master-detail panel"
			description="Container queries stack title and description neatly inside sidebars or narrow drawers."
			code={`<ResourceList
	label="Workspace files"
	density="compact"
	size="small"
	variant="surface"
	activeId="spec"
	items={workspaceFiles}
/>`}
		>
			<div class="w-full max-w-xs">
				<ResourceList
					label="Workspace files"
					density="compact"
					size="small"
					variant="surface"
					activeId="spec"
					items={workspaceFiles}
				/>
			</div>
		</ComponentCard>

		<ComponentCard
			title="Custom trailing snippet"
			description="Augment rows with chips or custom metadata while keeping keyboard navigation and selection intact."
			code={`<ResourceList label="Contributors" items={items}>
	{#snippet trailing({ item })}
		<Chip size="small" color="info">{item.role}</Chip>
	{/snippet}
</ResourceList>`}
		>
			<div class="w-full max-w-lg">
				<ResourceList
					label="Contributors"
					items={[
						{
							id: 'c1',
							label: 'Claire Martin',
							description: 'Design Systems',
							icon: userIcon,
							role: 'Maintainer'
						},
						{
							id: 'c2',
							label: 'Noah Chen',
							description: 'Accessibility',
							icon: userIcon,
							role: 'Reviewer'
						}
					]}
				>
					{#snippet trailing({ item })}
						<Chip size="small" color="info">{item.role}</Chip>
					{/snippet}
				</ResourceList>
			</div>
		</ComponentCard>

		<ComponentCard
			title="Empty and loading states"
			description="Show built-in skeletons while fetching or customize the empty state with a snippet."
			code={`<ResourceList label="Pending tasks" loading loadingRows={3} />
<ResourceList label="Archived items" items={[]}>
	{#snippet empty()}
		<Empty title="Nothing archived yet" description="Archived records will appear here." />
	{/snippet}
</ResourceList>`}
		>
			<div class="gap-md grid w-full max-w-2xl grid-cols-1 sm:grid-cols-2">
				<ResourceList label="Pending tasks" loading loadingRows={3} />
				<ResourceList label="Archived items" items={[]}>
					{#snippet empty()}
						<Empty
							size="small"
							title="Nothing archived yet"
							description="Archived records will appear here."
						>
							{#snippet content()}
								<Button size="small" variant="outline">Browse active</Button>
							{/snippet}
						</Empty>
					{/snippet}
				</ResourceList>
			</div>
		</ComponentCard>
	{/snippet}
</DocPage>
