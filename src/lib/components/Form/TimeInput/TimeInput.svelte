<script lang="ts">
	import { useTheme } from '../../Theme/theme.state.svelte.js';
	import { useI18n } from '$lib/i18n/context.svelte.js';
	import { inputValue } from '$lib/utils/inputValue.svelte.js';
	import { isCompositionKey } from '$lib/utils/keyboard.js';
	import Field from '../Field/Field.svelte';
	import { resolveControlId } from '../Field/field.aria.js';
	import { focusIntoPopup } from '../Field/focusIntoPopup.js';
	import Popover from '../../Popover/Popover.svelte';
	import TimeInputPicker from './TimeInputPicker.svelte';
	import TimeInputTrigger from './TimeInputTrigger.svelte';
	import { createFieldState } from '../Field/field.state.svelte.js';
	import type { TimeInputProps } from './timeInput.props.js';
	import { useTimeInputTheme } from './timeInput.theme.js';
	import { denormalizeTimeValue, normalizeTimeValue } from './timeInputValue.js';
	import { Maskito } from '@maskito/core';
	import {
		maskitoTimeOptionsGenerator,
		type MaskitoTimeParams,
		maskitoStringifyTime,
		maskitoParseTime
	} from '@maskito/kit';
	import { untrack } from 'svelte';
	import { boundDefault } from '$lib/utils/state.svelte.js';
	import { on } from 'svelte/events';

	let {
		defaultValue = null,
		value = $bindable(),
		errors = $bindable([]),
		focused = $bindable(false),
		as = 'millisecondSinceMidnight',
		format = 'HH:MM',
		mobileSheet = false,
		maxValues,
		minValues,
		placeholder = format,
		required = false,
		theme,
		disabled,
		readOnly,
		messages,
		name,
		onValidate,
		visible,
		onValueChange,
		id: idProp,
		...rest
	}: TimeInputProps = $props();
	if (value === undefined) value = untrack(() => boundDefault(defaultValue));

	const generatedId = $props.id();
	const id = untrack(() => resolveControlId(idProp, undefined, generatedId));
	let pickerOpen = $state(false);

	const field = createFieldState({
		id,
		get value() {
			return value;
		},
		set value(v) {
			value = v;
		},
		get errors() {
			return errors;
		},
		set errors(v: string[] | boolean) {
			errors = v;
		},
		get focused() {
			return focused;
		},
		set focused(v: boolean) {
			focused = v;
		},
		onValueChange: (v) => {
			onValueChange?.(v);
		},
		get disabled() {
			return disabled;
		},
		set disabled(v: boolean | undefined) {
			disabled = v;
		},
		get readOnly() {
			return readOnly;
		},
		get messages() {
			return messages;
		},
		get required() {
			return required;
		},
		get name() {
			return name;
		},
		set name(v: string | undefined) {
			name = v;
		},
		get onValidate() {
			return onValidate;
		},
		get visible() {
			return visible;
		},
		type: 'time'
	});

	const normalizedValue = $derived(
		value === null || value === undefined ? null : normalizeTimeValue(value, as)
	);

	const layout = useTheme();
	const t = $derived(useI18n());
	const classes = $derived(useTimeInputTheme(theme));

	const params = $derived({
		timeSegmentMaxValues: maxValues,
		timeSegmentMinValues: minValues,
		mode: format
	} satisfies MaskitoTimeParams);

	// Segment bounds constrain the mask. Passing them to the conversion functions
	// would also change the length of an hour when e.g. minutes are capped at 45.
	const clock = $derived({ mode: format });
	const columns = $derived(format.split(/[:. ]/).length as 1 | 2 | 3 | 4 | 5);
	const display = $derived(
		normalizedValue === null ? null : maskitoStringifyTime(normalizedValue, clock)
	);

	function setPickerValue(text: string) {
		const input = field.node;
		if (field.readOnly || field.disabled || !pickerOpen || !(input instanceof HTMLInputElement))
			return;
		input.value = text;
		input.dispatchEvent(new Event('input', { bubbles: true }));
	}

	// Leave incomplete text (for example "08") alone when the field loses focus.
	let typed: { value: unknown; format: typeof format; unit: typeof as } | undefined;

	const acceptInput = (input: HTMLInputElement) => {
		field.setValue(
			input.value ? denormalizeTimeValue(maskitoParseTime(input.value, clock), as) : null
		);
		typed = { value: field.value, format, unit: as };
	};
	const text = inputValue(() => display ?? '', acceptInput, { manual: true });

	const maskAction = (input: HTMLInputElement) => {
		const mask = maskitoTimeOptionsGenerator(params);
		return untrack(() => {
			const maskedElement = new Maskito(input, mask);
			const off = on(input, 'input', () => acceptInput(input));

			return () => {
				maskedElement.destroy();
				off();
			};
		});
	};

	// A value from elsewhere shows once the field has no focus, as in DateInput.
	$effect(() => {
		const next = field.value;
		const input = field.node;
		if (field.focused || !(input instanceof HTMLInputElement)) return;
		if (typed && Object.is(next, typed.value) && typed.format === format && typed.unit === as)
			return;
		typed = undefined;
		input.value = display ?? '';
	});
</script>

<Popover
	id={`${id}-time-popover`}
	bind:open={pickerOpen}
	{mobileSheet}
	mobileSheetSizeTransition={false}
	focusOnClose={() => field.node ?? true}
	position="bottom-start"
	size="small"
	label={typeof rest.label === 'string' ? rest.label : t.timePicker}
	class={mobileSheet && layout.isMobile ? undefined : classes.popover({ columns })}
>
	<TimeInputPicker
		id={`${id}-time-picker`}
		{params}
		{display}
		disabled={field.disabled || !pickerOpen}
		readOnly={field.readOnly}
		size={rest.size}
		{theme}
		onSelect={setPickerValue}
	/>
	{#snippet trigger(popover)}
		<Field
			{field}
			size={rest.size}
			theme={{
				...(theme || {}),
				inputContainer: {
					...(theme?.inputContainer || {}),
					base: classes.inputContainer({
						class: theme?.inputContainer?.base,
						disabled: field.disabled,
						size: rest.size
					})
				}
			}}
			{...rest}
			anchor={popover.reference}
		>
			<input
				data-1p-ignore
				{...field.ariaAttrs({ role: 'textbox', native: 'text' })}
				inputmode="decimal"
				{id}
				name={field.name}
				bind:this={field.node}
				bind:focused={field.focused}
				{placeholder}
				class={classes.input({ disabled: field.disabled, size: rest.size })}
				disabled={field.disabled}
				onclick={(event) => {
					if (field.disabled || event.defaultPrevented) return;
					event.currentTarget.focus({ preventScroll: true });
					popover.open();
				}}
				onkeydown={(event) => {
					// The clock button is out of the Tab order (Tab goes to the next field), so the
					// input opens the picker itself, as DateInput does.
					if (
						event.key !== 'ArrowDown' ||
						event.defaultPrevented ||
						isCompositionKey(event) ||
						field.disabled
					)
						return;
					event.preventDefault();
					if (!pickerOpen) popover.open();
					focusIntoPopup(event.currentTarget, () =>
						pickerOpen ? document.getElementById(`${id}-time-picker`) : null
					);
				}}
				{...text}
				{@attach maskAction}
			/>
			<TimeInputTrigger
				open={pickerOpen}
				disabled={field.disabled}
				controls={`${id}-time-picker`}
				size={rest.size}
				onToggle={popover.toggle}
			/>
		</Field>
	{/snippet}
</Popover>
