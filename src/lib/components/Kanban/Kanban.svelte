<script lang="ts" generics="C extends KanbanCard, L extends KanbanLane">
	import { useDefaultDensity } from '$lib/components/Theme/theme.state.svelte.js';
	import type { KanbanToolSource } from './kanban.webmcp.js';
	import { useWebMCPExposure } from '$lib/utils/webmcp/webmcp.exposure.svelte.js';
	import { useKanbanViewport } from './kanban.viewport.svelte.js';
	import { caretLeftIcon } from '../Icons/caretLeft.js';
	import { caretRightIcon } from '../Icons/caretRight.js';
	import { prefersReducedMotion } from '$lib/utils/motion.svelte.js';
	import { openStateAttributes } from '$lib/utils/stateAttributes.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';
	import { flip } from 'svelte/animate';
	import { cubicOut } from 'svelte/easing';
	import Slot from '../Slot/Slot.svelte';
	import { caretDownIcon } from '../Icons/caretDown.js';
	import { useKanbanTheme } from './kanban.theme.js';
	import KanbanCell from './KanbanCell.svelte';
	import { KANBAN_I18N, createKanbanBoard, type KanbanBoard } from './kanban.board.svelte.js';
	import type { KanbanCard, KanbanColumnData, KanbanLane, KanbanProps } from './kanban.props.js';

	let {
		columns = $bindable([]),
		dir,
		accepts,
		onCardMove,
		onColumnMove,
		onCardDragStart,
		onCardDragEnd,
		sortableColumns = true,
		disabled = false,
		canDrag,
		cardHandle = false,
		density: densityProp,
		columnHeight = '100%',
		columnMinWidth,
		descriptionLines = 2,
		bleed = false,
		scrollButtons = false,
		scrollFade = false,
		indicator = false,
		animated = true,
		lanes,
		onLaneOpenChange,
		laneHeader,
		keyboard = false,
		selectionMode = 'none',
		selection = $bindable(),
		defaultSelection,
		onSelectionChange,
		ref = $bindable(null),
		tool,
		card,
		columnHeader,
		columnFooter,
		column,
		empty,
		class: className,
		theme,
		...attachments
	}: KanbanProps<C, L> = $props();

	const density = $derived(useDefaultDensity(densityProp));

	const uid = $props.id();
	const classes = $derived(useKanbanTheme(theme));
	const t = $derived(useScopedI18n(KANBAN_I18N));
	const flipParams = $derived({
		duration: animated && !prefersReducedMotion() ? 180 : 0,
		easing: cubicOut
	});

	const cfg = {
		get root() {
			return ref;
		},
		get lanes() {
			return lanes;
		},
		get sortable() {
			return sortableColumns;
		},
		get disabled() {
			return disabled;
		},
		get keyboard() {
			return keyboard;
		},
		get selectionMode() {
			return selectionMode;
		},
		get defaultSelection() {
			return defaultSelection;
		},
		get messages() {
			return t;
		},
		get classes() {
			return classes;
		},
		get indicator() {
			return indicator;
		},
		get descriptionLines() {
			return descriptionLines;
		},
		get density() {
			return density;
		},
		get cardHandle() {
			return cardHandle;
		},
		get flip() {
			return flipParams;
		},
		get accepts() {
			return accepts;
		},
		get canDrag() {
			return canDrag;
		},
		get onCardMove() {
			return onCardMove;
		},
		get onColumnMove() {
			return onColumnMove;
		},
		get onCardDragStart() {
			return onCardDragStart;
		},
		get onCardDragEnd() {
			return onCardDragEnd;
		},
		get onSelectionChange() {
			return onSelectionChange;
		},
		get onLaneOpenChange() {
			return onLaneOpenChange;
		},
		get card() {
			return card;
		},
		get empty() {
			return empty;
		}
	};

	const board = createKanbanBoard<C, L>({
		uid,
		cols: () => columns,
		setCols: (v) => (columns = v),
		sel: () => selection,
		setSel: (v) => (selection = v),
		cfg: () => cfg
	});

	const cols = $derived(board.rendered());
	const viewport = useKanbanViewport();
	const ov = $derived(viewport.previous || viewport.next);
	$effect(() => {
		void cols.length;
		void board.lanesOn();
		if (ref) return viewport.observe(ref, scrollButtons, bleed);
	});
	// A responsive filter can move the fourth column into the first slot. FLIP would
	// paint it at the old, possibly offscreen, position and expand the scroll range.
	// Keep displacement for reorders, never for a change in the number of columns.
	let lastCount: number | undefined;
	let sameCount = $state(true);
	$effect.pre(() => {
		const count = cols.length;
		sameCount = lastCount === undefined || lastCount === count;
		lastCount = count;
	});
	const columnFlip = $derived(sameCount ? flipParams : { duration: 0 });
	const { colDnd } = board;
	const colAttrs = (c: KanbanColumnData<C>) => ({
		'data-color': c.color ?? 'primary',
		'data-kanban-column': c.id
	});

	useWebMCPExposure<KanbanToolSource>(() => import('./kanban.webmcp.js'), {
		get tool() {
			return tool;
		},
		get root() {
			return ref;
		},
		board: board as unknown as KanbanBoard
	});
</script>

{#snippet colHeader(col: KanbanColumnData<C>, index: number)}
	<div
		class={classes.columnHeader({ sortable: sortableColumns, density })}
		data-dnd-handle={sortableColumns ? '' : undefined}
	>
		{#if columnHeader}
			<Slot render={columnHeader} payload={{ column: col, index }} />
		{:else}
			{#if col.color}<span class={classes.columnDot()} aria-hidden="true"></span>{/if}
			<span class={classes.columnTitle()}>{col.title}</span>
			<span class={classes.count()}>
				{col.cards.length}{col.limit !== undefined ? ` / ${col.limit}` : ''}
			</span>
		{/if}
	</div>
{/snippet}

{#snippet colFooter(col: KanbanColumnData<C>, index: number)}
	{#if columnFooter}
		<Slot
			render={columnFooter}
			payload={{ column: col, index }}
			class={classes.footer({ density })}
		/>
	{/if}
{/snippet}

{#snippet scroller()}
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div
		bind:this={ref}
		class={classes.root({ className, lanes: board.lanesOn(), scrollFade, bleed })}
		style:--kanban-column-min={columnMinWidth}
		style:--kanban-description-lines={Math.max(1, Math.floor(descriptionLines))}
		{dir}
		data-kanban={uid}
		data-density={density}
		role={ov ? 'region' : undefined}
		aria-label={ov ? t.kanbanBoard : undefined}
		tabindex={ov ? 0 : undefined}
		{@attach board.lanesOn() ? undefined : colDnd.list}
		{...attachments}
	>
		{#if board.lanesOn()}
			<div
				class={classes.lanes()}
				style:grid-template-columns={`repeat(${cols.length}, minmax(min(100%, var(--kanban-column-min, 17rem)), var(--kanban-column-max, 1fr)))`}
			>
				<div class={classes.headerRow()} {@attach colDnd.list}>
					{#each cols as col, index (col.id)}
						<div
							class={classes.columnWrapper({ dragging: col.id === board.dragCol() })}
							animate:flip={columnFlip}
							{@attach colDnd.item(col)}
						>
							<div class={classes.column()} {...colAttrs(col)}>
								{@render colHeader(col, index)}
							</div>
						</div>
					{/each}
				</div>

				{#each lanes! as lane, li (lane.id)}
					{@const open = board.isLaneOpen(lane)}
					{@const openAttrs = openStateAttributes(open)}
					{@const api = board.laneApi(lane, li)}
					{@const count = board.laneCount(lane.id)}
					<div class={classes.laneHeader()} data-kanban-lane-header={lane.id} {...openAttrs}>
						{#if laneHeader}
							<Slot render={laneHeader} payload={{ lane, index: li, count, open, api }} />
						{:else}
							<button
								type="button"
								class={classes.laneToggle()}
								{...api.triggerAttributes}
								onclick={api.toggle}
							>
								{@render caretDownIcon({ class: classes.laneChevron({ open }) })}
								<span class={classes.columnTitle()}>{lane.title}</span>
								<span class={classes.count()}>{count}</span>
							</button>
						{/if}
					</div>
					<div
						id={api.triggerAttributes['aria-controls']}
						class={classes.laneRow()}
						data-kanban-lane={lane.id}
						hidden={!open}
						{...openAttrs}
					>
						{#if open}
							{#each cols as col, index (col.id)}
								<div
									class={classes.columnWrapper({ dragging: col.id === board.dragCol() })}
									animate:flip={columnFlip}
								>
									<div class={classes.column({ class: 'h-full' })} {...colAttrs(col)}>
										<KanbanCell {board} column={col} columnIndex={index} {lane} />
									</div>
								</div>
							{/each}
						{/if}
					</div>
				{/each}

				{#if columnFooter}
					<div class={classes.laneRow()}>
						{#each cols as col, index (col.id)}
							<div class={classes.columnWrapper()} animate:flip={columnFlip}>
								{@render colFooter(col, index)}
							</div>
						{/each}
					</div>
				{/if}
			</div>
		{:else}
			{#each cols as col, index (col.id)}
				<div
					class={classes.columnWrapper({ dragging: col.id === board.dragCol() })}
					animate:flip={columnFlip}
					{@attach colDnd.item(col)}
				>
					<div class={classes.column()} style:height={columnHeight} {...colAttrs(col)}>
						{#snippet header()}{@render colHeader(col, index)}{/snippet}
						{#snippet items()}<KanbanCell {board} column={col} columnIndex={index} />{/snippet}
						{#snippet footer()}{@render colFooter(col, index)}{/snippet}
						{#if column}
							<Slot render={column} payload={{ column: col, index, header, items, footer }} />
						{:else}
							{@render header()}{@render items()}{@render footer()}
						{/if}
					</div>
				</div>
			{/each}
		{/if}{#if board.focusable()}<span class="sr-only" {...board.announcer.regionAttrs}>
				{board.announcer.message}
			</span>{#if keyboard}<span id={board.instructionsId} hidden>
					{t.dragInstructions}
				</span>{/if}{/if}
	</div>
{/snippet}

{#snippet arrow(side: 'previous' | 'next', offset: number)}
	<button
		type="button"
		data-kanban-scroll={side}
		aria-label={t[side]}
		class={classes.scrollButton({ side })}
		style:top={`${viewport.middle}px`}
		onclick={() => ref && viewport.step(ref, offset)}
	>
		{@render (side === 'previous' ? caretLeftIcon : caretRightIcon)({
			class: 'size-icon-md rtl:rotate-180'
		})}
	</button>
{/snippet}

{#if scrollButtons || bleed}
	<div
		{dir}
		class={classes.frame()}
		style:--kanban-bleed-start={`${viewport.start}px`}
		style:--kanban-bleed-end={`${viewport.end}px`}
		data-kanban-bleed={bleed ? '' : undefined}
	>
		{@render scroller()}
		{#if scrollButtons && viewport.previous}{@render arrow('previous', -1)}{/if}
		{#if scrollButtons && viewport.next}{@render arrow('next', 1)}{/if}
	</div>
{:else}
	{@render scroller()}
{/if}
