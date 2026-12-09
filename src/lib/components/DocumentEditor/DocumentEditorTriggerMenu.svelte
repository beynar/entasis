<!--
	A trigger's menu: `@` mentions (a person's avatar, name and line), `[[` page links (a page's icon
	and title) or a custom trigger, wired to v9's headless `TriggerController<T>`.
-->
<script lang="ts" generics="T">
	import { untrack } from 'svelte';
	import type { MentionItem, PageLinkItem, TriggerController, TriggerState } from 'edytor/core';
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import Avatar from '../Avatar/Avatar.svelte';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { avatarOf, caretAnchor } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let {
		controller,
		host = null,
		trigger = '',
		kind = 'trigger'
	}: {
		controller: TriggerController<T>;
		host?: HTMLElement | null;
		trigger?: string;
		kind?: 'trigger' | 'mention' | 'page';
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const uid = $props.id();
	const listId = `${uid}-trigger-list`;

	let ctrlState = $state<TriggerState<T>>(untrack(() => controller.state));

	$effect(() => {
		ctrlState = controller.state;
		return controller.subscribe((next) => {
			ctrlState = next;
		});
	});

	const items = $derived(ctrlState.items);
	const resolvedAnchor = $derived(caretAnchor(() => host));
	const name = $derived(
		kind === 'mention'
			? t.documentEditorPeople
			: kind === 'page'
				? t.documentEditorPages
				: t.documentEditorSuggestions
	);

	const activeOptionId = $derived(
		ctrlState.open && items[ctrlState.selectedIndex]
			? `${listId}-opt-${ctrlState.selectedIndex}`
			: undefined
	);

	$effect(() => {
		if (!host) return;
		if (!ctrlState.open) {
			if (host.getAttribute('aria-controls') === listId) host.removeAttribute('aria-controls');
			host.removeAttribute('aria-activedescendant');
			return;
		}
		host.setAttribute('aria-controls', listId);
		if (activeOptionId) host.setAttribute('aria-activedescendant', activeOptionId);
		else host.removeAttribute('aria-activedescendant');
		return () => {
			if (host.getAttribute('aria-controls') === listId) host.removeAttribute('aria-controls');
			host.removeAttribute('aria-activedescendant');
		};
	});

	const person = (item: T) => item as unknown as MentionItem;
	const page = (item: T) => item as unknown as PageLinkItem;
	const labelOf = (item: T) => {
		if (typeof item === 'string') return item;
		if (item && typeof item === 'object') {
			const rec = item as Record<string, unknown>;
			if (typeof rec.label === 'string') return rec.label;
			if (typeof rec.title === 'string') return rec.title;
			if (typeof rec.id === 'string') return rec.id;
		}
		return String(item);
	};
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
	<DocumentEditorFloating
		anchor={() => resolvedAnchor}
		haspopup="listbox"
		surface={classes.surface({ size: ui.size })}
	>
		{#snippet children(floating)}
			<div
				{...floating}
				class={classes.menu({ width: 'trigger' })}
				data-document-editor-menu={kind}
				data-open=""
				data-testid="trigger-menu"
				data-trigger={trigger}
				role="presentation"
				onmousedown={(event) => event.preventDefault()}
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
							{:else if kind === 'page'}
								<span class={classes.rowIcon()} aria-hidden="true">{page(item).icon ?? '📄'}</span>
								<span class="truncate">{page(item).title || t.documentEditorUntitled}</span>
							{:else}
								<span class="truncate">{labelOf(item)}</span>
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
