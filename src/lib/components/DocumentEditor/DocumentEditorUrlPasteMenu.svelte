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
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import DocumentEditorRowIcon from './DocumentEditorRowIcon.svelte';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { keepFocus, type ChromeAnchor } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let {
		options,
		anchor = null,
		onClose
	}: {
		options: readonly UrlPasteOption[];
		anchor?: ChromeAnchor | null;
		onClose?: () => void;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);

	let selectedIndex = $state(0);

	$effect(() => {
		if (selectedIndex >= options.length) selectedIndex = Math.max(0, options.length - 1);
	});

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

	const onkeydown = (event: KeyboardEvent) => {
		if (!options.length) return;
		if (event.key === 'ArrowDown') {
			event.preventDefault();
			event.stopPropagation();
			selectedIndex = (selectedIndex + 1) % options.length;
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			event.stopPropagation();
			selectedIndex = (selectedIndex - 1 + options.length) % options.length;
		} else if (event.key === 'Enter') {
			event.preventDefault();
			event.stopPropagation();
			const opt = options[selectedIndex];
			if (opt) pick(opt);
		} else if (event.key === 'Escape') {
			event.preventDefault();
			event.stopPropagation();
			onClose?.();
		}
	};

	$effect(() => {
		if (!options.length || typeof window === 'undefined') return;
		window.addEventListener('keydown', onkeydown, true);
		return () => window.removeEventListener('keydown', onkeydown, true);
	});
</script>

{#if options.length > 0}
	<DocumentEditorFloating
		anchor={() => anchor}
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
				>
					<div class={classes.menuHeading()} role="presentation">{t.documentEditorPasteAs}</div>
					{#each options as option, index (option.id)}
						<MenuOption
							role="option"
							size={ui.size}
							density="compact"
							highlighted={selectedIndex === index}
							attrs={{
								'data-edytor-url-paste-option': option.id,
								onmousemove: () => (selectedIndex = index)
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
{/if}
