<!--
	The bar under a suggestion (tracked review), wired to edytor's CRDT `ReviewController`.
	No press on it takes the editor's focus.
-->
<script lang="ts">
	import type { ReviewController, ReviewItem } from 'edytor/review';
	import Button from '../Button/Button.svelte';
	import Kbd from '../Kbd/Kbd.svelte';
	import { dom, keepFocus } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let {
		controller,
		suggestion,
		readonly = false
	}: {
		controller: ReviewController;
		suggestion: ReviewItem;
		readonly?: boolean;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const isMac =
		typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform ?? '');
	const isTracked = $derived(suggestion.mode === 'tracked');
	const metaLabel = $derived(
		suggestion.label ??
			(typeof suggestion.meta?.label === 'string' ? suggestion.meta.label : undefined)
	);
	const authorName = $derived(
		suggestion.author ? suggestion.author.name || suggestion.author.id : undefined
	);
	const label = $derived(
		isTracked && authorName ? authorName : (metaLabel ?? t.documentEditorSuggestion)
	);
	const canAccept = $derived(suggestion.canAccept !== false);
	const canReject = $derived(suggestion.canReject !== false);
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
	{#if !readonly && (canAccept || canReject)}
		{#if canAccept}
			<Button
				type="button"
				variant="ghost"
				size="small"
				tool={false}
				onclick={() => controller.accept(suggestion.id)}
				{@attach dom({ 'data-edytor-suggestion-accept': '' }, { mousedown: keepFocus })}
			>
				{t.documentEditorAccept}
				{#if !isTracked}
					<Kbd size="small">{isMac ? '⌘↵' : `${t.documentEditorCtrl}+↵`}</Kbd>
				{/if}
			</Button>
		{/if}
		{#if canReject}
			<Button
				type="button"
				variant="ghost"
				size="small"
				tool={false}
				onclick={() => controller.reject(suggestion.id)}
				{@attach dom(
					{
						'data-edytor-suggestion-reject': isTracked ? '' : undefined,
						'data-edytor-suggestion-discard': isTracked ? undefined : ''
					},
					{ mousedown: keepFocus }
				)}
			>
				{isTracked ? t.documentEditorReject : t.documentEditorDiscard}
				{#if !isTracked}<Kbd size="small">{t.documentEditorEscape}</Kbd>{/if}
			</Button>
		{/if}
	{:else}
		<span class="px-sm text-neutral/70" data-edytor-suggestion-pending>
			{t.documentEditorSuggested}
		</span>
	{/if}
</div>
