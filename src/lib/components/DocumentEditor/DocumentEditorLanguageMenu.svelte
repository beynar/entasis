<!--
	The code language list, wired to v9's `CODE_LANGUAGES` and `setCodeLanguage`: a search field
	holding the keys over the listbox of languages.
-->
<script module lang="ts">
	import { CODE_LANGUAGES } from 'edytor/core';

	export type CodeLanguageOption = {
		readonly id: string;
		readonly label: string;
	};

	export const DEFAULT_CODE_LANGUAGES: readonly CodeLanguageOption[] = CODE_LANGUAGES.map(
		({ id, label }) => ({ id, label })
	);
</script>

<script lang="ts">
	import { isCompositionKey } from '$lib/utils/keyboard.js';
	import { createAttachmentKey } from 'svelte/attachments';
	import { setCodeLanguage, type BlockId, type Editor } from 'edytor/core';
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import TextInput from '../Form/TextInput/TextInput.svelte';
	import { checkIcon } from '../Icons/check.js';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { keepFocus, type ChromeAnchor } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let {
		editor,
		blockId,
		current = '',
		languages = DEFAULT_CODE_LANGUAGES,
		anchor = null,
		onClose
	}: {
		editor: Editor;
		blockId: BlockId;
		current?: string;
		languages?: readonly CodeLanguageOption[];
		anchor?: ChromeAnchor | null;
		onClose?: () => void;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const focusKey = createAttachmentKey();

	let query = $state('');
	let selectedIndex = $state(0);

	const filtered = $derived.by(() => {
		const q = query.trim().toLowerCase();
		if (!q) return languages;
		return languages.filter(
			(l) => l.label.toLowerCase().includes(q) || l.id.toLowerCase().includes(q)
		);
	});

	$effect(() => {
		if (selectedIndex >= filtered.length) selectedIndex = Math.max(0, filtered.length - 1);
	});

	const pick = (item: CodeLanguageOption) => {
		setCodeLanguage(editor, blockId, item.id);
		onClose?.();
	};

	const onkeydown = (event: KeyboardEvent) => {
		if (isCompositionKey(event)) return;
		if (event.key === 'ArrowDown') {
			event.preventDefault();
			if (filtered.length) selectedIndex = (selectedIndex + 1) % filtered.length;
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			if (filtered.length) selectedIndex = (selectedIndex - 1 + filtered.length) % filtered.length;
		} else if (event.key === 'Enter') {
			event.preventDefault();
			const item = filtered[selectedIndex];
			if (item) pick(item);
		} else if (event.key === 'Escape') {
			event.preventDefault();
			onClose?.();
		}
	};
</script>

<DocumentEditorFloating
	anchor={() => anchor}
	offset={4}
	haspopup="listbox"
	surface={classes.surface({ size: ui.size })}
>
	{#snippet children(floating)}
		<div
			{...floating}
			class={classes.menu({ width: 'narrow' })}
			data-document-editor-menu="language"
			data-open=""
			data-edytor-code-language-menu
			role="presentation"
			onmousedown={keepFocus}
		>
			<div class={classes.menuField()}>
				<TextInput
					size="small"
					placeholder={t.documentEditorCodeSearch}
					value={query}
					onValueChange={(value) => (query = value ?? '')}
					inputAttrs={{
						'aria-label': t.documentEditorCodeLanguage,
						spellcheck: 'false',
						autocomplete: 'off',
						autocapitalize: 'off',
						onkeydown,
						[focusKey]: (node: HTMLElement) => node.focus({ preventScroll: true })
					}}
				/>
			</div>
			<div
				class={classes.menuList()}
				role="listbox"
				data-edytor-code-language-list
				aria-label={t.documentEditorCodeLanguage}
			>
				{#each filtered as item, index (item.id)}
					<MenuOption
						role="option"
						size={ui.size}
						density="compact"
						highlighted={selectedIndex === index}
						attrs={{
							'data-edytor-code-language-option': item.id,
							'data-current': item.id === current ? '' : undefined,
							onmousemove: () => (selectedIndex = index)
						}}
						onclick={() => pick(item)}
					>
						<span class="truncate">{item.label}</span>
						{#if item.id === current}
							<span class={classes.rowHint({ class: 'text-neutral' })} aria-hidden="true">
								{@render checkIcon({ size: '1em' })}
							</span>
						{/if}
					</MenuOption>
				{/each}
				{#if filtered.length === 0}
					<div class={classes.menuEmpty()} data-edytor-code-language-empty role="status">
						{t.documentEditorNoResults}
					</div>
				{/if}
			</div>
		</div>
	{/snippet}
</DocumentEditorFloating>
