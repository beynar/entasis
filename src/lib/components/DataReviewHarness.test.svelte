<script lang="ts">
	// The components the data and scheduling review went through, each in its smallest setting.
	import I18n from '../i18n/I18n.svelte';
	import Theme from './Theme/Theme.svelte';
	import DataTable from './DataTable/DataTable.svelte';
	import type { DataTableProps } from './DataTable/dataTable.props.js';
	import EventCalendar from './EventCalendar/EventCalendar.svelte';
	import type { EventCalendarItem } from './EventCalendar/eventCalendar.types.js';
	import GanttChart from './GanttChart/GanttChart.svelte';
	import type { GanttChartProps } from './GanttChart/ganttChart.props.js';
	import type { GanttTask } from './GanttChart/ganttChart.types.js';
	import ResourceList from './ResourceList/ResourceList.svelte';
	import type { ResourceListSection } from './ResourceList/resourceList.props.js';
	import SortableList from './SortableList/SortableList.svelte';
	import Table from './Table/Table.svelte';
	import type { TableProps } from './Table/table.props.js';

	type Row = { id: string; label: string };
	type Person = { id: string; name: string; dept: string };
	let {
		kind,
		locale = 'en',
		first = [],
		second = [],
		showSecond = true,
		showFirst = true,
		handle = false,
		onDragEnd,
		tasks = $bindable([]),
		gantt = {},
		events = $bindable([]),
		calendar = {},
		people = [],
		table = {},
		cells,
		sections = []
	}: {
		kind: 'lists' | 'gantt' | 'calendar' | 'table' | 'cells' | 'resources';
		locale?: 'en' | 'fr';
		first?: Row[];
		second?: Row[];
		showSecond?: boolean;
		showFirst?: boolean;
		handle?: boolean;
		onDragEnd?: (payload: { dropped: boolean }) => void;
		tasks?: GanttTask[];
		gantt?: Partial<GanttChartProps>;
		events?: EventCalendarItem[];
		calendar?: Record<string, unknown>;
		people?: Person[];
		table?: Partial<DataTableProps<Person>>;
		cells?: TableProps;
		sections?: ResourceListSection[];
	} = $props();

	let chart = $state<ReturnType<typeof GanttChart>>();
	export const getChart = () => chart!;
	export const getTasks = () => tasks;
	export const getEvents = () => events;
	export const getLists = () => [first, second].map((list) => list.map((row) => row.id).join(','));
</script>

<Theme>
	<input aria-label="Outside" />
	{#if kind === 'lists'}
		{#if showFirst}
			<SortableList
				bind:items={first}
				group="team"
				name="first"
				{handle}
				indicator={handle}
				{onDragEnd}
			/>
		{/if}
		{#if showSecond}
			<SortableList bind:items={second} group="team" name="second" />
		{/if}
	{:else if kind === 'gantt'}
		<div style="width: 960px; height: 340px">
			<GanttChart bind:this={chart} bind:tasks timeZone="UTC" {...gantt} />
		</div>
	{:else if kind === 'calendar'}
		<div style="width: 900px; height: 700px">
			<EventCalendar
				bind:items={events}
				date={new Date('2026-07-15T10:00:00.000Z')}
				timeZone="UTC"
				locale="en"
				{...calendar}
			/>
		</div>
	{:else if kind === 'table'}
		<I18n {locale}>
			<DataTable
				items={people}
				columns={[
					{ id: 'name', accessor: 'name', header: 'Name' },
					{ id: 'dept', accessor: 'dept', header: 'Dept', groupable: true }
				]}
				getRowId={(person) => person.id}
				virtualize={false}
				{...table as object}
			/>
		</I18n>
	{:else if kind === 'cells'}
		<Table {...cells!} />
	{:else}
		<ResourceList {sections} />
	{/if}
</Theme>
