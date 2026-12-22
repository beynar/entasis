<script lang="ts">
	import { delay } from '../exampleDelay.js';
	import DocPage from '../../DocPage.svelte';
	import ComponentCard from '../../ComponentCard.svelte';
	import { createComponentControls } from '../../componentControls.svelte.js';
	import { appearanceControls, editControls } from '../previewControls.js';
	import {
		FilterBar,
		createFilterPredicate,
		type FilterField,
		type FilterQuery,
		type FilterRule,
		type FilterView
	} from 'entasis/filter-bar';
	import {
		DataTable,
		createDataTableState,
		type DataTableColumn,
		type DataTableState
	} from 'entasis/data-table';
	import { Kanban, type KanbanColumnData } from 'entasis/kanban';
	import { SegmentedControl } from 'entasis/segmented-control';
	import { Stack } from 'entasis/stack';
	import { rowsIcon } from 'entasis/icons/rows';
	import { kanbanIcon } from 'entasis/icons/kanban';

	const controls = createComponentControls([
		{
			name: 'variant',
			label: 'Style',
			type: 'segmented',
			value: 'soft',
			options: ['soft', 'outline']
		},
		{ name: 'groupable', label: 'Groups', type: 'switch', value: true },
		...appearanceControls,
		...editControls
	]);
	const statuses = ['To do', 'In progress', 'Done'];
	const owners = ['Lea', 'Sam', 'Chen'];
	const options = (values: string[]) => values.map((label) => ({ label, value: label }));
	const fields: FilterField[] = [
		{ key: 'owner', label: 'Assignee', type: 'select', items: options(owners) },
		{ key: 'status', label: 'Status', type: 'select', items: options(statuses) },
		{ key: 'title', label: 'Task' },
		{ key: 'points', label: 'Points', type: 'number' },
		{ key: 'due', label: 'Due date', type: 'date' },
		{ key: 'flagged', label: 'Flagged', type: 'boolean' }
	];
	const tasks = [
		{
			id: '1',
			title: 'Review the cover',
			status: 'In progress',
			owner: 'Lea',
			due: '2026-04-04',
			points: 3,
			flagged: true
		},
		{
			id: '2',
			title: 'Send invitations',
			status: 'To do',
			owner: 'Sam',
			due: '2026-04-06',
			points: 2,
			flagged: false
		},
		{
			id: '3',
			title: 'Test mobile menu',
			status: 'In progress',
			owner: 'Lea',
			due: '2026-04-09',
			points: 5,
			flagged: false
		},
		{
			id: '4',
			title: 'Export artwork',
			status: 'Done',
			owner: 'Lea',
			due: '2026-04-04',
			points: 2,
			flagged: false
		},
		{
			id: '5',
			title: 'Check contrast',
			status: 'To do',
			owner: 'Lea',
			due: '2026-04-10',
			points: 1,
			flagged: true
		},
		{
			id: '6',
			title: 'Proofread copy',
			status: 'Done',
			owner: 'Chen',
			due: '2026-04-05',
			points: 3,
			flagged: false
		},
		{
			id: '7',
			title: 'Publish event',
			status: 'To do',
			owner: 'Chen',
			due: '2026-04-12',
			points: 1,
			flagged: true
		}
	];
	type Task = (typeof tasks)[number];
	type Layout = 'table' | 'board';
	type SavedView = FilterView & { layout: Layout; table?: DataTableState };
	const columns: DataTableColumn<Task>[] = [
		{ id: 'title', accessor: 'title', header: 'Task', sortable: true, width: 210 },
		{ id: 'status', accessor: 'status', header: 'Status', sortable: true },
		{ id: 'owner', accessor: 'owner', header: 'Assignee', sortable: true },
		{ id: 'points', accessor: 'points', header: 'Points', sortable: true, width: 90 },
		{ id: 'due', accessor: 'due', header: 'Due date', sortable: true }
	];
	const mine: FilterQuery = {
		join: 'and',
		rules: [
			{ id: 'owner', field: 'owner', operator: 'eq', value: 'Lea' },
			{ id: 'status', field: 'status', operator: 'neq', value: 'Done' }
		]
	};
	let views = $state<SavedView[]>([
		{ label: 'All tasks', value: 'all', layout: 'table', query: { join: 'and', rules: [] } },
		{ label: 'My open tasks', value: 'mine', layout: 'table', query: mine },
		{
			label: 'Flagged',
			value: 'flagged',
			layout: 'board',
			query: { join: 'and', rules: [{ id: 'flag', field: 'flagged', operator: 'eq', value: true }] }
		}
	]);
	let layout = $state<Layout>('table');
	let table = $state(createDataTableState(columns));
	let query = $state<FilterQuery>(mine);
	let view = $state<string | null>('mine');
	let saved = $state('');
	const visible = $derived(tasks.filter(createFilterPredicate<Task>(query)));
	const lanes = $derived<KanbanColumnData[]>(
		statuses.map((title, index) => ({
			id: title,
			title,
			color: index === 2 ? 'success' : index === 1 ? 'primary' : 'neutral',
			cards: visible
				.filter((task) => task.status === title)
				.map((task) => ({ ...task, description: task.owner + ' · ' + task.points + ' pts' }))
		}))
	);
	function restore(selection: FilterView) {
		const found = views.find((item) => item.value === selection.value);
		if (!found) return;
		saved = '';
		layout = found.layout;
		table = createDataTableState(columns, found.table ? $state.snapshot(found.table) : undefined);
	}
	function save({ label, query }: Pick<FilterView, 'query' | 'label'>) {
		view = 'saved-' + views.length;
		views.push({ value: view, label, query, layout, table: $state.snapshot(table) });
		saved = 'Saved “' + label + '” for this example.';
	}
	const locked: FilterRule[] = [{ id: 'open', field: 'status', operator: 'neq', value: 'Done' }];
	let nested = $state<FilterQuery>({
		join: 'and',
		rules: [
			{
				id: 'choice',
				join: 'or',
				rules: [
					{ id: 'lea', field: 'owner', operator: 'eq', value: 'Lea' },
					{ id: 'small', field: 'points', operator: 'lte', value: 2 }
				]
			},
			{ id: 'urgent', field: 'flagged', operator: 'eq', value: true }
		]
	});
	const matches = $derived(tasks.filter(createFilterPredicate<Task>(nested, { locked })));
	const remoteFields: FilterField[] = [
		{
			key: 'owner',
			label: 'Assignee',
			type: 'select',
			items: async (text, { signal }) => {
				await delay(300, signal);
				return options(
					owners.filter((name) => name.toLowerCase().includes(text?.toLowerCase() ?? ''))
				);
			}
		},
		...fields.slice(1)
	];
</script>

<DocPage
	title="FilterBar"
	component="FilterBar"
	subtitle="Keep a set of filters as you move between a table and a board."
	features={['Typed conditions', 'Nested AND / OR groups', 'Saved views', 'Remote suggestions']}
>
	<ComponentCard
		{controls}
		description="Change a condition, switch to Board, then save the view. Choose another view and come back to restore the layout, sorting and visible columns. Views stay in this example until you reload."
		code={`<FilterBar
  {fields}
  bind:value={query}
  {views}
  bind:view
  onViewChange={restore}
  onSaveView={save}
  variant="${controls.value.variant}"
  groupable={${controls.value.groupable}}
  size="${controls.value.size}"
  density="${controls.value.density}"
  color="${controls.value.color}"
  readOnly={${controls.value.readOnly}}
  disabled={${controls.value.disabled}}
/>

<p>{tasks.filter(createFilterPredicate(query)).length} tasks</p>`}
	>
		<Stack gap="lg" class="w-full min-w-0">
			<div class="gap-md flex flex-wrap items-center justify-between">
				<h3 class="font-semibold">
					Launch tasks <span
						aria-live="polite"
						class="text-neutral/65 ms-sm text-xs font-normal tabular-nums"
					>
						{visible.length} of {tasks.length}
					</span>
				</h3>
				<SegmentedControl
					label="Layout"
					size="small"
					value={layout}
					items={[
						{ value: 'table', label: 'Table', icon: rowsIcon },
						{ value: 'board', label: 'Board', icon: kanbanIcon }
					] as const}
					onValueChange={(v) => {
						layout = v;
						view = null;
						saved = '';
					}}
				/>
			</div>
			<FilterBar
				{fields}
				bind:value={query}
				{views}
				bind:view
				onViewChange={restore}
				onSaveView={save}
				onValueChange={() => (saved = '')}
				variant={controls.value.variant}
				groupable={controls.value.groupable}
				size={controls.value.size}
				density={controls.value.density}
				color={controls.value.color}
				readOnly={controls.value.readOnly}
				disabled={controls.value.disabled}
			/>
			{#if saved}<p role="status" class="text-neutral/70 text-sm">{saved}</p>{/if}
			{#if layout === 'table'}
				<DataTable
					items={visible}
					{columns}
					getRowId={(task) => task.id}
					bind:state={table}
					onStateChange={() => {
						view = null;
						saved = '';
					}}
					showColumnVisibilityControl
					virtualize={false}
					pagination={false}
					search={false}
					density="compact"
				/>
			{:else}
				<Kanban disabled columns={lanes} columnMinWidth="185px" scrollButtons density="compact" />
			{/if}
		</Stack>
	</ComponentCard>
	{#snippet examples()}
		<ComponentCard
			title="Locked conditions and remote choices"
			description="The board excludes completed tasks even after clearing the editable rules. Search for an assignee inside a group to try delayed suggestions."
			code={`<FilterBar fields={remoteFields} bind:value={nested} {locked} />
<p>{tasks.filter(createFilterPredicate(nested, { locked })).length} matches</p>`}
		>
			<Stack class="w-full max-w-3xl min-w-0" gap="lg">
				<FilterBar fields={remoteFields} bind:value={nested} {locked} />
				<div class="divide-color divide-y" aria-live="polite">
					{#each matches as task (task.id)}
						<div class="py-md gap-md flex justify-between text-sm">
							<span>{task.title}</span><span class="text-neutral/70">
								{task.owner} · {task.points} pts
							</span>
						</div>
					{:else}<p class="text-neutral/70 text-sm">No tasks match these conditions.</p>{/each}
				</div>
			</Stack>
		</ComponentCard>
	{/snippet}
</DocPage>
