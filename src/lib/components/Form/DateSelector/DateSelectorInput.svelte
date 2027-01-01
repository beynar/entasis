<script lang="ts" generics="Mode extends DateSelectorInputMode">
	import { untrack } from 'svelte';
	import { boundDefault } from '$lib/utils/state.svelte.js';
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	import { toFormDays } from '../Calendar/calendar.dates.js';
	import Field from '../Field/Field.svelte';
	import FieldHiddenInputs from '../Field/FieldHiddenInputs.svelte';
	import { createInputField } from '../Field/inputField.js';
	import type { FieldValue } from '../Field/field.js';
	import DateSelector from './DateSelector.svelte';
	import type {
		DateSelectorInputMode,
		DateSelectorInputProps,
		DateSelectorValue
	} from './dateSelector.props.js';

	type FieldType = Mode extends 'date' ? 'date' : 'calendar-range';

	let {
		defaultValue = null,
		value = $bindable(),
		errors = $bindable([]),
		focused = $bindable(false),
		defaultOpen = false,
		open = $bindable(),
		onOpenChange,
		mode = 'date' as Mode,
		granularity,
		theme,
		closeOnSelect,
		presets,
		trigger,
		position,
		offset,
		mobileSheet,
		view,
		weekStartsOnMonday,
		weekdayLength,
		locale,
		minDate,
		maxDate,
		disabledDates,
		calendarLabel,
		id: selectorId,
		calendarTheme,
		size,
		...rest
	}: DateSelectorInputProps<Mode> = $props();
	if (value === undefined) value = untrack(() => boundDefault(defaultValue));

	const openState = createBindableValue(
		() => open,
		(nextOpen) => {
			open = nextOpen;
		},
		() => defaultOpen
	);

	// The author's `id` names the selector popover, as on DateSelector; the field keeps its own.
	const id = $props.id();

	const field = createInputField<FieldType>(
		() => rest,
		{
			id,
			onValueChange: (nextValue) => {
				rest.onValueChange?.(nextValue as Parameters<NonNullable<typeof rest.onValueChange>>[0]);
			},
			get type() {
				return (mode === 'date' ? 'date' : 'calendar-range') as FieldType;
			}
		},
		{
			value: [
				() => value as unknown as FieldValue<FieldType> | null,
				(nextValue) => (value = nextValue as typeof value)
			],
			errors: [() => errors, (v) => (errors = v)],
			focused: [() => focused, (v) => (focused = v)]
		}
	);

	// The selector panel is portaled, so focus moving into it looks like a focus
	// loss from here. Treat "popover open" as focused alongside real focus-within.
	let focusWithin = $state(false);
	$effect(() => {
		field.focused = focusWithin || openState.value;
	});
</script>

<Field as="fieldset" {field} {size} theme={theme?.field} {...rest}>
	<FieldHiddenInputs {field} value={toFormDays(field.value)} />
	<!-- display:contents wrapper: zero layout impact, catches bubbled focus on the trigger. -->
	<div
		class="contents"
		onfocusin={() => (focusWithin = true)}
		onfocusout={(e) => {
			if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) {
				focusWithin = false;
			}
		}}
	>
		<DateSelector
			{mode}
			{granularity}
			value={field.value as unknown as DateSelectorValue<Mode>}
			onValueChange={(nextValue: DateSelectorValue<Mode>) => {
				field.value = nextValue as unknown as FieldValue<FieldType>;
			}}
			bind:open={openState.value}
			{onOpenChange}
			{closeOnSelect}
			{presets}
			{trigger}
			{position}
			{offset}
			{mobileSheet}
			{view}
			{weekStartsOnMonday}
			{weekdayLength}
			{locale}
			{minDate}
			{maxDate}
			{disabledDates}
			{calendarLabel}
			id={selectorId}
			disabled={field.disabled}
			readOnly={field.readOnly}
			theme={theme?.selector}
			{calendarTheme}
		/>
	</div>
</Field>
