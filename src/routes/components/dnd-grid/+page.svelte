<script lang="ts">
	import ComponentCard from '../../ComponentCard.svelte';
	import { createComponentControls } from '../../componentControls.svelte.js';
	import DocPage from '../../DocPage.svelte';
	import {
		DndGrid,
		dndGridAspectRatio,
		dndGridScore,
		dndGridSnap,
		type DndGridApi,
		type DndGridChangeDetails,
		type DndGridCollision,
		type DndGridCompact,
		type DndGridGuideVariant,
		type DndGridItem,
		type DndGridOptimizeStrategy
	} from '$lib/components/DndGrid/index.js';
	import { Button } from '$lib/components/Button/index.js';
	import { Card } from '$lib/components/Card/index.js';
	import { Chip } from '$lib/components/Chip/index.js';
	import { SegmentedControl } from '$lib/components/SegmentedControl/index.js';
	import { xIcon } from '$lib/components/Icons/x.js';
	import { plusIcon } from '$lib/components/Icons/plus.js';
	import { sparkleIcon } from '$lib/components/Icons/sparkle.js';
	import type { Colors, Density } from '$lib/types/theme.js';

	type Widget = DndGridItem & { tone?: 'primary' | 'success' | 'warning' | 'info' };

	const controls = createComponentControls([
		{
			name: 'density',
			type: 'segmented',
			label: 'Density',
			value: 'normal',
			options: ['compact', 'normal', 'comfortable']
		},
		{
			name: 'variant',
			type: 'segmented',
			label: 'Variant',
			value: 'surface',
			options: ['surface', 'plain']
		},
		{
			name: 'color',
			type: 'segmented',
			label: 'Color',
			value: 'primary',
			options: ['neutral', 'primary', 'secondary', 'info', 'success', 'warning', 'error']
		},
		{
			name: 'compact',
			type: 'segmented',
			label: 'Compact',
			value: 'vertical',
			options: ['vertical', 'horizontal', 'none']
		},
		{
			name: 'collision',
			type: 'segmented',
			label: 'Collision',
			value: 'push',
			options: ['push', 'block', 'overlap']
		},
		{
			name: 'guides',
			type: 'segmented',
			label: 'Guides',
			value: 'interacting',
			options: ['interacting', 'always', 'none']
		},
		{
			name: 'guideVariant',
			type: 'segmented',
			label: 'Guide style',
			value: 'cells',
			options: ['cells', 'lines', 'dots']
		},
		{ name: 'readOnly', type: 'switch', label: 'Read only', value: false }
	]);

	let layout = $state<Widget[]>([
		{ id: 'revenue', label: 'Revenue', x: 0, y: 0, w: 6, h: 3 },
		{ id: 'visitors', label: 'Visitors', x: 6, y: 0, w: 3, h: 3 },
		{ id: 'orders', label: 'Orders', x: 9, y: 0, w: 3, h: 2 },
		{ id: 'funnel', label: 'Funnel', x: 9, y: 2, w: 3, h: 3 },
		{ id: 'activity', label: 'Activity', x: 0, y: 3, w: 4, h: 2 },
		{ id: 'goals', label: 'Goals', x: 4, y: 3, w: 5, h: 2, minW: 3 }
	]);
	let dashboardApi = $state<DndGridApi<Widget>>();
	let strategy = $state<DndGridOptimizeStrategy>('score');
	const strategyItems = [
		{ value: 'score', label: 'Score' },
		{ value: 'minimal', label: 'Minimal' },
		{ value: 'balanced', label: 'Balanced' },
		{ value: 'pack', label: 'Pack' },
		{ value: 'compact', label: 'Compact' }
	] as const;
	let lastChange = $state<string | null>(null);
	const describe = (details: DndGridChangeDetails<Widget>) =>
		`${details.reason}: ${details.item.label} → x ${details.item.x}, y ${details.item.y}, ${details.item.w} × ${details.item.h}`;
	const optimizeDashboard = async () => {
		if (!dashboardApi) return;
		const before = dashboardApi.layout;
		const next = await dashboardApi.optimize({ strategy });
		const s = dndGridScore(before, next, dashboardApi.columns);
		lastChange =
			s.edit > 0
				? `optimize (${strategy}): ${s.edit} pts (${s.moves} move + ${s.resizes} resize · ${s.emptyCells} empty)`
				: `optimize (${strategy}): already optimal (${s.emptyCells} empty)`;
	};

	// Widgets: a header grip, a close button, and new widgets from the api.
	let widgets = $state<Widget[]>([
		{ id: 'w-sales', label: 'Sales', tone: 'primary', x: 0, y: 0, w: 4, h: 3 },
		{ id: 'w-signups', label: 'Sign-ups', tone: 'success', x: 4, y: 0, w: 4, h: 3 },
		{ id: 'w-churn', label: 'Churn', tone: 'warning', x: 8, y: 0, w: 4, h: 3 },
		{ id: 'w-notes', label: 'Notes', tone: 'info', x: 0, y: 3, w: 12, h: 2 }
	]);
	let widgetsApi = $state<DndGridApi<Widget>>();
	let added = 0;
	const tones = ['primary', 'success', 'warning', 'info'] as const;
	const addWidget = () => {
		added += 1;
		widgetsApi?.add({
			id: `w-new-${added}`,
			label: `Widget ${added}`,
			tone: tones[added % 4],
			w: 4,
			h: 2
		});
	};

	// Responsive: container-query SSR, row-flow derivation, owned breakpoint edits & reset.
	let responsive = $state<Widget[]>([
		{ id: 'r1', label: 'Overview', x: 0, y: 0, w: 5, h: 2 },
		{ id: 'r2', label: 'Revenue chart', x: 5, y: 0, w: 7, h: 2 },
		{ id: 'r3', label: 'Activity', x: 0, y: 2, w: 8, h: 2 },
		{ id: 'r4', label: 'Sidebar', x: 8, y: 2, w: 4, h: 2 },
		{
			id: 'r5',
			label: 'Desktop heatmap (hidden at 1 col)',
			x: 0,
			y: 4,
			w: 12,
			h: 2,
			at: { 1: { x: 0, y: 0, w: 1, h: 1, hidden: true } }
		}
	]);
	let responsiveApi = $state<DndGridApi<Widget>>();
	let frameWidth = $state(100);
	let currentColumns = $state(12);
	const responsiveOwned = $derived(
		currentColumns < 12 &&
			responsive.some((it) => it.at?.[currentColumns] !== undefined) &&
			!(currentColumns === 1 && responsive.filter((it) => it.at?.[1]).length === 1)
	);

	// A palette dropped in with native drag and drop.
	const palette = [
		{ kind: 'Chart', w: 4, h: 3 },
		{ kind: 'Metric', w: 2, h: 2 },
		{ kind: 'Table', w: 6, h: 3 }
	];
	let dropped = $state<Widget[]>([
		{ id: 'd-start', label: 'Drop widgets here', x: 0, y: 0, w: 4, h: 2 }
	]);
	let dropCount = 0;

	// Two grids trading items.
	let left = $state<Widget[]>([
		{ id: 't-a', label: 'Alpha', x: 0, y: 0, w: 2, h: 2 },
		{ id: 't-b', label: 'Bravo', x: 2, y: 0, w: 2, h: 1 },
		{ id: 't-c', label: 'Charlie', x: 2, y: 1, w: 2, h: 1 }
	]);
	let right = $state<Widget[]>([{ id: 't-d', label: 'Delta', x: 0, y: 0, w: 2, h: 2 }]);

	// Constraints: a static header, bounds, an aspect ratio and snapping.
	let constrained = $state<Widget[]>([
		{ id: 'c-header', label: 'Pinned header (static)', x: 0, y: 0, w: 12, h: 1, static: true },
		{
			id: 'c-square',
			label: 'Square (1:1)',
			x: 0,
			y: 1,
			w: 3,
			h: 5,
			constraints: [dndGridAspectRatio(1)]
		},
		{
			id: 'c-bounded',
			label: '2–6 columns, 1–3 rows',
			x: 3,
			y: 1,
			w: 4,
			h: 2,
			minW: 2,
			maxW: 6,
			maxH: 3
		},
		{ id: 'c-locked', label: 'Fixed size', x: 7, y: 1, w: 5, h: 2, resizable: false },
		{
			id: 'c-free',
			label: 'All handles',
			x: 3,
			y: 3,
			w: 4,
			h: 2,
			resizeHandles: [
				'top',
				'bottom',
				'start',
				'end',
				'top-start',
				'top-end',
				'bottom-start',
				'bottom-end'
			]
		}
	]);
	let snapped = $state<Widget[]>([
		{ id: 's-a', label: 'Snaps to even columns', x: 0, y: 0, w: 4, h: 2 },
		{ id: 's-b', label: 'Snaps too', x: 4, y: 0, w: 4, h: 2 }
	]);
</script>

<DocPage
	title="Drag and drop grid"
	subtitle="A draggable, resizable grid layout for dashboards: items on columns and rows that move and resize with the pointer, the keyboard or an agent, while the rest of the layout makes room."
	component="DndGrid"
	features={[
		'Drag, resize from any edge or corner, live placeholder and room-making',
		'Vertical, horizontal or no packing; push, block or overlap collisions',
		'Static items, per-item min and max sizes, snapping, regions and aspect ratios',
		'Responsive column counts with a layout kept per count',
		{
			label: 'Keyboard moves and resizes, announced in every locale',
			test: 'a11y:dnd-grid.keyboard'
		},
		'Drops from outside (native drag and drop) and trades between grids',
		'Server-rendered in place, right to left, auto-scroll while dragging',
		'Item, placeholder, resize handle and empty snippets; bind:api to add, remove, update and optimize'
	]}
>
	<ComponentCard
		{controls}
		title="Dashboard"
		description="Drag an item to move it; the others make room and the layout packs. Drag the corner to resize. With the keyboard, Tab to the grid, move between items with the arrow keys, press Space to pick one up, the arrow keys to move it, Shift and the arrow keys to resize it, and Space to drop."
		code={`<DndGrid
	bind:value={layout}
	bind:api
	density="${controls.value.density}"
	variant="${controls.value.variant}"
	color="${controls.value.color}"
	compact="${controls.value.compact}"
	collision="${controls.value.collision}"
	guides="${controls.value.guides}"
	guideVariant="${controls.value.guideVariant}"
	readOnly={${controls.value.readOnly}}
	onValueChange={(value) => save(value)}
	onItemChange={({ reason, item }) => log(reason, item)}
/>
<Button onclick={() => api.optimize({ strategy: '${strategy}' })}>Optimize</Button>`}
	>
		<div class="flex w-full flex-col gap-3">
			<DndGrid
				bind:value={layout}
				bind:api={dashboardApi}
				density={controls.value.density as Density}
				variant={controls.value.variant as 'surface' | 'plain'}
				color={controls.value.color as Colors}
				compact={controls.value.compact as DndGridCompact}
				collision={controls.value.collision as DndGridCollision}
				guides={controls.value.guides as 'interacting' | 'always' | 'none'}
				guideVariant={controls.value.guideVariant as DndGridGuideVariant}
				readOnly={controls.value.readOnly}
				rowHeight={48}
				onItemChange={(details) => (lastChange = describe(details))}
			>
				{#snippet item({ item })}
					<div class="p-md flex size-full flex-col justify-between">
						<span class="text-neutral text-sm font-medium">{item.label}</span>
						<span class="text-neutral/60 text-xs tabular-nums">{item.w} × {item.h}</span>
					</div>
				{/snippet}
			</DndGrid>
			<div class="flex flex-wrap items-center justify-between gap-3">
				<p class="text-neutral/70 text-xs">
					{lastChange ?? 'Move or resize an item to see onItemChange.'}
				</p>
				<div class="flex flex-wrap items-center gap-2">
					<SegmentedControl
						size="small"
						label="Optimize strategy"
						items={strategyItems}
						bind:value={strategy}
					/>
					<Button
						size="small"
						variant="outline"
						prefix={sparkleIcon}
						disabled={controls.value.readOnly}
						onclick={optimizeDashboard}
					>
						Optimize
					</Button>
				</div>
			</div>
		</div>
	</ComponentCard>

	{#snippet examples()}
		<ComponentCard
			title="Widgets with a grip"
			description="handle drags items only from their grip, so the controls inside stay usable; variant=&quot;plain&quot; lets each item bring its own Card. The payload's remove takes an item out, and bind:api adds one in the first free place or optimizes placement and sizes to close gaps."
			code={`<Button prefix={plusIcon} onclick={() => api.add({ id, label: 'Widget', w: 4, h: 2 })}>Add widget</Button>
<Button prefix={sparkleIcon} onclick={() => api.optimize()}>Optimize</Button>

<DndGrid bind:value={widgets} bind:api handle variant="plain" resizeHandles={['bottom-end', 'end', 'bottom']}>
	{#snippet item({ item, handle, remove })}
		<Card class="h-full">
			<div class="flex items-center gap-sm">
				{@render handle()}
				<span class="flex-1 font-medium">{item.label}</span>
				<Button size="small" variant="ghost" prefix={xIcon} label="Remove {item.label}" onclick={remove} />
			</div>
		</Card>
	{/snippet}
	{#snippet empty()}No widgets: add one.{/snippet}
</DndGrid>`}
		>
			<div class="flex w-full flex-col gap-3">
				<div class="flex flex-wrap gap-2">
					<Button size="small" variant="outline" prefix={plusIcon} onclick={addWidget}>
						Add widget
					</Button>
					<Button
						size="small"
						variant="outline"
						prefix={sparkleIcon}
						onclick={() => widgetsApi?.optimize()}
					>
						Optimize
					</Button>
				</div>
				<DndGrid
					bind:value={widgets}
					bind:api={widgetsApi}
					handle
					variant="plain"
					rowHeight={44}
					resizeHandles={['bottom-end', 'end', 'bottom']}
				>
					{#snippet item({ item, handle, remove })}
						<Card class="h-full" density="compact">
							<div class="gap-sm flex items-center">
								{@render handle()}
								<span class="text-neutral flex-1 truncate text-sm font-medium">{item.label}</span>
								<Chip size="small" color={item.tone}>{item.w} × {item.h}</Chip>
								<Button
									size="small"
									variant="ghost"
									prefix={xIcon}
									label="Remove {item.label}"
									onclick={remove}
								/>
							</div>
						</Card>
					{/snippet}
					{#snippet empty()}No widgets: add one.{/snippet}
				</DndGrid>
			</div>
		</ComponentCard>

		<ComponentCard
			title="Responsive columns"
			description="Responsive breakpoints compile to scoped CSS @container rules (zero SSR flash, zero animation on resize). The widest count is the base; narrower counts cascade-derive via row-flow (5 + 7 becomes 2 + 4 at 6 columns). Editing at a narrow count writes at[cols] — it cascades to narrower counts, never modifies wider ones, and api.reset(cols) returns to derived mode."
			code={`<DndGrid
	bind:value={layout}
	bind:api
	columns={{ 0: 1, 360: 2, 520: 6, 720: 12 }}
	rowHeight={{ 0: 52, 520: 44 }}
	handle="touch"
	onColumnsChange={(count) => …}
/>
<Button onclick={() => api.reset(currentColumns)}>Reset breakpoint</Button>`}
		>
			<div class="flex w-full flex-col gap-3">
				<div class="flex flex-wrap items-center justify-between gap-3">
					<label class="text-neutral/70 flex items-center gap-3 text-xs">
						Frame width
						<input type="range" min="25" max="100" bind:value={frameWidth} />
						<span class="tabular-nums">
							{frameWidth}% · {currentColumns}
							{currentColumns === 1 ? 'column (list)' : 'columns'}
						</span>
					</label>
					{#if currentColumns < 12}
						<div class="flex items-center gap-2">
							<Chip size="small" color={responsiveOwned ? 'primary' : 'neutral'}>
								{responsiveOwned ? 'Custom' : 'Derived'}
							</Chip>
							{#if responsiveOwned}
								<Button
									size="small"
									variant="outline"
									onclick={() => responsiveApi?.reset(currentColumns)}
								>
									Reset {currentColumns}-col
								</Button>
							{/if}
						</div>
					{/if}
				</div>
				<div style="width: {frameWidth}%">
					<DndGrid
						bind:value={responsive}
						bind:api={responsiveApi}
						columns={{ 0: 1, 360: 2, 520: 6, 720: 12 }}
						rowHeight={{ 0: 52, 520: 44 }}
						handle="touch"
						onColumnsChange={(count) => (currentColumns = count)}
					>
						{#snippet item({ item, columns: c })}
							<div
								class="p-sm flex size-full flex-col justify-between @[220px]:flex-row @[220px]:items-center"
							>
								<span class="text-neutral truncate text-sm font-medium">{item.label}</span>
								<span class="text-neutral/60 shrink-0 text-xs tabular-nums">
									{item.w} × {item.h} · {c}c
								</span>
							</div>
						{/snippet}
					</DndGrid>
				</div>
			</div>
		</ComponentCard>

		<ComponentCard
			title="Drop from a palette"
			description="acceptDrop takes native drags (here, the palette's) at the size it returns, shows where they would land and makes room; onDrop returns the new item."
			code={`<div draggable="true" ondragstart={(e) => e.dataTransfer?.setData('text/widget', 'Chart')}>Chart</div>

<DndGrid
	bind:value={layout}
	acceptDrop={(e) => e.dataTransfer?.types.includes('text/widget') ? { w: 4, h: 3 } : false}
	onDrop={({ event }) => ({ id: crypto.randomUUID(), label: event.dataTransfer?.getData('text/widget') })}
/>`}
		>
			<div class="flex w-full flex-col gap-3">
				<div class="flex flex-wrap gap-2">
					{#each palette as entry (entry.kind)}
						<div
							class="bg-surface-raised ring-neutral-muted text-neutral cursor-grab rounded-md px-3 py-1.5 text-sm ring-1"
							draggable="true"
							role="button"
							tabindex="-1"
							ondragstart={(event) => {
								event.dataTransfer?.setData('text/widget', JSON.stringify(entry));
								if (event.dataTransfer) event.dataTransfer.effectAllowed = 'copy';
							}}
						>
							{entry.kind} · {entry.w} × {entry.h}
						</div>
					{/each}
				</div>
				<DndGrid
					bind:value={dropped}
					rowHeight={40}
					acceptDrop={(event) => {
						if (!event.dataTransfer?.types.includes('text/widget')) return false;
						// The data is readable only on drop; the size is the palette's largest guess here.
						return { w: 4, h: 2 };
					}}
					onDrop={({ event }) => {
						const entry = JSON.parse(event.dataTransfer?.getData('text/widget') || '{}');
						dropCount += 1;
						return { id: `d-${dropCount}`, label: `${entry.kind ?? 'Widget'} ${dropCount}` };
					}}
				/>
			</div>
		</ComponentCard>

		<ComponentCard
			title="Grids that trade items"
			description="Grids with the same group trade items: drag one from a grid into the other. accepts keeps the narrow grid to items that fit it."
			code={`<DndGrid bind:value={left} group="board" columns={6} />
<DndGrid bind:value={right} group="board" columns={4} accepts={({ item }) => item.w <= 4} />`}
		>
			<div class="grid w-full grid-cols-[3fr_2fr] gap-6">
				<DndGrid bind:value={left} group="board" columns={6} rowHeight={40} guides="always" />
				<DndGrid
					bind:value={right}
					group="board"
					columns={4}
					rowHeight={40}
					guides="always"
					accepts={({ item }) => item.w <= 4}
				/>
			</div>
		</ComponentCard>

		<ComponentCard
			title="Constraints"
			description="A static item stays put and the others flow around it; minW, maxW, minH and maxH bound sizes; resizable: false and per-item resizeHandles; dndGridAspectRatio keeps an item square. The second grid places items on even columns with dndGridSnap(2)."
			code={`<DndGrid bind:value={layout} compact="none" />
// items: { static: true }, { minW: 2, maxW: 6, maxH: 3 }, { resizable: false },
//        { resizeHandles: [...dndGridHandles] }, { constraints: [dndGridAspectRatio(1)] }

<DndGrid bind:value={snapped} constraints={[dndGridSnap(2)]} />`}
		>
			<div class="flex w-full flex-col gap-6">
				<DndGrid bind:value={constrained} compact="none" rowHeight={40} />
				<DndGrid
					bind:value={snapped}
					constraints={[dndGridSnap(2)]}
					rowHeight={40}
					guides="always"
				/>
			</div>
		</ComponentCard>
	{/snippet}
</DocPage>
