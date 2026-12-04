<!-- A menu row's leading icon: the entasis icon of its id, else its command's text glyph. -->
<script lang="ts">
	import { iconOf } from './documentEditor.icons.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let { id, glyph }: { id?: string; glyph?: string } = $props();
	const ui = useDocumentEditorUi();
	const icon = $derived(iconOf(id));
</script>

<span class={ui.classes.rowIcon()} aria-hidden="true">
	{#if icon}
		{@render icon({ size: '1.15em' })}
	{:else}
		<span class="text-xs leading-none font-semibold">{glyph ?? '⋮'}</span>
	{/if}
</span>
