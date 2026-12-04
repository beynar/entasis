<!--
	A code block's header (Notion's), for `createCodePlugin({ header })`: the language's button (its
	label where it cannot change), which opens the language list, and Copy, shown on hover. One per
	code block, so plain buttons on the kit's tokens rather than a component each.
-->
<script lang="ts">
	import type { CodeHeader } from 'edytor';
	import { caretDownIcon } from '../Icons/caretDown.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let { header }: { header: CodeHeader } = $props();
	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
</script>

{#if header.editable}
	<button
		type="button"
		class={classes.codeButton()}
		data-edytor-code-language
		data-testid="code-language"
		aria-label="{t.documentEditorCodeLanguage}: {header.label}"
		{@attach header.button}
	>
		{header.label}
		<span class="opacity-70" aria-hidden="true">{@render caretDownIcon({ size: '0.625rem' })}</span>
	</button>
{:else}
	<span class={classes.codeButton({ static: true })} data-edytor-code-language>{header.label}</span>
{/if}
<button
	type="button"
	class={classes.codeButton({ reveal: true })}
	data-edytor-code-copy
	data-testid="code-copy"
	onmousedown={(event) => event.preventDefault()}
	onclick={(event) => {
		event.preventDefault();
		event.stopPropagation();
		void header.copy();
	}}>{header.copied ? t.documentEditorCopied : t.documentEditorCopy}</button
>
