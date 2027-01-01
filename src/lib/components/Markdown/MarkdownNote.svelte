<script lang="ts">
	// The bubble a footnote or a citation opens, from a mark that sits in the line of the text.
	import type { Snippet } from 'svelte';
	import Popover from '../Popover/Popover.svelte';
	import type { PopoverApi } from '../Popover/popover.api.js';

	let {
		label,
		class: className,
		style,
		mark,
		children: content
	}: {
		/** Names the bubble. */
		label: string;
		/** Classes of the mark. */
		class: string;
		style?: string;
		mark: Snippet;
		children: Snippet<[PopoverApi]>;
	} = $props();
</script>

<Popover {label} size="large" position="top" lockScroll={false}>
	{#snippet trigger(popover: PopoverApi)}<button
			type="button"
			{style}
			class={className}
			{...popover.triggerAttributes}
			{@attach popover.trigger}
		>
			{@render mark()}
		</button>{/snippet}
	{#snippet children(popover: PopoverApi)}
		<!-- The bubble has its own padding: the margins of the first and last block would add to it. -->
		<div class="[&>:first-child]:mt-0 [&>:last-child]:mb-0">{@render content(popover)}</div>
	{/snippet}
</Popover>
