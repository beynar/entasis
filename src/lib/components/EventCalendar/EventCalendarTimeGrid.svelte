<script lang="ts" generics="T extends object, R extends object">
	import Slot from '$lib/components/Slot/Slot.svelte';
	import { tick, untrack } from 'svelte';
	import EventCalendarItem from './EventCalendarItem.svelte';
	import {
		assertValidInstant,
		getZonedDay,
		resolveZonedMinutes,
		startOfZonedDay
	} from './eventCalendar.date.js';
	import { fail } from './eventCalendar.error.js';
	import type { EventCalendarState } from './eventCalendar.state.svelte.js';
	import { allDayTarget } from './eventCalendar.targets.js';
	import { getIndColors, getItemColor } from './eventCalendar.theme.js';
	import * as TG from './eventCalendar.timeGrid.js';
	import type { EventCalendarSegment } from './eventCalendar.types.js';

	let {
		view,
		calendar: cal
	}: { view: 'week' | 'day' | 'days' | 'resource'; calendar: EventCalendarState<T, R> } = $props();

	let rootEl = $state<HTMLDivElement | null>(null);
	let stickyEl = $state<HTMLDivElement | null>(null);
	let scrollEl = $state<HTMLDivElement | null>(null);
	let bodyEl = $state<HTMLDivElement | null>(null);
	let scrollVer = 0;

	const a11y = $derived(cal.a11y);
	const inter = $derived(cal.interaction);
	const msgs = $derived(cal.messages);
	const classes = $derived(cal.classes);
	const disabled = $derived(cal.disabled);
	const contained = $derived(cal.scrollMode === 'contained');
	const cv = $derived({ density: cal.density, view, disabled });
	const resModel = $derived(view === 'resource' ? cal.resourceModel : undefined);
	const profile = $derived(cal.dateProfile);
	const todayDay = $derived(cal.todayInstant ? getZonedDay(cal.todayInstant, cal.timeZone) : null);
	const fmt = $derived({
		day: cal.fmt({ weekday: 'short', month: 'short', day: 'numeric' }),
		longDay: cal.fmt({ weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
		time: cal.fmt({ hour: 'numeric', minute: '2-digit' }),
		accTime: cal.fmt({ hour: 'numeric', minute: '2-digit', timeZoneName: 'shortOffset' })
	});
	const surface = $derived(TG.timeGridSurface(cal, view, fmt.longDay));
	const geoms = $derived(surface.dayGeometries);
	const labels = $derived(TG.timeGridLabels(geoms, fmt.time, fmt.accTime, cal.timeZone));
	const allDayPreview = $derived(
		TG.timeGridAllDayPreview(surface, view, view === 'resource' ? null : inter.allDayIns())
	);
	const colVar = $derived(
		`var(--event-calendar-${view === 'resource' ? 'resource' : 'day'}-min-width)`
	);
	const gridCols = $derived(
		`var(--event-calendar-time-gutter-width) repeat(${geoms.length}, minmax(${colVar}, 1fr))`
	);
	const targets = $derived(
		TG.timeTargets(surface, allDayPreview.layout, cal.slotDuration, disabled)
	);
	const nowPayload = $derived(
		cal.renderers.nowIndicator !== false && cal.nowInstant
			? { now: cal.nowInstant, defaultContent: defaultNow }
			: null
	);

	const sh = (n: number) => `calc(${n} * var(--event-calendar-slot-height))`;
	const ih = (n: number) => `calc(${n} * var(--event-calendar-item-min-height))`;
	const off = (g: TG.DayGeom<T>, d: Date) => TG.elapsedMins(g.windowStart, d) / cal.interval;
	const yStyle = (g: TG.DayGeom<T>, d: Date) => sh(off(g, d));
	const boxStyle = (g: TG.DayGeom<T>, s: Date, e: Date, min = 0) =>
		`top:${sh(off(g, s))};height:${sh(Math.max(min, off(g, e) - off(g, s)))}`;
	const barAnim = 'duration-fast absolute px-0.5 motion-reduce:transition-none';
	const resMinW = $derived(
		view === 'resource' ? ';min-width:var(--event-calendar-resource-min-width)' : ''
	);

	const timedStyle = (g: TG.DayGeom<T>, p: TG.DayGeom<T>['timedPlacements'][number]) =>
		`${boxStyle(g, p.visualStart, new Date(Math.min(p.visualEnd.getTime(), g.windowEnd.getTime())), 0.125)};inset-inline-start:${(p.column / p.columnCount) * 100}%;width:${(p.span / p.columnCount) * 100}%`;

	function timedSel(g: TG.DayGeom<T>) {
		const s = inter.slot;
		if (!s || inter.isValid !== true || s.allDay || s.resourceId !== g.resourceId) return null;
		const start = new Date(Math.max(s.start.getTime(), g.windowStart.getTime()));
		const end = new Date(Math.min(s.end.getTime(), g.windowEnd.getTime()));
		return end > start ? { start, end } : null;
	}

	$effect(() => {
		a11y.setTimeGrid(targets);
	});
	$effect(() => {
		if (contained && scrollEl) return inter.autoScroll('contained')(scrollEl);
	});
	$effect(() => {
		if (!cal.isMounted) return;
		void [profile.currentRange.start.getTime(), profile.currentRange.end.getTime(), cal.scrollMode];
		const h = cal.timeGridOptions?.scrollToHour ?? 7;
		const v = ++scrollVer;
		void tick().then(() => {
			if (v === scrollVer) scrollToTime(h * 60);
		});
		return () => {
			scrollVer += 1;
		};
	});

	export function scrollToTime(val: Date | number): boolean {
		if (!rootEl || !bodyEl) return false;
		if (val instanceof Date) assertValidInstant(val, 'dateOrMinutes');
		else if (!Number.isInteger(val) || val < 0 || val >= 1440)
			fail('invalid-prop', 'scrollToTime minutes must be in [0, 1440).');
		const g =
			val instanceof Date ? geoms.find((c) => c.day === getZonedDay(val, cal.timeZone)) : geoms[0];
		if (!g) return false;
		const inst =
			val instanceof Date ? new Date(val) : resolveZonedMinutes(g.day, val, cal.timeZone);
		if (inst < g.windowStart || inst >= g.windowEnd) return false;
		const sl = rootEl.querySelector<HTMLElement>('[data-event-calendar-part="time-slot"]');
		const mins =
			sl?.dataset.slotStart && sl.dataset.slotEnd
				? (Date.parse(sl.dataset.slotEnd) - Date.parse(sl.dataset.slotStart)) / TG.MINUTE_MS
				: 0;
		const slotH = sl ? (sl.getBoundingClientRect().height * cal.interval) / mins : NaN;
		if (!Number.isFinite(slotH) || slotH <= 0) return false;
		const stTop = stickyEl ? Number.parseFloat(getComputedStyle(stickyEl).top) || 0 : 0;
		const targetOff =
			bodyEl.offsetTop + off(g, inst) * slotH - ((stickyEl?.offsetHeight ?? 0) + stTop);
		const sc = contained ? scrollEl : document.scrollingElement;
		const maxS = sc ? sc.scrollHeight - sc.clientHeight : 0;
		if (!sc || maxS <= 0) return false;
		const top = Math.min(
			maxS,
			Math.max(
				0,
				contained
					? targetOff
					: bodyEl.getBoundingClientRect().top + window.scrollY + targetOff - bodyEl.offsetTop
			)
		);
		(contained ? sc : window).scrollTo({ top, behavior: 'auto' });
		return Math.abs(sc.scrollTop - top) < 1;
	}

	const regTarget = (k: string) =>
		disabled ? null : (node: HTMLElement) => untrack(() => a11y.regTime(k, node));
	const tabOf = (k: string): 0 | -1 => (disabled ? -1 : a11y.timeTab(k));
	function onTargetKey(e: KeyboardEvent, k: string, act = false) {
		if (a11y.onTimeKey(e, k) || !act || (e.key !== 'Enter' && e.key !== ' ')) return;
		e.preventDefault();
		(e.currentTarget as HTMLElement).click();
	}
	const targetBind = (k: string) => ({
		tabindex: tabOf(k),
		onfocus: () => a11y.onTimeFocus(k),
		onkeydown: (e: KeyboardEvent) => onTargetKey(e, k, true)
	});
	const isPressed = (allDay: boolean, start: string | Date, resId?: string) => {
		const s = cal.selection;
		return (
			s.kind === 'slot' &&
			s.slot.allDay === allDay &&
			s.slot.resourceId === resId &&
			(s.slot.allDay
				? s.slot.start === start
				: s.slot.start.getTime() === (start as Date).getTime())
		);
	};
</script>

{#snippet bgBox(seg: EventCalendarSegment<T>, clsName: string, style?: string)}
	<div
		aria-hidden="true"
		data-event-calendar-background
		data-occurrence-key={seg.occurrence.key}
		class={`pointer-events-none absolute opacity-20 ${clsName}`}
		style={`background:${getItemColor(seg.occurrence)}${style ? `;${style}` : ''}`}
	></div>
{/snippet}

{#snippet itemCard(seg: EventCalendarSegment<T>, g: TG.DayGeom<T>, tk: string, timed: boolean)}
	<EventCalendarItem
		calendar={cal}
		segment={seg}
		{view}
		projectionResourceId={g.resourceId}
		class={timed ? 'h-full min-h-0' : undefined}
		tabindex={tabOf(tk)}
		registerControl={regTarget(tk) ?? undefined}
		onControlFocus={() => a11y.onTimeFocus(tk)}
		onControlKeydown={(e) => onTargetKey(e, tk)}
	/>
{/snippet}

{#snippet timeLabelEl(lbl: { instant: Date; defaultLabel: string }, localTop?: string)}
	<time
		datetime={lbl.instant.toISOString()}
		data-event-calendar-part="time-label"
		data-event-calendar-local-time-label={localTop !== undefined ? '' : undefined}
		class={classes.timeLabel({
			...cv,
			class:
				localTop !== undefined
					? 'inset-inline-start-0 bg-surface/90 pointer-events-none absolute z-[2] w-[var(--event-calendar-time-gutter-width)]'
					: undefined
		})}
		style={`${localTop !== undefined ? `top:${localTop};` : ''}height:var(--event-calendar-slot-height)`}
	>
		<Slot
			render={cal.renderers.timeGutter ?? defaultLbl}
			payload={{ ...lbl, defaultContent: defaultLbl }}
		/>
	</time>
	{#snippet defaultLbl()}{lbl.defaultLabel}{/snippet}
{/snippet}

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
	bind:this={scrollEl}
	role={contained ? 'region' : undefined}
	aria-label={contained ? profile.title : undefined}
	tabindex={contained ? 0 : undefined}
	class={contained ? 'h-full min-h-0 overflow-auto' : 'overflow-x-auto overflow-y-visible'}
>
	<div
		bind:this={rootEl}
		role="group"
		aria-label={`${cal.viewLabel(view)}: ${profile.title}`}
		data-event-calendar-part="time-grid"
		data-view={view}
		data-time-zone={cal.timeZone}
		data-day-start-minutes={cal.dayStartHour * 60}
		data-day-end-minutes={cal.dayEndHour * 60}
		data-interval={cal.interval}
		data-slot-duration={cal.slotDuration}
		data-snap-duration={cal.snapDuration}
		class={classes.timeGrid(cv)}
		style:min-width={`calc(var(--event-calendar-time-gutter-width) + ${geoms.length} * ${colVar})`}
	>
		<div
			bind:this={stickyEl}
			class="bg-surface sticky top-[var(--event-calendar-sticky-offset)] z-20"
		>
			<div
				data-event-calendar-part="time-header"
				class={classes.timeHeader(cv)}
				style:grid-template-columns={gridCols}
				style:grid-template-rows={resModel
					? `repeat(${resModel.structure.maxDepth + 1}, auto)`
					: undefined}
			>
				<div
					aria-hidden="true"
					class={classes.timeGutter()}
					style:grid-row={resModel ? `1 / span ${resModel.structure.maxDepth + 1}` : undefined}
				></div>
				{#if resModel}
					{#each resModel.headerCells as cell (cell.key)}
						{@const defaultLabel = cell.resource?.title ?? msgs.eventCalendarUnassignedResource}
						{@const g = cell.isLeaf
							? (geoms[cell.columnStart] ??
								fail('invalid-resource', `No geometry for column ${cell.columnStart}.`))
							: null}
						{@const tk = g ? `day-header:${g.key}` : ''}
						<svelte:element
							this={cell.isLeaf ? 'button' : 'div'}
							type={cell.isLeaf ? 'button' : undefined}
							role={cell.isLeaf ? undefined : 'group'}
							aria-label={g ? (g.columnLabel ?? defaultLabel) : defaultLabel}
							disabled={cell.isLeaf ? disabled : undefined}
							data-event-calendar-part="resource-header"
							data-resource-id={cell.resourceId}
							data-resource-depth={cell.depth}
							data-unassigned={cell.isLeaf ? cell.isUnassigned || undefined : undefined}
							data-resource-group={!cell.isLeaf ? '' : undefined}
							class={classes.resourceHeader({
								...cv,
								class: `border-neutral-muted border-e border-b px-2 text-center ${
									cell.isLeaf
										? 'focus-visible:ring-focus/50 py-1.5 outline-none focus-visible:ring-2 focus-visible:ring-inset'
										: 'py-1'
								}`
							})}
							style={`grid-column:${cell.columnStart + 2} / span ${cell.columnSpan};grid-row:${cell.depth + 1} / span ${cell.rowSpan}`}
							{...g ? targetBind(tk) : {}}
							onclick={g
								? (e: MouseEvent) => inter.clickSlot(allDayTarget('resource', g), view, e)
								: undefined}
							{@attach g ? regTarget(tk) : null}
						>
							<Slot
								render={cal.renderers.resourceHeader ?? defaultResHeader}
								payload={{
									resource: cell.resource,
									depth: cell.depth,
									isUnassigned: cell.isUnassigned,
									defaultContent: defaultResHeader
								}}
							/>
						</svelte:element>
						{#snippet defaultResHeader()}<span>{defaultLabel}</span>{/snippet}
					{/each}
				{:else}
					{#each geoms as g (g.key)}
						{@const defaultLabel = fmt.day.format(startOfZonedDay(g.day, cal.timeZone))}
						{@const tk = `day-header:${g.key}`}
						{@const isToday = g.day === todayDay}
						<button
							type="button"
							aria-label={g.columnLabel}
							{disabled}
							data-event-calendar-part="day-header"
							data-day={g.day}
							data-today={isToday || undefined}
							data-off-day={g.offDay || undefined}
							class={classes.dayHeader({ ...cv, today: isToday, offDay: g.offDay })}
							{...targetBind(tk)}
							onclick={(e) => inter.clickSlot(g.allDayDropTarget, view, e)}
							{@attach regTarget(tk)}
						>
							<Slot
								render={cal.renderers.dayHeader ?? defaultDayHeader}
								payload={{
									day: g.day,
									view,
									isToday,
									defaultLabel,
									defaultContent: defaultDayHeader
								}}
							/>
						</button>
						{#snippet defaultDayHeader()}<span>{defaultLabel}</span>{/snippet}
					{/each}
				{/if}
			</div>

			<div
				data-event-calendar-part="all-day-row"
				class={classes.allDayRow(cv)}
				style:grid-template-columns={gridCols}
			>
				<div data-event-calendar-part="time-gutter" class={classes.timeGutter(cv)}>
					<Slot
						render={cal.renderers.allDay ?? defaultAllDay}
						payload={{
							visibleDays: surface.visibleDays,
							segments: surface.allDaySegments,
							defaultContent: defaultAllDay
						}}
					/>
				</div>
				{#each geoms as g (g.key)}
					{@const tk = `all-day:${g.key}`}
					{@const dt = g.allDayDropTarget}
					<div
						role="group"
						aria-label={g.columnLabel ?? g.day}
						data-event-calendar-part="all-day-cell"
						data-day={g.day}
						data-resource-id={g.resourceId}
						data-off-day={g.offDay || undefined}
						class={classes.allDayCell({
							...cv,
							offDay: g.offDay,
							invalid: inter.isBadTarget(dt.key)
						})}
						style={`height:calc(${Math.max(1, allDayPreview.layout.laneCount)} * var(--event-calendar-item-min-height) + 0.5rem)${resMinW}`}
						data-calendar-instance-id={cal.instanceId}
						data-event-calendar-target-key={dt.key}
						{@attach disabled ? null : inter.dropTarget(dt)}
					>
						<button
							type="button"
							aria-label={`${msgs.eventCalendarAllDay}, ${fmt.longDay.format(startOfZonedDay(g.day, cal.timeZone))}`}
							aria-pressed={isPressed(true, g.day, g.resourceId)}
							{disabled}
							data-event-calendar-all-day-hit-area
							data-event-calendar-drop-target="all-day"
							data-drop-view={view}
							data-drop-all-day="true"
							data-drop-disabled={disabled || undefined}
							class="absolute inset-0 z-0 bg-transparent outline-none"
							{...targetBind(tk)}
							onclick={(e) => inter.clickSlot(dt, view, e)}
							{@attach regTarget(tk)}
						>
							{#if inter.inSlotDraft(dt)}
								<span
									aria-hidden="true"
									data-event-calendar-part="slot-selection"
									class={classes.slotSelection({
										...cv,
										invalid: inter.isValid === false,
										class: 'absolute inset-0'
									})}
								></span>
							{/if}
						</button>
						{#each g.allDayBackgroundSegments as seg (seg.key)}{@render bgBox(
								seg,
								'inset-0'
							)}{/each}
						{#if inter.isValid === true && allDayPreview.insertion?.startIndex === g.column && inter.proposal}
							{@const ins = allDayPreview.insertion}
							{@const ic = getIndColors(inter.proposal.item.color)}
							<div
								aria-hidden="true"
								class={`inset-inline-start-0 ${barAnim} pointer-events-none z-20 h-[var(--event-calendar-item-min-height)] transition-[top]`}
								style={`top:${ih(ins.lane)};width:calc(${ins.endIndex - ins.startIndex} * 100%)`}
							>
								<div
									data-event-calendar-part="drop-indicator"
									data-color={ic.color}
									class={classes.dropIndicator({ ...cv, color: ic.color, class: 'h-full w-full' })}
									style:--event-calendar-item-color={ic.itemColor}
								></div>
							</div>
						{/if}
						{#each allDayPreview.layout.placements.filter((p) => p.startIndex === g.column) as p (p.key)}
							{@const itemKey = TG.timeItemKey('all-day', g.key, p.key)}
							{@const hide = p.occurrence.key === allDayPreview.draggingOccurrenceKey}
							<div
								class={`${barAnim} pointer-events-auto z-10 transition-[top,opacity]`}
								data-event-calendar-navigation-key={itemKey}
								class:pointer-events-none={hide}
								class:opacity-0={hide}
								style={`top:${ih(p.lane)};inset-inline-start:0;width:calc(${p.endIndex - p.startIndex} * 100%)`}
							>
								{@render itemCard(TG.placementSegment(p.segments), g, itemKey, false)}
							</div>
						{/each}
					</div>
				{/each}
			</div>
		</div>

		<div
			bind:this={bodyEl}
			class="relative grid"
			style={`grid-template-columns:${gridCols};height:${sh(surface.maximumMinuteCount / cal.interval)}`}
		>
			<div data-event-calendar-part="time-gutter" class={classes.timeGutter(cv)}>
				{#each labels.gutterLabels as gl (gl.instant.getTime())}{@render timeLabelEl(gl)}{/each}
			</div>

			{#each geoms as g (g.key)}
				{@const tSel = timedSel(g)}
				{@const longDay = resModel
					? fmt.longDay.format(startOfZonedDay(g.day, cal.timeZone))
					: g.columnLabel}
				<div
					role="group"
					aria-label={g.columnLabel ?? g.day}
					data-event-calendar-part="day-column"
					data-day={g.day}
					data-resource-id={g.resourceId}
					data-minute-count={g.minuteCount}
					data-off-day={g.offDay || undefined}
					class={classes.dayColumn({ ...cv, offDay: g.offDay })}
					style={`height:${sh(g.minuteCount / cal.interval)}${resMinW}`}
					data-calendar-instance-id={cal.instanceId}
					data-event-calendar-target-key={g.timedColumnTarget.key}
					{@attach disabled ? null : inter.dropTarget(g.timedColumnTarget)}
				>
					{#each labels.localLabelsByColumn.get(g.key) ?? [] as ll (ll.instant.getTime())}
						{@render timeLabelEl(ll, yStyle(g, ll.instant))}
					{/each}

					{#each g.businessWindows as bw (bw.key)}
						<div
							aria-hidden="true"
							data-event-calendar-business-hours
							data-start={bw.start.toISOString()}
							data-end={bw.end.toISOString()}
							class="bg-color-muted/25 pointer-events-none absolute inset-x-0"
							style={boxStyle(g, bw.start, bw.end)}
						></div>
					{/each}

					{#each g.backgroundSegments as seg (seg.key)}{@render bgBox(
							seg,
							'inset-x-0',
							boxStyle(g, seg.start, seg.end, 0.125)
						)}{/each}

					{#each g.slots as s (s.key)}
						<button
							type="button"
							aria-label={`${longDay}, ${fmt.accTime.format(s.start)}`}
							aria-pressed={isPressed(false, s.start, g.resourceId)}
							{disabled}
							data-event-calendar-part="time-slot"
							data-slot-start={s.start.toISOString()}
							data-slot-end={s.end.toISOString()}
							data-resource-id={g.resourceId}
							data-event-calendar-drop-target="time-slot"
							data-drop-view={view}
							data-drop-all-day="false"
							data-drop-disabled={disabled || undefined}
							data-calendar-instance-id={cal.instanceId}
							data-event-calendar-target-key={s.dropTarget.key}
							class={classes.timeSlot({
								...cv,
								invalid: inter.isBadTarget(s.dropTarget.key),
								class: 'absolute inset-x-0'
							})}
							style={boxStyle(g, s.start, s.end)}
							{...targetBind(s.key)}
							onclick={(e) => inter.clickSlot(s.dropTarget, view, e)}
							{@attach regTarget(s.key)}
							{@attach disabled ? null : inter.registerTarget(s.dropTarget)}
						></button>
					{/each}

					{#if tSel}
						<div
							aria-hidden="true"
							data-event-calendar-part="slot-selection"
							data-slot-start={tSel.start.toISOString()}
							data-slot-end={tSel.end.toISOString()}
							class={classes.slotSelection({ ...cv, class: 'absolute inset-x-0.5' })}
							style={boxStyle(g, tSel.start, tSel.end, 0.125)}
						></div>
					{/if}

					{#each g.intervalInstants as inst (inst.getTime())}
						<div
							aria-hidden="true"
							data-event-calendar-time-line
							data-line-instant={inst.toISOString()}
							class="border-neutral-muted/60 pointer-events-none absolute inset-x-0 z-[1] border-t"
							style:top={yStyle(g, inst)}
						></div>
					{/each}

					{#each g.timedPlacements as p (p.key)}
						{@const tk = TG.timeItemKey('timed', g.key, p.segment.key)}
						<div
							class="absolute z-10 min-w-0 px-px"
							data-event-calendar-navigation-key={tk}
							style={timedStyle(g, p)}
						>
							{@render itemCard(p.segment, g, tk, true)}
						</div>
					{/each}

					{#if nowPayload && nowPayload.now >= g.windowStart && nowPayload.now < g.windowEnd}
						<div
							role="img"
							aria-label={fmt.accTime.format(nowPayload.now)}
							data-event-calendar-part="now-indicator"
							class={classes.nowIndicator({ ...cv, class: 'inset-x-0' })}
							style:top={yStyle(g, nowPayload.now)}
						>
							<Slot render={cal.renderers.nowIndicator || defaultNow} payload={nowPayload} />
						</div>
					{/if}
				</div>
			{/each}
		</div>
	</div>
</div>

{#snippet defaultAllDay()}<span class="text-neutral/70 px-1 text-xs">
		{msgs.eventCalendarAllDay}
	</span>{/snippet}
{#snippet defaultNow()}<span class="sr-only">
		{cal.nowInstant ? fmt.accTime.format(cal.nowInstant) : ''}
	</span>{/snippet}
