<!--
	The equation editor (Notion's), for `createEquationPlugin({ panel })`: the TeX source in a field,
	KaTeX's error under it, and Done. The equation itself is the preview: each keystroke writes it.
	The field's Enter, Escape and focus are edytor's `field` attachment.
-->
<script lang="ts">
	import { createAttachmentKey } from 'svelte/attachments';
	import type { EquationEditor } from 'edytor';
	import Button from '../Button/Button.svelte';
	import TextArea from '../Form/TextArea/TextArea.svelte';
	import Kbd from '../Kbd/Kbd.svelte';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { dom } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let { editor }: { editor: EquationEditor } = $props();
	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const fieldKey = createAttachmentKey();
</script>

<DocumentEditorFloating
	anchor={() => editor.anchor}
	position={editor.display ? 'bottom' : 'bottom-start'}
	offset={6}
	surface={classes.surface({ size: ui.size })}
>
	{#snippet children(floating)}
		<div
			{...floating}
			class={classes.bar({ class: 'w-96 max-w-[calc(100vw-1rem)]' })}
			data-edytor-equation-editor
			data-document-editor-panel="equation"
			data-open=""
			role="dialog"
			aria-label={t.documentEditorEquation}
		>
			<div class="gap-xs flex items-start">
				<TextArea
					size="small"
					class="min-w-0 flex-1"
					placeholder={t.documentEditorEquationPlaceholder}
					rows={editor.display ? 3 : 1}
					value={editor.expression}
					onValueChange={(value) => editor.set(value ?? '')}
					textareaAttrs={{
						'aria-label': t.documentEditorEquation,
						spellcheck: false,
						autocomplete: 'off',
						autocapitalize: 'off',
						[fieldKey]: editor.field
					}}
				/>
				<Button
					variant="soft"
					color="primary"
					size="small"
					tool={false}
					onclick={() => editor.close()}
					{@attach dom(
						{ 'data-edytor-equation-done': '' },
						{ mousedown: (event) => event.preventDefault() }
					)}
				>
					{t.documentEditorDone}
					<Kbd size="small">↵</Kbd>
				</Button>
			</div>
			{#if editor.error}
				<div class={classes.error()} data-edytor-equation-editor-error role="status">
					{editor.error}
				</div>
			{/if}
		</div>
	{/snippet}
</DocumentEditorFloating>
