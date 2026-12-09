<script lang="ts" generics="T extends object, R extends object">
	import { repeatIcon } from '$lib/components/Icons/repeat.js';
	import Slot from '$lib/components/Slot/Slot.svelte';
	import { composedContains } from '$lib/utils/focus.js';
	import { onDestroy, untrack } from 'svelte';
	import EventCalendarPopover from './EventCalendarPopover.svelte';
	import type { EventCalendarState } from './eventCalendar.state.svelte.js';
	import { getIndColors, getItemColor } from './eventCalendar.theme.js';
	import type { EventCalendarSegment, EventCalendarView } from './eventCalendar.types.js';

	let {
		calendar: cal,
		segment: seg,
		view,
		allowResize = true,
		projectionResourceId: resId,
		class: className,
		tabindex,
		registerControl,
		onControlFocus,
		onControlKeydown
	}: {
		calendar: EventCalendarState<T, R>;
		segment: EventCalendarSegment<T>;
		view: EventCalendarView;
		allowResize?: boolean;
		projectionResourceId?: string;
		class?: string;
		tabindex?: 0 | -1;
		registerControl?: (node: HTMLElement) => () => void;
		onControlFocus?: () => void;
		onControlKeydown?: (e: KeyboardEvent) => void;
	} = $props();

	const tooltipId = $props.id();
	let btnEl = $state<HTMLButtonElement | null>(null);
	let panelEl = $state<HTMLDivElement | null>(null);
	let hoverOpen = $state(false);
	let timer: ReturnType<typeof setTimeout> | null = null;

	const classes = $derived(cal.classes);
	const a11y = $derived(cal.a11y);
	const inter = $derived(cal.interaction);
	const disabled = $derived(cal.disabled);
	const hasTip = $derived(cal.renderers.itemTooltip !== false);
	const occ = $derived(seg.occurrence);
	const isSelected = $derived(cal.selection.kind === 'item' && cal.selection.itemKey === occ.key);
	const isDragging = $derived(inter.isDragging(occ.key));
	const col = $derived(getIndColors(occ.item.color));
	const cv = $derived({ density: cal.density, color: col.color, view });
	const timeFmt = $derived(cal.fmt({ hour: 'numeric', minute: '2-digit' }));
	const isTimed = $derived(!occ.allDay && view !== 'month' && view !== 'agenda');
	const dateRange = $derived.by(() => {
		const f = cal.fmt({
			month: 'short',
			day: 'numeric',
			...(occ.allDay ? {} : { hour: 'numeric', minute: '2-digit' })
		});
		const end = occ.allDay
			? new Date(Math.max(occ.start.getTime(), occ.end.getTime() - 1))
			: occ.end;
		return occ.start.getTime() === end.getTime()
			? f.format(occ.start)
			: f.formatRange(occ.start, end);
	});
	const accLabel = $derived(
		`${occ.item.title}, ${dateRange}${occ.isRecurring ? ', recurring' : ''}`
	);
	const moveOk = $derived(
		!(view === 'month' && (occ.isRecurring || occ.item.recurringItemId !== undefined))
	);
	const resizeOk = $derived(allowResize && !(view === 'day' && occ.allDay));
	const canResize = $derived(resizeOk && inter.canResize(occ) && !disabled);
	const horizResize = $derived(view === 'month' || occ.allDay);
	const describedBy = $derived(
		[
			((moveOk && inter.canAssist(occ, 'move', 'keyboard')) ||
				(resizeOk && inter.canAssist(occ, 'resize-start', 'keyboard'))) &&
				`${a11y.liveRegionId}-instructions`,
			hasTip && hoverOpen && tooltipId
		]
			.filter(Boolean)
			.join(' ') || undefined
	);

	const clearTimer = () => {
		if (timer) clearTimeout(timer);
		timer = null;
	};
	const closeTip = () => {
		clearTimer();
		hoverOpen = false;
	};
	const setTip = (next: boolean, ms: number) => {
		clearTimer();
		if ((next && (!hasTip || disabled || inter.gesture)) || hoverOpen === next) return;
		timer = setTimeout(() => {
			timer = null;
			if (!next || (!disabled && !inter.gesture)) hoverOpen = next;
		}, ms);
	};

	$effect(() => {
		if (inter.gesture || disabled) closeTip();
	});
	onDestroy(clearTimer);

	const regCtrl = (node: HTMLElement) =>
		untrack(() => {
			const a = a11y.regOcc(occ.key, node);
			const b = registerControl?.(node);
			return () => {
				a();
				b?.();
			};
		});
</script>

<div
	data-event-calendar-part="item"
	data-occurrence-key={occ.key}
	data-segment-key={seg.key}
	data-display="auto"
	data-selected={isSelected || undefined}
	data-dragging={isDragging || undefined}
	data-recurring={occ.isRecurring || undefined}
	data-event-calendar-compact-content={isTimed || undefined}
	data-start={seg.isStart || undefined}
	data-end={seg.isEnd || undefined}
	data-continues-before={seg.continuesBefore || undefined}
	data-continues-after={seg.continuesAfter || undefined}
	data-color={col.color}
	style:--event-calendar-item-color={col.itemColor}
	class={classes.item({
		...cv,
		dragging: isDragging,
		disabled,
		display: 'auto',
		isStart: seg.isStart,
		isEnd: seg.isEnd,
		continuesBefore: seg.continuesBefore,
		continuesAfter: seg.continuesAfter,
		class: className
	})}
	{@attach moveOk && inter.canMove(occ) && !disabled
		? inter.draggableItem(seg, 'move', resId)
		: null}
>
	{#if canResize && seg.isStart}{@render resizeHandle('start')}{/if}
	<button
		bind:this={btnEl}
		type="button"
		aria-label={accLabel}
		aria-describedby={describedBy}
		aria-pressed={isSelected}
		{disabled}
		{tabindex}
		data-event-calendar-timed-control={isTimed || undefined}
		class={classes.itemControl({
			...cv,
			selected: isSelected,
			dragging: isDragging,
			disabled,
			recurring: occ.isRecurring
		})}
		onpointerenter={(e) => {
			if (e.pointerType !== 'touch') setTip(true, 250);
		}}
		onpointerleave={(e) => {
			if (e.pointerType !== 'touch') setTip(false, 100);
		}}
		onclick={(e) => {
			e.stopPropagation();
			if (!inter.pickAssistPoint(e.clientX, e.clientY) && !inter.skipClick(occ.key))
				cal.activateItem(occ, e);
		}}
		ondblclick={(e) => {
			e.stopPropagation();
			cal.eventHandlers.onItemDoubleClick?.({ occurrence: occ, event: e });
		}}
		onfocus={(e) => {
			a11y.onOccFocus(occ.key, seg.day);
			onControlFocus?.();
			if (hasTip && !disabled && !inter.gesture) {
				try {
					if (e.currentTarget.matches(':focus-visible')) {
						clearTimer();
						hoverOpen = true;
					}
				} catch {
					/* ignore */
				}
			}
		}}
		onblur={(e) => {
			const next = e.relatedTarget as Node | null;
			if (next && panelEl && composedContains(panelEl, next)) return;
			setTip(false, 100);
		}}
		onkeydown={(e) => {
			if (a11y.onItemKey(e, occ, resizeOk, resId, moveOk)) return;
			if (e.key === 'Escape' && hoverOpen && !e.defaultPrevented) {
				e.preventDefault();
				closeTip();
				return;
			}
			onControlKeydown?.(e);
		}}
		{@attach regCtrl}
	>
		<Slot
			render={cal.renderers.item ?? defaultContent}
			payload={{
				occurrence: occ,
				segment: seg,
				view,
				isSelected,
				isDragging,
				defaultContent,
				markerContent,
				titleContent,
				timeContent
			}}
		/>
	</button>
	{#if hasTip && hoverOpen && btnEl}
		<EventCalendarPopover
			id={tooltipId}
			kind="tooltip"
			role="tooltip"
			anchor={btnEl}
			bind:open={hoverOpen}
			bind:panel={panelEl}
			placement="top"
			offset={8}
			dir={cal.direction}
			focusOnOpen={false}
			restoreFocus="none"
			class="p-sm max-w-72"
			onpointerenter={(e) => {
				if (e.pointerType !== 'touch') clearTimer();
			}}
			onpointerleave={(e) => {
				if (e.pointerType !== 'touch') setTip(false, 100);
			}}
			onfocusin={clearTimer}
			onfocusout={(e) => {
				const next = e.relatedTarget as Node | null;
				if (
					next &&
					((panelEl && composedContains(panelEl, next)) || (btnEl && composedContains(btnEl, next)))
				)
					return;
				setTip(false, 100);
			}}
		>
			<Slot
				render={(cal.renderers.itemTooltip || undefined) ?? defaultTooltip}
				payload={{
					occurrence: occ,
					segment: seg,
					view,
					defaultAccessibleLabel: accLabel,
					defaultContent: defaultTooltip
				}}
			/>
		</EventCalendarPopover>
	{/if}
	{#if canResize && seg.isEnd}{@render resizeHandle('end')}{/if}
</div>

{#snippet resizeHandle(edge: 'start' | 'end')}
	<div
		aria-hidden="true"
		data-event-calendar-part="resize-handle"
		data-edge={edge}
		class={classes.resizeHandle({
			class: horizResize
				? `inset-y-0 ${edge}-0 grid w-1.5 cursor-ew-resize place-items-center`
				: `inset-x-0 ${edge === 'start' ? 'top-0 -translate-y-1/2' : 'bottom-0 translate-y-1/2'} grid h-1.5 cursor-ns-resize place-items-center`
		})}
		{@attach inter.draggableItem(seg, edge === 'start' ? 'resize-start' : 'resize-end', resId)}
	>
		<span
			class={`pointer-events-none rounded-full bg-current ${horizResize ? 'h-3 w-0.5' : 'h-0.5 w-3'}`}
		></span>
	</div>
{/snippet}

{#snippet defaultContent()}
	<span
		class={classes.itemContent({
			...cv,
			class: isTimed ? 'gap-xs flex-col items-start justify-start' : undefined
		})}
	>
		{@render markerContent()}{@render titleContent()}{@render timeContent()}
	</span>
{/snippet}
{#snippet markerContent()}
	{#if occ.isRecurring}
		<span
			aria-hidden="true"
			data-event-calendar-part="recurrence-icon"
			class={[
				'size-3 text-[var(--event-calendar-item-color)]',
				isTimed ? 'absolute end-1 top-1' : 'shrink-0'
			]}
		>
			<Slot render={repeatIcon} payload={{ size: '100%' }} />
		</span>
	{:else if view === 'month'}
		<span
			aria-hidden="true"
			class="size-1.5 shrink-0 rounded-full bg-[var(--event-calendar-item-color)]"
		></span>
	{/if}
{/snippet}
{#snippet titleContent()}<span
		class={classes.itemTitle({ ...cv, class: isTimed && occ.isRecurring ? 'pe-4' : undefined })}
	>
		{occ.item.title}
	</span>{/snippet}
{#snippet timeContent()}
	{#if isTimed}<span
			data-event-calendar-timed-time
			class={classes.itemTime({ ...cv, class: 'ms-0' })}
		>
			{timeFmt.formatRange(seg.start, seg.end)}
		</span>{:else if view === 'month' && !occ.allDay && seg.isStart}<span
			class={classes.itemTime(cv)}
		>
			{timeFmt.format(seg.start)}
		</span>{/if}
{/snippet}
{#snippet defaultTooltip()}
	<div class="gap-xs grid text-start">
		<strong class="text-xs leading-4" style:color={getItemColor(occ)}>{occ.item.title}</strong>
		{#if occ.item.description}<p class="text-neutral/75 text-xs leading-4 whitespace-pre-wrap">
				{occ.item.description}
			</p>{/if}
		<p class="text-neutral/55 text-[0.6875rem] leading-3 tabular-nums">{dateRange}</p>
	</div>
{/snippet}

<style>
	[data-event-calendar-compact-content] {
		container: event-calendar-timed-item / size;
	}
	[data-event-calendar-timed-control] {
		padding: 0.375rem 0.5rem;
	}
	@container event-calendar-timed-item (max-height: 43px) {
		[data-event-calendar-timed-control] {
			padding: 0 0.375rem;
		}
		[data-event-calendar-timed-time] {
			display: none;
		}
	}
</style>
