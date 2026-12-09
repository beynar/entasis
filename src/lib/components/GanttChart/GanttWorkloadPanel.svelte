<script lang="ts" module>
	const METRICS = { compact: [24, 28], normal: [28, 32], comfortable: [32, 40] } as const;
</script>

<script lang="ts" generics="T extends object, D extends object, R extends object, A extends object">
	import { fmtNum } from './ganttChart.intl.js';
	import type { GanttChartState } from './ganttChart.state.svelte.js';
	import type { GanttResource, GanttWorkloadBucket } from './ganttChart.types.js';
	import {
		scaleCells,
		taskColor,
		type ResourceView,
		type ScaleCell,
		type TimeScale
	} from './ganttChart.view.js';

	let {
		chart,
		resourceView,
		scale,
		visiblePixels,
		viewportWidth,
		height
	}: {
		chart: GanttChartState<T, D, R, A>;
		resourceView: ResourceView<R>;
		scale: TimeScale;
		visiblePixels: Readonly<{ start: number; end: number }>;
		viewportWidth: number;
		height: number;
	} = $props();

	let scrollTop = $state(0);
	const [hdrH, rowH] = $derived(METRICS[chart.density]);
	const effW = $derived(Math.max(1, viewportWidth));
	const frameL = $derived(Math.max(0, Math.min(scale.totalWidth - effW, visiblePixels.start)));
	const bodyH = $derived(Math.max(rowH, height - hdrH));
	const cells = $derived(scaleCells(scale, 'lower', visiblePixels, Math.max(120, effW / 3)));
	const byRes = $derived.by(() => {
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- immutable snapshot lookup
		const map = new Map<string, GanttWorkloadBucket[]>();
		for (const b of chart.schedule.workload)
			(map.get(b.resourceId) ?? map.set(b.resourceId, []).get(b.resourceId)!).push(b);
		return map;
	});
	const rows = $derived.by(() => {
		const n = resourceView.resources.length;
		if (!n) return [];
		const clampedTop = Math.max(0, Math.min(scrollTop, Math.max(0, n * rowH - bodyH)));
		const s = Math.max(0, Math.floor(clampedTop / rowH) - 3);
		const e = Math.min(n - 1, Math.ceil((clampedTop + bodyH) / rowH) + 3);
		const out = [];
		for (let i = s; i <= e; i++)
			out.push({ index: i, key: resourceView.resources[i].id, start: i * rowH });
		return out;
	});
	const m = $derived(chart.messages);
	const classes = $derived(chart.classes);
	const tv = $derived(chart.themeVariants);
	const dir = $derived(chart.direction);
	const loc = $derived(m.locale);
	const cellCls = 'flex items-center justify-center overflow-hidden';

	function resolveBucket(res: GanttResource<R>, p: ScaleCell): GanttWorkloadBucket {
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- ephemeral per-cell set
		const taskIds = new Set<string>();
		let [assignedUnits, isOverAllocated] = [0, false];
		const [cs, ce] = [p.cell.start.getTime(), p.cell.end.getTime()];
		for (const b of byRes.get(res.id) ?? []) {
			if (b.start.getTime() >= ce || b.end.getTime() <= cs) continue;
			if (b.assignedUnits > assignedUnits) assignedUnits = b.assignedUnits;
			isOverAllocated ||= b.isOverAllocated;
			for (const tid of b.taskIds) taskIds.add(tid);
		}
		return {
			resourceId: res.id,
			start: new Date(cs),
			end: new Date(ce),
			assignedUnits,
			capacity: res.capacity ?? 1,
			isOverAllocated,
			taskIds: [...taskIds]
		};
	}

	const cellLbl = (r: GanttResource<R>, p: ScaleCell, b: GanttWorkloadBucket) =>
		[
			r.title,
			p.label,
			m.ganttChartAssignedUnits(fmtNum(loc, b.assignedUnits)),
			m.ganttChartCapacity(fmtNum(loc, b.capacity)),
			b.isOverAllocated ? m.ganttChartOverAllocated(r.title) : null
		]
			.filter(Boolean)
			.join(', ');
</script>

<div
	data-gantt-chart-part="workload-panel"
	class={classes.workloadPanel({ ...tv, class: 'overflow-hidden' })}
	style="width:{scale.totalWidth}px;height:{height}px"
>
	<div
		class="bg-surface absolute top-0 overflow-hidden"
		style="left:{frameL}px;width:{effW}px;height:{height}px"
		{dir}
		role="table"
		aria-label={m.ganttChartWorkload}
		aria-rowcount={resourceView.resources.length + 1}
	>
		<div
			class="border-neutral-muted bg-surface-raised/95 text-neutral/70 relative border-b font-semibold"
			style="height:{hdrH}px"
			role="row"
		>
			{#each cells as p (p.cell.index)}
				<div
					class={classes.workloadCell({ ...tv, class: 'flex items-center justify-center' })}
					style="left:{p.left - frameL}px;width:{p.width}px;height:{hdrH}px"
					role="columnheader"
				>
					<span class="truncate px-1">{p.label}</span>
				</div>
			{/each}
			<div
				class="border-neutral-muted bg-surface-raised/95 absolute inset-y-0 z-20 flex w-36 items-center border-e px-2"
				class:left-0={dir === 'ltr'}
				class:right-0={dir === 'rtl'}
				role="columnheader"
			>
				{m.ganttChartWorkload}
			</div>
		</div>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div
			class="focus-visible:ring-focus/50 relative overflow-x-hidden overflow-y-auto outline-none focus-visible:ring-2 focus-visible:ring-inset"
			style="height:{bodyH}px"
			tabindex="0"
			aria-label={m.ganttChartWorkload}
			onscroll={(e) => (scrollTop = e.currentTarget.scrollTop)}
		>
			<div class="relative" style="height:{resourceView.resources.length * rowH}px" role="rowgroup">
				{#each rows as vRow (vRow.key)}
					{@const res = resourceView.resources[vRow.index]}
					{#if res}
						<div
							data-gantt-chart-part="workload-row"
							data-resource-id={res.id}
							data-resource-depth={resourceView.depthByResourceId.get(res.id) ?? 0}
							class="border-neutral-muted/55 absolute inset-x-0 border-b"
							style="top:{vRow.start}px;height:{rowH}px"
							role="row"
							aria-rowindex={vRow.index + 2}
						>
							{#each cells as p (p.cell.index)}
								{@const b = resolveBucket(res, p)}
								{@const txt = `${fmtNum(loc, b.assignedUnits)}/${fmtNum(loc, b.capacity)}`}
								<div
									data-gantt-chart-part="workload-cell"
									data-resource-id={res.id}
									data-over-allocated={b.isOverAllocated || undefined}
									class={classes.workloadCell({
										...tv,
										overAllocated: b.isOverAllocated,
										class: cellCls
									})}
									style="left:{p.left - frameL}px;width:{p.width}px;height:{rowH}px"
									role="cell"
									aria-label={cellLbl(res, p, b)}
								>
									{#if chart.renderers?.workloadCell}
										{#snippet defCell()}<span class="truncate px-1">{txt}</span>{/snippet}
										{@render chart.renderers.workloadCell({
											resource: res,
											bucket: b,
											defaultContent: defCell
										})}
									{:else}
										<span class="truncate px-1">{txt}</span>
									{/if}
								</div>
							{/each}
							<div
								class="border-neutral-muted bg-surface/95 absolute inset-y-0 z-20 flex w-36 items-center gap-1.5 border-e px-2"
								class:left-0={dir === 'ltr'}
								class:right-0={dir === 'rtl'}
								style:padding-inline-start={`${8 + (resourceView.depthByResourceId.get(res.id) ?? 0) * 14}px`}
								role="rowheader"
							>
								<span
									class="size-2 shrink-0 rounded-full"
									style:background-color={taskColor(res.color, chart.color)}
								></span>
								<span class="truncate">{res.title}</span>
							</div>
						</div>
					{/if}
				{/each}
			</div>
		</div>
	</div>
</div>
