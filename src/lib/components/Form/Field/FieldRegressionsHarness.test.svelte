<script lang="ts">
	import { createFieldState, type FieldState } from './field.state.svelte.js';

	let {
		name,
		onReady
	}: {
		name?: string;
		onReady: (api: { field: FieldState<'text'>; getValue: () => string }) => void;
	} = $props();

	let value = $state('initial');
	let errors = $state<string[] | boolean>([]);
	let focused = $state(false);
	const field = createFieldState<'text'>({
		id: 'field-regression-test',
		type: 'text',
		get name() {
			return name;
		},
		get value() {
			return value;
		},
		set value(next) {
			value = String(next ?? '');
		},
		get errors() {
			return errors;
		},
		set errors(next) {
			errors = next;
		},
		get focused() {
			return focused;
		},
		set focused(next) {
			focused = next;
		}
	});

	// svelte-ignore state_referenced_locally
	onReady({ field, getValue: () => value });
</script>
