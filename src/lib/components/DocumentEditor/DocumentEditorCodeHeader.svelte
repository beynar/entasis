<!--
	A code block's header (Notion's), wired to a v9 `Editor` and `blockId`: the language button
	(plain label when read-only), which opens `DocumentEditorLanguageMenu`, and Copy on hover.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { CODE_LANGUAGES, type BlockId, type Editor } from 'edytor/core';
	import { caretDownIcon } from '../Icons/caretDown.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let {
		editor,
		blockId,
		language,
		editable,
		onOpenLanguages
	}: {
		editor: Editor;
		blockId: BlockId;
		language?: string;
		editable?: boolean;
		onOpenLanguages?: (trigger: HTMLElement) => void;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);

	let currentLang = $state<string>(
		untrack(() => language ?? String(editor.doc.block(blockId)?.data?.language ?? ''))
	);
	let copied = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;

	$effect(() => {
		if (language !== undefined) {
			currentLang = language;
			return;
		}
		currentLang = String(editor.doc.block(blockId)?.data?.language ?? '');
		return editor.onChange((c) => {
			if (c.dirty.has(blockId)) {
				currentLang = String(editor.doc.block(blockId)?.data?.language ?? '');
			}
		});
	});

	$effect(() => () => clearTimeout(timer));

	const canEdit = $derived(editable ?? !editor.readonly);
	const displayLabel = $derived.by(() => {
		const raw = currentLang.trim().toLowerCase();
		const id = raw === 'js' ? 'javascript' : raw === 'ts' ? 'typescript' : raw || 'javascript';
		return CODE_LANGUAGES.find((l) => l.id === id)?.label ?? (currentLang || 'Plain text');
	});

	const copy = async () => {
		const text = editor.doc.textOf(blockId);
		try {
			await navigator.clipboard?.writeText(text);
			copied = true;
			clearTimeout(timer);
			timer = setTimeout(() => (copied = false), 1500);
		} catch {
			// Ignore clipboard failures in restricted contexts
		}
	};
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
	onmousedown={(event) => event.preventDefault()}
	onclick={(event) => {
		event.preventDefault();
		event.stopPropagation();
		void copy();
	}}
>
	{copied ? t.documentEditorCopied : t.documentEditorCopy}
</button>
