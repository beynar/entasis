<!--
	The menu a URL pasted on an empty line opens (Link, Embed, Bookmark), driven by v9's
	`onUrlPaste` callback. The editor keeps focus while arrow keys move and Enter picks.
-->
<script module lang="ts">
	export type UrlPasteOption = {
		readonly id: string;
		readonly icon?: string;
		readonly label?: string;
		readonly run: () => void;
	};
</script>

<script lang="ts">
	import { on } from 'svelte/events';
	import { isCompositionKey } from '$lib/utils/keyboard.js';
	import { useListNavigation } from '$lib/utils/useListNavigation.svelte.js';
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import DocumentEditorRowIcon from './DocumentEditorRowIcon.svelte';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { announceList, keepFocus, type ChromeAnchor } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let {
		options,
		host = null,
		anchor = null,
		onClose
	}: {
		options: readonly UrlPasteOption[];
		host?: HTMLElement | null;
		anchor?: ChromeAnchor | null;
		onClose?: () => void;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);

	const uid = $props.id();
	const listId = `${uid}-options`;

	const name = (option: UrlPasteOption) =>
		option.label ??
		{
			link: t.documentEditorLink,
			embed: t.documentEditorEmbed,
			bookmark: t.documentEditorPasteBookmark
		}[option.id] ??
		option.id;

	const icon = (id: string) =>
		({ link: 'action.link', embed: 'block.embed', bookmark: 'block.bookmark' })[id];

	const pick = (option: UrlPasteOption) => {
		option.run();
		onClose?.();
	};

	const nav = useListNavigation({
		values: () => options.map((option) => option.id),
		idPrefix: uid,
		onSelect: (id) => pick(options.find((option) => option.id === id)!)
	});

	$effect(() => announceList(host, listId, nav.activeDescendant));

	// The editor keeps the focus: the keys of the menu are taken before they reach it.
	const onkeydown = (event: KeyboardEvent) => {
		if (['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) return;
		// Any other key goes on with the text: the link stays as it was pasted.
		if (
			isCompositionKey(event) ||
			!['ArrowDown', 'ArrowUp', 'Enter', 'Escape'].includes(event.key)
		) {
			onClose?.();
			return;
		}
		event.stopPropagation();
		if (event.key !== 'Escape') return nav.onKeydown(event);
		event.preventDefault();
		onClose?.();
	};

	$effect(() => on(window, 'keydown', onkeydown, { capture: true }));
</script>

<DocumentEditorFloating anchor={() => anchor} offset={4} haspopup="listbox">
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
				id={listId}
				role="listbox"
				aria-label={t.documentEditorPasteAs}
				tabindex="-1"
			>
				<div class={classes.menuHeading()} role="presentation">{t.documentEditorPasteAs}</div>
				{#each options as option (option.id)}
					{@const highlighted = nav.highlighted === option.id}
					<MenuOption
						role="option"
						size={ui.size}
						density="compact"
						{highlighted}
						attrs={{
							id: nav.optionId(option.id),
							'aria-selected': String(highlighted),
							'data-edytor-url-paste-option': option.id,
							onmousemove: (event: MouseEvent) => nav.pointerHighlight(option.id, event)
						}}
						onclick={() => pick(option)}
					>
						<DocumentEditorRowIcon id={icon(option.id)} glyph={option.icon} />
						<span class="truncate">{name(option)}</span>
					</MenuOption>
				{/each}
			</div>
		</div>
	{/snippet}
</DocumentEditorFloating>
