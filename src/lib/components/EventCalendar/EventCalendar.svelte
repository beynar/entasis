<script
	lang="ts"
	generics="TItemFields extends object = Record<never, never>, TResourceFields extends object = Record<never, never>"
>
	import Slot from '$lib/components/Slot/Slot.svelte';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	import { useWebMCPExposure } from '$lib/utils/webmcp/webmcp.exposure.svelte.js';
	import { onMount } from 'svelte';
	import { useDefaultColor, useDefaultDensity } from '../Theme/theme.state.svelte.js';
	import EventCalendarAgendaView from './EventCalendarAgendaView.svelte';
	import EventCalendarHeader from './EventCalendarHeader.svelte';
	import EventCalendarMonthView from './EventCalendarMonthView.svelte';
	import EventCalendarTimeGrid from './EventCalendarTimeGrid.svelte';
	import { addCivilDays, startOfZonedDay } from './eventCalendar.date.js';
	import type * as P from './eventCalendar.props.js';
	import {
		EMPTY_EVENT_CALENDAR_SELECTION,
		EVENT_CALENDAR_DEFAULTS,
		EventCalendarState,
		OPTION_KEYS,
		type EventCalendarStateOptions
	} from './eventCalendar.state.svelte.js';
	import { getIndColors, useEventCalendarTheme } from './eventCalendar.theme.js';
	import type * as C from './eventCalendar.types.js';
	import type { EventCalendarToolSource } from './eventCalendar.webmcp.js';

	const DEFS: Record<string, unknown> = {
		views: ['month', 'week', 'day', 'days', 'agenda', 'resource'],
		resources: [],
		loading: false,
		disabled: false,
		showWeekends: true,
		weekendDays: [0, 6],
		agendaDayCount: 30,
		scrollMode: 'contained',
		stickyHeader: false,
		showDatePicker: false,
		allowOverlap: true,
		historyLimit: 50
	};
	const ALIAS: Record<string, string> = {
		localeOption: 'locale',
		weekStartsOnOption: 'weekStartsOn',
		monthOptions: 'month',
		timeGridOptions: 'timeGrid',
		allDayConversionOptions: 'allDayConversion',
		availabilityOptions: 'availability',
		interactionOptions: 'interactions',
		canUpdateItem: 'validateItemUpdate',
		onItemUpdate: 'resolveItemUpdate',
		canSelectSlot: 'validateSlotSelection',
		recurrenceOptions: 'recurrence'
	};
	const OWN_KEYS = new Set([
		...OPTION_KEYS,
		...Object.values(ALIAS),
		...'tool theme i18n header actions item itemTooltip monthCell dayHeader timeGutter allDay overflow overflowContent agendaDetails resourceHeader nowIndicator dragPreview empty loadingContent onRangeChange onItemsChange onViewChange onDateChange onDayCountChange onSelectionChange onItemClick onItemDoubleClick onSlotClick onSelect onMoreClick onInteractionBlocked'.split(
			' '
		)
	]);
	const ro = <V,>(get: () => V) => ({ get, enumerable: true });
	const rw = <V,>(get: () => V, set: (v: V) => void) => ({ get, set, enumerable: true });

	let {
		items = $bindable<C.EventCalendarItem<TItemFields>[]>([]),
		view = $bindable<C.EventCalendarView>('month'),
		date = $bindable(),
		dayCount = $bindable(3),
		selection = $bindable<C.EventCalendarSelection>(),
		defaultSelection = EMPTY_EVENT_CALENDAR_SELECTION,
		class: className,
		ref = $bindable<HTMLElement | null>(null),
		onkeydown: onRootKeydown,
		...rest
	}: P.EventCalendarProps<TItemFields, TResourceFields> = $props();

	let timeGridRef = $state<{ scrollToTime(d: Date | number): boolean } | null>(null);
	let ambientDir = $state<'ltr' | 'rtl' | null>(null);
	const msgs = $derived(useScopedI18n(EVENT_CALENDAR_DEFAULTS, rest.i18n));
	const selState = createBindableValue(
		() => selection,
		(v) => {
			selection = v;
		},
		() => defaultSelection
	);
	const dir = $derived(rest.dir ?? ambientDir ?? 'ltr');
	const classes = $derived(useEventCalendarTheme(rest.theme));
	const density = $derived(useDefaultDensity(rest.density));
	const resolvedColor = $derived(useDefaultColor());
	const rootAttrs = $derived.by(() => {
		const out: Record<PropertyKey, unknown> = {};
		for (const k in rest) if (!OWN_KEYS.has(k)) out[k] = (rest as Record<string, unknown>)[k];
		for (const s of Object.getOwnPropertySymbols(rest))
			out[s] = (rest as Record<PropertyKey, unknown>)[s];
		return out;
	});

	const optDescs: PropertyDescriptorMap = {
		items: rw(
			() => items,
			(v) => {
				items = v;
			}
		),
		view: rw(
			() => view,
			(v) => {
				view = v;
			}
		),
		date: rw(
			() => date,
			(v) => {
				date = v;
			}
		),
		dayCount: rw(
			() => dayCount,
			(v) => {
				dayCount = v;
			}
		),
		selection: rw(
			() => selState.value,
			(v) => {
				selState.value = v;
			}
		),
		density: ro(() => density),
		messages: ro(() => msgs),
		classes: ro(() => classes),
		direction: ro(() => dir),
		renderers: ro(() => rest),
		eventHandlers: ro(() => rest)
	};
	for (const k of OPTION_KEYS) {
		if (k in optDescs) continue;
		const pk = ALIAS[k] ?? k;
		optDescs[k] = ro(() => {
			const v = (rest as Record<string, unknown>)[pk];
			return v === undefined ? DEFS[pk] : v;
		});
	}
	const componentId = $props.id();
	const calendar = new EventCalendarState<TItemFields, TResourceFields>(
		componentId,
		Object.defineProperties({}, optDescs) as EventCalendarStateOptions<TItemFields, TResourceFields>
	);
	const { a11y, interaction: inter } = calendar;
	const activeView = $derived(calendar.view);
	const cv = $derived({ density: calendar.density, view: activeView, disabled: calendar.disabled });
	const ovfCls = $derived(calendar.scrollMode === 'page' ? 'overflow-visible' : 'overflow-hidden');
	const profile = $derived(calendar.dateProfile);
	const isEmpty = $derived(
		activeView !== 'agenda'
			? !calendar.itemIndex.occurrences.length
			: !profile.visibleDays.some((d) => calendar.itemIndex.segmentsByDay.get(d)?.foreground.length)
	);

	export const goTo = (v: Date | C.EventCalendarDateOnly) => calendar.goTo(v);
	export const {
		next,
		previous,
		today,
		setView,
		scrollToTime,
		getVisibleRange,
		getActiveRange,
		getVisibleDays,
		getOccurrence,
		getOccurrences,
		getOccurrencesForDay,
		select,
		clearSelection,
		addItem,
		updateItem,
		updateOccurrence,
		removeItem,
		copySelection,
		paste,
		undo,
		redo,
		canUndo,
		canRedo,
		cancelInteraction
	} = calendar;

	const KEY_ACT: Record<string, () => boolean> = { c: copySelection, v: paste, y: redo, z: undo };
	function onKey(e: KeyboardEvent & { currentTarget: EventTarget & HTMLDivElement }) {
		onRootKeydown?.(e);
		const t = e.target;
		if (
			e.defaultPrevented ||
			(!e.metaKey && !e.ctrlKey) ||
			e.altKey ||
			t instanceof HTMLInputElement ||
			t instanceof HTMLTextAreaElement ||
			(t instanceof HTMLElement && t.isContentEditable)
		)
			return;
		const k = e.key.toLowerCase();
		const fn = e.shiftKey ? (k === 'z' ? redo : null) : KEY_ACT[k];
		if (fn?.()) e.preventDefault();
	}

	onMount(() => {
		calendar.mount();
		inter.mount();
		const offNav = calendar.connectContentNavigation({
			scrollToTime: (d) => timeGridRef?.scrollToTime(d) ?? false
		});
		const p = ref?.parentElement;
		const updDir = () => {
			if (p) ambientDir = getComputedStyle(p).direction === 'rtl' ? 'rtl' : 'ltr';
		};
		updDir();
		const obs = new MutationObserver(updDir);
		for (let el = p; el; el = el.parentElement)
			obs.observe(el, { attributes: true, attributeFilter: ['class', 'dir', 'style'] });
		return () => {
			offNav();
			obs.disconnect();
			calendar.unmount();
		};
	});

	$effect(() => {
		if (!calendar.isMounted || rest.nowIndicator === false) return;
		let t: number | null = null;
		const sync = () => {
			if (t !== null) clearInterval(t);
			t = null;
			if (document.visibilityState === 'hidden') return;
			calendar.refreshNow();
			t = window.setInterval(
				() => calendar.refreshNow(),
				calendar.timeGridOptions?.nowIndicatorRefreshMs ?? 30_000
			);
		};
		sync();
		document.addEventListener('visibilitychange', sync);
		return () => {
			if (t !== null) clearInterval(t);
			document.removeEventListener('visibilitychange', sync);
		};
	});

	type Oc = C.EventCalendarOccurrence<TItemFields>;
	useWebMCPExposure<EventCalendarToolSource>(
		() => import('./eventCalendar.webmcp.js'),
		Object.defineProperties(
			{
				canMove: (o: C.EventCalendarOccurrence<object>) => inter.canMove(o as Oc),
				canResize: (o: C.EventCalendarOccurrence<object>) => inter.canResize(o as Oc)
			},
			{
				tool: ro(() => rest.tool),
				root: ro(() => ref),
				api: ro(() => calendar as unknown as EventCalendarToolSource['api']),
				disabled: ro(() => calendar.disabled),
				canDrag: ro(() => calendar.interactions.drag),
				timeZone: ro(() => calendar.timeZone),
				views: ro(() => calendar.enabledViews)
			}
		) as EventCalendarToolSource
	);
</script>

<div
	{...rootAttrs}
	onkeydowncapture={onKey}
	bind:this={ref}
	role="region"
	aria-label={(rootAttrs['aria-label'] as string | undefined) ?? msgs.eventCalendarLabel}
	data-event-calendar-part="root"
	data-density={calendar.density}
	data-color={resolvedColor}
	data-view={activeView}
	data-direction={dir}
	data-loading={calendar.loading || undefined}
	data-disabled={calendar.disabled || undefined}
	data-interaction-kind={inter.gesture?.kind}
	data-interaction-input={inter.gesture?.mode}
	data-interaction-valid={inter.isValid ?? undefined}
	class={classes.root({ ...cv, class: [ovfCls, className] })}
	{@attach inter.slotHost}
	{@attach calendar.scrollMode === 'page' ? inter.autoScroll('page') : null}
>
	{#if rest.header !== false}<EventCalendarHeader {calendar} />{/if}

	<div
		data-event-calendar-part="content"
		data-view={activeView}
		data-loading={calendar.loading || undefined}
		data-empty={isEmpty || undefined}
		aria-busy={calendar.loading}
		class={classes.content({ ...cv, class: ovfCls })}
	>
		{#if activeView === 'agenda' && isEmpty}
			<div class="p-lg grid min-h-40 place-items-center">{@render emptyState()}</div>
		{:else}
			<div
				data-event-calendar-part="viewport"
				data-view={activeView}
				inert={calendar.loading ? true : undefined}
				class={classes.viewport(cv)}
			>
				{#if activeView === 'month'}
					<EventCalendarMonthView {calendar} />
				{:else if activeView === 'agenda'}
					<EventCalendarAgendaView {calendar} />
				{:else}
					<EventCalendarTimeGrid bind:this={timeGridRef} view={activeView} {calendar} />
				{/if}
			</div>
			{#if isEmpty}{@render emptyState()}{/if}
		{/if}

		{#if calendar.loading}
			<div data-event-calendar-part="loading" class={classes.loading(cv)}>
				<Slot
					render={rest.loadingContent ?? defaultLoading}
					payload={{
						view: activeView,
						visibleRange: profile.renderRange,
						visibleDays: profile.visibleDays,
						defaultContent: defaultLoading
					}}
				/>
			</div>
		{/if}
	</div>

	{#if inter.proposal && inter.gesture?.mode === 'pointer'}
		{@const proposal = inter.proposal}
		{@const rect = inter.dropRect()}
		{@const ic = getIndColors(
			inter.gesture.kind !== 'slot-create'
				? (inter.gesture.occ.item.color ?? proposal.item.color)
				: proposal.item.color
		)}
		<div
			aria-hidden="true"
			data-event-calendar-part="drag-preview"
			data-invalid={inter.isValid === false || undefined}
			class={classes.dragPreview({ ...cv, invalid: inter.isValid === false })}
			style={`position:fixed;left:${inter.gesture.px}px;top:${inter.gesture.py}px`}
		>
			<Slot
				render={rest.dragPreview ?? defaultDragPreview}
				payload={{ proposal, isValid: inter.isValid === true, defaultContent: defaultDragPreview }}
			/>
		</div>
		{#if rect && inter.isValid === true}
			<div
				aria-hidden="true"
				data-event-calendar-part="drop-indicator"
				data-color={ic.color}
				class={classes.dropIndicator({ ...cv, color: ic.color, class: 'fixed' })}
				style={`--event-calendar-item-color:${ic.itemColor};left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px${rect.clipPath ? `;clip-path:${rect.clipPath}` : ''}`}
			></div>
		{/if}
	{/if}
	<span id={a11y.liveRegionId} class="sr-only" role="status" aria-live="polite" aria-atomic="true">
		{a11y.announcement}
	</span>
	<span id={`${a11y.liveRegionId}-instructions`} class="sr-only">
		{msgs.eventCalendarKeyboardInstructions}
	</span>
	<span class="sr-only" data-event-calendar-interaction-status>{a11y.interactionStatus}</span>
</div>

{#snippet emptyState()}
	{@const mode =
		activeView === 'agenda' ? ('agenda-replacement' as const) : ('grid-status' as const)}
	<div
		role="status"
		aria-live="polite"
		aria-atomic="true"
		data-event-calendar-part="empty"
		data-empty-mode={mode}
		inert={calendar.loading ? true : undefined}
		class={classes.empty(cv)}
	>
		<Slot
			render={rest.empty ?? defaultEmpty}
			payload={{
				view: activeView,
				visibleRange: profile.renderRange,
				visibleDays: profile.visibleDays,
				mode,
				defaultContent: defaultEmpty
			}}
		/>
	</div>
{/snippet}
{#snippet defaultEmpty()}{msgs.eventCalendarEmpty}{/snippet}
{#snippet defaultLoading()}
	<div
		role="status"
		aria-label={msgs.eventCalendarLoading}
		class="text-neutral/75 gap-sm inline-flex items-center text-sm"
	>
		<span
			aria-hidden="true"
			class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
		></span>
		<span>{msgs.eventCalendarLoading}</span>
	</div>
{/snippet}
{#snippet defaultDragPreview()}
	{@const it = inter.proposal?.item}
	{#if it}
		<span class="block max-w-64 truncate font-medium">{it.title}</span>
		<span
			data-event-calendar-part={it.allDay ? 'drag-preview-date' : 'drag-preview-time'}
			class="text-neutral/70 block text-[0.6875rem] leading-4 whitespace-nowrap tabular-nums"
		>
			{calendar
				.fmt({
					year: 'numeric',
					month: 'short',
					day: 'numeric',
					...(it.allDay ? {} : { hour: 'numeric', minute: '2-digit' })
				})
				.formatRange(
					it.allDay ? startOfZonedDay(it.start, calendar.timeZone) : it.start,
					it.allDay ? startOfZonedDay(addCivilDays(it.end, -1), calendar.timeZone) : it.end
				)}
		</span>
	{/if}
{/snippet}
