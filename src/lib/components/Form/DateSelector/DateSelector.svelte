<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';
	import { LazyModule } from '$lib/utils/lazyModule.svelte.js';

	const I18N = {
		calendarWeekLabel: en.calendarWeekLabel,
		chooseDates: en.chooseDates,
		presetDates: en.presetDates
	};
	// The calendar is in the panel, which most fields never open.
	const calendar = /* @__PURE__ */ new LazyModule(
		() => import('../Calendar/CalendarPrimitive.svelte')
	);
</script>

<script lang="ts" generics="Mode extends DateSelectorMode">
	import { useI18nLocale } from '$lib/i18n/context.svelte.js';
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	import Button from '$lib/components/Button/Button.svelte';
	import { calendarBlankIcon } from '$lib/components/Icons/calendarBlank.js';
	import Popover from '$lib/components/Popover/Popover.svelte';
	import {
		getCalendarDateKey,
		type CalendarType,
		type CalendarValue
	} from '../Calendar/calendar.dates.js';
	import { formatPeriod, getPeriodEnd, getPeriodStart } from '../Calendar/calendar.periods.js';
	import type {
		DateSelectorMode,
		DateSelectorProps,
		DateSelectorValue
	} from './dateSelector.props.js';
	import { useDateSelectorTheme } from './dateSelector.theme.js';

	let {
		mode = 'date' as Mode,
		granularity = 'day',
		defaultValue = (mode === 'multiple' ? [] : null) as DateSelectorProps<Mode>['value'],
		value = $bindable(),
		defaultOpen = false,
		open = $bindable(),
		onOpenChange,
		closeOnSelect = false,
		presets = [],
		trigger,
		position = 'bottom-start',
		offset,
		mobileSheet = false,
		focusOnClose,
		view = 'single',
		weekStartsOnMonday = true,
		weekdayLength = 'narrow',
		locale: localeProp,
		minDate,
		maxDate,
		disabledDates = [],
		disabled = false,
		readOnly = false,
		calendarLabel,
		i18n,
		id,
		class: className,
		onValueChange,
		theme,
		calendarTheme
	}: DateSelectorProps<Mode> = $props();
	const valueState = createBindableValue(
		() => value,
		(nextValue) => {
			value = nextValue;
		},
		() => defaultValue
	);

	const openState = createBindableValue(
		() => open,
		(nextOpen) => {
			open = nextOpen;
		},
		() => defaultOpen
	);

	const classes = $derived(useDateSelectorTheme(theme));
	const t = $derived(useScopedI18n(I18N, i18n));
	const locale = $derived(localeProp ?? useI18nLocale());
	const calendarType = $derived(
		(mode === 'date'
			? 'calendar'
			: mode === 'range'
				? 'calendar-range'
				: 'calendar-multiple') as CalendarType
	);
	const weekStartsOn = $derived(weekStartsOnMonday ? 1 : 0);
	// The default trigger is a form control, so it must display its value — a
	// static label would leave the field looking empty after a selection.
	const formatDay = (date: Date) =>
		formatPeriod(date, granularity, { locale, weekStartsOn, weekLabel: t.calendarWeekLabel });
	const defaultTriggerLabel = $derived.by(() => {
		if (mode === 'date') {
			const date = valueState.value as Date | null;
			return date ? formatDay(date) : t.chooseDates;
		}
		if (mode === 'range') {
			const range = valueState.value as [Date | null, Date | null] | null;
			if (!range || (!range[0] && !range[1])) return t.chooseDates;
			const side = (date: Date | null) => (date ? formatDay(date) : '…');
			return `${side(range[0])} – ${side(range[1])}`;
		}
		const dates = valueState.value as Date[] | undefined;
		return dates?.length ? dates.map(formatDay).join(', ') : t.chooseDates;
	});
	const resolvedTrigger = $derived(
		trigger === undefined
			? {
					content: defaultTriggerLabel,
					suffix: calendarBlankIcon,
					disabled
				}
			: typeof trigger === 'object' && trigger !== null
				? { ...trigger, disabled: disabled || trigger.disabled }
				: trigger
	);
	const mergedCalendarTheme = $derived({
		...calendarTheme,
		root: {
			...calendarTheme?.root,
			base: classes.calendar({ class: calendarTheme?.root?.base })
		}
	});

	// A period is its first day; a range ends on its last period's last day.
	const periodStart = (date: Date) => getPeriodStart(date, granularity, weekStartsOn);
	const periodEnd = (date: Date) => getPeriodEnd(date, granularity, weekStartsOn);

	function normalizeValue(nextValue: DateSelectorValue<Mode>): DateSelectorValue<Mode> {
		if (mode === 'date') {
			const date = nextValue as Date | null;
			return (date ? periodStart(date) : null) as DateSelectorValue<Mode>;
		}
		if (mode === 'range') {
			const range = nextValue as [Date | null, Date | null] | null;
			return (
				range
					? [range[0] ? periodStart(range[0]) : null, range[1] ? periodEnd(range[1]) : null]
					: null
			) as DateSelectorValue<Mode>;
		}
		const dates = (nextValue as Date[])
			.map(periodStart)
			.sort((first, second) => first.getTime() - second.getTime());
		if (granularity === 'day') return dates as DateSelectorValue<Mode>;
		// Two days of one period are one selected period.
		return dates.filter(
			(date, index) =>
				index === 0 || getCalendarDateKey(date) !== getCalendarDateKey(dates[index - 1])
		) as DateSelectorValue<Mode>;
	}

	function commitValue(nextValue: DateSelectorValue<Mode>, isSelectionComplete = true) {
		if (disabled || readOnly) return;
		const normalizedValue = normalizeValue(nextValue);
		if (!isValueSelected(normalizedValue)) {
			valueState.value = normalizedValue;
			onValueChange?.(normalizedValue);
		}
		if (closeOnSelect && isSelectionComplete) setOpen(false);
	}

	function setOpen(nextOpen: boolean) {
		if (openState.value === nextOpen || (disabled && nextOpen)) return;
		openState.value = nextOpen;
		onOpenChange?.(nextOpen);
	}

	function handleCalendarChange(nextValue: CalendarValue<CalendarType>) {
		const isSelectionComplete =
			mode !== 'range' ||
			(mode === 'range' &&
				!!(nextValue as [Date | null, Date | null] | null)?.[0] &&
				!!(nextValue as [Date | null, Date | null] | null)?.[1]);
		commitValue(nextValue as DateSelectorValue<Mode>, isSelectionComplete);
	}

	function isValueSelected(presetValue: DateSelectorValue<Mode>) {
		if (mode === 'date') {
			const currentDate = valueState.value as Date | null | undefined;
			const presetDate = presetValue as Date | null;
			return currentDate && presetDate
				? getCalendarDateKey(currentDate) === getCalendarDateKey(presetDate)
				: currentDate === presetDate;
		}

		if (mode === 'range') {
			const currentRange = valueState.value as [Date | null, Date | null] | null | undefined;
			const presetRange = presetValue as [Date | null, Date | null] | null;
			if (!currentRange || !presetRange) return currentRange === presetRange;
			return currentRange.every((date, index) => {
				const presetDate = presetRange[index];
				return date && presetDate
					? getCalendarDateKey(date) === getCalendarDateKey(presetDate)
					: date === presetDate;
			});
		}

		const currentDates = (valueState.value as Date[] | undefined) ?? [];
		const presetDates = presetValue as Date[];
		if (currentDates.length !== presetDates.length) return false;
		const currentKeys = currentDates.map(getCalendarDateKey).sort();
		const presetKeys = presetDates.map(getCalendarDateKey).sort();
		return currentKeys.every((dateKey, index) => dateKey === presetKeys[index]);
	}
</script>

<Popover
	{id}
	open={openState.value}
	onOpenChange={setOpen}
	contents={calendar}
	label={calendarLabel ?? t.chooseDates}
	{position}
	{offset}
	{mobileSheet}
	{focusOnClose}
	mobileSheetSizeTransition={false}
	trigger={resolvedTrigger}
	class={classes.popover({ class: className })}
>
	<div class={classes.root({ withPresets: presets.length > 0, view })}>
		{#if presets.length > 0}
			<div class={classes.presets()} aria-label={t.presetDates}>
				{#each presets as preset (preset.label)}
					<Button
						type="button"
						variant={isValueSelected(normalizeValue(preset.value)) ? 'soft' : 'ghost'}
						size="small"
						fullWidth
						disabled={disabled || readOnly}
						class={classes.preset()}
						onclick={() => commitValue(preset.value)}
					>
						{preset.label}
					</Button>
				{/each}
			</div>
		{/if}

		{#if calendar.current}
			{@const CalendarPrimitive = calendar.current.default}
			<CalendarPrimitive
				type={calendarType}
				{granularity}
				value={valueState.value as CalendarValue<CalendarType>}
				{view}
				{weekStartsOnMonday}
				{weekdayLength}
				{locale}
				{minDate}
				{maxDate}
				{disabledDates}
				{disabled}
				{readOnly}
				label={calendarLabel ?? t.chooseDates}
				theme={mergedCalendarTheme}
				onValueChange={handleCalendarChange}
			/>
		{/if}
	</div>
</Popover>
