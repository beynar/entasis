<!--
	A callout's icon picker (Notion's), for `createCalloutIconsPlugin({ picker })`: a grid of the
	view's icons, then Remove icon. The grid's keys (arrows in two dimensions), its id, role and
	publication to the view's root, and each choice's ARIA are the picker's attachments.
-->
<script lang="ts">
	import type { CalloutIconPicker } from 'edytor';
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import { trashIcon } from '../Icons/trash.js';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { keepFocus } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let { picker }: { picker: CalloutIconPicker } = $props();
	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
</script>

<DocumentEditorFloating
	anchor={() => picker.anchor}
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
			{@attach picker.keys}
			{@attach picker.popup}
		>
			<div
				class={classes.iconGrid()}
				role="none"
				style:grid-template-columns={`repeat(${picker.columns}, minmax(0, 1fr))`}
			>
				{#each picker.icons as icon, index (index)}
					<button
						type="button"
						class={classes.iconChoice()}
						data-edytor-callout-icon-choice
						data-highlighted={picker.index === index ? 'true' : undefined}
						data-current={icon === picker.current ? 'true' : undefined}
						onmouseenter={() => (picker.index = index)}
						onclick={() => picker.pick(index)}
						{@attach picker.option(index)}>{icon}</button
					>
				{/each}
			</div>
			<MenuOption
				size={ui.size}
				density="compact"
				class="mt-xs"
				highlighted={picker.index === picker.icons.length}
				attrs={{
					'data-edytor-callout-icon-remove': '',
					onmouseenter: () => (picker.index = picker.icons.length)
				}}
				onclick={() => picker.pick(picker.icons.length)}
				{@attach picker.option(picker.icons.length)}
			>
				<span class={classes.rowIcon()} aria-hidden="true"
					>{@render trashIcon({ size: '1.15em' })}</span
				>
				{t.documentEditorRemoveIcon}
			</MenuOption>
		</div>
	{/snippet}
</DocumentEditorFloating>
