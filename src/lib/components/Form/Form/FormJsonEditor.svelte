<script lang="ts">
	// The editor of a `json` input, fetched after the form, and its frame in the meantime.
	import { BROWSER } from 'esm-env';
	import { tick } from 'svelte';
	import { useDefaultDensity } from '$lib/components/Theme/theme.state.svelte.js';
	import type { JsonEditorBodyProps, JsonEditorCheck } from '../JsonEditor/JsonEditorBody.svelte';
	import { jsonRowsOf } from '../JsonEditor/jsonEditor.rows.js';
	import { useJsonEditorTheme } from '../JsonEditor/jsonEditor.theme.js';
	import FormEditor from './FormEditor.svelte';
	import { jsonEditor } from './form.editors.js';

	let { api = $bindable(), check = $bindable(), ...props }: JsonEditorBodyProps = $props();

	// A submit that comes before the editor waits for it: only the editor knows the schema's rules.
	const checkOnceThere: JsonEditorCheck = async (value) => {
		await jsonEditor.load();
		await tick();
		return check === checkOnceThere ? undefined : check(value);
	};
	if (BROWSER && !jsonEditor.current) check = checkOnceThere;

	const classes = $derived(useJsonEditorTheme(props.theme));
	const density = $derived(useDefaultDensity(props.density));
	const size = $derived(props.size ?? 'small');
	const controls = $derived(props.controls ?? true);
	const hasModes = $derived(controls === true || (controls && controls.includes('mode')));
	const rows = $derived(
		jsonRowsOf(props.field.value, props.schema, {
			expandDepth: props.expandDepth ?? 2,
			locked: props.field.disabled || props.field.readOnly
		})
	);
</script>

<FormEditor field={props.field} source={jsonEditor}>
	{#snippet children(Editor)}
		<Editor bind:api bind:check {...props} />
	{/snippet}
	{#snippet placeholder()}
		<div class={classes.root({ disabled: props.field.disabled, invalid: props.field.hasError })}>
			{#if controls && (controls === true || controls.length > 0)}
				<div class={classes.toolbar({ size })}>
					<span class={hasModes ? 'h-control-lg' : classes.toolbarButton({ size })}></span>
				</div>
			{/if}
			<div class={classes.tree({ size })}>
				{#each rows as row, index (index)}
					{#if row === 'add'}
						<div class={classes.addRow()}><span class={classes.addButton({ size })}></span></div>
					{:else}
						<div class={classes.key()}>
							<span class={classes.keyContent({ size, density })}></span>
						</div>
						{#if row === 'described' && (props.descriptions ?? 'inline') === 'inline'}
							<p class={classes.description()}>&nbsp;</p>
						{/if}
					{/if}
				{/each}
			</div>
		</div>
	{/snippet}
</FormEditor>
