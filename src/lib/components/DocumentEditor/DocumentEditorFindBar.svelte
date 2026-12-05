<!--
	The find bar (Notion's), for `createFindPlugin({ bar })`: the query, the count, Match case, the
	steps and Close, then Replace and Replace all where the editor may change. The fields' Enter,
	Shift+Enter, Escape and focus are edytor's `field` and `replaceField` attachments.
-->
<script lang="ts">
	import { createAttachmentKey } from 'svelte/attachments';
	import type { FindController } from 'edytor';
	import Button from '../Button/Button.svelte';
	import TextInput from '../Form/TextInput/TextInput.svelte';
	import { textAaIcon } from '../Icons/textAa.js';
	import { caretUpIcon } from '../Icons/caretUp.js';
	import { caretDownIcon } from '../Icons/caretDown.js';
	import { xIcon } from '../Icons/x.js';
	import type { DocumentEditorIcon } from './documentEditor.icons.js';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { dom, insetAnchor } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let { find }: { find: FindController } = $props();
	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const fieldKey = createAttachmentKey();
	const anchor = insetAnchor(() => find.anchor, { top: 8, inline: 0 });
	const replaceKey = createAttachmentKey();
	const none = $derived(!find.matches.length);
	const count = $derived(
		find.matches.length
			? t.documentEditorFindCount(find.current + 1, find.matches.length)
			: t.documentEditorNoResults
	);

	type Control = {
		name: string;
		label: string;
		hint: string;
		icon: DocumentEditorIcon;
		run: () => unknown;
		pressed?: boolean;
		disabled?: boolean;
	};
	const searching: Control[] = $derived([
		{
			name: 'case',
			label: t.documentEditorMatchCase,
			hint: t.documentEditorMatchCase,
			icon: textAaIcon,
			run: () => (find.caseSensitive = !find.caseSensitive),
			pressed: find.caseSensitive
		},
		{
			name: 'previous',
			label: t.documentEditorPreviousMatch,
			hint: t.documentEditorPreviousMatchHint,
			icon: caretUpIcon,
			run: find.previous,
			disabled: none
		},
		{
			name: 'next',
			label: t.documentEditorNextMatch,
			hint: t.documentEditorNextMatchHint,
			icon: caretDownIcon,
			run: find.next,
			disabled: none
		},
		{
			name: 'close',
			label: t.close,
			hint: t.documentEditorCloseHint,
			icon: xIcon,
			run: () => find.close()
		}
	]);
</script>

<!-- Inside the editor's top corner, 8px down; kept in the viewport over a long document. -->
<DocumentEditorFloating
	anchor={() => anchor}
	position="bottom-end"
	offset={0}
	hideWithAnchor={false}
	surface={classes.surface({ size: ui.size })}
>
	{#snippet children(floating)}
		<div
			{...floating}
			class={classes.bar({ class: 'w-[min(26rem,calc(100vw-1rem))]' })}
			data-edytor-find
			data-document-editor-find
			data-open=""
			data-testid="find-bar"
			role="search"
			aria-label={t.documentEditorFind}
		>
			<div class={classes.barRow()}>
				<TextInput
					size="small"
					class="min-w-0 flex-1"
					placeholder={t.documentEditorFind}
					value={find.query}
					onValueChange={(value) => (find.query = value ?? '')}
					inputAttrs={{
						'aria-label': t.documentEditorFindQuery,
						'data-edytor-find-query': '',
						'data-testid': 'find-query',
						autocomplete: 'off',
						spellcheck: 'false',
						[fieldKey]: find.field
					}}
				/>
				<span
					class={classes.count()}
					data-edytor-find-count
					data-testid="find-count"
					aria-live="polite">{find.query ? count : ''}</span
				>
				{#each searching as control (control.name)}
					<Button
						variant="ghost"
						size="small"
						squared
						tool={false}
						color={control.pressed ? 'primary' : undefined}
						label={control.label}
						pressed={control.pressed}
						disabled={control.disabled}
						onclick={() => control.run()}
						{@attach dom({ [`data-edytor-find-${control.name}`]: '', title: control.hint })}
					>
						{@render control.icon({ size: '1rem' })}
					</Button>
				{/each}
			</div>
			{#if find.canReplace}
				<div class={classes.barRow()}>
					<TextInput
						size="small"
						class="min-w-0 flex-1"
						placeholder={t.documentEditorReplaceWith}
						value={find.replacement}
						onValueChange={(value) => (find.replacement = value ?? '')}
						inputAttrs={{
							'aria-label': t.documentEditorReplaceWith,
							'data-edytor-find-replacement': '',
							autocomplete: 'off',
							spellcheck: 'false',
							[replaceKey]: find.replaceField
						}}
					/>
					<Button
						variant="ghost"
						size="small"
						tool={false}
						disabled={none}
						onclick={() => find.replace()}
						{@attach dom({ 'data-edytor-find-replace': '' })}>{t.documentEditorReplace}</Button
					>
					<Button
						variant="ghost"
						size="small"
						tool={false}
						disabled={none}
						onclick={() => find.replaceAll()}
						{@attach dom({ 'data-edytor-find-replace-all': '' })}
						>{t.documentEditorReplaceAll}</Button
					>
				</div>
			{/if}
		</div>
	{/snippet}
</DocumentEditorFloating>
