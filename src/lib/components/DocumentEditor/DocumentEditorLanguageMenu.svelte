<!--
	The code language list, for `createCodePlugin({ menu })`: a search field holding the keys (a
	combobox naming the highlighted row) over the listbox of languages. The field keeps the focus;
	a row is pressed, never focused. Its role and ARIA are the `option` attachment's.
-->
<script lang="ts">
	import { createAttachmentKey } from 'svelte/attachments';
	import type { LanguageMenu } from 'edytor';
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import TextInput from '../Form/TextInput/TextInput.svelte';
	import { checkIcon } from '../Icons/check.js';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { keepFocus } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let { menu }: { menu: LanguageMenu } = $props();
	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const keysKey = createAttachmentKey();
</script>

<DocumentEditorFloating
	anchor={() => menu.anchor}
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
					value={menu.query}
					onValueChange={(value) => menu.search(value ?? '')}
					inputAttrs={{
						'aria-label': t.documentEditorCodeLanguage,
						spellcheck: 'false',
						autocomplete: 'off',
						autocapitalize: 'off',
						[keysKey]: menu.keys
					}}
				/>
			</div>
			<div
				class={classes.menuList()}
				data-edytor-code-language-list
				aria-label={t.documentEditorCodeLanguage}
				{@attach menu.popup}
			>
				{#each menu.items as item, index (item.item.id)}
					<MenuOption
						role="option"
						size={ui.size}
						density="compact"
						highlighted={item.selected}
						attrs={{
							'data-edytor-code-language-option': item.item.id,
							'data-current': item.current ? '' : undefined,
							onmousemove: item.select
						}}
						onclick={item.run}
						{@attach menu.option(index)}
					>
						<span class="truncate">{item.item.label}</span>
						{#if item.current}
							<span class={classes.rowHint({ class: 'text-neutral' })} aria-hidden="true"
								>{@render checkIcon({ size: '1em' })}</span
							>
						{/if}
					</MenuOption>
				{/each}
				{#if menu.rows.length === 0}
					<div class={classes.menuEmpty()} data-edytor-code-language-empty role="status">
						{t.documentEditorNoResults}
					</div>
				{/if}
			</div>
		</div>
	{/snippet}
</DocumentEditorFloating>
