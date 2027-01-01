<!--
	The slash menu and the `+`'s menu (Notion's), wired to v9's headless `SlashMenuController`.
	Renders inside a `[data-edytor-slash-menu-host]` container via `DocumentEditorFloating` (top
	layer Popover with exit ghost), keeping ARIA listbox semantics and focus in the editor (or in
	the search field when opened from `+`).
-->
<script lang="ts">
	import { isCompositionKey } from '$lib/utils/keyboard.js';
	import type { VirtualElement } from '@floating-ui/dom';
	import type { SlashItem, SlashMenuController } from 'edytor/core';
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import TextInput from '../Form/TextInput/TextInput.svelte';
	import Kbd from '../Kbd/Kbd.svelte';
	import DocumentEditorRowIcon from './DocumentEditorRowIcon.svelte';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import {
		announceList,
		caretAnchor,
		focusOnMount,
		keepFocus,
		onPressOutside
	} from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';
	import { useControllerState } from './documentEditor.controllers.svelte.js';
	import { groupName } from './documentEditor.words.js';

	let {
		controller,
		host = null,
		anchor,
		searchable = false
	}: {
		controller: SlashMenuController;
		host?: HTMLElement | null;
		anchor?: Element | VirtualElement | null;
		searchable?: boolean;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const uid = $props.id();
	const listId = `${uid}-list`;

	const published = useControllerState(() => controller);
	const ctrlState = $derived(published.current);

	const resolvedAnchor = $derived(anchor ?? caretAnchor(() => host));
	const commands = $derived(ctrlState.items);

	/** The rows by group, in order: a run of one group's rows under its heading. */
	const groups = $derived.by(() => {
		const runs: { name: string; rows: { command: SlashItem; index: number }[] }[] = [];
		commands.forEach((command, index) => {
			const name = command.group ?? '';
			const run = runs.at(-1);
			if (run && run.name === name) run.rows.push({ command, index });
			else runs.push({ name, rows: [{ command, index }] });
		});
		return runs;
	});

	const activeOptionId = $derived(
		ctrlState.open && commands[ctrlState.selectedIndex]
			? `${listId}-opt-${ctrlState.selectedIndex}`
			: undefined
	);

	// Opened by typing `/`, the menu is the editor's; opened by `+`, its search field's.
	$effect(() => {
		if (ctrlState.open) return announceList(searchable ? null : host, listId, activeOptionId);
	});

	$effect(() => {
		if (!ctrlState.open || !searchable) return;
		const inside = '[data-document-editor-menu="slash"], [data-testid="block-add"]';
		return onPressOutside('pointerdown', inside, () => controller.close());
	});

	const selectIndex = (index: number) => {
		const delta = index - ctrlState.selectedIndex;
		if (delta !== 0) controller.move(delta);
	};

	const onSearchKeyDown = (event: KeyboardEvent) => {
		if (isCompositionKey(event)) return;
		if (event.key === 'ArrowDown') {
			event.preventDefault();
			controller.move(1);
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			controller.move(-1);
		} else if (event.key === 'Enter') {
			event.preventDefault();
			controller.choose();
			host?.focus({ preventScroll: true });
		} else if (event.key === 'Escape') {
			event.preventDefault();
			controller.close();
			host?.focus({ preventScroll: true });
		}
	};
</script>

<div data-edytor-slash-menu-host="" class="contents">
	{#if ctrlState.open}
		<DocumentEditorFloating anchor={() => resolvedAnchor} haspopup="listbox">
			{#snippet children(floating)}
				<div
					{...floating}
					class={[classes.menu({ width: 'slash' }), 'min-h-30']}
					data-document-editor-menu="slash"
					data-open=""
					data-testid="slash-menu"
					tabindex="-1"
					role="presentation"
					onmousedown={searchable ? undefined : keepFocus}
				>
					{#if searchable}
						<div class={classes.menuField()}>
							<TextInput
								size="small"
								placeholder={t.documentEditorSlashFilter}
								value={ctrlState.query}
								onValueChange={(value) => controller.setQuery?.(value ?? '')}
								inputAttrs={{
									'aria-label': t.documentEditorSlashFilterLabel,
									role: 'combobox',
									'aria-expanded': 'true',
									'aria-autocomplete': 'list',
									'aria-controls': listId,
									'aria-activedescendant': activeOptionId,
									autocomplete: 'off',
									onkeydown: onSearchKeyDown,
									...focusOnMount
								}}
							/>
						</div>
					{:else}
						<div class="sr-only" data-testid="slash-menu-query" aria-live="polite">
							/{ctrlState.query}
						</div>
					{/if}
					<div
						class={classes.menuList()}
						id={listId}
						role="listbox"
						aria-label={t.documentEditorSlashList}
					>
						{#if commands.length === 0}
							<div class={classes.menuEmpty()} data-testid="slash-menu-empty">
								{t.documentEditorNoResults}
							</div>
						{/if}
						{#each groups as group, at (`${at}:${group.name}`)}
							<div role="group" aria-label={group.name ? groupName(t, group.name) : undefined}>
								{#if group.name}
									<div class={classes.menuHeading()} aria-hidden="true">
										{groupName(t, group.name)}
									</div>
								{/if}
								{#each group.rows as { command, index } (command.id)}
									{@const selected = ctrlState.selectedIndex === index}
									<MenuOption
										role="option"
										size={ui.size}
										density="compact"
										highlighted={selected}
										data-command-id={command.id}
										data-testid="slash-menu-item"
										attrs={{
											id: `${listId}-opt-${index}`,
											'aria-selected': String(selected),
											'data-selected': String(selected),
											onmousemove: () => selectIndex(index)
										}}
										onclick={() => {
											selectIndex(index);
											controller.choose();
										}}
									>
										<DocumentEditorRowIcon id={command.id} />
										<span class="truncate">{command.label}</span>
									</MenuOption>
								{/each}
							</div>
						{/each}
					</div>
					<button
						type="button"
						class={classes.menuFooter()}
						tabindex="-1"
						onclick={() => controller.close()}
					>
						<span>{t.documentEditorSlashClose}</span>
						<Kbd size="small">{t.documentEditorSlashCloseKey}</Kbd>
					</button>
				</div>
			{/snippet}
		</DocumentEditorFloating>
	{/if}
</div>
