<!--
	A code block's header (Notion's), wired to a v9 `Editor` and `blockId`: the language button
	(plain label when read-only), which opens `DocumentEditorLanguageMenu`, and Copy on hover.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { CODE_LANGUAGES, type BlockId, type Editor } from 'edytor/core';
	import { useClipboard } from '$lib/utils/useClipboard.svelte.js';
	import { caretDownIcon } from '../Icons/caretDown.js';
	import { keepFocus } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let {
		editor,
		blockId,
		editable,
		onOpenLanguages
	}: {
		editor: Editor;
		blockId: BlockId;
		editable?: boolean;
		onOpenLanguages?: (trigger: HTMLElement) => void;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);

	const read = () => String(editor.doc.block(blockId)?.data?.language ?? '');
	let currentLang = $state(untrack(read));
	const clipboard = useClipboard({ timeout: 1500 });

	$effect(() => {
		currentLang = read();
		return editor.onChange((change) => {
			if (change.dirty.has(blockId)) currentLang = read();
		});
	});

	const canEdit = $derived(editable ?? !editor.readonly);
	const displayLabel = $derived.by(() => {
		const raw = currentLang.trim().toLowerCase();
		const id = raw === 'js' ? 'javascript' : raw === 'ts' ? 'typescript' : raw || 'javascript';
		return CODE_LANGUAGES.find((l) => l.id === id)?.label ?? (currentLang || 'Plain text');
	});
</script>

{#if canEdit}
	<button
		type="button"
		class={classes.codeButton()}
		data-edytor-code-language
		data-testid="code-language"
		aria-label="{t.documentEditorCodeLanguage}: {displayLabel}"
		onclick={(event) => onOpenLanguages?.(event.currentTarget as HTMLElement)}
	>
		{displayLabel}
		<span class="opacity-70" aria-hidden="true">{@render caretDownIcon({ size: '0.625rem' })}</span>
	</button>
{:else}
	<span class={classes.codeButton({ static: true })} data-edytor-code-language>{displayLabel}</span>
{/if}
<button
	type="button"
	class={classes.codeButton({ reveal: true })}
	data-edytor-code-copy
	data-testid="code-copy"
	onmousedown={keepFocus}
	onclick={(event) => {
		event.preventDefault();
		event.stopPropagation();
		void clipboard.copy(editor.doc.textOf(blockId));
	}}
>
	{clipboard.copied ? t.documentEditorCopied : t.documentEditorCopy}
</button>
