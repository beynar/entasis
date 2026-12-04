<!--
	The bar under a block suggestion (Notion AI's), for `createSuggestionBarPlugin({ bar })`: its
	label, Accept, Discard, and Try again when the app passed `onRetry`. Under a shared suggestion:
	its author ("Ada (AI)"), Accept and Reject for a view that may decide, Withdraw for its author,
	and "Suggested" for a view that only reads. No press on it takes the editor's focus.
-->
<script lang="ts">
	import type { SuggestionBarPayload } from 'edytor';
	import Button from '../Button/Button.svelte';
	import Kbd from '../Kbd/Kbd.svelte';
	import { dom } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let { bar }: { bar: SuggestionBarPayload } = $props();
	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const suggestion = $derived(bar.suggestion);
	const author = $derived(bar.author);
	const keep = (event: MouseEvent) => event.preventDefault();
	const via = $derived(
		suggestion.shared && suggestion.via
			? suggestion.via.toLowerCase() === 'ai'
				? t.documentEditorAI
				: suggestion.via
			: undefined
	);
	const name = $derived(
		author &&
			(via
				? t.documentEditorSuggestionAuthor(author.name ?? author.id, via)
				: (author.name ?? author.id))
	);
	const label = $derived(
		suggestion.status === 'streaming'
			? t.documentEditorWriting(suggestion.label ?? t.documentEditorAI)
			: suggestion.shared
				? name
				: (suggestion.label ?? t.documentEditorSuggestion)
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
		style:--edytor-range-color={author?.color}>{label}</span
	>
	{#if bar.canDecide}
		<Button
			variant="ghost"
			size="small"
			tool={false}
			onclick={bar.accept}
			{@attach dom({ 'data-edytor-suggestion-accept': '' }, { mousedown: keep })}
		>
			{t.documentEditorAccept}
			{#if !suggestion.shared}
				<Kbd size="small">{bar.mac ? '⌘↵' : `${t.documentEditorCtrl}+↵`}</Kbd>
			{/if}
		</Button>
	{/if}
	{#if suggestion.shared && bar.canDecide && !suggestion.mine}
		<Button
			variant="ghost"
			size="small"
			tool={false}
			onclick={bar.reject}
			{@attach dom({ 'data-edytor-suggestion-reject': '' }, { mousedown: keep })}
			>{t.documentEditorReject}</Button
		>
	{:else if !suggestion.shared || !bar.readonly}
		<Button
			variant="ghost"
			size="small"
			tool={false}
			onclick={bar.discard}
			{@attach dom({ 'data-edytor-suggestion-discard': '' }, { mousedown: keep })}
		>
			{suggestion.shared ? t.documentEditorWithdraw : t.documentEditorDiscard}
			{#if !suggestion.shared}<Kbd size="small">{t.documentEditorEscape}</Kbd>{/if}
		</Button>
	{:else}
		<span class="px-sm text-neutral/70" data-edytor-suggestion-pending
			>{t.documentEditorSuggested}</span
		>
	{/if}
	{#if bar.retry && !bar.readonly}
		<Button
			variant="ghost"
			size="small"
			tool={false}
			onclick={bar.retry}
			{@attach dom({ 'data-edytor-suggestion-retry': '' }, { mousedown: keep })}
			>{t.documentEditorRetry}</Button
		>
	{/if}
</div>
