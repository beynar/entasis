<script lang="ts">
	// A `topLayer` popover anchored to a box inside a clipped, stacked container, under a fixed
	// bar that a portaled panel would paint below: the panel stays inside the container's DOM.
	import Theme from '../Theme/Theme.svelte';
	import Popover from './Popover.svelte';

	let { topLayer = true }: { topLayer?: boolean } = $props();
	let anchor = $state<HTMLElement | null>(null);
	const zero = { in: { duration: 0 }, out: { duration: 0 } };
</script>

<Theme>
	<div
		data-testid="clip"
		dir="rtl"
		style="position: fixed; top: 100px; left: 100px; width: 160px; height: 40px; overflow: hidden; z-index: 1; --probe: inherited"
	>
		<span bind:this={anchor} data-testid="anchor" style="display: inline-block; width: 40px">
			A
		</span>
		{#if anchor}
			<Popover
				{topLayer}
				open
				ref={anchor}
				trigger={false}
				position="bottom-start"
				offset={0}
				haspopup="menu"
				closeOnClickOutside={false}
				lockScroll={false}
				transition={zero}
			>
				<div role="menu" data-testid="content" style="width: 120px; height: 80px">menu</div>
			</Popover>
		{/if}
	</div>
	<div
		data-testid="cover"
		style="position: fixed; top: 130px; left: 0; width: 100vw; height: 200px; z-index: 2147483647"
	></div>
</Theme>
