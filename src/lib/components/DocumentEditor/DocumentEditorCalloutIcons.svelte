<!--
	A callout's icon picker (Notion's), wired to v9's `CALLOUT_ICONS` and `setBlockData`: a grid of
	emoji choices, then Remove icon.
-->
<script lang="ts">
	import { CALLOUT_ICONS, setBlockData, type BlockId, type Editor } from 'edytor/core';
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import { trashIcon } from '../Icons/trash.js';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { keepFocus, type ChromeAnchor } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let {
		editor,
		blockId,
		current = '',
		icons = CALLOUT_ICONS,
		columns = 6,
		anchor = null,
		onClose
	}: {
		editor: Editor;
		blockId: BlockId;
		current?: string;
		icons?: readonly string[];
		columns?: number;
		anchor?: ChromeAnchor | null;
		onClose?: () => void;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);

	let selectedIndex = $state(0);
	const total = $derived(icons.length + 1);

	const pick = (index: number) => {
		const icon = index < icons.length ? icons[index]! : '';
		setBlockData(editor, blockId, { icon });
		onClose?.();
	};

	const onkeydown = (event: KeyboardEvent) => {
		if (event.key === 'ArrowRight') {
			event.preventDefault();
			selectedIndex = (selectedIndex + 1) % total;
		} else if (event.key === 'ArrowLeft') {
			event.preventDefault();
			selectedIndex = (selectedIndex - 1 + total) % total;
		} else if (event.key === 'ArrowDown') {
			event.preventDefault();
			selectedIndex = Math.min(total - 1, selectedIndex + columns);
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			selectedIndex = Math.max(0, selectedIndex - columns);
		} else if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			pick(selectedIndex);
		} else if (event.key === 'Escape') {
			event.preventDefault();
			onClose?.();
		}
	};
</script>

<DocumentEditorFloating
	anchor={() => anchor}
	offset={4}
	surface={classes.surface({ size: ui.size })}
>
	{#snippet children(floating)}
		<div
			{...floating}
			class="p-xs"
			data-document-editor-menu="callout-icons"
			data-open=""
			data-testid="callout-icons"
			role="menu"
			tabindex="-1"
			aria-label={t.documentEditorCalloutIcons}
			onmousedown={keepFocus}
			{onkeydown}
			{@attach (node: HTMLElement) => node.focus({ preventScroll: true })}
		>
			<div
				class={classes.iconGrid()}
				role="none"
				style:grid-template-columns={`repeat(${columns}, minmax(0, 1fr))`}
			>
				{#each icons as icon, index (index)}
					<button
						type="button"
						role="menuitem"
						class={classes.iconChoice()}
						data-edytor-callout-icon-choice
						data-highlighted={selectedIndex === index ? 'true' : undefined}
						data-current={icon === current ? 'true' : undefined}
						onmouseenter={() => (selectedIndex = index)}
						onclick={() => pick(index)}
					>
						{icon}
					</button>
				{/each}
			</div>
			<MenuOption
				size={ui.size}
				density="compact"
				class="mt-xs"
				highlighted={selectedIndex === icons.length}
				attrs={{
					'data-edytor-callout-icon-remove': '',
					onmouseenter: () => (selectedIndex = icons.length)
				}}
				onclick={() => pick(icons.length)}
			>
				<span class={classes.rowIcon()} aria-hidden="true">
					{@render trashIcon({ size: '1.15em' })}
				</span>
				{t.documentEditorRemoveIcon}
			</MenuOption>
		</div>
	{/snippet}
</DocumentEditorFloating>
