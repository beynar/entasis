<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = { aiComposerPlaceholder: en.aiComposerPlaceholder };
</script>

<script lang="ts">
	import { untrack } from 'svelte';
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	import Field from '../Form/Field/Field.svelte';
	import { createFieldState } from '../Form/Field/field.state.svelte.js';
	import { AI_COMPOSER_DEFAULT_RICH_TEXT_FORMATS } from './composer/selection-formatting.js';
	import type {
		RichTextInputItem,
		RichTextInputProps as Props,
		RichTextInputToken
	} from './richTextInput.props.js';
	import RichTextInputChrome from './RichTextInputChrome.svelte';
	import { RichTextInputState } from './richTextInput.state.svelte.js';
	import { useRichTextInputTheme } from './richTextInput.theme.js';

	let {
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
		triggers = {},
		onSuggestionOpen,
		onSuggestionClose,
		onSuggestionQueryChange,
		onSuggestionHighlightChange,
		onValueChange,
		onSubmitShortcut,
		submitShortcut = 'none',
		toolbar = 'hover',
		standalone = false,
		maxHeight = false,
		formats = AI_COMPOSER_DEFAULT_RICH_TEXT_FORMATS,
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

	const state = new RichTextInputState({
		get value() {
			return field.value ?? '';
		},
		set value(nextValue: string) {
			field.value = nextValue;
		},
		get triggers() {
			return triggers;
		},
		get onSuggestionOpen() {
			return onSuggestionOpen;
		},
		get onSuggestionClose() {
			return onSuggestionClose;
		},
		get onSuggestionQueryChange() {
			return onSuggestionQueryChange;
		},
		get onSuggestionHighlightChange() {
			return onSuggestionHighlightChange;
		},
		get onValueChange() {
			return onValueChange;
		},
		get onSubmitShortcut() {
			return onSubmitShortcut;
		},
		get submitShortcut() {
			return submitShortcut;
		},
		get toolbar() {
			return toolbar;
		},
		get formats() {
			return formats;
		},
		// A read-only editor stops editing and suggestions too; only its chrome stays enabled.
		get disabled() {
			return field.disabled || field.readOnly;
		}
	});

	const classes = $derived(useRichTextInputTheme(theme));

	export function focus() {
		state.focus();
	}
	export function clear() {
		state.clear();
	}
	export function insertText(text: string) {
		state.insertText(text);
	}
	export function insertItem(trigger: string, item: RichTextInputItem) {
		state.insertItem(trigger, item);
	}
	export function insertToken(token: RichTextInputToken) {
		state.insertToken(token);
	}

	$effect(() => {
		const rootElement = state.rootElement;
		// `ref` is write-only from here: read it untracked so the guard cannot make this
		// effect depend on the parent's binding.
		if (untrack(() => ref) !== rootElement) ref = rootElement;
		field.node = rootElement;
	});
	$effect(() => state.syncValue());
</script>

{#snippet richTextInputChrome()}
	<RichTextInputChrome
		id={field.id}
		rootElement={state.rootElement}
		value={state.initialDoc}
		plugins={state.plugins}
		bind:suggestions={state.suggestions}
		bind:selectionMenuHandle={state.selectionMenuHandle}
		{size}
		{theme}
		showFixedToolbar={state.showFixedToolbar}
		showHoverToolbar={state.showHoverToolbar}
		fixedToolbar={state.fixedToolbar}
		selectionMenu={state.selectionMenu}
		{formats}
		{toolbarClass}
		disabled={field.disabled ?? false}
		readOnly={field.readOnly}
		placeholder={placeholder ?? t.aiComposerPlaceholder}
		{standalone}
		{maxHeight}
		isEmpty={state.isEmpty}
		onAttach={state.attachEditor}
		onPaste={state.paste}
		onFocus={() => (field.focused = true)}
		onBlur={() => (field.focused = false)}
		onPressBelowContent={state.focusEnd}
		menu={state.menu}
		caretAnchor={state.caretAnchor}
		suggestionGroups={state.suggestionGroups}
		suggestionTitle={state.suggestionTitle}
		suggestionStatus={state.suggestionStatus}
		suggestionError={state.suggestionError}
		suggestionEmpty={state.suggestionEmpty}
		onSuggestionSelect={state.selectSuggestion}
		onSuggestionDismiss={state.closeMenu}
		onSuggestionHighlightChange={state.handleSuggestionHighlightChange}
	/>
{/snippet}

{#if standalone}
	<div class={className} {...fieldAttrs} {...attachments}>
		{@render richTextInputChrome()}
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
		{@render richTextInputChrome()}
	</Field>
{/if}

<input
	type="hidden"
	name={field.name}
	value={field.value ?? ''}
	disabled={field.disabled || undefined}
/>
