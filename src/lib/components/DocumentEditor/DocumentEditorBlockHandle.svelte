<!--
	The `+` and the grip beside each block (Notion's), for `createBlockHandlesPlugin({ handle })`.
	The `+` opens the slash menu below the block (Alt+click: above, or a column beside a block in a
	column); the grip drags, opens the block menu on a click and moves the block with Alt+arrows.
	Their keys, ARIA and the press that keeps the editor's focus are edytor's `plus` and `grip`.
-->
<script lang="ts">
	import type { BlockHandleSnippetPayload } from 'edytor';
	import { plusIcon } from '../Icons/plus.js';
	import { dotsSixVerticalIcon } from '../Icons/dotsSixVertical.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let { handle }: { handle: BlockHandleSnippetPayload } = $props();
	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
</script>

<button
	type="button"
	class={classes.handle({ kind: 'add' })}
	contenteditable="false"
	hidden={handle.readonly}
	data-testid="block-add"
	data-document-editor-handle="add"
	aria-label={handle.beside
		? t.documentEditorAddBlockBeside(handle.label)
		: t.documentEditorAddBlock(handle.label)}
	title={handle.beside ? t.documentEditorAddBlockBesideHint : t.documentEditorAddBlockHint}
	{@attach handle.plus}
>
	{@render plusIcon({ size: '1rem' })}
</button><button
	type="button"
	class={classes.handle({ kind: 'grip' })}
	contenteditable="false"
	hidden={handle.readonly}
	data-testid="block-handle"
	data-document-editor-handle="grip"
	data-block-id={handle.block.id}
	data-draggable={handle.draggable ? 'true' : undefined}
	aria-label={t.documentEditorGrip(handle.label)}
	{@attach handle.grip}
>
	{@render dotsSixVerticalIcon({ size: '1rem' })}
</button>
