<script lang="ts" generics="T extends 'calendar' | 'calendar-range'">
	import { untrack } from 'svelte';
	import { boundDefault } from '$lib/utils/state.svelte.js';
	import type { CalendarInputProps } from './calendarInput.props.js';
	import Field from '../Field/Field.svelte';
	import FieldHiddenInputs from '../Field/FieldHiddenInputs.svelte';
	import { resolveControlId } from '../Field/field.aria.js';
	import { createInputField } from '../Field/inputField.js';
	import type { FieldValue } from '../Field/field.js';
	import { toFormDays } from './calendar.dates.js';
	import CalendarPrimitive from './CalendarPrimitive.svelte';
	import type { CalendarValue } from './useCalendar.svelte.js';

	let {
		defaultValue = null as CalendarInputProps<T>['value'],
		value = $bindable(),
		errors = $bindable([]),
		focused = $bindable(false),
		type = 'calendar' as T,
		granularity,
		theme,
		disabledDates = [],
		view,
		weekStartsOnMonday,
		weekStartsOn,
		today,
		weekdayLength,
		locale,
		label,
		minDate,
		maxDate,
		cell,
		buttons,
		header,
		todayBadge,
		onViewChange,
		id: idProp,
		...rest
	}: CalendarInputProps<T> = $props();
	if (value === undefined) value = untrack(() => boundDefault(defaultValue));

	const generatedId = $props.id();
	const id = untrack(() => resolveControlId(idProp, undefined, generatedId));
	type CalendarFieldValue = FieldValue<T>;

	const field = createInputField<T>(
		() => rest,
		{
			id,
			onValueChange: (v) => {
				rest.onValueChange?.(v as unknown as CalendarValue<T>);
			},
			get type() {
				return (type || 'calendar') as T;
			}
		},
		{
			value: [
				() => value as CalendarFieldValue | null,
				(nextValue: CalendarFieldValue | null | undefined) => (value = nextValue as typeof value)
			],
			errors: [() => errors, (v) => (errors = v)],
			focused: [() => focused, (v) => (focused = v)]
		}
	);
</script>

<Field as="fieldset" {field} {label} theme={theme?.field} {...rest}>
	<FieldHiddenInputs {field} value={toFormDays(field.value)} />
	<CalendarPrimitive
		onValueChange={(nextValue: CalendarValue<T>) => {
			field.value = nextValue as unknown as CalendarFieldValue;
		}}
		theme={theme?.calendar}
		value={field.value as unknown as CalendarValue<T>}
		type={type || 'calendar'}
		{granularity}
		{disabledDates}
		{minDate}
		{maxDate}
		{view}
		{weekStartsOnMonday}
		{weekStartsOn}
		{today}
		{weekdayLength}
		{locale}
		label={typeof label === 'string' ? label : undefined}
		disabled={field.disabled}
		readOnly={field.readOnly}
		{cell}
		{buttons}
		{header}
		{todayBadge}
		{onViewChange}
	/>
</Field>
