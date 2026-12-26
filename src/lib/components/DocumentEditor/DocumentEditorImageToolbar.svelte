<!--
	An image's toolbar (Notion's), wired to a v9 `Editor` and `blockId`: the three alignments and
	the alt text button over the image's corner, and the alt text field under them.
-->
<script lang="ts">
	import { isCompositionKey } from '$lib/utils/keyboard.js';
	import { createAttachmentKey } from 'svelte/attachments';
	import { setBlockData, type BlockId, type Editor } from 'edytor/core';
	import Button from '../Button/Button.svelte';
	import TextInput from '../Form/TextInput/TextInput.svelte';
	import { textAlignLeftIcon } from '../Icons/textAlignLeft.js';
	import { textAlignCenterIcon } from '../Icons/textAlignCenter.js';
	import { textAlignRightIcon } from '../Icons/textAlignRight.js';
	import { textAaIcon } from '../Icons/textAa.js';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { dom, insetAnchor, type ChromeAnchor } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let {
		editor,
		blockId,
		anchor = null
	}: {
		editor: Editor;
		blockId: BlockId;
		anchor?: ChromeAnchor | null;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const focusKey = createAttachmentKey();

	let align = $state<'left' | 'center' | 'right'>('center');
	let alt = $state('');
	let editingAlt = $state(false);
	let bar = $state<HTMLElement>();

	const readBlock = () => {
		const data = editor.doc.block(blockId)?.data;
		const rawAlign = data?.align;
		align = rawAlign === 'left' || rawAlign === 'right' ? rawAlign : 'center';
		alt = typeof data?.alt === 'string' ? data.alt : '';
	};

	$effect(() => {
		readBlock();
		return editor.onChange(readBlock);
	});

	$effect(() => {
		if (!editingAlt || typeof document === 'undefined') return;
		const onDocDown = (e: PointerEvent) => {
			const target = e.target as HTMLElement | null;
			if (
				target?.closest('[data-image-toolbar]') ||
				target?.closest('[data-edytor-image-alt-panel]')
			) {
				return;
			}
			editingAlt = false;
		};
		document.addEventListener('pointerdown', onDocDown, true);
		return () => document.removeEventListener('pointerdown', onDocDown, true);
	});

	const buttons = $derived([
		{ align: 'left' as const, label: t.documentEditorAlignLeft, icon: textAlignLeftIcon },
		{ align: 'center' as const, label: t.documentEditorAlignCenter, icon: textAlignCenterIcon },
		{ align: 'right' as const, label: t.documentEditorAlignRight, icon: textAlignRightIcon },
		{ align: undefined, label: t.documentEditorAltText, icon: textAaIcon }
	]);

	const keep = (event: MouseEvent) => event.preventDefault();
	const cornerAnchor = insetAnchor(() => anchor, { top: 6, inline: 6 });

	const setAlign = (next: 'left' | 'center' | 'right') => {
		align = next;
		setBlockData(editor, blockId, { align: next });
	};

	const setAlt = (next: string) => {
		alt = next;
		setBlockData(editor, blockId, { alt: next });
	};
</script>

<DocumentEditorFloating
	anchor={() => cornerAnchor}
	position="bottom-end"
	offset={0}
	surface={classes.surface({ size: ui.size })}
>
	{#snippet children(floating)}
		<div
			{...floating}
			class={classes.barRow({ class: 'p-micro' })}
			role="toolbar"
			tabindex="-1"
			data-image-toolbar
			data-document-editor-image-toolbar
			aria-label={t.documentEditorImage}
			bind:this={bar}
		>
			{#each buttons as btn (btn.label)}
				<Button
					type="button"
					variant="ghost"
					size="small"
					squared
					tool={false}
					label={btn.label}
					pressed={btn.align ? align === btn.align : undefined}
					expanded={btn.align ? undefined : editingAlt}
					onclick={() => (btn.align ? setAlign(btn.align) : (editingAlt = !editingAlt))}
					{@attach dom(
						{
							'data-edytor-image-align': btn.align,
							'data-edytor-image-alt-toggle': btn.align ? undefined : '',
							title: btn.label
						},
						{ mousedown: keep }
					)}
				>
					{@render btn.icon({ size: '1rem' })}
				</Button>
			{/each}
		</div>
	{/snippet}
</DocumentEditorFloating>
{#if editingAlt}
	<DocumentEditorFloating
		anchor={() => bar}
		position="bottom-end"
		offset={4}
		surface={classes.surface({ size: ui.size })}
	>
		{#snippet children(floating)}
			<div {...floating} class="p-xs w-72" data-edytor-image-alt-panel>
				<TextInput
					size="small"
					placeholder={t.documentEditorAltPlaceholder}
					value={alt}
					onValueChange={(value) => setAlt(value ?? '')}
					inputAttrs={{
						'aria-label': t.documentEditorAltText,
						'data-edytor-image-alt': '',
						onkeydown: (event: KeyboardEvent) => {
							if (isCompositionKey(event)) return;
							if (event.key === 'Escape' || event.key === 'Enter') {
								event.preventDefault();
								editingAlt = false;
							}
						},
						[focusKey]: (node: HTMLElement) => node.focus({ preventScroll: true })
					}}
				/>
			</div>
		{/snippet}
	</DocumentEditorFloating>
{/if}
