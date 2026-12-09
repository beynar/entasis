<!--
	The bar under a suggestion (Notion AI's / tracked review), wired to edytor v9's headless
	`SuggestionsController`. No press on it takes the editor's focus.
-->
<script lang="ts">
	import type { Suggestion, SuggestionsController } from 'edytor/core';
	import Button from '../Button/Button.svelte';
	import Kbd from '../Kbd/Kbd.svelte';
	import { dom } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let {
		controller,
		suggestion,
		readonly = false,
		onRetry
	}: {
		controller: SuggestionsController;
		suggestion: Suggestion;
		readonly?: boolean;
		onRetry?: () => void;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const keep = (event: MouseEvent) => event.preventDefault();
	const isMac =
		typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform ?? '');
	const isTracked = $derived(suggestion.mode === 'tracked');
	const metaLabel = $derived(
		typeof suggestion.meta?.label === 'string' ? suggestion.meta.label : undefined
	);
	const authorName = $derived(
		suggestion.author ? suggestion.author.name || suggestion.author.id : undefined
	);
	const label = $derived(
		suggestion.streaming
			? t.documentEditorWriting(metaLabel ?? t.documentEditorAI)
			: isTracked && authorName
				? authorName
				: (metaLabel ?? t.documentEditorSuggestion)
	);
</script>

<div
	class={[classes.surface({ size: ui.size }), classes.suggestionBar()]}
	data-suggestion-bar
	data-testid="suggestion-bar"
>
	<span
		class={classes.suggestionLabel()}
		data-edytor-suggestion-label
		style:--edytor-range-color={suggestion.author?.color}
	>
		{label}
	</span>
	{#if !readonly}
		<Button
			variant="ghost"
			size="small"
			tool={false}
			onclick={() => controller.accept(suggestion.id)}
			{@attach dom({ 'data-edytor-suggestion-accept': '' }, { mousedown: keep })}
		>
			{t.documentEditorAccept}
			{#if !isTracked}
				<Kbd size="small">{isMac ? '⌘↵' : `${t.documentEditorCtrl}+↵`}</Kbd>
			{/if}
		</Button>
		<Button
			variant="ghost"
			size="small"
			tool={false}
			onclick={() => controller.reject(suggestion.id)}
			{@attach dom(
				{
					'data-edytor-suggestion-reject': isTracked ? '' : undefined,
					'data-edytor-suggestion-discard': isTracked ? undefined : ''
				},
				{ mousedown: keep }
			)}
		>
			{isTracked ? t.documentEditorReject : t.documentEditorDiscard}
			{#if !isTracked}<Kbd size="small">{t.documentEditorEscape}</Kbd>{/if}
		</Button>
	{:else}
		<span class="px-sm text-neutral/70" data-edytor-suggestion-pending>
			{t.documentEditorSuggested}
		</span>
	{/if}
	{#if onRetry && !readonly}
		<Button
			variant="ghost"
			size="small"
			tool={false}
			onclick={onRetry}
			{@attach dom({ 'data-edytor-suggestion-retry': '' }, { mousedown: keep })}
		>
			{t.documentEditorRetry}
		</Button>
	{/if}
</div>
