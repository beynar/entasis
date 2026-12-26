<!--
	The block menu (Notion's), wired to v9's headless `BlockMenuController`: a search field, the
	block's actions, Turn into and Color with their flyouts, rendered via `DocumentEditorFloating`
	with full APG menu semantics (LTR and RTL) and focus returning to the grip on Escape.
-->
<script lang="ts">
	import { isCompositionKey } from '$lib/utils/keyboard.js';
	import { untrack } from 'svelte';
	import type { VirtualElement } from '@floating-ui/dom';
	import type { BlockMenuController, BlockMenuItem, BlockMenuState, Editor } from 'edytor/core';
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import TextInput from '../Form/TextInput/TextInput.svelte';
	import Separator from '../Separator/Separator.svelte';
	import { caretRightIcon } from '../Icons/caretRight.js';
	import { checkIcon } from '../Icons/check.js';
	import DocumentEditorRowIcon from './DocumentEditorRowIcon.svelte';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { PALETTE, keepFocus } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';
	import { kindLabel } from './documentEditor.words.js';

	let {
		controller,
		editor,
		anchor = null,
		menuId
	}: {
		controller: BlockMenuController;
		editor: Editor;
		anchor?: Element | VirtualElement | null;
		menuId: string;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);

	let ctrlState = $state<BlockMenuState>(untrack(() => controller.state));
	let query = $state('');
	let filteredIndex = $state(0);
	let menuNode = $state<HTMLElement>();
	let flyoutNode = $state<HTMLElement>();

	$effect(() => {
		ctrlState = controller.state;
		return controller.subscribe((next) => {
			if (next.isOpen !== ctrlState.isOpen) {
				query = '';
				filteredIndex = 0;
			}
			ctrlState = next;
		});
	});

	// Focus the search field when the menu opens or a submenu closes; focus the flyout when a submenu opens.
	let prevSubmenu: string | null = null;
	$effect(() => {
		if (!ctrlState.isOpen) {
			prevSubmenu = null;
			return;
		}
		const sub = ctrlState.submenu;
		if (sub && !hasQuery) {
			if (flyoutNode) {
				flyoutNode.focus({ preventScroll: true });
				prevSubmenu = sub;
			}
			return;
		}
		if (menuNode && (prevSubmenu !== null || !menuNode.contains(document.activeElement))) {
			const input = menuNode.querySelector('input') as HTMLInputElement | null;
			input?.focus({ preventScroll: true });
		}
		prevSubmenu = null;
	});

	// Close on outside click or Escape from elsewhere.
	$effect(() => {
		if (!ctrlState.isOpen || typeof document === 'undefined') return;
		const onPointerDown = (event: PointerEvent) => {
			if (!(event.target instanceof Node)) return;
			if (menuNode?.contains(event.target) || flyoutNode?.contains(event.target)) return;
			const el =
				event.target.nodeType === 1 ? (event.target as HTMLElement) : event.target.parentElement;
			const handle = el?.closest('[data-testid="block-handle"]') as HTMLElement | null;
			if (
				handle &&
				ctrlState.blockId &&
				handle.getAttribute('data-block-id') === ctrlState.blockId
			) {
				return;
			}
			controller.close('blur');
		};
		document.addEventListener('pointerdown', onPointerDown, true);
		return () => document.removeEventListener('pointerdown', onPointerDown, true);
	});

	const hasQuery = $derived(query.trim().length > 0);

	const filteredItems = $derived.by(() => {
		const needle = query.trim().toLowerCase();
		if (!needle) return ctrlState.items;
		const flat: BlockMenuItem[] = [];
		for (const item of ctrlState.items) {
			if (item.label.toLowerCase().includes(needle)) flat.push(item);
			if (item.children) {
				for (const child of item.children) {
					if (child.label.toLowerCase().includes(needle)) flat.push(child);
				}
			}
		}
		return flat;
	});

	$effect(() => {
		void query;
		const first = filteredItems.findIndex((item) => !item.disabled);
		filteredIndex = first >= 0 ? first : 0;
	});

	const isTextColorItem = (item: BlockMenuItem) => item.id.startsWith('color:');
	const isBgColorItem = (item: BlockMenuItem) => item.id.startsWith('bg:');
	const isColorItem = (item: BlockMenuItem) => isTextColorItem(item) || isBgColorItem(item);

	const colorTextItems = $derived(ctrlState.submenuItems.filter(isTextColorItem));
	const colorBgItems = $derived(ctrlState.submenuItems.filter(isBgColorItem));

	const isMacPlatform =
		typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform ?? '');

	const HINTS: Record<string, string> = isMacPlatform
		? { duplicate: '⌘D', moveUp: '⌘⇧↑', moveDown: '⌘⇧↓', delete: 'Del' }
		: { duplicate: 'Ctrl+D', moveUp: 'Ctrl+Shift+↑', moveDown: 'Ctrl+Shift+↓', delete: 'Del' };

	const targetBlocks = $derived.by(() => {
		const id = ctrlState.blockId;
		if (!id || !ctrlState.isOpen) return [];
		const sel = editor.selection;
		const ids =
			sel?.kind === 'blocks' && sel.ids.length > 1 && sel.ids.includes(id) ? sel.ids : [id];
		return ids
			.map((bid) => editor.doc.block(bid))
			.filter((b): b is NonNullable<typeof b> => Boolean(b));
	});

	const blockSlugOf = (b: { type: string; data: Record<string, unknown> }): string => {
		if (b.type === 'heading') return `heading${Number(b.data?.level) || 1}`;
		if (b.type === 'bulleted-list-item') return 'bullet';
		if (b.type === 'numbered-list-item') return 'ordered';
		if (b.type === 'todo-item') return 'todo';
		return b.type;
	};

	const headingLabel = $derived.by(() => {
		if (targetBlocks.length > 1) return t.documentEditorBlockCount(targetBlocks.length);
		const blk = targetBlocks[0];
		return blk ? kindLabel(t, blockSlugOf(blk)) : t.documentEditorBlock;
	});

	const isCurrentItem = (item: BlockMenuItem): boolean => {
		if (!targetBlocks.length) return false;
		if (item.id.startsWith('turnInto:')) {
			const slug = item.id.slice('turnInto:'.length);
			return targetBlocks.every((b) => blockSlugOf(b) === slug);
		}
		if (item.id.startsWith('color:')) {
			const name = item.id.slice('color:'.length);
			return targetBlocks.every((b) => String(b.data?.color ?? 'default') === name);
		}
		if (item.id.startsWith('bg:')) {
			const name = item.id.slice('bg:'.length);
			return targetBlocks.every((b) => String(b.data?.background ?? 'default') === name);
		}
		return false;
	};

	const swatchOf = (item: BlockMenuItem): string | undefined => {
		if (item.id.startsWith('color:')) {
			const name = item.id.slice('color:'.length);
			if (name === 'default') return undefined;
			const entry = PALETTE.find((p) => p.name === name);
			return `var(--edytor-color-${name}, ${entry?.text ?? 'currentColor'})`;
		}
		if (item.id.startsWith('bg:')) {
			const name = item.id.slice('bg:'.length);
			if (name === 'default') return undefined;
			const entry = PALETTE.find((p) => p.name === name);
			return `var(--edytor-background-${name}, ${entry?.background ?? 'transparent'})`;
		}
		return undefined;
	};

	const roleOf = (item: BlockMenuItem) =>
		isColorItem(item)
			? 'menuitemradio'
			: item.checked === undefined
				? 'menuitem'
				: 'menuitemcheckbox';

	const testIdOf = (item: BlockMenuItem): string | undefined => {
		if (item.id.startsWith('turnInto:')) return undefined;
		if (item.id === 'turnInto') return 'block-menu-turn';
		return `block-menu-${item.id}`;
	};

	const activeDescendant = $derived(
		filteredItems.length
			? `${menuId}-opt-${hasQuery ? filteredIndex : ctrlState.selectedIndex}`
			: undefined
	);

	const submenuActiveDescendant = $derived(
		ctrlState.submenu && !hasQuery && ctrlState.submenuItems.length
			? `${menuId}-sub-${ctrlState.submenuIndex}`
			: undefined
	);

	const stepFiltered = (delta: 1 | -1) => {
		const len = filteredItems.length;
		if (!len) return;
		for (let i = 1; i <= len; i++) {
			const idx = (((filteredIndex + delta * i) % len) + len) % len;
			if (!filteredItems[idx]?.disabled) {
				filteredIndex = idx;
				return;
			}
		}
	};

	const onMenuKeyDown = (event: KeyboardEvent) => {
		if (isCompositionKey(event)) return;
		if (event.key === 'Tab') {
			controller.close('blur');
			return;
		}
		if (hasQuery) {
			if (event.key === 'ArrowDown') {
				event.preventDefault();
				stepFiltered(1);
				return;
			}
			if (event.key === 'ArrowUp') {
				event.preventDefault();
				stepFiltered(-1);
				return;
			}
			if (event.key === 'Enter') {
				event.preventDefault();
				const item = filteredItems[filteredIndex];
				if (item && !item.disabled) {
					if (item.submenu && !item.run) {
						query = '';
						controller.openSubmenu(item.submenu);
					} else {
						controller.activate(item.id);
					}
				}
				return;
			}
			if (event.key === 'Escape') {
				event.preventDefault();
				controller.close('escape');
				return;
			}
			return;
		}
		const dir =
			menuNode && getComputedStyle(menuNode).direction === 'rtl'
				? ('rtl' as const)
				: ('ltr' as const);
		const openSubKey = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
		if (!ctrlState.submenu && event.key === openSubKey) {
			const active = ctrlState.items[ctrlState.selectedIndex];
			if (active?.submenu) {
				event.preventDefault();
				controller.openSubmenu(active.submenu);
				return;
			}
		}
		controller.handleKeyDown(event, dir);
	};
</script>

{#snippet list(items: readonly BlockMenuItem[], flyout: boolean, offset = 0)}
	{#each items as item, index (item.id)}
		{@const realIndex = offset + index}
		{@const highlighted =
			(flyout ? ctrlState.submenuIndex : hasQuery ? filteredIndex : ctrlState.selectedIndex) ===
			realIndex}
		{@const current = isCurrentItem(item)}
		{@const hint = !flyout ? HINTS[item.id] : undefined}
		{#if !flyout && !hasQuery && (item.id === 'delete' || item.id === 'duplicate' || (index > 0 && items[index - 1]?.id === 'color'))}
			<Separator class="my-xs" />
		{/if}
		<MenuOption
			role={roleOf(item)}
			size={ui.size}
			density="compact"
			color={item.danger && highlighted ? 'danger' : 'neutral'}
			{highlighted}
			disabled={item.disabled}
			data-testid={testIdOf(item)}
			attrs={{
				id: flyout ? `${menuId}-sub-${realIndex}` : `${menuId}-opt-${realIndex}`,
				'aria-haspopup': item.submenu ? 'menu' : undefined,
				'aria-expanded': item.submenu ? String(ctrlState.submenu === item.submenu) : undefined,
				'aria-checked':
					roleOf(item) === 'menuitemradio'
						? String(current)
						: item.checked !== undefined
							? String(item.checked)
							: undefined,
				'data-field': isTextColorItem(item)
					? 'color'
					: isBgColorItem(item)
						? 'background'
						: undefined,
				'data-current': current ? 'true' : undefined,
				'data-checked': item.checked !== undefined ? String(item.checked) : undefined,
				'data-submenu': item.submenu ? 'true' : undefined,
				onmousemove: () => {
					if (hasQuery) {
						filteredIndex = realIndex;
					} else if (!flyout) {
						if (item.submenu) controller.openSubmenu(item.submenu);
						else if (ctrlState.submenu) controller.closeSubmenu();
					}
				}
			}}
			onclick={() => {
				if (item.submenu && !item.run) controller.openSubmenu(item.submenu);
				else controller.activate(item.id);
			}}
		>
			{#if isColorItem(item)}
				<span
					class={classes.swatch()}
					style:color={isTextColorItem(item) ? swatchOf(item) : undefined}
					style:background={isBgColorItem(item) ? swatchOf(item) : undefined}
					aria-hidden="true"
				>
					{isTextColorItem(item) ? 'A' : ''}
				</span>
			{:else}
				<DocumentEditorRowIcon id={item.icon ?? item.id} />
			{/if}
			<span class="truncate">{item.label}</span>
			{#if item.submenu}
				<span class={classes.rowHint()} aria-hidden="true">
					{@render caretRightIcon({ size: '1em' })}
				</span>
			{:else if item.checked !== undefined}
				<span class={classes.toggle({ on: item.checked })} aria-hidden="true"></span>
			{:else if current}
				<span class={classes.rowHint({ class: 'text-neutral' })} aria-hidden="true">
					{@render checkIcon({ size: '1em' })}
				</span>
			{:else if hint}
				<span class={classes.rowHint()}>{hint}</span>
			{/if}
		</MenuOption>
	{/each}
{/snippet}

{#if ctrlState.isOpen}
	<DocumentEditorFloating
		anchor={() => anchor}
		position="right-start"
		surface={classes.surface({ size: ui.size })}
	>
		{#snippet children(floating)}
			<div
				{...floating}
				class={classes.menu({ width: 'block' })}
				data-testid="block-menu"
				data-document-editor-menu="block"
				data-open=""
				data-edytor-block-menu
				tabindex="-1"
				role="presentation"
				onmousedown={keepFocus}
				onkeydown={onMenuKeyDown}
				bind:this={menuNode}
			>
				<div class={classes.menuField()}>
					<TextInput
						size="small"
						placeholder={t.documentEditorBlockSearch}
						value={query}
						onValueChange={(value) => (query = value ?? '')}
						inputAttrs={{
							'aria-label': t.documentEditorBlockSearchLabel,
							'aria-activedescendant': activeDescendant,
							'aria-controls': menuId,
							autocomplete: 'off'
						}}
					/>
				</div>
				<div
					class={classes.menuList()}
					id={menuId}
					role="menu"
					aria-label={t.documentEditorBlockMenu}
				>
					{#if !hasQuery}
						<div class={classes.menuHeading()} role="presentation">{headingLabel}</div>
					{/if}
					{@render list(filteredItems, false)}
					{#if filteredItems.length === 0}
						<div class={classes.menuEmpty()} role="presentation">{t.documentEditorNoResults}</div>
					{/if}
				</div>
			</div>
		{/snippet}
	</DocumentEditorFloating>

	{#if ctrlState.submenu && !hasQuery}
		<DocumentEditorFloating
			anchor={() => menuNode}
			position="right-start"
			offset={4}
			surface={classes.surface({ size: ui.size })}
		>
			{#snippet children(floating)}
				<div
					{...floating}
					class={classes.menu({ width: 'flyout' })}
					data-document-editor-menu="block-flyout"
					data-open=""
					data-testid="block-menu-flyout"
					role="menu"
					tabindex="-1"
					aria-label={ctrlState.submenu === 'color'
						? t.documentEditorColor
						: t.documentEditorTurnInto}
					aria-activedescendant={submenuActiveDescendant}
					onmousedown={keepFocus}
					onkeydown={onMenuKeyDown}
					bind:this={flyoutNode}
				>
					<div class={classes.menuList()} role="presentation">
						{#if ctrlState.submenu === 'color'}
							<div class={classes.menuHeading()} role="presentation">
								{t.documentEditorTextColor}
							</div>
							{@render list(colorTextItems, true, 0)}
							{#if colorBgItems.length}
								<div class={classes.menuHeading()} role="presentation">
									{t.documentEditorBackgroundColor}
								</div>
								{@render list(colorBgItems, true, colorTextItems.length)}
							{/if}
						{:else}
							<div class={classes.menuHeading()} role="presentation">
								{t.documentEditorTurnInto}
							</div>
							{@render list(ctrlState.submenuItems, true)}
						{/if}
					</div>
				</div>
			{/snippet}
		</DocumentEditorFloating>
	{/if}
{/if}
