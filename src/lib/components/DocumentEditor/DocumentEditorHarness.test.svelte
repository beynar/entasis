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
		value: initial,
		...props
	}: DocumentEditorProps & {
		onApi?: (api: DocumentEditorApi) => void;
		dir?: 'ltr' | 'rtl';
	} = $props();

	let value = $state<DocumentEditorValue | null | undefined>(untrack(() => initial));
	let api = $state<DocumentEditorApi>();
	$effect(() => {
		if (api) onApi?.(api);
	});
</script>

<Theme>
	<div {dir} data-testid="harness">
		<DocumentEditor {...props} bind:value bind:api />
		<output data-testid="value">{typeof value === 'string' ? value : JSON.stringify(value)}</output>
		<button
			type="button"
			data-testid="replace"
			onclick={() =>
				(value = { children: [{ type: 'paragraph', content: [{ text: 'Replaced' }] }] })}
			>Replace</button
		>
	</div>
</Theme>
