<!-- The top of the comments margin (Notion's), for `createCommentsPlugin({ header })`: the resolved toggle. -->
<script lang="ts">
	import type { CommentsController } from 'edytor';
	import Button from '../Button/Button.svelte';
	import { dom } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let { comments }: { comments: CommentsController } = $props();
	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
</script>

{#if comments.resolved.length > 0}
	<Button
		variant="ghost"
		size="small"
		tool={false}
		pressed={comments.showResolved}
		onclick={() => (comments.showResolved = !comments.showResolved)}
		{@attach dom({ 'data-edytor-comments-toggle': '', 'data-testid': 'comments-toggle' })}
		>{comments.showResolved
			? t.documentEditorHideResolved
			: t.documentEditorShowResolved(comments.resolved.length)}</Button
	>
{/if}
