<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = {
		match: en.match,
		next: en.next,
		previous: en.previous,
		search: en.search,
		searchDocument: en.searchDocument,
		searchEllipsis: en.searchEllipsis
	};
</script>

<script lang="ts">
	import { onDestroy } from 'svelte';
	import Button from '../Button/Button.svelte';
	import { caretDownIcon } from '../Icons/caretDown.js';
	import { caretUpIcon } from '../Icons/caretUp.js';
	import { magnifyingGlassIcon } from '../Icons/magnifyingGlass.js';
	import Popover from '../Popover/Popover.svelte';
	import { popoverInternals } from '../Popover/popover.state.svelte.js';
	import type { PopoverApi } from '../Popover/popover.api.js';
	import type { Colors, Sizes } from '../../types/index.js';
	import type { DocumentToolbarPosition } from './documentViewer.props.js';
	import type { DocumentViewerState } from './documentViewer.state.svelte.js';

	type Classes = {
		search: () => string;
		searchInput: (options: { size: Sizes }) => string;
		searchCount: () => string;
	};

	let {
		viewer,
		toolbarPosition,
		size,
		color,
		classes
	}: {
		viewer: DocumentViewerState;
		toolbarPosition: DocumentToolbarPosition;
		size: Sizes;
		color: Colors;
		classes: Classes;
	} = $props();

	const buttonProps = $derived({
		type: 'button' as const,
		variant: 'ghost' as const,
		color,
		size,
		squared: true
	});
	const t = $derived(useScopedI18n(I18N));
	const position = $derived.by(() => {
		switch (toolbarPosition) {
			case 'left':
				return 'right';
			case 'right':
				return 'left';
			case 'bottom':
				return 'top';
			default:
				return 'bottom';
		}
	});
	let query = $state('');
	let searchTimer: ReturnType<typeof setTimeout> | undefined;
	const searchCount = $derived.by(() => {
		if (viewer.matches.length) return `${viewer.activeMatch + 1} / ${viewer.matches.length}`;
		return query ? '0 / 0' : '';
	});

	const runViewerTask = (task: Promise<void>) => {
		void task.catch((taskError: unknown) => {
			viewer.reportSurfaceError(
				taskError instanceof Error ? taskError : new Error(String(taskError))
			);
		});
	};
	const runSearch = () => {
		searchTimer = undefined;
		runViewerTask(viewer.search(query));
	};
	const onSearchInput = () => {
		clearTimeout(searchTimer);
		searchTimer = setTimeout(runSearch, 250);
	};
	const onAfterClose = (api: PopoverApi) => {
		clearTimeout(searchTimer);
		searchTimer = undefined;
		query = '';
		viewer.clearSearch();
		const { referenceElement } = popoverInternals(api);
		if (referenceElement instanceof HTMLElement) referenceElement.focus();
	};
	const onKeydown = (event: KeyboardEvent) => {
		if (event.key !== 'Enter') return;
		event.preventDefault();
		if (searchTimer) {
			clearTimeout(searchTimer);
			runSearch();
			return;
		}
		runViewerTask(event.shiftKey ? viewer.previousMatch() : viewer.nextMatch());
	};
	onDestroy(() => clearTimeout(searchTimer));
</script>

<Popover
	{position}
	lockScroll={false}
	closeOnClickOutside={false}
	{onAfterClose}
	class={classes.search()}
>
	{#snippet trigger(popover)}
		<Button
			tool={false}
			{...buttonProps}
			label={t.search}
			disabled={!viewer.isReady}
			onclick={popover.toggle}
			prefix={magnifyingGlassIcon}
			{@attach popover.reference}
		/>
	{/snippet}
	<!-- svelte-ignore a11y_autofocus -->
	<input
		class={classes.searchInput({ size })}
		type="search"
		placeholder={t.searchEllipsis}
		aria-label={t.searchDocument}
		autofocus
		bind:value={query}
		oninput={onSearchInput}
		onkeydown={onKeydown}
	/>
	<span class={classes.searchCount()}>{searchCount}</span>
	<Button
		tool={false}
		{...buttonProps}
		label={`${t.previous} ${t.match}`}
		disabled={!viewer.matches.length}
		onclick={() => runViewerTask(viewer.previousMatch())}
		prefix={caretUpIcon}
	/>
	<Button
		tool={false}
		{...buttonProps}
		label={`${t.next} ${t.match}`}
		disabled={!viewer.matches.length}
		onclick={() => runViewerTask(viewer.nextMatch())}
		prefix={caretDownIcon}
	/>
</Popover>
