<script lang="ts">
	import type { Snippet } from 'svelte';

	/**
	 * An integration's mark on a small tile. The tile steps off whatever it sits on: the base surface
	 * with a hairline on most bands, the recessed rung inside a raised card.
	 */
	interface Props {
		icon: Snippet;
		size?: 'small' | 'normal' | 'large';
		/** `raised` when the tile sits on the base surface already (a solid card, a tint band). */
		on?: 'band' | 'raised';
		class?: string;
	}

	let { icon, size = 'normal', on = 'band', class: className = '' }: Props = $props();

	const sizes = {
		small: 'size-8 text-base rounded-md',
		normal: 'size-10 text-xl rounded-md',
		large: 'size-14 text-3xl rounded-lg'
	};
</script>

<span
	class="grid shrink-0 place-items-center {sizes[size]} {on === 'raised'
		? 'bg-surface-recessed'
		: 'bg-surface ring-neutral-muted shadow-xs ring-1'} {className}"
	aria-hidden="true"
>
	{@render icon()}
</span>
