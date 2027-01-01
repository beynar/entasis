<script lang="ts">
	import { untrack } from 'svelte';
	import { boundDefault, createBindableValue } from '$lib/utils/state.svelte.js';
	import JsonEditorBody from './JsonEditorBody.svelte';
	import JsonEditorFrame from './JsonEditorFrame.svelte';
	import type { JsonEditorMode, JsonEditorProps } from './jsonEditor.props.js';
	import { initialJsonValue } from './jsonEditor.schema.js';

	let {
		defaultValue = null,
		value = $bindable(),
		errors = $bindable([]),
		focused = $bindable(false),
		mode = $bindable(),
		api = $bindable(),
		...rest
	}: JsonEditorProps = $props();

	// Settled here: a default written by the frame would make the server draw the frame twice.
	if (value === undefined) {
		value = untrack(() => boundDefault(defaultValue ?? initialJsonValue(rest.schema) ?? null));
	}
	const modeState = createBindableValue<JsonEditorMode>(
		() => mode,
		(next) => (mode = next),
		() => 'tree'
	);
</script>

<JsonEditorFrame
	editor={JsonEditorBody}
	bind:value
	bind:errors
	bind:focused
	bind:mode={modeState.value}
	bind:api
	{...rest}
/>
