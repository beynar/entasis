<script lang="ts">
	// Two DocumentEditors on one shared edytor document (in process, no server), each value and
	// handle handed to the test.
	import { onDestroy } from 'svelte';
	import { createDocument } from 'edytor';
	import Theme from '../Theme/Theme.svelte';
	import DocumentEditor from './DocumentEditor.svelte';
	import type { DocumentEditorApi } from './documentEditor.api.js';
	import type { DocumentEditorValue } from './documentEditor.props.js';

	let {
		onSecondChange,
		onApis
	}: {
		onSecondChange?: (value: DocumentEditorValue) => void;
		onApis?: (first: DocumentEditorApi | undefined, second: DocumentEditorApi | undefined) => void;
	} = $props();

	const people = [
		{ id: 'ada', label: 'Ada Lovelace', color: '#2f80ed' },
		{ id: 'grace', label: 'Grace Hopper', color: '#27ae60' }
	];
	// The shared document holds the content: which editor would seed an empty one first is a race
	// of their chunk loads.
	const document = createDocument({
		actor: { id: 'tester', name: 'Tester' },
		value: { children: [{ type: 'paragraph', content: [{ text: 'Shared draft' }] }] }
	});
	onDestroy(() => document.destroy());
	let first = $state<DocumentEditorValue | null>(null);
	let second = $state<DocumentEditorValue | null>(null);
	let firstApi = $state<DocumentEditorApi>();
	let secondApi = $state<DocumentEditorApi>();
	$effect(() => onApis?.(firstApi, secondApi));
</script>

<Theme>
	<div data-testid="first">
		<DocumentEditor
			bind:value={first}
			bind:api={firstApi}
			{people}
			user="ada"
			commandPalette={false}
			collaboration={{ document }}
		/>
	</div>
	<div data-testid="second">
		<DocumentEditor
			bind:value={second}
			bind:api={secondApi}
			{people}
			user="grace"
			commandPalette={false}
			collaboration={{ document }}
			onValueChange={onSecondChange}
		/>
	</div>
	<button
		type="button"
		data-testid="set-first"
		onclick={() =>
			(first = { children: [{ type: 'paragraph', content: [{ text: 'From the parent' }] }] })}
	>
		Set first
	</button>
</Theme>
