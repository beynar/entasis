<script lang="ts">
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	import type {
		RichTextInputItem,
		RichTextInputProps,
		RichTextInputToken
	} from './richTextInput.props.js';
	import RichTextInputEditor, { type RichTextInputEditorProps } from './RichTextInputEditor.svelte';
	import RichTextInputFrame from './RichTextInputFrame.svelte';

	let {
		defaultValue = '',
		value = $bindable<string | null>(),
		ref = $bindable<HTMLElement | null>(null),
		errors = $bindable([]),
		focused = $bindable(false),
		...rest
	}: RichTextInputProps = $props();

	// Settled here: a default written by the frame would make the server draw the frame twice.
	const valueState = createBindableValue(
		() => value,
		(next) => (value = next),
		() => defaultValue
	);
	let editor = $state.raw<RichTextInputEditorProps['api']>();

	export function focus() {
		editor?.focus();
	}
	export function clear() {
		editor?.clear();
	}
	export function insertText(text: string) {
		editor?.insertText(text);
	}
	export function insertItem(trigger: string, item: RichTextInputItem) {
		editor?.insertItem(trigger, item);
	}
	export function insertToken(token: RichTextInputToken) {
		editor?.insertToken(token);
	}
</script>

<RichTextInputFrame
	editor={RichTextInputEditor}
	bind:api={editor}
	bind:value={valueState.value}
	bind:ref
	bind:errors
	bind:focused
	{...rest}
/>
