<!--
	The `+` and the grip beside each block (Notion's), wired to v9's headless `BlockHandlesController`.
	Positioned beside the hovered (or block-menu-pinned) block's first row; `+` opens the insert menu
	and `⋮⋮` drags (`data-edytor-drag-handle`) or opens the block menu on click / Enter.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { autoUpdate } from '@floating-ui/dom';
	import type { Attachment } from 'svelte/attachments';
	import {
		caret,
		insertBlocks,
		type BlockHandlesController,
		type BlockHandlesState,
		type BlockId,
		type Editor
	} from 'edytor/core';
	import { plusIcon } from '../Icons/plus.js';
	import { dotsSixVerticalIcon } from '../Icons/dotsSixVertical.js';
	import { keepFocus } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';
	import { kindLabel } from './documentEditor.words.js';

	let {
		controller,
		editor,
		host = null,
		draggable = true,
		readonly = false,
		pinnedBlockId = null,
		menuId,
		hidden = false,
		onAdd,
		onOpenMenu
	}: {
		controller: BlockHandlesController;
		editor: Editor;
		host?: HTMLElement | null;
		draggable?: boolean;
		readonly?: boolean;
		pinnedBlockId?: BlockId | null;
		menuId?: string;
		hidden?: boolean;
		onAdd?: (blockId: BlockId, event: MouseEvent) => void;
		onOpenMenu?: (blockId: BlockId, trigger: HTMLElement) => void;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);

	let ctrlState = $state<BlockHandlesState>(untrack(() => controller.state));
	let docRev = $state(0);
	let editorReadonly = $state(untrack(() => editor.readonly));

	$effect(() => {
		ctrlState = controller.state;
		editorReadonly = editor.readonly;
		const offCtrl = controller.subscribe((next) => {
			ctrlState = next;
		});
		const offDoc = editor.onChange(() => {
			docRev++;
		});
		const offSub = editor.subscribe(() => {
			if (editorReadonly !== editor.readonly) editorReadonly = editor.readonly;
		});
		return () => {
			offCtrl();
			offDoc();
			offSub();
		};
	});

	const isReadonly = $derived(readonly || editorReadonly);
	const activeBlockId = $derived(pinnedBlockId ?? ctrlState.blockId);
	const blockLabel = $derived.by(() => {
		void docRev;
		const blk = activeBlockId ? editor.doc.block(activeBlockId) : undefined;
		if (!blk) return kindLabel(t, ctrlState.blockType ?? 'paragraph');
		const slug = blk.type === 'heading' ? `heading${Number(blk.data?.level) || 1}` : blk.type;
		return kindLabel(t, slug);
	});

	const blockElement = $derived.by(() => {
		void docRev;
		const id = activeBlockId;
		if (!id || typeof document === 'undefined') return null;
		const root = host ?? document;
		const safeId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(id) : id;
		return root.querySelector(`[data-edytor-block="${safeId}"]`) as HTMLElement | null;
	});

	const addBlock = (event: MouseEvent) => {
		const id = activeBlockId;
		if (!id || isReadonly) return;
		if (onAdd) {
			onAdd(id, event);
			return;
		}
		const pos = editor.doc.positionOf(id);
		if (!pos) return;
		const at = event.altKey ? pos.index : pos.index + 1;
		const [created] = insertBlocks(editor, pos.parent, at, [{ type: editor.defaultBlockType }]);
		if (created) {
			editor.setSelection(caret(created, 0));
			host?.focus({ preventScroll: true });
		}
	};

	const openMenu = (event: MouseEvent) => {
		const id = activeBlockId;
		if (!id || isReadonly) return;
		onOpenMenu?.(id, event.currentTarget as HTMLElement);
	};

	const firstRowCenter = (el: HTMLElement): number => {
		const type = el.getAttribute('data-edytor-type');
		if (type !== 'code' && type !== 'image' && type !== 'equation' && type !== 'table') {
			const content = el.querySelector(':scope > [data-edytor-content]') as HTMLElement | null;
			if (content) {
				const r = content.getClientRects()[0] ?? content.getBoundingClientRect();
				if (r && r.height > 0) return r.top + Math.min(r.height, 44) / 2;
			}
		}
		const r = el.getBoundingClientRect();
		return r.top + Math.min(r.height, 28) / 2;
	};

	const placeBeside =
		(getTarget: () => HTMLElement | null): Attachment<HTMLElement> =>
		(node) => {
			const target = getTarget();
			if (!target) return;
			node.style.position = 'fixed';
			let lastLeft = '';
			let lastTop = '';
			const update = () => {
				const r = target.getBoundingClientRect();
				const rtl = getComputedStyle(target).direction === 'rtl';
				const hw = node.offsetWidth || 44;
				const hh = node.offsetHeight || 24;
				const top = firstRowCenter(target) - hh / 2;
				const callout = target.parentElement?.closest(
					'[data-edytor-type="callout"]'
				) as HTMLElement | null;
				const anchorRect = callout ? callout.getBoundingClientRect() : r;
				const left = rtl ? anchorRect.right + 4 : anchorRect.left - hw - 2;
				const lx = `${Math.round(left)}px`;
				const ly = `${Math.round(top)}px`;
				if (lx !== lastLeft) node.style.left = lastLeft = lx;
				if (ly !== lastTop) node.style.top = lastTop = ly;
			};
			update();
			return autoUpdate(target, node, update);
		};
</script>

{#if !isReadonly && !hidden && activeBlockId && blockElement}
	<div
		class="z-30 inline-flex items-center gap-0 px-1"
		data-edytor-block-handle-host=""
		{@attach placeBeside(() => blockElement)}
	>
		<button
			type="button"
			class={classes.handle({ kind: 'add' })}
			contenteditable="false"
			data-testid="block-add"
			data-document-editor-handle="add"
			aria-label={t.documentEditorAddBlock(blockLabel)}
			title={t.documentEditorAddBlockHint}
			onmousedown={keepFocus}
			onclick={addBlock}
		>
			{@render plusIcon({ size: '1rem' })}
		</button><button
			type="button"
			class={classes.handle({ kind: 'grip' })}
			contenteditable="false"
			data-testid="block-handle"
			data-document-editor-handle="grip"
			data-block-id={activeBlockId}
			data-edytor-drag-handle={draggable ? activeBlockId : undefined}
			data-draggable={draggable ? 'true' : undefined}
			aria-label={t.documentEditorGrip(blockLabel)}
			aria-haspopup="menu"
			aria-expanded={Boolean(pinnedBlockId && pinnedBlockId === activeBlockId)}
			aria-controls={pinnedBlockId && pinnedBlockId === activeBlockId ? menuId : undefined}
			onmousedown={keepFocus}
			onclick={openMenu}
		>
			{@render dotsSixVerticalIcon({ size: '1rem' })}
		</button>
	</div>
{/if}
