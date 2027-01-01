<!-- What the suggestions popover shows: the rows of a palette, driven by the keys of the editor. -->
<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = {
		locale: en.locale,
		noResults: en.noResults,
		resultsCount: en.resultsCount
	};
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { useListNavigation } from '$lib/utils/useListNavigation.svelte.js';
	import { useResultAnnouncer } from '$lib/utils/useLiveAnnouncer.svelte.js';
	import { useWebMCPExposure } from '$lib/utils/webmcp/webmcp.exposure.svelte.js';
	import type { Sizes } from '$lib/types/theme.js';
	import CommandList from '../Command/CommandList.svelte';
	import type { CommandGroup, CommandItem } from '../Command/command.props.js';
	import { useCommandTheme } from '../Command/command.theme.js';
	import { useDefaultDensity } from '../Theme/theme.state.svelte.js';
	import { richTextInputSuggestionCommandTheme } from './richTextInput.theme.js';

	type Props = {
		/** Names the list for a screen reader: the `title` of the trigger. */
		label: string;
		items: CommandGroup<string>[];
		query: string;
		size: Sizes;
		empty: Snippet;
		footer?: Snippet;
		onSelect: (value: string) => void;
		onHighlightChange?: (value: string | undefined) => void;
	};

	let { label, items, query, size, empty, footer, onSelect, onHighlightChange }: Props = $props();

	const id = $props.id();
	const t = $derived(useScopedI18n(I18N));
	const classes = $derived(useCommandTheme(richTextInputSuggestionCommandTheme));
	const density = $derived(useDefaultDensity());
	const groups = $derived(items.filter((group) => group.items.length > 0));
	const choices = $derived(groups.flatMap((group) => group.items).filter((item) => !item.disabled));

	const nav = useListNavigation<string>({
		values: () => choices.map((item) => item.value),
		autoHighlight: 'always',
		loop: 'wrap',
		query: () => query,
		idPrefix: `${id}-opt`,
		onHighlightChange: (value) => onHighlightChange?.(value),
		onSelect: (value) => selectValue(value)
	});

	function select(item: CommandItem<string>) {
		if (item.disabled) return;
		item.onSelect?.(item.value);
		onSelect(item.value);
	}

	function selectValue(value: string) {
		const item = choices.find((choice) => choice.value === value);
		if (item) select(item);
	}

	export const move = nav.move;

	/** Returns `false` when nothing is highlighted. */
	export function selectHighlighted() {
		if (nav.highlighted === undefined) return false;
		selectValue(nav.highlighted);
		return true;
	}

	const announcer = useResultAnnouncer(id, () => {
		const count = groups.reduce((total, group) => total + group.items.length, 0);
		return count === 0 ? t.noResults : query.trim() !== '' ? t.resultsCount(count) : '';
	});

	const command = {
		listId: `${id}-list`,
		optionId: (value: string) => nav.optionId(value) as string,
		groupKey: (group: CommandGroup<string>) => group,
		pointerHighlight: nav.pointerHighlight,
		select
	};

	useWebMCPExposure(() => import('../Command/command.webmcp.js'), {
		tool: undefined,
		get groups() {
			return groups;
		},
		closed: false,
		back: () => {},
		openPath: () => {},
		surface: undefined,
		select
	});
</script>

<div role="presentation" class={classes.root({ size })}>
	<span class="sr-only" {...announcer.regionAttrs}>{announcer.message}</span>
	{#if groups.length === 0}
		<div class="flex-1 {classes.empty({ size })}">{@render empty()}</div>
	{/if}
	<CommandList
		{groups}
		{size}
		{density}
		{classes}
		{command}
		{label}
		highlighted={nav.highlighted}
	/>
	{#if footer}
		<div class={classes.footer({ size })}>{@render footer()}</div>
	{/if}
</div>
