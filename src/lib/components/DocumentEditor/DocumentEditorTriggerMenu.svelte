<!--
	A trigger's menu: `@` mentions (a person's avatar, name and line), `[[` page links (a page's icon
	and title) or a plugin's own trigger (the item's label). The listbox's id, role and publication
	to the view's root are the controller's `popup` attachment, a row's ARIA its `option(index)`. A
	press in the menu keeps the editor's focus and its caret at the query.
-->
<script lang="ts" generics="T">
	import type { MentionItem, PageLinkItem, TriggerMenuController } from 'edytor';
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import Avatar from '../Avatar/Avatar.svelte';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { avatarOf } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let {
		controller,
		kind = 'trigger'
	}: { controller: TriggerMenuController<T>; kind?: 'trigger' | 'mention' | 'page' } = $props();
	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const items = $derived(controller.items);
	const name = $derived(
		kind === 'mention'
			? t.documentEditorPeople
			: kind === 'page'
				? t.documentEditorPages
				: t.documentEditorSuggestions
	);
	const person = (item: T) => item as unknown as MentionItem;
	const page = (item: T) => item as unknown as PageLinkItem;
</script>

<DocumentEditorFloating
	anchor={() => controller.anchor}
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
			data-trigger={controller.char}
			role="presentation"
			onmousedown={(event) => event.preventDefault()}
		>
			<div
				class={classes.menuList()}
				role="listbox"
				aria-label={name}
				aria-busy={controller.loading}
				{@attach controller.popup}
			>
				<!-- Keyed by position and key: two rows may share a key (a label without an id). -->
				{#each items as item, index (`${index}:${controller.keyOf(item)}`)}
					<MenuOption
						role="option"
						size={ui.size}
						density="compact"
						highlighted={controller.index === index}
						data-testid="trigger-menu-item"
						data-mention-kind={kind === 'mention' ? controller.trigger.name : undefined}
						attrs={{ onmousemove: () => (controller.index = index) }}
						onclick={() => void controller.pick(item)}
						{@attach controller.option(index)}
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
								<span class={classes.rowHint({ class: 'truncate' })}
									>{person(item).description}</span
								>
							{/if}
						{:else if kind === 'page'}
							<span class={classes.rowIcon()} aria-hidden="true">{page(item).icon ?? '📄'}</span>
							<span class="truncate">{page(item).title || t.documentEditorUntitled}</span>
						{:else}
							<span class="truncate">{controller.labelOf(item)}</span>
						{/if}
					</MenuOption>
				{/each}
				{#if items.length === 0}
					<div class={classes.menuEmpty()} data-testid="trigger-menu-empty">
						{controller.loading ? t.documentEditorSearching : t.documentEditorNoResults}
					</div>
				{/if}
			</div>
		</div>
	{/snippet}
</DocumentEditorFloating>
