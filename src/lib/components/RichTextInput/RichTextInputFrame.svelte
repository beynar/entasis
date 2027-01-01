<script lang="ts" module>
	import type { Component } from 'svelte';
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = { aiComposerPlaceholder: en.aiComposerPlaceholder };
</script>

<script lang="ts">
	// The whole input around its editor: the field, its label and its messages, the value it submits.
	// The editor is handed in, so that a form can show this at once and fetch the editor after it.
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	import Field from '../Form/Field/Field.svelte';
	import { createFieldState } from '../Form/Field/field.state.svelte.js';
	import type { RichTextInputEditorProps } from './RichTextInputEditor.svelte';
	import type { RichTextInputProps } from './richTextInput.props.js';
	import { useRichTextInputTheme } from './richTextInput.theme.js';

	type Props = RichTextInputProps & {
		editor: Component<RichTextInputEditorProps, object, 'ref' | 'api'>;
		api?: RichTextInputEditorProps['api'];
	};

	let {
		editor: Editor,
		api = $bindable(),
		id: idProp,
		defaultValue = '',
		value = $bindable<string | null>(),
		ref = $bindable<HTMLElement | null>(null),
		errors = $bindable([]),
		focused = $bindable(false),
		required = false,
		name,
		onValidate,
		validationMode,
		validationDebounce,
		visible,
		triggers,
		onSuggestionOpen,
		onSuggestionClose,
		onSuggestionQueryChange,
		onSuggestionHighlightChange,
		onValueChange,
		onSubmitShortcut,
		submitShortcut,
		toolbar,
		standalone = false,
		maxHeight,
		formats,
		disabled = false,
		readOnly,
		messages,
		placeholder,
		size = 'normal',
		toolbarClass,
		class: className,
		theme,
		header,
		label,
		actions,
		description,
		helper,
		footer,
		prefix,
		suffix,
		error,
		errorsContainer,
		fieldAttrs,
		...attachments
	}: Props = $props();
	const t = $derived(useScopedI18n(I18N));
	const valueState = createBindableValue(
		() => value,
		(nextValue) => (value = nextValue),
		() => defaultValue
	);

	const generatedId = $props.id();
	const field = createFieldState({
		get id() {
			return idProp ?? generatedId;
		},
		get value() {
			return valueState.value ?? '';
		},
		set value(nextValue: string | null) {
			valueState.value = nextValue ?? '';
		},
		get errors() {
			return errors;
		},
		set errors(nextErrors: string[] | boolean) {
			errors = nextErrors;
		},
		get focused() {
			return focused;
		},
		set focused(nextFocused: boolean) {
			focused = nextFocused;
		},
		get disabled() {
			return disabled;
		},
		set disabled(nextDisabled: boolean | undefined) {
			disabled = nextDisabled ?? false;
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
		get validationMode() {
			return validationMode;
		},
		get validationDebounce() {
			return validationDebounce;
		},
		get name() {
			return name;
		},
		get onValidate() {
			return onValidate;
		},
		get visible() {
			return visible;
		},
		type: 'rich-text'
	});

	const classes = $derived(useRichTextInputTheme(theme));
</script>

{#snippet inside()}
	<Editor
		{field}
		bind:ref
		bind:api
		{triggers}
		{onSuggestionOpen}
		{onSuggestionClose}
		{onSuggestionQueryChange}
		{onSuggestionHighlightChange}
		{onValueChange}
		{onSubmitShortcut}
		{submitShortcut}
		{toolbar}
		{standalone}
		{maxHeight}
		{formats}
		placeholder={placeholder ?? t.aiComposerPlaceholder}
		{size}
		{toolbarClass}
		{theme}
	/>
{/snippet}

{#if standalone}
	<div class={className} {...fieldAttrs} {...attachments}>
		{@render inside()}
	</div>
{:else}
	<Field
		{field}
		{size}
		class={className}
		{header}
		{label}
		{actions}
		{description}
		{helper}
		{footer}
		{prefix}
		{suffix}
		{error}
		{errorsContainer}
		{fieldAttrs}
		theme={{
			...(theme || {}),
			inputContainer: {
				...(theme?.inputContainer || {}),
				base: classes.inputContainer({
					class: theme?.inputContainer?.base,
					size,
					disabled: field.disabled ?? false
				})
			}
		}}
		{...attachments}
	>
		{@render inside()}
	</Field>
{/if}

<input
	type="hidden"
	name={field.name}
	value={field.value ?? ''}
	disabled={field.disabled || undefined}
/>
