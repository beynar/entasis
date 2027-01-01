<script lang="ts" module>
	import type { FieldState } from '../Form/Field/field.state.svelte.js';
	import type { RichTextInputProps } from './richTextInput.props.js';
	import { RichTextInputState } from './richTextInput.state.svelte.js';

	/** What the frame of the input hands to the editor inside it. */
	export type RichTextInputEditorProps = Pick<
		RichTextInputProps,
		| 'triggers'
		| 'onSuggestionOpen'
		| 'onSuggestionClose'
		| 'onSuggestionQueryChange'
		| 'onSuggestionHighlightChange'
		| 'onValueChange'
		| 'onSubmitShortcut'
		| 'submitShortcut'
		| 'toolbar'
		| 'standalone'
		| 'maxHeight'
		| 'formats'
		| 'size'
		| 'toolbarClass'
		| 'theme'
	> & {
		field: FieldState<'rich-text'>;
		placeholder: string;
		ref?: HTMLElement | null;
		/** The editor's own methods, for the input to offer. */
		api?: RichTextInputState;
	};
</script>

<script lang="ts">
	import { BROWSER } from 'esm-env';
	import { untrack } from 'svelte';
	import { AI_COMPOSER_DEFAULT_RICH_TEXT_FORMATS } from './composer/selection-formatting.js';
	import RichTextInputChrome from './RichTextInputChrome.svelte';

	let {
		field,
		ref = $bindable(null),
		api = $bindable(),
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
		placeholder,
		size = 'normal',
		toolbarClass,
		theme
	}: RichTextInputEditorProps = $props();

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

	// Nothing calls it on the server, where writing it would draw the whole input twice.
	if (BROWSER) api = state;

	$effect(() => {
		const rootElement = state.rootElement;
		// `ref` is write-only from here: read it untracked so the guard cannot make this
		// effect depend on the parent's binding.
		if (untrack(() => ref) !== rootElement) ref = rootElement;
		field.node = rootElement;
	});
	$effect(() => state.syncValue());
</script>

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
	{placeholder}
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
