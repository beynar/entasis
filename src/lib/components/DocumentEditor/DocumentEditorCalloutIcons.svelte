<!--
	A callout's icon picker (Notion's), wired to v9's `CALLOUT_ICONS` and `setBlockData`: a grid of
	emoji choices, then Remove icon.
-->
<script lang="ts">
	import { CALLOUT_ICONS, setBlockData, type BlockId, type Editor } from 'edytor/core';
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import { trashIcon } from '../Icons/trash.js';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { focusOnMount, keepFocus, type ChromeAnchor } from './documentEditor.chrome.js';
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

	const uid = $props.id();

	let selectedIndex = $state(0);
	const total = $derived(icons.length + 1);

	const pick = (index: number) => {
		const icon = index < icons.length ? icons[index]! : '';
		setBlockData(editor, blockId, { icon });
		onClose?.();
	};

	const onkeydown = (event: KeyboardEvent) => {
		const rtl = getComputedStyle(event.currentTarget as Element).direction === 'rtl';
		const to = {
			[rtl ? 'ArrowLeft' : 'ArrowRight']: (selectedIndex + 1) % total,
			[rtl ? 'ArrowRight' : 'ArrowLeft']: (selectedIndex - 1 + total) % total,
			ArrowDown: Math.min(total - 1, selectedIndex + columns),
			ArrowUp: Math.max(0, selectedIndex - columns)
		}[event.key];
		if (to !== undefined) selectedIndex = to;
		else if (event.key === 'Enter' || event.key === ' ') pick(selectedIndex);
		else if (event.key === 'Escape') onClose?.();
		else return;
		event.preventDefault();
	};
</script>

<DocumentEditorFloating anchor={() => anchor} offset={4}>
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
			aria-activedescendant="{uid}-{selectedIndex}"
			{...focusOnMount}
		>
			<div
				class={classes.iconGrid()}
				role="none"
				style:grid-template-columns={`repeat(${columns}, minmax(0, 1fr))`}
			>
				{#each icons as icon, index (index)}
					<button
						type="button"
						id="{uid}-{index}"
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
				role="menuitem"
				attrs={{
					id: `${uid}-${icons.length}`,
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
