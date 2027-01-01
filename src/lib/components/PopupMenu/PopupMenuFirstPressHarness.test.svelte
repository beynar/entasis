<script lang="ts">
	// A menu nobody has opened yet, whose trigger snippet attaches `popover.trigger` itself.
	import type { PopoverApi } from '../Popover/popover.api.js';
	import Theme from '../Theme/Theme.svelte';
	import PopupMenu from './PopupMenu.svelte';

	let {
		element = 'button',
		onclick
	}: {
		element?: 'button' | 'span';
		onclick?: (event: MouseEvent, popover: PopoverApi, remove: () => void) => void;
	} = $props();
	let removed = $state(false);
</script>

<Theme>
	<PopupMenu
		menu={{ items: [{ type: 'option', title: 'New file' }] }}
		transition={{ in: { duration: 0 }, out: { duration: 0 } }}
	>
		{#snippet trigger(popover)}
			{#if !removed}
				<svelte:element
					this={element}
					role="button"
					tabindex="0"
					onclick={(event: MouseEvent) => onclick?.(event, popover, () => (removed = true))}
					{@attach popover.trigger}
				>
					File
				</svelte:element>
			{/if}
		{/snippet}
	</PopupMenu>
</Theme>
