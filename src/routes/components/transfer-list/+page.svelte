<script lang="ts">
	import DocPage from '../../DocPage.svelte';
	import ComponentCard from '../../ComponentCard.svelte';
	import { createComponentControls } from '../../componentControls.svelte.js';
	import { appearanceControls, editControls } from '../previewControls.js';
	import { TransferList } from 'entasis/transfer-list';
	import { Avatar } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { Stack } from 'entasis/stack';

	const people = [
		{ value: 'lin', label: 'Lin Chen', description: 'Design' },
		{ value: 'leo', label: 'Léo Morel', description: 'Engineering' },
		{ value: 'alice', label: 'Alice Kim', description: 'Product' },
		{ value: 'eli', label: 'Eli Jones', description: 'Engineering' },
		{ value: 'sara', label: 'Sara Roy', description: 'Research' },
		{ value: 'sam', label: 'Sam Park', description: 'Design' },
		{ value: 'nia', label: 'Nia Bell', description: 'Support' }
	];
	let assigned = $state(['lin', 'sara']);
	let reviewers = $state(['alice', 'sam']);
	const controls = createComponentControls([
		{
			name: 'variant',
			label: 'Style',
			type: 'segmented',
			value: 'outline',
			options: ['outline', 'soft']
		},
		{ name: 'searchable', label: 'Search', type: 'switch', value: true },
		{ name: 'draggable', label: 'Drag', type: 'switch', value: true },
		...appearanceControls,
		...editControls
	]);
	const languages = [
		'Arabic',
		'Chinese',
		'Dutch',
		'English',
		'French',
		'German',
		'Italian',
		'Japanese',
		'Polish',
		'Portuguese',
		'Spanish',
		'Swedish'
	].map((label) => ({ label, value: label.toLowerCase(), disabled: label === 'English' }));
	let selected = $state(['english', 'french', 'spanish']);
</script>

<DocPage
	title="TransferList"
	component="TransferList"
	subtitle="Assign members to a team using two searchable lists."
	features={[
		'Multi-row drag and drop',
		{ label: 'Keyboard transfers', test: 'a11y:transfer-list.transfer' },
		'Native forms',
		'Independent paging'
	]}
>
	<ComponentCard
		{controls}
		description="Check several names and drag one across, or use the arrow buttons. On a touch screen, drag the dotted grip."
		code={`<TransferList
  items={people}
  sourceLabel="Directory"
  targetLabel="Project team"
  bind:value={assigned}
  variant="${controls.value.variant}"
  searchable={${controls.value.searchable}}
  draggable={${controls.value.draggable}}
  size="${controls.value.size}"
  density="${controls.value.density}"
  color="${controls.value.color}"
  readOnly={${controls.value.readOnly}}
  disabled={${controls.value.disabled}}
/>`}
	>
		<div class="w-full max-w-3xl min-w-0">
			<TransferList
				items={people}
				bind:value={assigned}
				sourceLabel="Directory"
				targetLabel="Project team"
				variant={controls.value.variant}
				searchable={controls.value.searchable}
				draggable={controls.value.draggable}
				size={controls.value.size}
				density={controls.value.density}
				color={controls.value.color}
				readOnly={controls.value.readOnly}
				disabled={controls.value.disabled}
			/>
		</div>
	</ComponentCard>
	{#snippet examples()}
		<ComponentCard
			title="Assign reviewers"
			description="Space checks a row. Enter or the arrow toward the other list moves it. The focused reviewer stays in view."
			code={`<TransferList items={people} bind:value={reviewers} sourceLabel="Authors" targetLabel="Reviewers">
  {#snippet item(person)}
    <div class="flex items-center gap-md">
      <Avatar size="small" name={person.label} alt="" />
      <span>{person.label}</span>
    </div>
  {/snippet}
</TransferList>`}
		>
			<div class="w-full max-w-3xl min-w-0">
				<TransferList
					items={people}
					bind:value={reviewers}
					sourceLabel="Authors"
					targetLabel="Reviewers"
					variant="soft"
				>
					{#snippet item(person)}
						<div class="gap-md flex min-w-0 items-center">
							<Avatar size="small" name={person.label} alt="" /><span class="truncate">
								{person.label}
							</span>
						</div>
					{/snippet}
				</TransferList>
			</div>
		</ComponentCard>
		<ComponentCard
			title="Paginated choices"
			description="English is fixed. Search all pages, then clear the search to recover your checks. Select all applies to the visible page."
			code={`<TransferList items={languages} pageSize={4} bind:value={selected}
  sourceLabel="Available" targetLabel="Published" />`}
		>
			<Stack class="w-full max-w-3xl min-w-0 [--transfer-list-height:12rem]" gap="lg">
				<TransferList
					items={languages}
					pageSize={4}
					bind:value={selected}
					sourceLabel="Available"
					targetLabel="Published"
				/>
				<div class="gap-md flex items-center justify-between">
					<span class="text-neutral/70 text-sm">{selected.length} published languages</span>
					<Button
						size="small"
						variant="outline"
						onclick={() => (selected = ['english', 'french', 'spanish'])}
					>
						Reset
					</Button>
				</div>
			</Stack>
		</ComponentCard>
	{/snippet}
</DocPage>
