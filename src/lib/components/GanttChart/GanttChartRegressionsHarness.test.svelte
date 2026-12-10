<script lang="ts">
	import Theme from '../Theme/Theme.svelte';
	import GanttChart from './GanttChart.svelte';
	import type { GanttDependency, GanttTask, GanttZoomLevel } from './ganttChart.types.js';

	let {
		dir,
		zoom = 'day',
		onDependenciesChange
	}: {
		dir?: 'ltr' | 'rtl';
		zoom?: GanttZoomLevel;
		onDependenciesChange?: (deps: GanttDependency[]) => void;
	} = $props();
	const extraAttrs = $derived(dir ? ({ dir } as Record<string, unknown>) : {});

	let tasks = $state<GanttTask[]>([
		{
			id: 't1',
			title: 'Design',
			start: new Date('2026-07-01T00:00:00.000Z'),
			end: new Date('2026-07-03T00:00:00.000Z'),
			progress: 0.5,
			color: 'primary'
		},
		{
			id: 't2',
			title: 'Build',
			start: new Date('2026-07-03T00:00:00.000Z'),
			end: new Date('2026-07-05T00:00:00.000Z'),
			progress: 0.4,
			color: 'success'
		},
		{
			id: 'm1',
			title: 'Launch',
			type: 'milestone',
			start: new Date('2026-07-05T00:00:00.000Z'),
			end: new Date('2026-07-05T00:00:00.000Z'),
			color: 'warning'
		},
		{
			id: 't3',
			title: 'Verify',
			start: new Date('2026-07-05T00:00:00.000Z'),
			end: new Date('2026-07-07T00:00:00.000Z'),
			progress: 0.25,
			color: 'info'
		}
	]);

	let dependencies = $state<GanttDependency[]>([
		{ id: 'd1', fromTaskId: 't1', toTaskId: 't2', type: 'finish-start' },
		{ id: 'd2', fromTaskId: 'm1', toTaskId: 't3', type: 'finish-start' }
	]);

	export function getDependencies() {
		return dependencies;
	}

	export function bumpTasks() {
		tasks = tasks.map((t, i) => (i === 0 ? { ...t, progress: ((t.progress ?? 0) + 0.05) % 1 } : t));
	}
</script>

<Theme>
	<div style="width: 960px; height: 340px;">
		<GanttChart
			bind:tasks
			bind:dependencies
			{...extraAttrs}
			timeZone="UTC"
			{zoom}
			interactions={{ keyboard: undefined }}
			mutations={{
				dependency: {
					onDependenciesChange: (payload) => onDependenciesChange?.([...payload.dependencies])
				}
			}}
		/>
	</div>
	<button type="button" data-testid="after-gantt">After</button>
</Theme>
