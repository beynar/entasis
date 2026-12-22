<script lang="ts">
	import { inputValue } from '$lib/utils/inputValue.svelte.js';
	import { untrack } from 'svelte';
	import { boundDefault } from '$lib/utils/state.svelte.js';
	import Field from '../Field/Field.svelte';
	import { createFieldState } from '../Field/field.state.svelte.js';
	import { resolveControlId } from '../Field/field.aria.js';
	import type { TextInputProps } from './textInput.props.js';
	import { useTextInputTheme } from './textInput.theme.js';

	let {
		defaultValue = null,
		value = $bindable(),
		errors = $bindable([]),
		focused = $bindable(false),
		required = false,
		placeholder = '',
		theme,
		disabled,
		readOnly,
		messages,
		name,
		onValidate,
		visible,
		onValueChange,
		type = 'text',
		inputAttrs,
		id: idProp,
		...rest
	}: TextInputProps = $props();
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
		get type() {
			return type;
		}
	});

	const text = inputValue(
		() => field.value ?? '',
		(input) => field.setValue(input.value)
	);
	const classes = $derived(useTextInputTheme(theme));
</script>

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
