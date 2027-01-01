<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = { workbookSheets: en.workbookSheets };
</script>

<script lang="ts">
	import { useNavigation } from '$lib/utils/useNavigation.svelte.js';
	import type { DocumentViewerState } from './documentViewer.state.svelte.js';

	type Classes = {
		sheetTabs: () => string;
		sheetTab: (options?: { className?: string }) => string;
		sheetTabActive: () => string;
	};

	let { viewer, classes }: { viewer: DocumentViewerState; classes: Classes } = $props();
	const t = $derived(useScopedI18n(I18N));

	const navigation = useNavigation({
		orientation: 'horizontal',
		enableHoverFocus: false,
		// Escape belongs to the layer holding the viewer.
		preventKeyboardDefault: false,
		defaultFocusedIndex: () => viewer.sheet - 1,
		renderedItems: () => ({ count: viewer.sheetNames.length }),
		onKeyboardMove: (index) => viewer.setSheet(index + 1)
	});

	let list: HTMLElement;
	$effect(() => {
		const tab = list.children[viewer.sheet - 1];
		tab?.scrollIntoView?.({ inline: 'nearest', block: 'nearest' });
	});
</script>

<div
	class={classes.sheetTabs()}
	role="tablist"
	aria-label={t.workbookSheets}
	tabindex="-1"
	bind:this={list}
	{@attach navigation.containerReference}
>
	{#each viewer.sheetNames as name, index (name)}
		<button
			type="button"
			role="tab"
			aria-selected={viewer.sheet === index + 1}
			tabindex={navigation.tabIndexAt(index)}
			class={classes.sheetTab({
				className: viewer.sheet === index + 1 ? classes.sheetTabActive() : undefined
			})}
			onclick={() => viewer.setSheet(index + 1)}
			{@attach navigation.itemReference}
		>
			{name}
		</button>
	{/each}
</div>
