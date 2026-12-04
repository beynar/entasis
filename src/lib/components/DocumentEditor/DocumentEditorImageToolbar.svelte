<!--
	An image's toolbar (Notion's), for `createImageToolbarPlugin({ toolbar })`: the three alignments
	and the alt text's button over the image's corner, and the alt text field under them. A press
	on the toolbar keeps the editor's focus; the alt field takes it. Its role is edytor's `bar`.
-->
<script lang="ts">
	import { createAttachmentKey } from 'svelte/attachments';
	import type { ImageToolbar } from 'edytor';
	import Button from '../Button/Button.svelte';
	import TextInput from '../Form/TextInput/TextInput.svelte';
	import { textAlignLeftIcon } from '../Icons/textAlignLeft.js';
	import { textAlignCenterIcon } from '../Icons/textAlignCenter.js';
	import { textAlignRightIcon } from '../Icons/textAlignRight.js';
	import { textAaIcon } from '../Icons/textAa.js';
	import { dom, float } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let { controls }: { controls: ImageToolbar } = $props();
	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const fieldKey = createAttachmentKey();
	/** The toolbar's buttons: the three alignments, then the alt text's (no `align`). */
	const buttons = $derived([
		{ align: 'left', label: t.documentEditorAlignLeft, icon: textAlignLeftIcon },
		{ align: 'center', label: t.documentEditorAlignCenter, icon: textAlignCenterIcon },
		{ align: 'right', label: t.documentEditorAlignRight, icon: textAlignRightIcon },
		{ align: undefined, label: t.documentEditorAltText, icon: textAaIcon }
	] as const);
	const keep = (event: MouseEvent) => event.preventDefault();
</script>

{#if controls.box}
	{@const box = controls.box}
	<div
		class={[classes.surface({ size: ui.size }), classes.barRow({ class: 'p-micro' })]}
		data-image-toolbar
		data-document-editor-image-toolbar
		aria-label={t.documentEditorImage}
		{@attach controls.bar}
		{@attach float(() => controls.anchor, {
			placement: 'top-end',
			gap: ({ rects }) => ({ mainAxis: -rects.floating.height - 6, crossAxis: 6 })
		})}
	>
		{#each buttons as { align, label, icon } (label)}
			<Button
				variant="ghost"
				size="small"
				squared
				tool={false}
				{label}
				pressed={align ? box.align === align : undefined}
				expanded={align ? undefined : controls.editing === box.id}
				onclick={() => (align ? controls.align(align) : controls.toggleAlt())}
				{@attach dom(
					{
						'data-edytor-image-align': align,
						'data-edytor-image-alt-toggle': align ? undefined : '',
						title: label
					},
					{ mousedown: keep }
				)}
			>
				{@render icon({ size: '1rem' })}
			</Button>
		{/each}
	</div>
	{#if controls.editing === box.id}
		<div class={[classes.surface({ size: ui.size }), 'p-xs w-72']} data-edytor-image-alt-panel>
			<TextInput
				size="small"
				placeholder={t.documentEditorAltPlaceholder}
				value={controls.alt}
				onValueChange={(value) => controls.setAlt(value ?? '')}
				inputAttrs={{
					'aria-label': t.documentEditorAltText,
					'data-edytor-image-alt': '',
					[fieldKey]: controls.altField
				}}
			/>
		</div>
	{/if}
{/if}
