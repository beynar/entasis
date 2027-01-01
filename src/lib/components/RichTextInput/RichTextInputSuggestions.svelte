<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = {
		noResults: en.noResults,
		documentEditorSearching: en.documentEditorSearching,
		suggestions: en.suggestions,
		suggestionsLoadFailed: en.suggestionsLoadFailed
	};
</script>

<script lang="ts">
	import type { AnchoredReference } from './anchored-reference.js';
	import Popover from '../Popover/Popover.svelte';
	import RichTextInputSuggestionList from './RichTextInputSuggestionList.svelte';
	import type { CommandGroup } from '../Command/command.props.js';
	import type { Sizes } from '$lib/types/theme.js';
	import type { RichTextInputThemeProps } from './richTextInput.theme.js';
	import {
		richTextInputSuggestionOptionTheme,
		useRichTextInputTheme
	} from './richTextInput.theme.js';
	import { setMenuOptionTheme } from '../MenuOption/menuOption.theme.js';

	type Props = {
		size: Sizes;
		theme?: RichTextInputThemeProps;
		open: boolean;
		anchor: AnchoredReference | null;
		items: CommandGroup<string>[];
		query: string;
		title?: string;
		status?: 'idle' | 'loading' | 'error';
		error?: unknown | null;
		empty?: string;
		onSelect: (value: string) => void;
		onDismiss: () => void;
		onHighlightChange?: (value: string | undefined) => void;
		class?: string;
	};

	let {
		size,
		theme,
		open,
		anchor,
		items,
		query,
		title,
		status = 'idle',
		error = null,
		empty,
		onSelect,
		onDismiss,
		onHighlightChange,
		class: className
	}: Props = $props();

	const t = $derived(useScopedI18n(I18N));
	let list: RichTextInputSuggestionList | undefined = $state();
	let popoverOpen = $derived(open && anchor !== null);

	const classes = $derived(useRichTextInputTheme(theme));

	setMenuOptionTheme(richTextInputSuggestionOptionTheme);

	export function moveHighlight(delta: number) {
		list?.move(delta);
	}

	/** Returns `false` when there is nothing to pick, now or in a moment. */
	export function selectHighlighted() {
		if (list?.selectHighlighted()) return true;
		const firstItem = visibleItems.flatMap((group) => group.items).find((item) => !item.disabled);
		if (!firstItem) return status === 'loading';
		onSelect(firstItem.value);
		return true;
	}

	const visibleItems = $derived(items);
	const hasVisibleItems = $derived(visibleItems.some((group) => group.items.length > 0));
	const showStatusFooter = $derived(status !== 'idle' && hasVisibleItems);
	const errorLabel = $derived(
		error instanceof Error
			? error.message
			: typeof error === 'string'
				? error
				: t.suggestionsLoadFailed
	);

	function handlePopoverClose() {
		if (open) onDismiss();
	}
</script>

{#snippet emptyState()}
	{#if status === 'loading'}
		<span data-slot="ai-composer-suggestions-loading" aria-live="polite">
			{t.documentEditorSearching}
		</span>
	{:else if status === 'error'}
		<span data-slot="ai-composer-suggestions-error" class={classes.suggestionsError()}>
			{errorLabel}
		</span>
	{:else}
		{empty ?? t.noResults}
	{/if}
{/snippet}

{#snippet statusFooter()}
	<div
		data-slot="ai-composer-suggestions-status"
		class={classes.suggestionsStatus({ size, status: status === 'error' ? 'error' : 'loading' })}
		aria-live="polite"
	>
		{#if status === 'loading'}
			{t.documentEditorSearching}
		{:else if status === 'error'}
			{errorLabel}
		{/if}
	</div>
{/snippet}

<Popover
	arrow={false}
	bind:open={popoverOpen}
	ref={anchor}
	position="bottom-start"
	offset={6}
	lockScroll={false}
	directedTransition={false}
	closeOnClickOutside
	closeOnEscape
	class={classes.floatingPanel({ size, width: 'suggestions', class: className })}
	onAfterClose={handlePopoverClose}
>
	<RichTextInputSuggestionList
		bind:this={list}
		{size}
		label={title ?? t.suggestions}
		items={visibleItems}
		{query}
		empty={emptyState}
		footer={showStatusFooter ? statusFooter : undefined}
		{onSelect}
		{onHighlightChange}
	/>
</Popover>
