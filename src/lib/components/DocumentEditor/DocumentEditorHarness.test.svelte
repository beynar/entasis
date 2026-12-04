<script lang="ts">
	// A DocumentEditor in a Theme, its value shown beside it, its handle handed to the test.
	import { untrack } from 'svelte';
	import Theme from '../Theme/Theme.svelte';
	import DocumentEditor from './DocumentEditor.svelte';
	import type { DocumentEditorProps, DocumentEditorValue } from './documentEditor.props.js';
	import type { DocumentEditorApi } from './documentEditor.api.js';

	let {
		onApi,
		dir,
		webmcp = false,
		off = false,
		value: initial,
		...props
	}: DocumentEditorProps & {
		onApi?: (api: DocumentEditorApi) => void;
		dir?: 'ltr' | 'rtl';
		/** `<Theme webmcp>`. */
		webmcp?: boolean;
		/** Puts the editor in a `data-webmcp-off` zone. */
		off?: boolean;
	} = $props();

	let value = $state<DocumentEditorValue | null | undefined>(untrack(() => initial));
	/** Turned on by the "lock" button: the editor becomes read-only. */
	let locked = $state(false);
	let api = $state<DocumentEditorApi>();
	$effect(() => {
		if (api) onApi?.(api);
	});
</script>

<Theme {webmcp}>
	<div {dir} data-testid="harness" data-webmcp-off={off ? '' : undefined}>
		<DocumentEditor {...props} readOnly={props.readOnly || locked} bind:value bind:api />
		<output data-testid="value">{typeof value === 'string' ? value : JSON.stringify(value)}</output>
		<button
			type="button"
			data-testid="replace"
			onclick={() =>
				(value = { children: [{ type: 'paragraph', content: [{ text: 'Replaced' }] }] })}
			>Replace</button
		>
		<button type="button" data-testid="lock" onclick={() => (locked = true)}>Lock</button>
	</div>
</Theme>
