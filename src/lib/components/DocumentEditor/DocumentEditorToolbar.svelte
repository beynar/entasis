<!--
	The selection toolbar (Notion's), for `createToolbarPlugin({ toolbar })`: Turn into, Link, the
	marks and Color, each opening its panel under the bar. The bar's id, role and publication to
	the view's root (`popup`), its roving tab stop, arrows and Escape (`keys`, reading each
	button's `data-stop`) and the link field's Enter and Escape (`linkField`) are the controller's.
-->
<script lang="ts">
	import { createAttachmentKey } from 'svelte/attachments';
	import type { ToolbarController } from 'edytor';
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
	import { PALETTE, dom } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';
	import { colorName } from './documentEditor.words.js';

	let { controller }: { controller: ToolbarController } = $props();
	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const fieldKey = createAttachmentKey();
	/** The bar: its panels open under it. */
	let bar = $state<HTMLElement>();

	const MARK_ICONS: Record<string, DocumentEditorIcon> = {
		bold: textBIcon,
		italic: textItalicIcon,
		underline: textUnderlineIcon,
		strike: textStrikethroughIcon,
		code: codeIcon,
		comment: chatCircleTextIcon
	};
</script>

{#snippet chevron()}
	<span class="text-neutral/45" aria-hidden="true"
		>{@render caretDownIcon({ size: '0.75rem' })}</span
	>
{/snippet}

<DocumentEditorFloating
	anchor={() => controller.anchor}
	position="top"
	surface={classes.surface({ size: ui.size })}
>
	{#snippet children(floating)}
		<div
			{...floating}
			class={classes.toolbar()}
			data-document-editor-toolbar
			data-testid="selection-toolbar"
			data-open=""
			role="toolbar"
			aria-label={t.documentEditorToolbar}
			tabindex="-1"
			{@attach controller.popup}
			{@attach controller.keys}
			{@attach (node: HTMLElement) => {
				bar = node;
			}}
		>
			<Button
				variant="ghost"
				size="small"
				tool={false}
				haspopup="menu"
				expanded={controller.panel === 'turn'}
				onclick={() => controller.togglePanel('turn')}
				{@attach dom({ 'data-stop': 'turn', 'data-testid': 'toolbar-turn' })}
			>
				{controller.currentKind?.label ?? t.documentEditorText}
				{@render chevron()}
			</Button>
			<span class={classes.divider()} aria-hidden="true"></span>
			<Button
				variant="ghost"
				size="small"
				tool={false}
				expanded={controller.panel === 'link'}
				onclick={() => controller.togglePanel('link')}
				{@attach dom({ 'data-stop': 'link', 'data-testid': 'toolbar-link' })}
			>
				{@render linkIcon({ size: '1rem' })}
				{t.documentEditorLink}
			</Button>
			<span class={classes.divider()} aria-hidden="true"></span>
			{#each controller.marks as item (item.mark)}
				{@const icon = MARK_ICONS[item.mark]}
				{@const active = controller.isActive(item.mark)}
				<Button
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
					{#if icon}{@render icon({ size: '1rem' })}{:else}{item.icon}{/if}
				</Button>
			{/each}
			<span class={classes.divider()} aria-hidden="true"></span>
			<Button
				variant="ghost"
				size="small"
				tool={false}
				label={t.documentEditorColor}
				haspopup="menu"
				expanded={controller.panel === 'color'}
				onclick={() => controller.togglePanel('color')}
				{@attach dom({
					'data-stop': 'color',
					'data-testid': 'toolbar-color',
					title: t.documentEditorTextColor
				})}
			>
				<span class="font-medium underline decoration-2 underline-offset-3">A</span>
				{@render chevron()}
			</Button>
		</div>
	{/snippet}
</DocumentEditorFloating>

{#if controller.panel === 'turn'}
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
			>
				<div class={classes.menuHeading()} role="presentation">{t.documentEditorTurnInto}</div>
				{#each controller.kinds as kind (kind.id)}
					{@const current = kind === controller.currentKind}
					<MenuOption
						role="menuitem"
						size={ui.size}
						density="compact"
						attrs={{ 'data-current': String(current) }}
						onclick={() => controller.turnInto(kind)}
					>
						<DocumentEditorRowIcon id={kind.id} />
						<span class="truncate">{kind.label}</span>
						{#if current}
							<span class={classes.rowHint({ class: 'text-neutral' })} aria-hidden="true"
								>{@render checkIcon({ size: '1em' })}</span
							>
						{/if}
					</MenuOption>
				{/each}
			</div>
		{/snippet}
	</DocumentEditorFloating>
{:else if controller.panel === 'link'}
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
					value={controller.linkUrl}
					onValueChange={(value) => controller.setLinkUrl(value ?? '')}
					inputAttrs={{
						'aria-label': t.documentEditorLinkUrl,
						'data-testid': 'toolbar-link-input',
						autocomplete: 'off',
						[fieldKey]: controller.linkField
					}}
				/>
				<Button
					variant="ghost"
					size="small"
					tool={false}
					onclick={() => controller.applyLink()}
					{@attach dom({ 'data-testid': 'toolbar-link-apply', title: t.documentEditorApplyLink })}
					>{t.documentEditorApply}</Button
				>
				<Button
					variant="ghost"
					size="small"
					tool={false}
					onclick={() => controller.removeLink()}
					{@attach dom({ 'data-testid': 'toolbar-link-remove', title: t.documentEditorRemoveLink })}
					>{t.documentEditorRemove}</Button
				>
			</div>
		{/snippet}
	</DocumentEditorFloating>
{:else if controller.panel === 'color'}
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
			>
				<!-- The text colours (an "A" in the colour), then the backgrounds (a filled square). -->
				{#each ['color', 'highlight'] as const as mark (mark)}
					{@const text = mark === 'color'}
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
								onclick={() => controller.setColor(mark, text ? color.text : color.background)}
								>{text ? 'A' : ''}</button
							>
						{/each}
					</div>
				{/each}
			</div>
		{/snippet}
	</DocumentEditorFloating>
{/if}
