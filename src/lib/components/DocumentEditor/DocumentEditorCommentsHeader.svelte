<!-- The top of the comments margin (Notion's), wired to v9's `CommentsController`: the resolved toggle. -->
<script lang="ts">
	import type { CommentsController } from 'edytor/core';
	import Button from '../Button/Button.svelte';
	import { dom } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';
	import { useControllerState } from './documentEditor.controllers.svelte.js';

	let {
		controller,
		showResolved = $bindable(false)
	}: {
		controller: CommentsController;
		showResolved?: boolean;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);

	const published = useControllerState(() => controller);
	const resolvedCount = $derived(
		published.current.threads.filter((thread) => thread.resolved).length
	);
</script>

{#if resolvedCount > 0}
	<Button
		type="button"
		variant="ghost"
		size="small"
		tool={false}
		pressed={showResolved}
		onclick={() => (showResolved = !showResolved)}
		{@attach dom({ 'data-edytor-comments-toggle': '', 'data-testid': 'comments-toggle' })}
	>
		{showResolved ? t.documentEditorHideResolved : t.documentEditorShowResolved(resolvedCount)}
	</Button>
{/if}
