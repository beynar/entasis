<!--
	The selection toolbar (Notion's), wired to v9's headless `ToolbarController`: Turn into, Link,
	marks, Color, and optional Comment, with full APG toolbar roving focus (LTR and RTL), Alt+F10
	entry, and Escape returning focus to the editor.
-->
<script lang="ts">
	import { isCompositionKey } from '$lib/utils/keyboard.js';
	import { untrack } from 'svelte';
	import { setMark, type Editor, type ToolbarController, type ToolbarState } from 'edytor/core';
	import Button from '../Button/Button.svelte';
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import TextInput from '../Form/TextInput/TextInput.svelte';
	import { caretDownIcon } from '../Icons/caretDown.js';
	import { checkIcon } from '../Icons/check.js';
	import { linkIcon } from '../Icons/link.js';
	import { textBIcon } from '../Icons/textB.js';
	import { textItalicIcon } from '../Icons/textItalic.js';
	import { textUnderlineIcon } from '../Icons/textUnderline.js';
	import { textStrikethroughIcon } from '../Icons/textStrikethrough.js';
	import { codeIcon } from '../Icons/code.js';
	import { chatCircleTextIcon } from '../Icons/chatCircleText.js';
	import type { DocumentEditorIcon } from './documentEditor.icons.js';
	import DocumentEditorRowIcon from './DocumentEditorRowIcon.svelte';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { PALETTE, caretAnchor, dom, keepFocus, virtualAnchor } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';
	import { colorName } from './documentEditor.words.js';

	type Panel = 'turn' | 'link' | 'color' | null;

	let {
		controller,
		editor,
		host = null,
		onComment
	}: {
		controller: ToolbarController;
		editor: Editor;
		host?: HTMLElement | null;
		onComment?: () => void;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const uid = $props.id();
	const barId = `${uid}-toolbar`;

	let ctrlState = $state<ToolbarState>(untrack(() => controller.state));
	let panel = $state<Panel>(null);
	let linkUrl = $state('');
	let bar = $state<HTMLElement>();
	let activeStop = $state(0);

	$effect(() => {
		ctrlState = controller.state;
		return controller.subscribe((next) => {
			ctrlState = next;
			if (!next.visible) panel = null;
		});
	});

	const TURN_KINDS = $derived([
		{ id: 'paragraph', label: t.documentEditorParagraph, type: 'paragraph' },
		{ id: 'heading1', label: t.documentEditorHeading(1), type: 'heading', data: { level: 1 } },
		{ id: 'heading2', label: t.documentEditorHeading(2), type: 'heading', data: { level: 2 } },
		{ id: 'heading3', label: t.documentEditorHeading(3), type: 'heading', data: { level: 3 } },
		{ id: 'bullet', label: t.documentEditorBulletedList, type: 'bullet' },
		{ id: 'ordered', label: t.documentEditorNumberedList, type: 'ordered' },
		{ id: 'todo', label: t.documentEditorTodoList, type: 'todo', data: { checked: false } },
		{ id: 'toggle', label: t.documentEditorToggleList, type: 'toggle', data: { open: true } },
		{ id: 'quote', label: t.documentEditorQuote, type: 'quote' },
		{ id: 'callout', label: t.documentEditorCallout, type: 'callout', data: { icon: '💡' } },
		{ id: 'code', label: t.documentEditorCode, type: 'code', data: { language: '' } }
	] as const);

	const MARKS = $derived([
		{ mark: 'bold', label: t.documentEditorBold, icon: textBIcon },
		{ mark: 'italic', label: t.documentEditorItalic, icon: textItalicIcon },
		{ mark: 'underline', label: t.documentEditorUnderline, icon: textUnderlineIcon },
		{ mark: 'strike', label: t.documentEditorStrike, icon: textStrikethroughIcon },
		{ mark: 'code', label: t.documentEditorCode, icon: codeIcon }
	] as const satisfies readonly { mark: string; label: string; icon: DocumentEditorIcon }[]);

	const canTurnInto = $derived.by(() => {
		const bt = ctrlState.blockType;
		if (!bt) return true;
		if (bt === 'tableCell') return false;
		const role = editor.roleOf(bt);
		return !role?.void && !role?.container;
	});

	const currentKind = $derived.by(() => {
		const bt = ctrlState.blockType;
		if (!bt) return TURN_KINDS[0];
		if (bt === 'heading') {
			const sel = editor.selection;
			const blockId = sel?.kind === 'range' ? sel.anchor.block : sel?.ids[0];
			const level = blockId ? Number(editor.doc.block(blockId)?.data?.level) || 1 : 1;
			return (
				TURN_KINDS.find((k) => k.type === 'heading' && 'data' in k && k.data.level === level) ??
				TURN_KINDS[1]
			);
		}
		return TURN_KINDS.find((k) => k.type === bt) ?? TURN_KINDS[0];
	});

	const currentHref = $derived.by(() => {
		const raw = ctrlState.marks.link;
		if (typeof raw === 'string') return raw;
		if (raw && typeof raw === 'object' && 'href' in raw) {
			const h = (raw as { href?: unknown }).href;
			return typeof h === 'string' ? h : '';
		}
		return '';
	});

	const resolvedAnchor = $derived(
		virtualAnchor(() => {
			if (host) {
				const r = controller.anchorRect(host);
				if (r) return r;
			}
			return caretAnchor(() => host).getBoundingClientRect();
		})
	);

	// Sync roving tabindex across toolbar buttons without mutating state unnecessarily.
	const syncRovingTabIndex = (targetIndex: number) => {
		if (!bar) return;
		const buttons = [...bar.querySelectorAll<HTMLElement>(':scope > button')];
		if (!buttons.length) return;
		const clamped = Math.max(0, Math.min(targetIndex, buttons.length - 1));
		if (activeStop !== clamped) activeStop = clamped;
		buttons.forEach((btn, idx) => btn.setAttribute('tabindex', idx === clamped ? '0' : '-1'));
	};

	$effect(() => {
		if (!ctrlState.visible) {
			activeStop = 0;
			return;
		}
		if (bar) syncRovingTabIndex(activeStop);
	});

	// Alt+F10 enters toolbar; Mod+K / edytor:open-link opens link panel.
	$effect(() => {
		if (!host) return;
		if (!ctrlState.visible) {
			if (host.getAttribute('aria-controls') === barId) host.removeAttribute('aria-controls');
			if (host.getAttribute('aria-keyshortcuts') === 'Alt+F10') {
				host.removeAttribute('aria-keyshortcuts');
			}
			return;
		}
		host.setAttribute('aria-controls', barId);
		host.setAttribute('aria-keyshortcuts', 'Alt+F10');
		const onHostKey = (event: KeyboardEvent) => {
			if (event.altKey && event.key === 'F10' && bar) {
				event.preventDefault();
				const buttons = [...bar.querySelectorAll<HTMLElement>(':scope > button')];
				syncRovingTabIndex(0);
				buttons[0]?.focus();
			}
		};
		const onOpenLink = () => {
			if (!ctrlState.visible) return;
			linkUrl = currentHref;
			panel = 'link';
		};
		host.addEventListener('keydown', onHostKey);
		host.addEventListener('edytor:open-link', onOpenLink);
		return () => {
			host.removeEventListener('keydown', onHostKey);
			host.removeEventListener('edytor:open-link', onOpenLink);
			if (host.getAttribute('aria-controls') === barId) host.removeAttribute('aria-controls');
			if (host.getAttribute('aria-keyshortcuts') === 'Alt+F10') {
				host.removeAttribute('aria-keyshortcuts');
			}
		};
	});

	const onBarKeyDown = (event: KeyboardEvent) => {
		if (event.key === 'Escape') {
			event.preventDefault();
			panel = null;
			host?.focus({ preventScroll: true });
			return;
		}
		const buttons = [...(bar?.querySelectorAll<HTMLElement>(':scope > button') ?? [])];
		if (!buttons.length) return;
		const rtl = bar ? getComputedStyle(bar).direction === 'rtl' : false;
		const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
		const backward = rtl ? 'ArrowRight' : 'ArrowLeft';
		const currentIdx = buttons.indexOf(document.activeElement as HTMLElement);
		if (event.key === forward || event.key === backward) {
			event.preventDefault();
			const base = currentIdx >= 0 ? currentIdx : activeStop;
			const next = (base + (event.key === forward ? 1 : -1) + buttons.length) % buttons.length;
			syncRovingTabIndex(next);
			buttons[next]?.focus();
			return;
		}
		if (event.key === 'Home') {
			event.preventDefault();
			syncRovingTabIndex(0);
			buttons[0]?.focus();
			return;
		}
		if (event.key === 'End') {
			event.preventDefault();
			const last = buttons.length - 1;
			syncRovingTabIndex(last);
			buttons[last]?.focus();
			return;
		}
		controller.handleKeyDown(event);
	};

	const togglePanel = (next: Exclude<Panel, null>) => {
		if (panel === next) {
			panel = null;
			return;
		}
		if (next === 'link') linkUrl = currentHref;
		panel = next;
	};

	const applyLink = () => {
		const trimmed = linkUrl.trim();
		const sel = editor.selection;
		setMark(editor, 'link', trimmed ? trimmed : null);
		panel = null;
		host?.focus({ preventScroll: true });
		if (sel) editor.setSelection(sel);
	};

	const removeLink = () => {
		const sel = editor.selection;
		setMark(editor, 'link', null);
		linkUrl = '';
		panel = null;
		host?.focus({ preventScroll: true });
		if (sel) editor.setSelection(sel);
	};

	const onLinkKeyDown = (event: KeyboardEvent) => {
		if (isCompositionKey(event)) return;
		if (event.key === 'Enter') {
			event.preventDefault();
			applyLink();
		} else if (event.key === 'Escape') {
			event.preventDefault();
			panel = null;
			host?.focus({ preventScroll: true });
		}
	};
</script>

{#snippet chevron()}
	<span class="text-neutral/45" aria-hidden="true">
		{@render caretDownIcon({ size: '0.75rem' })}
	</span>
{/snippet}

{#if ctrlState.visible}
	<DocumentEditorFloating
		anchor={() => resolvedAnchor}
		position="top"
		surface={classes.surface({ size: ui.size })}
	>
		{#snippet children(floating)}
			<div
				{...floating}
				id={barId}
				class={classes.toolbar()}
				data-document-editor-toolbar
				data-testid="selection-toolbar"
				data-open=""
				role="toolbar"
				aria-label={t.documentEditorToolbar}
				tabindex="-1"
				onmousedown={keepFocus}
				onkeydown={onBarKeyDown}
				bind:this={bar}
			>
				{#if canTurnInto}
					<Button
						type="button"
						variant="ghost"
						size="small"
						tool={false}
						haspopup="menu"
						expanded={panel === 'turn'}
						onclick={() => togglePanel('turn')}
						{@attach dom({ 'data-stop': 'turn', 'data-testid': 'toolbar-turn' })}
					>
						{currentKind.label}
						{@render chevron()}
					</Button>
					<span class={classes.divider()} aria-hidden="true"></span>
				{/if}
				<Button
					type="button"
					variant="ghost"
					size="small"
					tool={false}
					pressed={Boolean(currentHref)}
					expanded={panel === 'link'}
					onclick={() => togglePanel('link')}
					{@attach dom({ 'data-stop': 'link', 'data-testid': 'toolbar-link' })}
				>
					{@render linkIcon({ size: '1rem' })}
					{t.documentEditorLink}
				</Button>
				<span class={classes.divider()} aria-hidden="true"></span>
				{#each MARKS as item (item.mark)}
					{@const active = Boolean(ctrlState.marks[item.mark])}
					<Button
						type="button"
						variant="ghost"
						size="small"
						squared
						tool={false}
						color={active ? 'primary' : undefined}
						label={item.label}
						pressed={active}
						onclick={() => controller.toggleMark(item.mark)}
						{@attach dom({
							'data-stop': `mark:${item.mark}`,
							'data-testid': `toolbar-${item.mark}`,
							title: item.label
						})}
					>
						{@render item.icon({ size: '1rem' })}
					</Button>
				{/each}
				<span class={classes.divider()} aria-hidden="true"></span>
				<Button
					type="button"
					variant="ghost"
					size="small"
					tool={false}
					label={t.documentEditorColor}
					haspopup="menu"
					expanded={panel === 'color'}
					onclick={() => togglePanel('color')}
					{@attach dom({
						'data-stop': 'color',
						'data-testid': 'toolbar-color',
						title: t.documentEditorTextColor
					})}
				>
					<span class="font-medium underline decoration-2 underline-offset-3">A</span>
					{@render chevron()}
				</Button>
				{#if onComment}
					<span class={classes.divider()} aria-hidden="true"></span>
					<Button
						type="button"
						variant="ghost"
						size="small"
						squared
						tool={false}
						label={t.documentEditorComment}
						onclick={() => {
							panel = null;
							onComment();
						}}
						{@attach dom({
							'data-stop': 'comment',
							'data-testid': 'toolbar-comment',
							title: t.documentEditorComment
						})}
					>
						{@render chatCircleTextIcon({ size: '1rem' })}
					</Button>
				{/if}
			</div>
		{/snippet}
	</DocumentEditorFloating>

	{#if panel === 'turn'}
		<DocumentEditorFloating
			anchor={() => bar}
			offset={4}
			surface={classes.surface({ size: ui.size })}
		>
			{#snippet children(floating)}
				<div
					{...floating}
					class={classes.panel()}
					data-document-editor-panel="turn"
					role="menu"
					aria-label={t.documentEditorTurnInto}
					onmousedown={keepFocus}
				>
					<div class={classes.menuHeading()} role="presentation">{t.documentEditorTurnInto}</div>
					{#each TURN_KINDS as kind (kind.id)}
						{@const current = kind.id === currentKind.id}
						<MenuOption
							role="menuitem"
							size={ui.size}
							density="compact"
							attrs={{ 'data-current': String(current) }}
							onclick={() => {
								controller.setBlockType(kind.type, 'data' in kind ? { ...kind.data } : undefined);
								panel = null;
							}}
						>
							<DocumentEditorRowIcon id={kind.id} />
							<span class="truncate">{kind.label}</span>
							{#if current}
								<span class={classes.rowHint({ class: 'text-neutral' })} aria-hidden="true">
									{@render checkIcon({ size: '1em' })}
								</span>
							{/if}
						</MenuOption>
					{/each}
				</div>
			{/snippet}
		</DocumentEditorFloating>
	{:else if panel === 'link'}
		<DocumentEditorFloating
			anchor={() => bar}
			offset={4}
			surface={classes.surface({ size: ui.size })}
		>
			{#snippet children(floating)}
				<div
					{...floating}
					class={classes.panel({ class: 'gap-xs flex w-96 items-center' })}
					data-document-editor-panel="link"
				>
					<TextInput
						size="small"
						class="min-w-0 flex-1"
						placeholder={t.documentEditorLinkPlaceholder}
						value={linkUrl}
						onValueChange={(value) => (linkUrl = value ?? '')}
						inputAttrs={{
							'aria-label': t.documentEditorLinkUrl,
							'data-testid': 'toolbar-link-input',
							autocomplete: 'off',
							onkeydown: onLinkKeyDown
						}}
						{@attach (node: HTMLElement) =>
							node.querySelector('input')?.focus({ preventScroll: true })}
					/>
					<Button
						type="button"
						variant="ghost"
						size="small"
						tool={false}
						onclick={applyLink}
						{@attach dom({ 'data-testid': 'toolbar-link-apply', title: t.documentEditorApplyLink })}
					>
						{t.documentEditorApply}
					</Button>
					<Button
						type="button"
						variant="ghost"
						size="small"
						tool={false}
						onclick={removeLink}
						{@attach dom({
							'data-testid': 'toolbar-link-remove',
							title: t.documentEditorRemoveLink
						})}
					>
						{t.documentEditorRemove}
					</Button>
				</div>
			{/snippet}
		</DocumentEditorFloating>
	{:else if panel === 'color'}
		<DocumentEditorFloating
			anchor={() => bar}
			offset={4}
			surface={classes.surface({ size: ui.size })}
		>
			{#snippet children(floating)}
				<div
					{...floating}
					class={classes.panel()}
					data-document-editor-panel="color"
					role="menu"
					aria-label={t.documentEditorColor}
					onmousedown={keepFocus}
				>
					{#each ['textColor', 'highlight'] as const as mark (mark)}
						{@const text = mark === 'textColor'}
						<div class={classes.menuHeading()} role="presentation">
							{text ? t.documentEditorTextColor : t.documentEditorBackgroundColor}
						</div>
						<div class={classes.swatches()} role="group">
							{#each PALETTE as color (color.name)}
								{@const name = colorName(t, color.name)}
								{@const label = text
									? t.documentEditorColorText(name)
									: t.documentEditorColorBackground(name)}
								<button
									type="button"
									role="menuitem"
									class={[classes.swatch({ class: 'state-layer size-7 cursor-pointer' })]}
									aria-label={label}
									title={label}
									data-testid={`toolbar-${mark}-${color.name}`}
									style:color={text ? (color.text ?? 'inherit') : undefined}
									style:background={text ? undefined : (color.background ?? 'transparent')}
									onclick={() => {
										setMark(editor, mark, text ? color.text : color.background);
										panel = null;
									}}
								>
									{text ? 'A' : ''}
								</button>
							{/each}
						</div>
					{/each}
				</div>
			{/snippet}
		</DocumentEditorFloating>
	{/if}
{/if}
