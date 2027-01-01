<script lang="ts">
	import { fieldTheme } from '../Field/fieldTheme.js';
	import { inputValue } from '$lib/utils/inputValue.svelte.js';
	import { untrack } from 'svelte';
	import { boundDefault } from '$lib/utils/state.svelte.js';
	import Field from '../Field/Field.svelte';
	import { createInputField } from '../Field/inputField.js';
	import { resolveControlId } from '../Field/field.aria.js';
	import type { TextInputProps } from './textInput.props.js';
	import { useTextInputTheme } from './textInput.theme.js';

	let {
		defaultValue = null,
		value = $bindable(),
		errors = $bindable([]),
		focused = $bindable(false),
		placeholder = '',
		theme,
		type = 'text',
		inputAttrs,
		id: idProp,
		...rest
	}: TextInputProps = $props();
	if (value === undefined) value = untrack(() => boundDefault(defaultValue));

	const generatedId = $props.id();
	const id = untrack(() => resolveControlId(idProp, inputAttrs, generatedId));

	const field = createInputField(
		() => rest,
		{
			id,
			get type() {
				return type;
			}
		},
		{
			value: [() => value, (v) => (value = v)],
			errors: [() => errors, (v) => (errors = v)],
			focused: [() => focused, (v) => (focused = v)]
		}
	);

	const text = inputValue(
		() => field.value ?? '',
		(input) => field.setValue(input.value)
	);
	const classes = $derived(useTextInputTheme(theme));
</script>

<Field
	{field}
	size={rest.size}
	theme={fieldTheme(theme, classes.inputContainer, { disabled: field.disabled, size: rest.size })}
	{...rest}
>
	<input
		{...inputAttrs}
		disabled={field.disabled}
		required={field.required}
		{type}
		{id}
		name={field.name}
		{...text}
		oninput={(event) => {
			inputAttrs?.oninput?.(event);
			if (!event.defaultPrevented) field.setValue(event.currentTarget.value);
		}}
		bind:this={field.node}
		onfocus={(event) => {
			field.focused = true;
			inputAttrs?.onfocus?.(event);
		}}
		onblur={(event) => {
			field.focused = false;
			inputAttrs?.onblur?.(event);
		}}
		{placeholder}
		class={classes.input({ disabled: field.disabled, size: rest.size })}
		{...field.ariaAttrs({ role: 'textbox', native: 'text', attrs: inputAttrs })}
	/>
</Field>
