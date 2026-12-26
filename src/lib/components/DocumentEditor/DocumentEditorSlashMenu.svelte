<!--
	The slash menu and the `+`'s menu (Notion's), wired to v9's headless `SlashMenuController`.
	Renders inside a `[data-edytor-slash-menu-host]` container via `DocumentEditorFloating` (top
	layer Popover with exit ghost), keeping ARIA listbox semantics and focus in the editor (or in
	the search field when opened from `+`).
-->
<script lang="ts">
	import { isCompositionKey } from '$lib/utils/keyboard.js';
	import { untrack } from 'svelte';
	import type { VirtualElement } from '@floating-ui/dom';
	import type { SlashItem, SlashMenuController, SlashMenuState } from 'edytor/core';
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import TextInput from '../Form/TextInput/TextInput.svelte';
	import Kbd from '../Kbd/Kbd.svelte';
	import DocumentEditorRowIcon from './DocumentEditorRowIcon.svelte';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { caretAnchor, keepFocus } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';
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

	let ctrlState = $state<SlashMenuState>(untrack(() => controller.state));
	let menuEl = $state<HTMLElement>();

	$effect(() => {
		ctrlState = controller.state;
		return controller.subscribe((next) => {
			ctrlState = next;
		});
	});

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

	// Publish `aria-controls` and `aria-activedescendant` on the editor root when driven by `/` typing.
	$effect(() => {
		if (!host || searchable) return;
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

	// Close searchable insert menu on outside click.
	$effect(() => {
		if (!ctrlState.open || !searchable || typeof document === 'undefined') return;
		const onDocDown = (event: PointerEvent) => {
			if (!(event.target instanceof Node)) return;
			if (menuEl?.contains(event.target)) return;
			const el =
				event.target.nodeType === 1 ? (event.target as HTMLElement) : event.target.parentElement;
			if (el?.closest('[data-testid="block-add"]')) return;
			controller.close();
		};
		document.addEventListener('pointerdown', onDocDown, true);
		return () => document.removeEventListener('pointerdown', onDocDown, true);
	});

	// Scroll highlighted option into view.
	$effect(() => {
		void ctrlState.selectedIndex;
		if (!ctrlState.open || !menuEl || !activeOptionId) return;
		menuEl.querySelector(`#${CSS.escape(activeOptionId)}`)?.scrollIntoView?.({ block: 'nearest' });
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
		<DocumentEditorFloating
			anchor={() => resolvedAnchor}
			haspopup="listbox"
			surface={classes.surface({ size: ui.size })}
		>
			{#snippet children(floating)}
				<div
					{...floating}
					bind:this={menuEl}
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
									onkeydown: onSearchKeyDown
								}}
								{@attach (node: HTMLElement) =>
									node.querySelector('input')?.focus({ preventScroll: true })}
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
