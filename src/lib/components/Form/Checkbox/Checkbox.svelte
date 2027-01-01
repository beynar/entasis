<script lang="ts">
	import { untrack } from 'svelte';
	import { boundDefault } from '$lib/utils/state.svelte.js';
	import { fieldTheme } from '../Field/fieldTheme.js';
	import Field from '../Field/Field.svelte';
	import { resolveControlId } from '../Field/field.aria.js';
	import { createInputField } from '../Field/inputField.js';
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
		mode = 'normal',
		indeterminate = false,
		theme,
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

	const field = createInputField(
		() => rest,
		{
			id,
			onValidate: (checked) => {
				if (rest.required && !checked) return true;
				return rest.onValidate?.(checked) || false;
			},
			type: 'checkbox'
		},
		{
			value: [() => value, (v) => (value = v)],
			errors: [() => errors, (v) => (errors = v)],
			focused: [() => focused, (v) => (focused = v)]
		}
	);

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
	theme={fieldTheme(theme, componentTheme.checkboxesInputContainer, {
		mode,
		disabled: field.disabled
	})}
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
