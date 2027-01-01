<script lang="ts">
	// Harness: a form with the two inputs whose editors come after it.
	import type { ComponentProps } from 'svelte';
	import Theme from '../../Theme/Theme.svelte';
	import Form from './Form.svelte';
	import type { FormInputs } from './form.js';
	import type { FormState } from './form.state.svelte.js';

	let {
		inputs,
		onSubmit,
		onValueChange,
		show = true,
		...rest
	}: {
		inputs: FormInputs;
		onSubmit?: (values: Record<string, unknown>) => void;
		onValueChange?: (values: Record<string, unknown>) => void;
		show?: boolean;
	} & Partial<
		Pick<ComponentProps<typeof Form>, 'size' | 'density' | 'readOnly' | 'disabled'>
	> = $props();
</script>

<Theme>
	{#if show}
		<Form
			{inputs}
			onSubmit={(values: Record<string, unknown>) => onSubmit?.(values)}
			onValueChange={(values: Record<string, unknown>) => onValueChange?.(values)}
			{...rest}
		>
			{#snippet footer(form: FormState<FormInputs>)}
				<button type="button" onclick={() => form.submit()}>Send</button>
			{/snippet}
		</Form>
	{/if}
</Theme>
