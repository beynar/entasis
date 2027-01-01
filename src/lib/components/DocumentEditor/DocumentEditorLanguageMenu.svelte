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
	import { useListNavigation } from '$lib/utils/useListNavigation.svelte.js';
	import { setCodeLanguage, type BlockId, type Editor } from 'edytor/core';
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import TextInput from '../Form/TextInput/TextInput.svelte';
	import { checkIcon } from '../Icons/check.js';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { focusOnMount, keepFocus, type ChromeAnchor } from './documentEditor.chrome.js';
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
	const uid = $props.id();
	const listId = `${uid}-languages`;

	let query = $state('');

	const filtered = $derived.by(() => {
		const q = query.trim().toLowerCase();
		if (!q) return languages;
		return languages.filter(
			(l) => l.label.toLowerCase().includes(q) || l.id.toLowerCase().includes(q)
		);
	});

	const pick = (id: string) => {
		setCodeLanguage(editor, blockId, id);
		onClose?.();
	};

	const nav = useListNavigation({
		values: () => filtered.map((item) => item.id),
		idPrefix: uid,
		query: () => query,
		anchor: () => current,
		onSelect: pick
	});

	const onkeydown = (event: KeyboardEvent) => {
		if (isCompositionKey(event)) return;
		if (event.key === 'Escape') {
			event.preventDefault();
			onClose?.();
		} else if (event.key !== 'Home' && event.key !== 'End') {
			// Home and End move the caret in the query.
			nav.onKeydown(event);
		}
	};
</script>

<DocumentEditorFloating anchor={() => anchor} offset={4} haspopup="listbox">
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
						role: 'combobox',
						'aria-expanded': 'true',
						'aria-autocomplete': 'list',
						'aria-controls': listId,
						'aria-activedescendant': nav.activeDescendant,
						spellcheck: 'false',
						autocomplete: 'off',
						autocapitalize: 'off',
						onkeydown,
						...focusOnMount
					}}
				/>
			</div>
			<div
				class={classes.menuList()}
				id={listId}
				role="listbox"
				data-edytor-code-language-list
				aria-label={t.documentEditorCodeLanguage}
			>
				{#each filtered as item (item.id)}
					{@const highlighted = nav.highlighted === item.id}
					<MenuOption
						role="option"
						size={ui.size}
						density="compact"
						{highlighted}
						attrs={{
							id: nav.optionId(item.id),
							'aria-selected': String(highlighted),
							'data-edytor-code-language-option': item.id,
							'data-current': item.id === current ? '' : undefined,
							onmousemove: (event: MouseEvent) => nav.pointerHighlight(item.id, event)
						}}
						onclick={() => pick(item.id)}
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
