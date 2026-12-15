<script lang="ts">
	import type { Snippet } from 'svelte';
	import {
		disclosurePanel,
		type DisclosurePanelMotion
	} from '$lib/attachments/disclosurePanel.svelte.js';

	let {
		id,
		open,
		class: className,
		motion,
		children
	}: {
		id: string;
		open: boolean;
		class?: string;
		motion?: DisclosurePanelMotion;
		children: Snippet;
	} = $props();

	const panel = disclosurePanel({
		open: () => open,
		motion: () => motion
	});
</script>

{#if panel.rendered}
	<div
		{id}
		role="presentation"
		data-slot="resource-list-items"
		inert={!open ? true : undefined}
		aria-hidden={!open ? 'true' : undefined}
		{...panel.attributes}
		{@attach panel.attach}
	>
		<div
			role="presentation"
			class="{className ??
				''} duration-fast ease-standard transition-opacity motion-reduce:transition-none {open
				? 'opacity-100'
				: 'opacity-0'}"
		>
			{@render children()}
		</div>
	</div>
{/if}
