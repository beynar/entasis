<!--
	The equation editor (Notion's), wired to v9's `setEquationTex` (or a custom `onChange` for
	inline equations): the TeX source in a field, and Done.
-->
<script lang="ts">
	import { isCompositionKey } from '$lib/utils/keyboard.js';
	import { setEquationTex, type BlockId, type Editor } from 'edytor/core';
	import Button from '../Button/Button.svelte';
	import TextArea from '../Form/TextArea/TextArea.svelte';
	import Kbd from '../Kbd/Kbd.svelte';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { dom, focusOnMount, keepFocus, type ChromeAnchor } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let {
		editor,
		blockId,
		expression = $bindable(''),
		display = true,
		anchor = null,
		onChange,
		onClose
	}: {
		editor?: Editor;
		blockId?: BlockId;
		expression?: string;
		display?: boolean;
		anchor?: ChromeAnchor | null;
		onChange?: (tex: string) => void;
		onClose?: () => void;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);

	const update = (next: string) => {
		expression = next;
		if (onChange) onChange(next);
		else if (editor && blockId) setEquationTex(editor, blockId, next);
	};

	const onkeydown = (event: KeyboardEvent) => {
		if (isCompositionKey(event)) return;
		if (event.key === 'Escape' || (event.key === 'Enter' && !event.shiftKey)) {
			event.preventDefault();
			onClose?.();
		}
	};
</script>

<DocumentEditorFloating
	anchor={() => anchor}
	position={display ? 'bottom' : 'bottom-start'}
	offset={6}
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
					rows={display ? 3 : 1}
					value={expression}
					onValueChange={(value) => update(value ?? '')}
					textareaAttrs={{
						'aria-label': t.documentEditorEquation,
						spellcheck: false,
						autocomplete: 'off',
						autocapitalize: 'off',
						onkeydown,
						...focusOnMount
					}}
				/>
				<Button
					type="button"
					variant="soft"
					color="primary"
					size="small"
					tool={false}
					onclick={() => onClose?.()}
					{@attach dom({ 'data-edytor-equation-done': '' }, { mousedown: keepFocus })}
				>
					{t.documentEditorDone}
					<Kbd size="small">↵</Kbd>
				</Button>
			</div>
		</div>
	{/snippet}
</DocumentEditorFloating>
