<!--
	The slash menu and the `+`'s menu (Notion's), for `createSlashMenuPlugin({ menu })`. The keys of a
	`+`'s menu (`keys`), the listbox's id, role and publication to the view's root (`popup`) and a
	row's ARIA (`option(index)`) are the controller's attachments. A press in the menu keeps the
	focus where it is (its field, or the editor's caret).
-->
<script lang="ts">
	import { createAttachmentKey } from 'svelte/attachments';
	import type { EditorCommand, SlashMenuController } from 'edytor';
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import TextInput from '../Form/TextInput/TextInput.svelte';
	import Kbd from '../Kbd/Kbd.svelte';
	import DocumentEditorRowIcon from './DocumentEditorRowIcon.svelte';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { keepFocus } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';
	import { groupName } from './documentEditor.words.js';

	let { controller }: { controller: SlashMenuController } = $props();
	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const commands = $derived(controller.commands);

	/** The rows by group, in order: a run of one group's rows under its heading. */
	const groups = $derived.by(() => {
		const runs: { name: string; rows: { command: EditorCommand; index: number }[] }[] = [];
		commands.forEach((command, index) => {
			const name = command.group ?? '';
			const run = runs.at(-1);
			if (run && run.name === name) run.rows.push({ command, index });
			else runs.push({ name, rows: [{ command, index }] });
		});
		return runs;
	});
	const keysKey = createAttachmentKey();
</script>

<DocumentEditorFloating
	anchor={() => controller.anchor}
	haspopup="listbox"
	surface={classes.surface({ size: ui.size })}
>
	{#snippet children(floating)}
		<div
			{...floating}
			class={[classes.menu({ width: 'slash' }), 'min-h-30']}
			data-document-editor-menu="slash"
			data-open=""
			data-testid="slash-menu"
			tabindex="-1"
			role="presentation"
			onmousedown={keepFocus}
		>
			{#if controller.addition}
				<div class={classes.menuField()}>
					<TextInput
						size="small"
						placeholder={t.documentEditorSlashFilter}
						value={controller.query}
						onValueChange={(value) => controller.search(value ?? '')}
						inputAttrs={{
							'aria-label': t.documentEditorSlashFilterLabel,
							role: 'combobox',
							'aria-expanded': 'true',
							'aria-autocomplete': 'list',
							'aria-controls': controller.listId,
							autocomplete: 'off',
							[keysKey]: controller.keys
						}}
					/>
				</div>
			{:else}
				<div class="sr-only" data-testid="slash-menu-query" aria-live="polite">
					/{controller.query}
				</div>
			{/if}
			<div
				class={classes.menuList()}
				role="listbox"
				aria-label={t.documentEditorSlashList}
				{@attach controller.popup}
			>
				{#if commands.length === 0}
					<div class={classes.menuEmpty()} data-testid="slash-menu-empty">
						{t.documentEditorNoResults}
					</div>
				{/if}
				{#each groups as group, at (`${at}:${group.name}`)}
					<div role="group" aria-label={group.name ? groupName(t, group.name) : undefined}>
						{#if group.name}
							<div class={classes.menuHeading()} aria-hidden="true">{groupName(t, group.name)}</div>
						{/if}
						{#each group.rows as { command, index } (command.id)}
							<MenuOption
								role="option"
								size={ui.size}
								density="compact"
								highlighted={controller.index === index}
								data-command-id={command.id}
								data-testid="slash-menu-item"
								attrs={{ onmousemove: () => (controller.index = index) }}
								onclick={() => void controller.run(command)}
								{@attach controller.option(index)}
							>
								<DocumentEditorRowIcon id={command.id} glyph={command.icon} />
								<span class="truncate">{command.label}</span>
								{#if command.hint}<span class={classes.rowHint()}>{command.hint}</span>{/if}
							</MenuOption>
						{/each}
					</div>
				{/each}
			</div>
			<button
				type="button"
				class={classes.menuFooter()}
				tabindex="-1"
				onclick={() => controller.dismiss()}
			>
				<span>{t.documentEditorSlashClose}</span>
				<Kbd size="small">{t.documentEditorSlashCloseKey}</Kbd>
			</button>
		</div>
	{/snippet}
</DocumentEditorFloating>
