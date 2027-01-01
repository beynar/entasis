<script lang="ts">
	// The whole input around its editor: the field, its label and its messages, the value it submits.
	// The editor is handed in, so that a form can show this at once and fetch the editor after it.
	import { setContext, untrack, type Component } from 'svelte';
	import { useDefaultDensity } from '$lib/components/Theme/theme.state.svelte.js';
	import { boundDefault } from '$lib/utils/state.svelte.js';
	import { fieldTheme } from '../Field/fieldTheme.js';
	import Field from '../Field/Field.svelte';
	import { resolveControlId } from '../Field/field.aria.js';
	import FieldHiddenInputs from '../Field/FieldHiddenInputs.svelte';
	import { createInputField } from '../Field/inputField.js';
	import type { FieldState } from '../Field/field.state.svelte.js';
	import type { JsonEditorBodyProps, JsonEditorCheck } from './JsonEditorBody.svelte';
	import type { JsonEditorProps } from './jsonEditor.props.js';
	import { initialJsonValue } from './jsonEditor.schema.js';
	import { useJsonEditorTheme } from './jsonEditor.theme.js';

	let {
		editor: Editor,
		defaultValue = null,
		value = $bindable(),
		errors = $bindable([]),
		focused = $bindable(false),
		mode = $bindable('tree'),
		api = $bindable(),
		schema,
		onModeChange,
		onIssuesChange,
		validationMode,
		size = 'small',
		density: densityProp,
		controls,
		typeIcons,
		expandDepth,
		descriptions,
		keyWidth,
		i18n,
		theme,
		tool,
		id: idProp,
		...rest
	}: JsonEditorProps & {
		editor: Component<JsonEditorBodyProps, object, 'api' | 'check'>;
	} = $props();

	const density = $derived(useDefaultDensity(densityProp));

	if (value === undefined) {
		value = untrack(() => boundDefault(defaultValue ?? initialJsonValue(schema) ?? null));
	}

	const generatedId = $props.id();
	const id = untrack(() => resolveControlId(idProp, undefined, generatedId));
	const classes = $derived(useJsonEditorTheme(theme));

	// The editor replaces it with its own, which checks the schema first.
	let check = $state.raw<JsonEditorCheck>((next) => rest.onValidate?.(next));

	const field: FieldState<'json'> = createInputField<'json'>(
		() => rest,
		{
			id,
			onValueChange: (next) => {
				rest.onValueChange?.(next ?? null);
			},
			get onValidate() {
				return check;
			},
			get validationMode() {
				return validationMode;
			},
			type: 'json'
		},
		{
			value: [() => value, (next) => (value = next)],
			errors: [() => errors, (v) => (errors = v)],
			focused: [() => focused, (v) => (focused = v)]
		}
	);

	// The controls of the rows belong to this editor, not to a Form around it: only the whole value
	// is a field of that Form.
	setContext('form', undefined);

	const hiddenValue = $derived(
		field.value === null || field.value === undefined ? null : JSON.stringify(field.value)
	);
</script>

<Field
	as="fieldset"
	{field}
	{size}
	{density}
	{validationMode}
	theme={fieldTheme(theme, classes.inputContainer, {})}
	{...rest}
>
	<FieldHiddenInputs {field} value={hiddenValue} />
	<Editor
		{id}
		{field}
		label={rest.label}
		onValidate={rest.onValidate}
		bind:api
		bind:check
		{mode}
		onModeChange={(next) => {
			mode = next;
			onModeChange?.(next);
		}}
		{schema}
		{onIssuesChange}
		{validationMode}
		{size}
		{density}
		{controls}
		{typeIcons}
		{expandDepth}
		{descriptions}
		{keyWidth}
		{i18n}
		{theme}
		{tool}
	/>
</Field>
