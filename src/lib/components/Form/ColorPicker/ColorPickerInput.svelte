<script lang="ts">
	import { untrack } from 'svelte';
	import { boundDefault } from '$lib/utils/state.svelte.js';
	import Field from '../Field/Field.svelte';
	import FieldHiddenInputs from '../Field/FieldHiddenInputs.svelte';
	import { resolveControlId } from '../Field/field.aria.js';
	import { createInputField } from '../Field/inputField.js';
	import ColorPicker from './ColorPicker.svelte';
	import type { ColorPickerInputProps } from './colorPicker.props.js';

	let {
		defaultValue = null,
		value = $bindable(),
		errors = $bindable([]),
		focused = $bindable(false),
		theme,
		format,
		size,
		i18n,
		id: idProp,
		...rest
	}: ColorPickerInputProps = $props();
	if (value === undefined) value = untrack(() => boundDefault(defaultValue));

	const generatedId = $props.id();
	const id = untrack(() => resolveControlId(idProp, undefined, generatedId));

	const field = createInputField<'color'>(
		() => rest,
		{
			id,
			type: 'color'
		},
		{
			value: [() => value, (v: string | null | undefined) => (value = v ?? null)],
			errors: [() => errors, (v) => (errors = v)],
			focused: [() => focused, (v) => (focused = v)]
		}
	);
</script>

<Field as="fieldset" {field} {size} theme={theme?.field} {...rest}>
	<FieldHiddenInputs {field} value={field.value} />
	<ColorPicker
		value={field.value ?? undefined}
		onValueChange={(v) => {
			field.value = v;
		}}
		{format}
		{size}
		{i18n}
		disabled={field.disabled}
		readOnly={field.readOnly}
		theme={theme?.picker}
	/>
</Field>
