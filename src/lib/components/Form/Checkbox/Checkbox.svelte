<script lang="ts">
	import { untrack } from 'svelte';
	import { boundDefault } from '$lib/utils/state.svelte.js';
	import Field from '../Field/Field.svelte';
	import { resolveControlId } from '../Field/field.aria.js';
	import { createFieldState } from '../Field/field.state.svelte.js';
	import CheckboxLine from '../CheckboxesInput/CheckboxLine.svelte';
	import { continueFormFromChoice } from '../CheckboxesInput/choiceEnter.js';
	import FieldHiddenInputs from '../Field/FieldHiddenInputs.svelte';
	import { useCheckboxesInputTheme } from '../CheckboxesInput/checkboxesInput.theme.js';
	import type { CheckboxProps } from './checkbox.props.js';

	let {
		defaultValue = false,
		value = $bindable(),
		errors = $bindable([]),
		focused = $bindable(false),
		required = false,
		mode = 'normal',
		indeterminate = false,
		theme,
		disabled,
		readOnly,
		messages,
		name,
		onValidate,
		visible,
		onValueChange,
		label,
		description,
		labelPosition,
		size = 'normal',
		inputAttrs,
		inputValue = 'true',
		id: idProp,
		...rest
	}: CheckboxProps = $props();
	if (value === undefined) value = untrack(() => boundDefault(defaultValue));

	const generatedId = $props.id();
	const id = untrack(() => resolveControlId(idProp, inputAttrs, generatedId));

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
		onValueChange: (checked) => {
			onValueChange?.(checked);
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
		onValidate: (checked) => {
			if (required && !checked) return true;
			return onValidate?.(checked) || false;
		},
		get name() {
			return name;
		},
		set name(v: string | undefined) {
			name = v;
		},
		get visible() {
			return visible;
		},
		type: 'checkbox'
	});

	const componentTheme = $derived(useCheckboxesInputTheme(theme));

	const setChecked = (checked: boolean) => {
		if (field.disabled) return;
		field.value = checked;
	};
</script>

<Field
	{field}
	{labelPosition}
	label={labelPosition ? label : undefined}
	description={labelPosition ? description : undefined}
	class={componentTheme.root({ mode })}
	{size}
	theme={{
		...theme,
		inputContainer: {
			...theme?.inputContainer,
			base: componentTheme.checkboxesInputContainer({
				mode,
				class: theme?.inputContainer?.base,
				disabled: field.disabled
			})
		}
	}}
	{...rest}
>
	<CheckboxLine
		attrs={inputAttrs}
		bind:ref={field.node}
		id={field.id}
		checked={!!field.value}
		{indeterminate}
		disabled={field.disabled}
		readOnly={field.readOnly}
		{mode}
		{size}
		standalone
		label={labelPosition ? undefined : label}
		description={labelPosition ? undefined : description}
		classes={componentTheme}
		onCheckedChange={setChecked}
		onFocus={() => (field.focused = true)}
		onBlur={() => (field.focused = false)}
		onEnter={(event) => continueFormFromChoice(event, field)}
	/>
	<!-- Beside the button, not inside it: a button may not contain interactive content. -->
	<FieldHiddenInputs {field} checked={!!field.value} value={inputValue} />
</Field>
