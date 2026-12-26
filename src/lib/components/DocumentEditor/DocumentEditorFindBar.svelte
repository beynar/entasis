<!--
	The find & replace bar (Notion's), wired to edytor v9's headless `FindController`: the query,
	the count, Match case, Previous/Next and Close, plus Replace and Replace all when editable.
-->
<script lang="ts">
	import { isCompositionKey } from '$lib/utils/keyboard.js';
	import { untrack } from 'svelte';
	import { createAttachmentKey } from 'svelte/attachments';
	import type { FindController, FindState } from 'edytor/core';
	import Button from '../Button/Button.svelte';
	import TextInput from '../Form/TextInput/TextInput.svelte';
	import { textAaIcon } from '../Icons/textAa.js';
	import { caretUpIcon } from '../Icons/caretUp.js';
	import { caretDownIcon } from '../Icons/caretDown.js';
	import { xIcon } from '../Icons/x.js';
	import type { DocumentEditorIcon } from './documentEditor.icons.js';
	import DocumentEditorFloating from './DocumentEditorFloating.svelte';
	import { dom, insetAnchor, type ChromeAnchor } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let {
		controller,
		anchor = null,
		host = null,
		canReplace = true
	}: {
		controller: FindController;
		anchor?: ChromeAnchor | null;
		host?: HTMLElement | null;
		canReplace?: boolean;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const focusKey = createAttachmentKey();
	const pinnedAnchor = insetAnchor(() => anchor, { top: 8, inline: 0 });

	let ctrlState = $state<FindState>(untrack(() => controller.state()));
	let replacement = $state('');

	$effect(() => {
		ctrlState = controller.state();
		return controller.subscribe((next) => {
			ctrlState = next;
		});
	});

	const closeAndFocus = () => {
		controller.close();
		host?.focus({ preventScroll: true });
	};

	const none = $derived(!ctrlState.matches.length);
	const count = $derived(
		ctrlState.matches.length
			? t.documentEditorFindCount(Math.max(0, ctrlState.activeIndex) + 1, ctrlState.matches.length)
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
			run: () =>
				controller.setQuery(ctrlState.query, {
					caseSensitive: !ctrlState.options.caseSensitive
				}),
			pressed: ctrlState.options.caseSensitive
		},
		{
			name: 'previous',
			label: t.documentEditorPreviousMatch,
			hint: t.documentEditorPreviousMatchHint,
			icon: caretUpIcon,
			run: () => controller.prev(),
			disabled: none
		},
		{
			name: 'next',
			label: t.documentEditorNextMatch,
			hint: t.documentEditorNextMatchHint,
			icon: caretDownIcon,
			run: () => controller.next(),
			disabled: none
		},
		{
			name: 'close',
			label: t.close,
			hint: t.documentEditorCloseHint,
			icon: xIcon,
			run: () => closeAndFocus()
		}
	]);

	const onQueryKeyDown = (event: KeyboardEvent) => {
		if (isCompositionKey(event)) return;
		if (event.key === 'Escape') {
			event.preventDefault();
			closeAndFocus();
		} else if (event.key === 'Enter') {
			event.preventDefault();
			if (event.shiftKey) controller.prev();
			else controller.next();
		}
	};

	const onReplaceKeyDown = (event: KeyboardEvent) => {
		if (isCompositionKey(event)) return;
		if (event.key === 'Escape') {
			event.preventDefault();
			closeAndFocus();
		} else if (event.key === 'Enter') {
			event.preventDefault();
			controller.replace(replacement);
		}
	};
</script>

{#if ctrlState.open}
	<!-- Inside the editor's top corner, 8px down; kept in the viewport over a long document. -->
	<DocumentEditorFloating
		anchor={() => pinnedAnchor}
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
						value={ctrlState.query}
						onValueChange={(value) => controller.setQuery(value ?? '')}
						inputAttrs={{
							'aria-label': t.documentEditorFindQuery,
							'data-edytor-find-query': '',
							'data-testid': 'find-query',
							autocomplete: 'off',
							spellcheck: 'false',
							onkeydown: onQueryKeyDown,
							[focusKey]: (node: HTMLElement) => node.focus({ preventScroll: true })
						}}
					/>
					<span
						class={classes.count()}
						data-edytor-find-count
						data-testid="find-count"
						aria-live="polite"
					>
						{ctrlState.query ? count : ''}
					</span>
					{#each searching as control (control.name)}
						<Button
							type="button"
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
				{#if canReplace}
					<div class={classes.barRow()}>
						<TextInput
							size="small"
							class="min-w-0 flex-1"
							placeholder={t.documentEditorReplaceWith}
							value={replacement}
							onValueChange={(value) => (replacement = value ?? '')}
							inputAttrs={{
								'aria-label': t.documentEditorReplaceWith,
								'data-edytor-find-replacement': '',
								autocomplete: 'off',
								spellcheck: 'false',
								onkeydown: onReplaceKeyDown
							}}
						/>
						<Button
							type="button"
							variant="ghost"
							size="small"
							tool={false}
							disabled={none}
							onclick={() => controller.replace(replacement)}
							{@attach dom({ 'data-edytor-find-replace': '' })}
						>
							{t.documentEditorReplace}
						</Button>
						<Button
							type="button"
							variant="ghost"
							size="small"
							tool={false}
							disabled={none}
							onclick={() => controller.replaceAll(replacement)}
							{@attach dom({ 'data-edytor-find-replace-all': '' })}
						>
							{t.documentEditorReplaceAll}
						</Button>
					</div>
				{/if}
			</div>
		{/snippet}
	</DocumentEditorFloating>
{/if}
