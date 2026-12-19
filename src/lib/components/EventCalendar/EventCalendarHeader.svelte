<script lang="ts" module>
	type PickerComp = typeof import('$lib/components/Form/Calendar/CalendarPrimitive.svelte').default;
	let loadedPicker: PickerComp | null = null;
	let loadingPicker: Promise<PickerComp> | null = null;
	const loadPicker = () =>
		(loadingPicker ??= import('$lib/components/Form/Calendar/CalendarPrimitive.svelte')
			.then((m) => (loadedPicker = m.default))
			.catch((err) => {
				loadingPicker = null;
				throw err;
			}));
</script>

<script lang="ts" generics="T extends object, R extends object">
	import Button from '$lib/components/Button/Button.svelte';
	import { calendarIcon } from '$lib/components/Icons/calendar.js';
	import { caretDownIcon } from '$lib/components/Icons/caretDown.js';
	import { caretLeftIcon } from '$lib/components/Icons/caretLeft.js';
	import { caretRightIcon } from '$lib/components/Icons/caretRight.js';
	import Slot from '$lib/components/Slot/Slot.svelte';
	import { getFirstTabbable, getTabbableAfter } from '$lib/utils/focus.js';
	import { createTypeahead } from '$lib/utils/typeahead.js';
	import { useDefaultColor } from '../Theme/theme.state.svelte.js';
	import EventCalendarPopover from './EventCalendarPopover.svelte';
	import * as D from './eventCalendar.date.js';
	import type { EventCalendarState } from './eventCalendar.state.svelte.js';

	let { calendar: cal }: { calendar: EventCalendarState<T, R> } = $props();

	const uid = $props.id();
	const menuId = `${uid}-menu`;
	const pickerId = `${uid}-picker`;

	let menuOpen = $state(false);
	let menuAnchor = $state<HTMLElement | null>(null);
	let menuPanel = $state<HTMLDivElement | null>(null);
	let menuFocusIdx = $state(0);
	let menuOpenTarget = $state<'first' | 'last'>('first');
	const getMenuItems = () =>
		menuPanel
			? [...menuPanel.querySelectorAll<HTMLElement>('[role="menuitemradio"]:not(:disabled)')]
			: [];
	const menuTypeahead = createTypeahead<HTMLElement>({
		getItems: getMenuItems,
		getText: (el) => el.textContent ?? '',
		getCurrentIndex: () => getMenuItems().indexOf(document.activeElement as HTMLElement),
		onMatch: (idx, el) => {
			menuFocusIdx = idx;
			el.focus();
		}
	});
	$effect(() => {
		if (!menuOpen) menuTypeahead.reset();
	});

	let pickerOpen = $state(false);
	let pickerAnchor = $state<HTMLElement | null>(null);
	let pickerPanel = $state<HTMLDivElement | null>(null);
	let pickerYear = $state(1970);
	let pickerMonth = $state(0);
	let pickerFocused = false;
	let CalendarPicker = $state.raw<PickerComp | null>(loadedPicker);

	const disabled = $derived(cal.disabled);
	const classes = $derived(cal.classes);
	const resolvedColor = $derived(useDefaultColor());
	const chrome = $derived({ density: cal.density, view: cal.view, disabled });
	const profile = $derived(cal.dateProfile);
	const msgs = $derived(cal.messages);

	function syncPickerMonth() {
		const d = D.parseDateOnly(D.getZonedDay(cal.date, cal.timeZone));
		pickerYear = d.year;
		pickerMonth = d.month - 1;
	}

	$effect.pre(() => {
		if (!cal.showDatePicker || !pickerOpen) return;
		syncPickerMonth();
	});

	$effect(() => {
		if (!cal.showDatePicker || !pickerOpen || CalendarPicker) return;
		void loadPicker()
			.then((c) => {
				CalendarPicker = c;
			})
			.catch(() => {
				/* loadingPicker reset in loadPicker() */
			});
	});

	$effect(() => {
		if (!pickerOpen) {
			pickerFocused = false;
			return;
		}
		if (!CalendarPicker || !pickerPanel || pickerFocused) return;
		pickerFocused = true;
		const panel = pickerPanel;
		queueMicrotask(() => {
			if (!pickerOpen || !panel.isConnected) return;
			const target =
				panel.querySelector<HTMLElement>('[data-date][tabindex="0"]') ?? getFirstTabbable(panel);
			target?.focus({ preventScroll: true });
		});
	});

	function onKeyNav(e: KeyboardEvent, sel: string, rtl: boolean, onPick: (n: number) => void) {
		if (e.altKey || e.ctrlKey || e.metaKey) return;
		const cur = e.currentTarget as HTMLElement;
		const els = [...(cur.parentElement?.querySelectorAll<HTMLElement>(sel) ?? [])];
		const len = els.length;
		const k = e.key;
		const step =
			k === 'ArrowRight' || k === 'ArrowLeft'
				? (k === 'ArrowRight') !== rtl
					? 1
					: -1
				: k === 'ArrowDown'
					? 1
					: k === 'ArrowUp'
						? -1
						: 0;
		const next = !len
			? -1
			: step
				? (els.indexOf(cur) + len + step) % len
				: k === 'Home'
					? 0
					: k === 'End'
						? len - 1
						: -1;
		if (next < 0) return;
		e.preventDefault();
		onPick(next);
		els[next]?.focus();
	}

	function onMenuTriggerKeydown(e: KeyboardEvent) {
		if (disabled || e.altKey || e.ctrlKey || e.metaKey) return;
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			menuOpenTarget = 'first';
			menuFocusIdx = 0;
			menuOpen = true;
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			menuOpenTarget = 'last';
			menuFocusIdx = Math.max(0, cal.enabledViews.length - 1);
			menuOpen = true;
		}
	}

	function onMenuKeydown(
		e: KeyboardEvent,
		close: (reason?: 'escape-key' | 'focus-out' | 'trigger-press') => void
	) {
		if (e.altKey || e.ctrlKey || e.metaKey) return;
		if (e.key === 'Escape') {
			e.preventDefault();
			close('escape-key');
			return;
		}
		if (e.key === 'Tab') {
			if (e.shiftKey) {
				e.preventDefault();
				close('focus-out');
				menuAnchor?.focus({ preventScroll: true, focusVisible: true } as FocusOptions);
				return;
			}
			const next = menuAnchor ? getTabbableAfter(menuAnchor, { exclude: menuPanel }) : null;
			close('focus-out');
			if (next) {
				e.preventDefault();
				next.focus({ preventScroll: true, focusVisible: true } as FocusOptions);
			}
			return;
		}
		const menuEl = e.currentTarget as HTMLElement;
		const els = [...menuEl.querySelectorAll<HTMLElement>('[role="menuitemradio"]:not(:disabled)')];
		const len = els.length;
		if (!len) return;
		const curIdx = els.indexOf(document.activeElement as HTMLElement);
		let nextIdx: number;
		if (e.key === 'ArrowDown') nextIdx = curIdx < 0 ? 0 : (curIdx + 1) % len;
		else if (e.key === 'ArrowUp') nextIdx = curIdx < 0 ? len - 1 : (curIdx - 1 + len) % len;
		else if (e.key === 'Home') nextIdx = 0;
		else if (e.key === 'End') nextIdx = len - 1;
		else {
			if (menuTypeahead.handleKey(e)) e.preventDefault();
			return;
		}
		e.preventDefault();
		menuFocusIdx = nextIdx;
		els[nextIdx]?.focus();
	}
</script>

<div
	data-webmcp-owned
	data-event-calendar-part="header"
	class={classes.header({
		...chrome,
		class:
			cal.stickyHeader && cal.scrollMode === 'page'
				? 'sticky top-[var(--event-calendar-sticky-offset)] z-40'
				: undefined
	})}
>
	{#if cal.renderers.header}
		<Slot
			render={cal.renderers.header}
			payload={{
				...cal.snapshot,
				previous: previousPart,
				today: todayPart,
				next: nextPart,
				title: titlePart,
				viewSwitcher: viewSwitcherPart,
				datePicker: datePickerPart,
				actions: actionsPart
			}}
		/>
	{:else}
		<div role="group" data-event-calendar-part="navigation" class={classes.navigation(chrome)}>
			<div role="group" class="inline-flex items-center">
				{@render previousPart()}{@render nextPart()}
			</div>
			{@render todayPart()}
		</div>
		{@render titlePart()}{@render datePickerPart()}{@render viewSwitcherPart()}{@render actionsPart()}
	{/if}
</div>

<span class="sr-only" aria-live="polite">
	{msgs.eventCalendarViewAnnouncement(cal.viewLabel())}
</span>

{#snippet navBtn(icon: typeof caretLeftIcon, label: string, onclick: () => void)}
	<Button
		type="button"
		prefix={icon}
		{label}
		squared
		size="small"
		variant="ghost"
		color="neutral"
		{disabled}
		{onclick}
	/>
{/snippet}
{#snippet previousPart()}{@render navBtn(
		cal.direction === 'rtl' ? caretRightIcon : caretLeftIcon,
		msgs.eventCalendarPrevious,
		cal.previous
	)}{/snippet}
{#snippet nextPart()}{@render navBtn(
		cal.direction === 'rtl' ? caretLeftIcon : caretRightIcon,
		msgs.eventCalendarNext,
		cal.next
	)}{/snippet}
{#snippet todayPart()}<Button
		type="button"
		size="small"
		variant="outline"
		{disabled}
		onclick={cal.today}
	>
		{msgs.eventCalendarToday}
	</Button>{/snippet}
{#snippet titlePart()}
	<div
		role="status"
		data-event-calendar-part="title"
		class={classes.title(chrome)}
		aria-live="polite"
		aria-label={msgs.eventCalendarRangeAnnouncement(profile.title)}
	>
		{profile.title}
	</div>
{/snippet}

{#snippet viewBtns(menu: boolean, close?: (reason?: 'trigger-press') => void)}
	{#each cal.enabledViews as v, i (v)}
		{@const sel = v === cal.view}
		<button
			type="button"
			role={menu ? 'menuitemradio' : 'radio'}
			aria-checked={sel}
			tabindex={menu ? (disabled || i !== menuFocusIdx ? -1 : 0) : disabled || !sel ? -1 : 0}
			data-value={v}
			data-selected={sel ? 'true' : 'false'}
			{disabled}
			class={menu
				? [
						'state-layer px-sm py-xs focus-visible:ring-focus/50 flex w-full cursor-pointer items-center justify-between rounded-sm text-start text-xs outline-none focus-visible:ring-2',
						sel ? 'bg-color-muted/40 text-neutral font-medium' : 'text-neutral/80'
					]
				: [
						'h-control-sm gap-xs px-md rounded-md-concentric focus-visible:ring-focus/50 duration-normal relative z-10 inline-flex cursor-pointer items-center justify-center text-xs font-medium whitespace-nowrap transition-colors outline-none select-none focus-visible:ring-2 focus-visible:ring-inset disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
						sel
							? 'lift-1 bg-[color:var(--segmented-indicator-fill,var(--color-selected,var(--color)))] text-[color:var(--segmented-indicator-ink,var(--color-selected-contrast,var(--color-contrast)))] hover:text-[color:var(--segmented-indicator-ink,var(--color-selected-contrast,var(--color-contrast)))]'
							: 'hover:text-neutral text-[color:var(--segmented-ink,color-mix(in_oklab,var(--color-neutral)_70%,transparent))]'
					]}
			onfocus={menu ? () => (menuFocusIdx = i) : undefined}
			onclick={() => {
				cal.setView(v);
				close?.('trigger-press');
			}}
			onkeydown={menu
				? undefined
				: (e) =>
						!disabled &&
						cal.enabledViews.length > 1 &&
						onKeyNav(e, '[role="radio"]', cal.direction === 'rtl', (n) =>
							cal.setView(cal.enabledViews[n])
						)}
		>
			{cal.viewLabel(v)}
		</button>
	{/each}
{/snippet}

{#snippet viewSwitcherPart()}
	<div data-event-calendar-part="view-switcher" class={classes.viewSwitcher(chrome)}>
		<div
			role="radiogroup"
			aria-label={msgs.eventCalendarViewSwitcher}
			aria-orientation="horizontal"
			aria-disabled={disabled || undefined}
			data-color={resolvedColor}
			class={[
				'gap-micro p-xs relative isolate hidden w-fit max-w-full items-center overflow-visible rounded-[var(--segmented-radius,var(--radius-md))] bg-[color:var(--segmented-fill,var(--color-surface-recessed))] @[40rem]/event-calendar:inline-flex [&>*]:[--radius-parent:var(--segmented-radius,var(--radius-md))]',
				disabled && 'opacity-50'
			]}
		>
			{@render viewBtns(false)}
		</div>
		<div class="@[40rem]/event-calendar:hidden">
			<Button
				bind:ref={menuAnchor}
				type="button"
				size="small"
				variant="outline"
				suffix={caretDownIcon}
				label={msgs.eventCalendarViewMenu}
				haspopup="menu"
				expanded={menuOpen}
				controls={menuId}
				{disabled}
				{@attach (el: HTMLElement) => {
					el.addEventListener('keydown', onMenuTriggerKeydown);
					return () => el.removeEventListener('keydown', onMenuTriggerKeydown);
				}}
				onclick={() => {
					menuOpenTarget = 'first';
					menuFocusIdx = 0;
					menuOpen = !menuOpen;
				}}
			>
				{cal.viewLabel()}
			</Button>
			<EventCalendarPopover
				bind:open={menuOpen}
				bind:panel={menuPanel}
				anchor={menuAnchor}
				kind="menu"
				placement="bottom-end"
				dir={cal.direction}
				focusOnOpen={(node) => {
					const items = [
						...node.querySelectorAll<HTMLElement>('[role="menuitemradio"]:not(:disabled)')
					];
					if (!items.length) return node;
					const idx = menuOpenTarget === 'last' ? items.length - 1 : 0;
					menuFocusIdx = idx;
					return items[idx] ?? node;
				}}
				restoreFocus="always"
			>
				{#snippet children({ close })}
					<div
						id={menuId}
						role="menu"
						tabindex="-1"
						aria-label={msgs.eventCalendarViewMenu}
						class="gap-xs p-xs grid min-w-36 outline-none"
						onkeydown={(e) => onMenuKeydown(e, close)}
					>
						{@render viewBtns(true, close)}
					</div>
				{/snippet}
			</EventCalendarPopover>
		</div>
	</div>
{/snippet}

{#snippet datePickerPart()}
	{#if cal.showDatePicker}
		<div class="inline-flex">
			<Button
				bind:ref={pickerAnchor}
				type="button"
				squared
				size="small"
				variant="ghost"
				color="neutral"
				prefix={calendarIcon}
				label={msgs.eventCalendarChooseDate}
				haspopup="dialog"
				expanded={pickerOpen}
				controls={pickerId}
				{disabled}
				onclick={() => {
					cal.refreshNow();
					if (!pickerOpen) syncPickerMonth();
					pickerOpen = !pickerOpen;
				}}
			/>
			<EventCalendarPopover
				bind:open={pickerOpen}
				bind:panel={pickerPanel}
				id={pickerId}
				role="dialog"
				ariaLabel={msgs.eventCalendarChooseDate}
				anchor={pickerAnchor}
				placement="bottom-start"
				dir={cal.direction}
				focusOnOpen={(node) =>
					node.querySelector<HTMLElement>('[data-date][tabindex="0"]') ??
					getFirstTabbable(node) ??
					node}
				restoreFocus="always"
				tabBridge
				class="p-sm"
			>
				{#snippet children({ close })}
					{#if CalendarPicker}
						{@const bounds = D.jumpBounds(cal.validRange, cal.timeZone, D.maxProfileAnchor(cal))}
						<CalendarPicker
							type="calendar"
							value={D.toJumpDate(D.getZonedDay(cal.date, cal.timeZone))}
							weekStartsOn={cal.weekStartsOn}
							today={D.jumpToday(cal.todayInstant, cal.timeZone)}
							locale={cal.locale}
							minDate={bounds.minDate}
							maxDate={bounds.maxDate}
							disabledDates={D.jumpDisabledDates(pickerYear, pickerMonth, D.getHiddenWeekdays(cal))}
							label={msgs.eventCalendarChooseDate}
							{disabled}
							onViewChange={({ startYear, startMonth }) => {
								pickerYear = startYear;
								pickerMonth = startMonth;
							}}
							onValueChange={(d) => {
								if (!d) return;
								cal.goTo(D.fromJumpDate(d));
								close('trigger-press');
							}}
						/>
					{/if}
				{/snippet}
			</EventCalendarPopover>
		</div>
	{/if}
{/snippet}

{#snippet actionsPart()}
	{#if cal.renderers.actions}
		<div data-event-calendar-part="actions" class={classes.actions(chrome)}>
			<Slot render={cal.renderers.actions} payload={cal.snapshot} />
		</div>
	{/if}
{/snippet}
