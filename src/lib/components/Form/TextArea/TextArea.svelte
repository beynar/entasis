<script lang="ts">
	import { fieldTheme } from '../Field/fieldTheme.js';
	import { isCompositionKey } from '$lib/utils/keyboard.js';
	import { untrack } from 'svelte';
	import { boundDefault } from '$lib/utils/state.svelte.js';
	import Field from '../Field/Field.svelte';
	import { resolveControlId } from '../Field/field.aria.js';
	import { createInputField } from '../Field/inputField.js';
	import type { TextAreaProps } from './textArea.props.js';
	import { useTextAreaTheme } from './textArea.theme.js';
	import { autosize } from './autosize.svelte.js';

	let {
		defaultValue = '',
		value = $bindable(),
		errors = $bindable([]),
		focused = $bindable(false),
		placeholder = '',
		theme,
		rows = 3,
		maxLength,
		onPressEnter,
		textareaAttrs,
		id: idProp,
		...rest
	}: TextAreaProps = $props();
	if (value === undefined) value = untrack(() => boundDefault(defaultValue));

	const generatedId = $props.id();
	const id = untrack(() => resolveControlId(idProp, textareaAttrs, generatedId));

	const field = createInputField(
		() => rest,
		{
			id,
			onValueChange: (v) => rest.onValueChange?.(v ?? ''),
			type: 'textarea'
		},
		{
			value: [() => value, (v: string | null | undefined) => (value = v || '')],
			errors: [() => errors, (v) => (errors = v)],
			focused: [() => focused, (v) => (focused = v)]
		}
	);

	const classes = $derived(useTextAreaTheme(theme));
	const textareaAutosize = autosize(() => field.value);
</script>

<Field
	{field}
	size={rest.size}
	theme={fieldTheme(theme, classes.inputContainer, { disabled: field.disabled, size: rest.size })}
	{...rest}
>
	<textarea
		{...textareaAttrs}
		maxlength={maxLength}
		disabled={field.disabled}
		{rows}
		data-1p-ignore
		{@attach textareaAutosize}
		bind:this={field.node}
		{placeholder}
		bind:value={field.value}
		onkeydown={(e) => {
			textareaAttrs?.onkeydown?.(e);
			if (e.defaultPrevented || isCompositionKey(e)) return;
			if (e.key === 'Enter' && !e.shiftKey && onPressEnter) {
				e.preventDefault();
				onPressEnter?.(field);
			}
		}}
		name={field.name}
		id={field.id}
		required={field.required}
		class={classes.input({ disabled: field.disabled, size: rest.size })}
		{...field.ariaAttrs({ role: 'textbox', native: 'text', attrs: textareaAttrs })}></textarea>
</Field>
