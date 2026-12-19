<script lang="ts">
	import ComponentCard from '../../ComponentCard.svelte';
	import { createComponentControls } from '../../componentControls.svelte.js';
	import DocPage from '../../DocPage.svelte';
	import {
		Kanban,
		type KanbanCardMove,
		type KanbanColumnData,
		type KanbanLane
	} from 'entasis/kanban';
	import { Chip } from 'entasis/chip';
	import { Avatar } from 'entasis/avatar';
	import { SegmentedControl } from 'entasis/segmented-control';
	import { Switch } from 'entasis/switch';
	import type { Density } from 'entasis/types';

	type Card = {
		id: string;
		title: string;
		description?: string;
		priority?: 'high' | 'low';
		laneId?: string;
	};

	const makeBoard = (): KanbanColumnData<Card>[] => [
		{
			id: 'backlog',
			title: 'Backlog',
			color: 'info',
			cards: [
				{
					id: 'k1',
					title: 'Audit color contrast',
					description:
						'Check the text, icons and focus rings in light and dark themes against the WCAG AA contrast requirements.'
				},
				{ id: 'k2', title: 'Write onboarding guide' },
				{ id: 'k3', title: 'Refactor form validation', description: 'Move to schema-first' }
			]
		},
		{
			id: 'progress',
			title: 'In progress',
			color: 'warning',
			cards: [{ id: 'k4', title: 'Rebuild sortable list', description: 'On the new dnd utility' }]
		},
		{
			id: 'review',
			title: 'Review',
			color: 'primary',
			limit: 2,
			cards: [{ id: 'k5', title: 'Density initiative' }]
		},
		{
			id: 'done',
			title: 'Done',
			color: 'success',
			cards: [{ id: 'k6', title: 'Vega card theme' }]
		}
	];
	const controls = createComponentControls([
		{
			name: 'feedback',
			type: 'segmented',
			label: 'Feedback',
			value: 'preview',
			options: [
				{ value: 'preview', label: 'Live preview' },
				{ value: 'indicator', label: 'Indicator line' }
			]
		},
		{
			name: 'density',
			type: 'segmented',
			label: 'Density',
			value: 'normal',
			options: ['compact', 'normal', 'comfortable']
		},
		{ name: 'bleed', type: 'switch', label: 'Edge to edge', value: true },
		{ name: 'scrollButtons', type: 'switch', label: 'Scroll buttons', value: true },
		{ name: 'scrollFade', type: 'switch', label: 'Edge fade', value: false },
		{
			name: 'columnMinWidth',
			type: 'slider',
			label: 'Minimum width',
			value: 272,
			min: 160,
			max: 400,
			step: 8,
			showValue: true
		},
		{
			name: 'descriptionLines',
			type: 'slider',
			label: 'Description lines',
			value: 2,
			min: 0,
			max: 5,
			step: 1,
			showValue: true
		},
		{ name: 'cardHandle', type: 'switch', label: 'Card handle', value: false },
		{ name: 'disabled', type: 'switch', label: 'Disabled', value: false }
	]);

	let columns = $state(makeBoard());

	// Forward-only board
	let flowColumns = $state<KanbanColumnData<Card>[]>([
		{ id: 'draft', title: 'Draft', cards: [{ id: 'f1', title: 'Q3 announcement post' }] },
		{ id: 'published', title: 'Published', cards: [{ id: 'f2', title: 'Changelog #42' }] }
	]);
	const flowOrder = ['draft', 'published'];

	// Custom card board
	let priorityColumns = $state<KanbanColumnData<Card>[]>([
		{
			id: 'inbox',
			title: 'Inbox',
			cards: [
				{ id: 'p1', title: 'Fix login redirect', priority: 'high' },
				{ id: 'p2', title: 'Polish empty states', priority: 'low' }
			]
		},
		{
			id: 'sprint',
			title: 'Sprint',
			cards: [{ id: 'p3', title: 'Ship dark mode', priority: 'high' }]
		}
	]);

	let lastMove = $state<KanbanCardMove<Card> | null>(null);
	// Density + card handle playground
	const densitySegments = [
		{ value: 'compact', label: 'Compact' },
		{ value: 'normal', label: 'Normal' },
		{ value: 'comfortable', label: 'Comfortable' }
	];
	let boardDensity = $state<Density>('normal');
	let withCardHandle = $state<boolean | null>(false);
	let denseColumns = $state<KanbanColumnData<Card>[]>([
		{
			id: 'todo-d',
			title: 'Todo',
			color: 'info',
			cards: [
				{ id: 'd1', title: 'Refine the roadmap', description: 'Q3 targets' },
				{ id: 'd2', title: 'Fix flaky test' }
			]
		},
		{
			id: 'doing-d',
			title: 'Doing',
			color: 'warning',
			cards: [{ id: 'd3', title: 'Ship the density pass' }]
		}
	]);

	// Column composition: the column snippet arranges the ready-made parts.
	let composedColumns = $state<KanbanColumnData<Card>[]>([
		{
			id: 'ideas',
			title: 'Ideas',
			color: 'info',
			cards: [
				{ id: 'c1', title: 'Command palette' },
				{ id: 'c2', title: 'Offline mode' }
			]
		},
		{
			id: 'next',
			title: 'Next up',
			color: 'warning',
			cards: [{ id: 'c3', title: 'Bulk export' }]
		}
	]);
	let addedCount = $state(0);
	const addCard = (columnId: string) => {
		addedCount += 1;
		composedColumns = composedColumns.map((column) =>
			column.id === columnId
				? {
						...column,
						cards: [...column.cards, { id: `new-${addedCount}`, title: `New idea #${addedCount}` }]
					}
				: column
		);
	};

	// Swimlanes: columns by state, one lane per person. Each card names its lane with laneId.
	const people: KanbanLane[] = [
		{ id: 'maya', title: 'Maya Chen' },
		{ id: 'theo', title: 'Théo Martin' },
		{ id: 'unassigned', title: 'Unassigned', defaultOpen: false }
	];
	let laneColumns = $state<KanbanColumnData<Card>[]>([
		{
			id: 'todo-l',
			title: 'Todo',
			color: 'info',
			cards: [
				{ id: 'l1', title: 'Billing page copy', laneId: 'maya' },
				{ id: 'l2', title: 'Invite flow', laneId: 'theo' },
				{ id: 'l3', title: 'Audit log export', laneId: 'unassigned' }
			]
		},
		{
			id: 'doing-l',
			title: 'In progress',
			color: 'warning',
			limit: 3,
			cards: [
				{ id: 'l4', title: 'Seat-based pricing', laneId: 'maya' },
				{ id: 'l5', title: 'SSO settings', laneId: 'theo' }
			]
		},
		{
			id: 'done-l',
			title: 'Done',
			color: 'success',
			cards: [{ id: 'l6', title: 'Usage dashboard', laneId: 'theo' }]
		}
	]);
	let lastLaneMove = $state<KanbanCardMove<Card> | null>(null);

	// Multi-select: select cards, then drag or keyboard-move one to move them all.
	let bulkColumns = $state<KanbanColumnData<Card>[]>([
		{
			id: 'triage',
			title: 'Triage',
			cards: [
				{ id: 's1', title: 'Crash on upload' },
				{ id: 's2', title: 'Slow search' },
				{ id: 's3', title: 'Typo in footer' },
				{ id: 's4', title: 'Missing avatar' }
			]
		},
		{ id: 'sprint-s', title: 'This sprint', cards: [{ id: 's5', title: 'Dark mode toggle' }] },
		{ id: 'later', title: 'Later', cards: [] }
	]);
	let bulkSelection = $state<string[]>([]);

	// Scrollable columns: many members per team, fixed column height.
	const team = (prefix: string, members: Array<[string, string]>): Card[] =>
		members.map(([name, role], index) => ({
			id: `${prefix}${index}`,
			title: name,
			description: role
		}));

	let teamColumns = $state<KanbanColumnData<Card>[]>([
		{
			id: 'platform',
			title: 'Platform',
			color: 'info',
			cards: team('pl', [
				['Alvin', 'Principal Engineer'],
				['Lara', 'Design Manager'],
				['Angie', 'Engineering Manager'],
				['Arjun', 'Designer'],
				['Blair', 'Senior Designer'],
				['Claudia', 'Lead Designer'],
				['Dmitri', 'Engineer'],
				['Effie', 'Senior Engineer'],
				['Fabio', 'Content Designer'],
				['Greta', 'Program Manager'],
				['Hugo', 'Engineer'],
				['Ines', 'Designer']
			])
		},
		{
			id: 'apps',
			title: 'Apps',
			color: 'warning',
			cards: team('ap', [
				['Hasan', 'Engineering Manager'],
				['Helena', 'Designer'],
				['Ivan', 'Senior Designer'],
				['Katina', 'Lead Designer'],
				['Aliza', 'Senior Engineer'],
				['Leo', 'Content Designer'],
				['Mara', 'Principal Engineer'],
				['Nils', 'Engineer'],
				['Opal', 'Program Manager'],
				['Pavel', 'Senior Engineer'],
				['Quinn', 'Designer']
			])
		},
		{
			id: 'mobile',
			title: 'Mobile',
			color: 'success',
			cards: team('mo', [
				['Maribel', 'Program Manager'],
				['Milo', 'Engineer'],
				['Myra', 'Senior Engineer'],
				['Narul', 'Principal Engineer'],
				['Norah', 'Engineering Manager'],
				['Oliver', 'Designer'],
				['Petra', 'Lead Designer'],
				['Ravi', 'Senior Designer'],
				['Sana', 'Engineer'],
				['Tomas', 'Content Designer'],
				['Uma', 'Senior Engineer'],
				['Viggo', 'Designer']
			])
		}
	]);
</script>

<DocPage
	title="Kanban"
	subtitle="A column board with drag-and-drop cards and sortable columns, built on the useDndList attachment utility."
	component="Kanban"
	features={[
		'Live placeholder preview or insertion-line feedback',
		'Cards reorder and move across columns',
		'Columns reorder by dragging their header',
		'Fixed-height columns scroll and auto-scroll during drags',
		'Per-column color, limit, and accept policy',
		'Card, header, and empty snippets',
		'Swimlanes with one shared header row and collapsible lanes',
		{ label: 'Keyboard moves, announced in every locale', test: 'a11y:kanban.keyboard-move' },
		'Multi-select: drag one selected card to move them all'
	]}
>
	<ComponentCard
		{controls}
		title="Scrolling and drag feedback"
		description="Drag cards between columns or scroll one column at a time. Set the line limit to zero to show full descriptions."
		code={`<div class="px-xl">
<Kanban
	bind:columns
	bleed={${controls.value.bleed}}
	scrollButtons={${controls.value.scrollButtons}}
	scrollFade={${controls.value.scrollFade}}
	columnMinWidth="${controls.value.columnMinWidth}px"
	descriptionLines={${controls.value.descriptionLines}}
	indicator={${controls.value.feedback === 'indicator'}}
	density="${controls.value.density}"
	cardHandle={${controls.value.cardHandle}}
	disabled={${controls.value.disabled}}
/>
</div>`}
	>
		<div class="px-xl flex w-full min-w-0 flex-col gap-5">
			<Kanban
				bind:columns
				bleed={controls.value.bleed}
				scrollButtons={controls.value.scrollButtons}
				scrollFade={controls.value.scrollFade}
				columnMinWidth={`${controls.value.columnMinWidth}px`}
				descriptionLines={controls.value.descriptionLines}
				indicator={controls.value.feedback === 'indicator'}
				density={controls.value.density}
				cardHandle={controls.value.cardHandle}
				disabled={controls.value.disabled}
				onCardMove={(move) => (lastMove = move)}
			/>
			<p class="text-neutral/70 mt-3 text-xs">
				{#if lastMove}
					Last move: "{lastMove.card.title}" — {lastMove.from.columnId} #{lastMove.from.index} → {lastMove
						.to.columnId} #{lastMove.to.index}
				{:else}
					Drag a card to see onCardMove.
				{/if}
			</p>
		</div>
	</ComponentCard>

	{#snippet examples()}
		<ComponentCard
			title="Swimlanes"
			description="lanes adds rows under one shared header row; each card names its lane with laneId, and a move into another lane rewrites it. A column limit counts the whole column (a WIP limit), and the board stays one scroll container. With keyboard, a focused card is picked up with Space, moved with the arrow keys (up and down cross lanes) and dropped with Space."
			code={`<Kanban bind:columns {lanes} keyboard onCardMove={({ card, to }) => save(card.id, to)}>
	{#snippet laneHeader({ lane, count, api })}
		<button {...api.triggerAttributes} onclick={api.toggle}>
			<Avatar size="small" name={lane.title} /> {lane.title} · {count}
		</button>
	{/snippet}
</Kanban>`}
		>
			<div class="flex w-full flex-col gap-3">
				<Kanban
					bind:columns={laneColumns}
					lanes={people}
					keyboard
					sortableColumns={false}
					onCardMove={(move) => (lastLaneMove = move)}
				>
					{#snippet laneHeader({ lane, count, api })}
						<button
							type="button"
							class="state-layer text-neutral sticky start-0 inline-flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-sm font-medium"
							{...api.triggerAttributes}
							onclick={api.toggle}
						>
							<Avatar size="small" name={lane.title} />
							<span>{lane.title}</span>
							<span class="text-neutral/70 text-xs tabular-nums">{count}</span>
						</button>
					{/snippet}
				</Kanban>
				<p class="text-neutral/70 text-xs">
					{#if lastLaneMove}
						Last move: "{lastLaneMove.card.title}" — {lastLaneMove.from.columnId} / {lastLaneMove
							.from.laneId} → {lastLaneMove.to.columnId} / {lastLaneMove.to.laneId}
					{:else}
						Drag a card into another lane, or focus one and press Space.
					{/if}
				</p>
			</div>
		</ComponentCard>

		<ComponentCard
			title="Multi-select"
			description="selectionMode=&quot;multiple&quot; with bind:selection: ⌘/Ctrl-click toggles a card, Shift-click adds a range within its column, and Ctrl/⌘+Space, Shift+Arrow and Ctrl/⌘+A do the same from the keyboard. Dragging (or keyboard-moving) a selected card moves every selected card; onCardMove lists them in cards."
			code={`<Kanban bind:columns bind:selection selectionMode="multiple" keyboard>
	{#snippet card({ card, selected })}
		<div class={selected ? 'ring-2 ring-selected …' : '…'}>{card.title}</div>
	{/snippet}
</Kanban>`}
		>
			<div class="flex w-full flex-col gap-3">
				<div class="flex items-center gap-3 text-sm">
					<span class="text-neutral/70">{bulkSelection.length} selected</span>
					<button
						type="button"
						class="state-layer text-neutral cursor-pointer rounded-md px-2 py-1 text-sm"
						disabled={bulkSelection.length === 0}
						onclick={() => (bulkSelection = [])}
					>
						Clear selection
					</button>
				</div>
				<Kanban
					bind:columns={bulkColumns}
					bind:selection={bulkSelection}
					selectionMode="multiple"
					keyboard
					sortableColumns={false}
				>
					{#snippet card({ card, selected })}
						<div
							class={[
								'bg-surface-floating flex items-center gap-2 rounded-lg px-3 py-2 text-sm ring-1',
								selected ? 'ring-selected ring-2' : 'ring-neutral/10'
							]}
						>
							<span class="text-neutral truncate font-medium">{card.title}</span>
							{#if selected}
								<Chip size="small" color="primary">Selected</Chip>
							{/if}
						</div>
					{/snippet}
				</Kanban>
			</div>
		</ComponentCard>

		<ComponentCard
			title="Scrollable columns"
			description="columnHeight fixes the column height; long card lists scroll inside it and auto-scroll while you drag near their top or bottom edge, so a card can be dropped anywhere in the column."
			code="<Kanban bind:columns columnHeight=&quot;26rem&quot; />"
		>
			<div class="w-full">
				<Kanban bind:columns={teamColumns} columnHeight="26rem" sortableColumns={false}>
					{#snippet card({ card })}
						<div
							class="bg-surface-floating ring-neutral/10 flex cursor-grab items-center gap-3 rounded-lg px-3 py-2 shadow-xs ring-1 select-none"
						>
							<Avatar size="small" name={card.title} />
							<div class="min-w-0">
								<div class="text-neutral truncate text-sm font-medium">{card.title}</div>
								<div class="text-neutral/70 truncate text-xs">{card.description}</div>
							</div>
						</div>
					{/snippet}
				</Kanban>
			</div>
		</ComponentCard>

		<ComponentCard
			title="Move policy"
			description="accepts decides which cross-column moves are allowed — here cards only move forward (Draft → Published), never back."
			code={`<Kanban
	bind:columns
	accepts={({ from, to }) => order.indexOf(to.id) > order.indexOf(from.id)}
/>`}
		>
			<div class="w-full">
				<Kanban
					bind:columns={flowColumns}
					sortableColumns={false}
					accepts={({ from, to }) => flowOrder.indexOf(to.id) > flowOrder.indexOf(from.id)}
				/>
			</div>
		</ComponentCard>

		<ComponentCard
			title="Density and card handle"
			description="density scales header, list and card spacing; cardHandle restricts card dragging to a grip — handy when cards contain interactive content."
			code="<Kanban bind:columns density=&quot;compact&quot; cardHandle />"
		>
			<div class="flex w-full flex-col items-center gap-5">
				<div class="flex items-center gap-6">
					<SegmentedControl
						items={densitySegments}
						bind:value={boardDensity}
						size="small"
						label="Board density"
					/>
					<Switch bind:value={withCardHandle} label="Card handle" size="small" />
				</div>
				<Kanban
					bind:columns={denseColumns}
					density={boardDensity}
					cardHandle={withCardHandle ?? false}
					sortableColumns={false}
				/>
			</div>
		</ComponentCard>

		<ComponentCard
			title="Column composition"
			description="The column snippet receives the ready-made header, items (the dnd-wired card list) and footer snippets — arrange them freely and add your own chrome without recoding the drag machinery."
			code={`<Kanban bind:columns>
	{#snippet column({ column, header, items })}
		{@render header()}
		{@render items()}
		<div class="p-2 pt-1">
			<button onclick={() => addCard(column.id)}>+ Add card</button>
		</div>
	{/snippet}
</Kanban>`}
		>
			<div class="w-full">
				<Kanban bind:columns={composedColumns} sortableColumns={false}>
					{#snippet column({ column, header, items })}
						{@render header()}
						{@render items()}
						<div class="p-2 pt-1">
							<button
								type="button"
								class="state-layer text-neutral/70 hover:text-neutral w-full cursor-pointer rounded-lg px-3 py-1.5 text-left text-sm transition-colors"
								onclick={() => addCard(column.id)}
							>
								+ Add card
							</button>
						</div>
					{/snippet}
				</Kanban>
			</div>
		</ComponentCard>

		<ComponentCard
			title="Custom card"
			description="The card snippet replaces the default renderer — bring your own fields."
			code={`<Kanban bind:columns>
	{#snippet card({ card })}
		...
	{/snippet}
</Kanban>`}
		>
			<div class="w-full">
				<Kanban bind:columns={priorityColumns} sortableColumns={false}>
					{#snippet card({ card })}
						<div
							class="bg-surface-floating ring-neutral/10 flex items-center justify-between gap-2 rounded-lg px-3 py-2 ring-1"
						>
							<span class="text-neutral truncate text-sm font-medium">{card.title}</span>
							<Chip size="small" color={card.priority === 'high' ? 'danger' : 'info'}>
								{card.priority}
							</Chip>
						</div>
					{/snippet}
				</Kanban>
			</div>
		</ComponentCard>
	{/snippet}
</DocPage>
