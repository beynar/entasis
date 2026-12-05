<!--
	The menu a URL pasted on an empty line opens (Link, Embed, Bookmark), for the embed and
	bookmark plugins' `menu`. The editor keeps the keyboard: its keys move and pick. The listbox's
	id, role and publication to the view's root are the controller's `popup`, a row's ARIA its
	`option(index)`.
-->
<script lang="ts">
	import type { UrlPasteController } from 'edytor';
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import DocumentEditorRowIcon from './DocumentEditorRowIcon.svelte';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { keepFocus } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let { controller }: { controller: UrlPasteController } = $props();
	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const name = (id: string) =>
		({
			link: t.documentEditorLink,
			embed: t.documentEditorEmbed,
			bookmark: t.documentEditorPasteBookmark
		})[id] ?? id;
	const icon = (id: string) =>
		({ link: 'action.link', embed: 'block.embed', bookmark: 'block.bookmark' })[id];
</script>

<DocumentEditorFloating
	anchor={() => controller.anchor}
	offset={4}
	haspopup="listbox"
	surface={classes.surface({ size: ui.size })}
>
	{#snippet children(floating)}
		<div
			{...floating}
			class={classes.menu({ width: 'auto' })}
			data-document-editor-menu="url-paste"
			data-open=""
			data-edytor-url-paste-menu
			role="presentation"
			onmousedown={keepFocus}
		>
			<div
				class={classes.menuList()}
				role="listbox"
				aria-label={t.documentEditorPasteAs}
				tabindex="-1"
				{@attach controller.popup}
			>
				<div class={classes.menuHeading()} role="presentation">{t.documentEditorPasteAs}</div>
				{#each controller.open?.options ?? [] as option, index (option.id)}
					<MenuOption
						role="option"
						size={ui.size}
						density="compact"
						highlighted={controller.index === index}
						attrs={{
							'data-edytor-url-paste-option': option.id,
							onmousemove: () => (controller.index = index)
						}}
						onclick={() => controller.pick(option)}
						{@attach controller.option(index)}
					>
						<DocumentEditorRowIcon id={icon(option.id)} glyph={option.icon} />
						<span class="truncate">{name(option.id)}</span>
					</MenuOption>
				{/each}
			</div>
		</div>
	{/snippet}
</DocumentEditorFloating>
