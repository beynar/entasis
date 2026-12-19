<script lang="ts" generics="T extends object, R extends object">
	import Slot from '$lib/components/Slot/Slot.svelte';
	import { useResizeObserver } from '$lib/utils/useResizeObserver.svelte.js';
	import { untrack } from 'svelte';
	import EventCalendarItem from './EventCalendarItem.svelte';
	import EventCalendarPopover from './EventCalendarPopover.svelte';
	import { getWeekNumber, getZonedDay, isOffDay, startOfZonedDay } from './eventCalendar.date.js';
	import { monthAutoSlots, monthSurface, monthWeekLayout } from './eventCalendar.month.js';
	import type { EventCalendarState } from './eventCalendar.state.svelte.js';
	import { monthDayTarget } from './eventCalendar.targets.js';
	import { getIndColors, getItemColor } from './eventCalendar.theme.js';
	import { placementSegment } from './eventCalendar.timeGrid.js';
	import type { EventCalendarDateOnly, EventCalendarSegment } from './eventCalendar.types.js';

	let { calendar: cal }: { calendar: EventCalendarState<T, R> } = $props();

	const overflowId = $props.id();
	let monthHeight = $state(0);
	let overflowOpen = $state(false);
	let overflowDay = $state<EventCalendarDateOnly | null>(null);
	let overflowAnchor = $state<HTMLButtonElement | null>(null);

	const a11y = $derived(cal.a11y);
	const inter = $derived(cal.interaction);
	const classes = $derived(cal.classes);
	const msgs = $derived(cal.messages);
	const cv = $derived({ density: cal.density, view: 'month' as const, disabled: cal.disabled });
	const resizeObs = useResizeObserver({
		isActive: () => cal.maxItemsPerCell === 'auto',
		callback: (e) => {
			const h = Math.round(e.contentRect.height);
			if (monthHeight !== h) monthHeight = h;
		}
	});
	const surface = $derived(monthSurface(cal));
	const todayDay = $derived(cal.todayInstant ? getZonedDay(cal.todayInstant, cal.timeZone) : null);
	const weekNums = $derived(cal.monthOptions?.showWeekNumbers ?? false);
	const fmt = $derived({
		shortWd: cal.fmt({ weekday: 'short' }),
		longWd: cal.fmt({ weekday: 'long' }),
		narrowWd: cal.fmt({ weekday: 'narrow' }),
		fullDay: cal.fmt({ weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
		dayNum: cal.fmt({ day: 'numeric' })
	});
	const weekLayouts = $derived.by(() => {
		const slots = monthAutoSlots(monthHeight, surface.weeks.length, cal.density);
		const ins = inter.allDayIns();
		return surface.weeks.map((w) => monthWeekLayout(w, cal, ins, slots));
	});
	const barCls =
		'inset-inline-start-0 duration-fast absolute h-[var(--event-calendar-item-min-height)] px-1 motion-reduce:transition-none';
	const gridCols = $derived(
		`${weekNums ? 'minmax(2.5rem, auto) ' : ''}repeat(${surface.columnCount}, minmax(0, 1fr))`
	);
	const gridMinW = $derived(
		`calc(${surface.columnCount} * var(--event-calendar-month-day-min-width) + ${weekNums ? '2.5rem' : '0rem'})`
	);
	const barStyle = (lane: number, s: number, e: number) =>
		`top:calc(1.75rem + ${lane} * var(--event-calendar-item-min-height));width:calc(${e - s} * (100% + 1px) - 1px)`;

	const hiddenSegs = (w: (typeof weekLayouts)[number], day: EventCalendarDateOnly, gIdx: number) =>
		w.layout.placements
			.filter(
				(p) =>
					(p.lane >= w.visibleLaneCount || inter.inOverflowDrag(p.occurrence.key)) &&
					p.startIndex + w.leadingEmptyCells <= gIdx &&
					p.endIndex + w.leadingEmptyCells > gIdx
			)
			.flatMap((p) => p.segments.filter((s) => s.day === day));

	const activeOverflow = $derived.by(() => {
		if (!overflowDay) return null;
		for (const w of weekLayouts) {
			const idx = w.days.indexOf(overflowDay);
			if (idx < 0) continue;
			const segments = hiddenSegs(w, overflowDay, idx + w.leadingEmptyCells);
			return segments.length
				? {
						day: overflowDay,
						dayLabel: fmt.fullDay.format(startOfZonedDay(overflowDay, cal.timeZone)),
						segments,
						occurrences: segments.map((s) => s.occurrence)
					}
				: null;
		}
		return null;
	});

	function onMore(
		day: EventCalendarDateOnly,
		occurrences: EventCalendarSegment<T>['occurrence'][],
		event: MouseEvent
	) {
		event.stopPropagation();
		if (cal.eventHandlers.onMoreClick?.({ day, occurrences, event }) === false) return;
		overflowOpen = !(overflowOpen && overflowDay === day);
		if (overflowOpen) {
			overflowDay = day;
			overflowAnchor = event.currentTarget as HTMLButtonElement;
		}
	}
	function onCellKey(e: KeyboardEvent, day: EventCalendarDateOnly, rendered: boolean) {
		if (!rendered || a11y.onDayKey(e, day)) return;
		if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
		e.preventDefault();
		(e.currentTarget as HTMLElement).click();
	}

	$effect(() => {
		if (!overflowOpen) return;
		if (!activeOverflow || !overflowAnchor?.isConnected) {
			overflowOpen = false;
			overflowDay = null;
			overflowAnchor = null;
		}
	});

	$effect(() => {
		a11y.setMonth(
			surface.renderDays,
			surface.enabledDays,
			surface.columnCount,
			surface.weeks[0]?.leadingEmptyCells ?? 0
		);
	});
</script>

{#snippet placeholderCell()}
	<div
		role="gridcell"
		aria-disabled="true"
		data-event-calendar-part="month-cell"
		data-domain-placeholder
		class={classes.monthCell({ ...cv, disabled: true, outside: true })}
	></div>
{/snippet}

{#snippet itemCard(seg: EventCalendarSegment<T>, allowResize: boolean, fullHeight: boolean)}
	<EventCalendarItem
		calendar={cal}
		segment={seg}
		view="month"
		{allowResize}
		class={fullHeight ? 'h-full min-h-0' : undefined}
	/>
{/snippet}

<div
	role="grid"
	aria-readonly="true"
	aria-rowcount={surface.weeks.length + 1}
	aria-colcount={surface.columnCount + (weekNums ? 1 : 0)}
	aria-label={`${msgs.eventCalendarMonthView}: ${cal.dateProfile.title}`}
	data-event-calendar-part="month"
	class={classes.month(cv)}
	{@attach cal.maxItemsPerCell === 'auto' ? resizeObs.reference : null}
>
	<div
		role="row"
		data-event-calendar-part="month-header"
		class={classes.monthHeader(cv)}
		style={`grid-template-columns:${gridCols};min-width:${gridMinW}`}
	>
		{#if weekNums}<div
				role="columnheader"
				aria-hidden="true"
				class={classes.weekNumber()}
			></div>{/if}
		{#each surface.weekdayHeaderDays as day (day)}
			{@const inst = startOfZonedDay(day, cal.timeZone)}
			{@const defaultLabel = fmt.shortWd.format(inst)}
			<div
				role="columnheader"
				aria-label={fmt.longWd.format(inst)}
				data-event-calendar-part="day-header"
				class={classes.dayHeader({ ...cv, today: todayDay === day })}
			>
				<Slot
					render={cal.renderers.dayHeader ?? defaultDayHeader}
					payload={{
						day,
						view: 'month' as const,
						isToday: todayDay === day,
						defaultLabel,
						defaultContent: defaultDayHeader
					}}
				/>
			</div>
			{#snippet defaultDayHeader()}
				<span class="hidden @[32rem]/event-calendar:inline">{defaultLabel}</span>
				<span class="@[32rem]/event-calendar:hidden">{fmt.narrowWd.format(inst)}</span>
			{/snippet}
		{/each}
	</div>

	<div
		role="rowgroup"
		data-event-calendar-part="month-grid"
		class={classes.monthGrid(cv)}
		style:min-width={gridMinW}
	>
		{#each weekLayouts as week (`${week.days[0]}:${week.days.at(-1)}`)}
			<div
				role="row"
				data-event-calendar-part="week-row"
				class={classes.weekRow(cv)}
				style:grid-template-columns={gridCols}
			>
				{#if weekNums}
					{@const wn = getWeekNumber(week.days[0], cal.weekStartsOn)}
					<div
						role="rowheader"
						aria-label={msgs.eventCalendarWeekNumber(wn)}
						data-event-calendar-part="week-number"
						class={classes.weekNumber(cv)}
					>
						{wn}
					</div>
				{/if}

				{#each { length: week.leadingEmptyCells }, i (i)}{@render placeholderCell()}{/each}

				{#each week.days as day, dayIdx (day)}
					{@const gridIdx = dayIdx + week.leadingEmptyCells}
					{@const rendered = surface.visibleDaySet.has(day)}
					{@const outside = day < surface.currentStartDay || day >= surface.currentEndDay}
					{@const today = todayDay === day}
					{@const offDay = isOffDay(day, cal.offDays, cal.weekendDays)}
					{@const cellDis = !surface.enabledDays.has(day)}
					{@const segments = rendered ? (cal.itemIndex.segmentsByDay.get(day)?.all ?? []) : []}
					{@const hidden = rendered ? hiddenSegs(week, day, gridIdx) : []}
					{@const inst = startOfZonedDay(day, cal.timeZone)}
					{@const dayLabel = fmt.fullDay.format(inst)}
					{@const dt = monthDayTarget(day)}
					<div
						role="gridcell"
						aria-label={rendered ? dayLabel : undefined}
						aria-disabled={cellDis}
						aria-selected={cal.selection.kind === 'slot' &&
							cal.selection.slot.allDay &&
							cal.selection.slot.start === day}
						tabindex={rendered ? a11y.dayTab(day) : -1}
						data-event-calendar-part="month-cell"
						data-day={day}
						data-outside={outside || undefined}
						data-today={today || undefined}
						data-off-day={offDay || undefined}
						data-disabled={cellDis || undefined}
						data-event-calendar-drop-target={rendered ? 'month-day' : undefined}
						data-drop-view={rendered ? 'month' : undefined}
						data-drop-all-day={rendered ? 'true' : undefined}
						data-drop-disabled={cellDis || undefined}
						data-calendar-instance-id={cal.instanceId}
						data-event-calendar-target-key={dt.key}
						class={classes.monthCell({
							...cv,
							disabled: cellDis,
							today,
							outside,
							offDay,
							invalid: inter.isBadTarget(dt.key)
						})}
						onfocus={() => rendered && a11y.onDayFocus(day)}
						onclick={(e) => rendered && inter.clickSlot(dt, 'month', e, !cellDis)}
						onkeydown={(e) => onCellKey(e, day, rendered)}
						{@attach rendered ? (node: HTMLElement) => untrack(() => a11y.regDay(day, node)) : null}
						{@attach rendered && !cellDis ? inter.dropTarget(dt) : null}
					>
						{#if rendered}
							{#if inter.inSlotDraft(dt)}
								<div
									aria-hidden="true"
									data-event-calendar-part="slot-selection"
									class={classes.slotSelection({
										...cv,
										invalid: inter.isValid === false,
										class: 'absolute inset-0'
									})}
								></div>
							{/if}
							<Slot
								render={cal.renderers.monthCell ?? defaultCell}
								payload={{
									day,
									segments,
									isToday: today,
									isOutside: outside,
									isOffDay: offDay,
									isDisabled: cellDis,
									overflowCount: hidden.length,
									defaultContent: defaultCell
								}}
							/>

							{#each segments.filter((s) => s.occurrence.item.display === 'background') as seg (seg.key)}
								<div
									aria-hidden="true"
									data-event-calendar-background
									data-occurrence-key={seg.occurrence.key}
									class="pointer-events-none absolute inset-x-0 top-7 bottom-0 bg-[var(--event-calendar-item-color)] opacity-20"
									style:--event-calendar-item-color={getItemColor(seg.occurrence)}
								></div>
							{/each}

							{#if inter.isValid === true && week.insertion && week.insertion.startIndex + week.leadingEmptyCells === gridIdx && week.insertion.lane < week.visibleLaneCount && inter.proposal}
								{@const ins = week.insertion}
								{@const ic = getIndColors(inter.proposal.item.color)}
								<div
									aria-hidden="true"
									class={`${barCls} pointer-events-none z-20 transition-[top]`}
									style={barStyle(ins.lane, ins.startIndex, ins.endIndex)}
								>
									<div
										data-event-calendar-part="drop-indicator"
										data-color={ic.color}
										class={classes.dropIndicator({
											...cv,
											color: ic.color,
											class: 'h-full w-full'
										})}
										style:--event-calendar-item-color={ic.itemColor}
									></div>
								</div>
							{/if}

							{#each week.layout.placements.filter((p) => p.startIndex + week.leadingEmptyCells === gridIdx && p.lane < week.visibleLaneCount) as p (p.key)}
								{@const seg = placementSegment(p.segments)}
								{@const dragging = inter.isDragging(p.occurrence.key)}
								<div
									class={`${barCls} pointer-events-auto z-10 transition-[top,opacity]`}
									class:pointer-events-none={dragging}
									class:opacity-0={dragging}
									style={barStyle(p.lane, p.startIndex, p.endIndex)}
								>
									{@render itemCard(seg, seg.occurrence.allDay, true)}
								</div>
							{/each}

							{#if hidden.length > 0}
								{@const hiddenOccs = hidden.map((s) => s.occurrence)}
								<div class="absolute inset-x-1 bottom-1 z-20">
									<button
										type="button"
										aria-label={`${msgs.eventCalendarMore(hiddenOccs.length)}, ${dayLabel}`}
										aria-haspopup="dialog"
										aria-expanded={overflowOpen && overflowDay === day}
										aria-controls={`${overflowId}-${day}`}
										disabled={cal.disabled}
										data-event-calendar-part="overflow"
										class={classes.overflow(cv)}
										onpointerdown={(e) => e.stopPropagation()}
										onclick={(e) => onMore(day, hiddenOccs, e)}
									>
										<Slot
											render={cal.renderers.overflow ?? defaultOverflowBtn}
											payload={{
												day,
												hiddenOccurrences: hiddenOccs,
												count: hiddenOccs.length,
												defaultContent: defaultOverflowBtn
											}}
										/>
									</button>
								</div>
								{#snippet defaultOverflowBtn()}{msgs.eventCalendarMore(hiddenOccs.length)}{/snippet}
							{/if}
						{/if}
					</div>

					{#snippet defaultCell()}
						<span data-event-calendar-part="day-number" class={classes.dayNumber({ ...cv, today })}>
							{fmt.dayNum.format(inst)}
						</span>
					{/snippet}
				{/each}

				{#each { length: week.trailingEmptyCells }, i (i)}{@render placeholderCell()}{/each}
			</div>
		{/each}
	</div>
</div>

{#if activeOverflow}
	<EventCalendarPopover
		bind:open={overflowOpen}
		id={`${overflowId}-${activeOverflow.day}`}
		role="dialog"
		ariaLabel={activeOverflow.dayLabel}
		anchor={overflowAnchor}
		placement="bottom-start"
		dir={cal.direction}
		focusOnOpen="keyboard-first"
		tabBridge
		class={classes.overflowPopover(cv)}
		onAfterClose={() => {
			if (!overflowOpen) {
				overflowDay = null;
				overflowAnchor = null;
			}
		}}
	>
		{#snippet children({ close })}
			<Slot
				render={cal.renderers.overflowContent ?? defaultOverflowContent}
				payload={{
					day: activeOverflow.day,
					hiddenOccurrences: activeOverflow.occurrences,
					close,
					defaultContent: defaultOverflowContent
				}}
			/>
		{/snippet}
	</EventCalendarPopover>

	{#snippet defaultOverflowContent()}
		<div
			data-event-calendar-overflow-content
			class="gap-xs grid"
			aria-label={activeOverflow.dayLabel}
		>
			<div class="mb-xs font-medium">{activeOverflow.dayLabel}</div>
			{#each activeOverflow.segments as seg (seg.occurrence.key)}{@render itemCard(
					seg,
					false,
					false
				)}{/each}
		</div>
	{/snippet}
{/if}
