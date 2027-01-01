<!--
	A trigger's menu: `@` mentions (a person's avatar, name and line) or `[[` page links (a page's
	icon and title), wired to v9's headless `TriggerController<T>`.
-->
<script lang="ts" generics="T">
	import type { MentionItem, PageLinkItem, TriggerController } from 'edytor/core';
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import Avatar from '../Avatar/Avatar.svelte';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { announceList, avatarOf, caretAnchor, keepFocus } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';
	import { useControllerState } from './documentEditor.controllers.svelte.js';

	let {
		controller,
		host = null,
		kind
	}: {
		controller: TriggerController<T>;
		host?: HTMLElement | null;
		kind: 'mention' | 'page';
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const uid = $props.id();
	const listId = `${uid}-trigger-list`;

	const published = useControllerState(() => controller);
	const ctrlState = $derived(published.current);

	const items = $derived(ctrlState.items);
	const resolvedAnchor = $derived(caretAnchor(() => host));
	const name = $derived(kind === 'mention' ? t.documentEditorPeople : t.documentEditorPages);

	const activeOptionId = $derived(
		ctrlState.open && items[ctrlState.selectedIndex]
			? `${listId}-opt-${ctrlState.selectedIndex}`
			: undefined
	);

	$effect(() => {
		if (ctrlState.open) return announceList(host, listId, activeOptionId);
	});

	const person = (item: T) => item as unknown as MentionItem;
	const page = (item: T) => item as unknown as PageLinkItem;
	const keyOf = (item: T, index: number) => {
		if (item && typeof item === 'object' && 'id' in item) {
			const id = (item as { id?: unknown }).id;
			if (typeof id === 'string' || typeof id === 'number') return `${index}:${id}`;
		}
		return String(index);
	};

	const selectIndex = (index: number) => {
		const delta = index - ctrlState.selectedIndex;
		if (delta !== 0) controller.move(delta);
	};
</script>

{#if ctrlState.open}
	<DocumentEditorFloating anchor={() => resolvedAnchor} haspopup="listbox">
		{#snippet children(floating)}
			<div
				{...floating}
				class={classes.menu({ width: 'trigger' })}
				data-document-editor-menu={kind}
				data-open=""
				data-testid="trigger-menu"
				role="presentation"
				onmousedown={keepFocus}
			>
				<div
					class={classes.menuList()}
					id={listId}
					role="listbox"
					aria-label={name}
					aria-busy={ctrlState.loading}
				>
					{#each items as item, index (keyOf(item, index))}
						{@const selected = ctrlState.selectedIndex === index}
						<MenuOption
							role="option"
							size={ui.size}
							density="compact"
							highlighted={selected}
							data-testid="trigger-menu-item"
							data-mention-kind={kind === 'mention' ? 'mention' : undefined}
							attrs={{
								id: `${listId}-opt-${index}`,
								'aria-selected': String(selected),
								onmousemove: () => selectIndex(index)
							}}
							onclick={() => {
								selectIndex(index);
								controller.choose();
							}}
						>
							{#if kind === 'mention'}
								<span class="inline-flex shrink-0" aria-hidden="true">
									<Avatar
										size="small"
										src={avatarOf(person(item).avatar)}
										name={person(item).label}
										alt=""
										class="size-5 shrink-0"
									/>
								</span>
								<span class="truncate">{person(item).label}</span>
								{#if person(item).description}
									<span class={classes.rowHint({ class: 'truncate' })}>
										{person(item).description}
									</span>
								{/if}
							{:else}
								<span class={classes.rowIcon()} aria-hidden="true">{page(item).icon ?? '📄'}</span>
								<span class="truncate">{page(item).title || t.documentEditorUntitled}</span>
							{/if}
						</MenuOption>
					{/each}
					{#if items.length === 0}
						<div class={classes.menuEmpty()} data-testid="trigger-menu-empty">
							{ctrlState.loading ? t.documentEditorSearching : t.documentEditorNoResults}
						</div>
					{/if}
				</div>
			</div>
		{/snippet}
	</DocumentEditorFloating>
{/if}
