<script lang="ts">
	import type { Snippet } from 'svelte';

	/**
	 * A laurel wreath drawn from tokens alone: two branches of pointed leaves set in pairs along an
	 * arc in the current ink, mirrored around whatever the award says. Everything is sized in `em`,
	 * so the font size of the laurel is its only size control.
	 */
	interface Props {
		size?: 'small' | 'normal' | 'large';
		/** Ink of the leaves; the content keeps its own. */
		ink?: string;
		class?: string;
		children: Snippet;
	}

	let {
		size = 'normal',
		ink = 'text-primary-readable',
		class: className = '',
		children
	}: Props = $props();

	// Normal holds three short lines (an issuer, a title, a year) inside the wreath.
	const scale = { small: 'text-xs', normal: 'text-lg', large: 'text-2xl' };
	// Leaf pairs from the foot of the branch to its tip, on a circle left of the content. Angles run
	// clockwise from the right-hand axis (CSS rotation), so 180° is the outermost point. Each pair
	// is one leaf leaning out and a smaller one leaning in, like a real sprig.
	const radius = 2.3;
	const centre = { x: radius + 0.35, y: 2.2 };
	const steps = 7;
	const leaves = Array.from({ length: steps }, (_, index) => {
		const angle = 118 + index * 20;
		const radians = (angle * Math.PI) / 180;
		const x = centre.x + radius * Math.cos(radians);
		const y = centre.y + radius * Math.sin(radians);
		// The tangent towards the tip, as a rotation of an upright leaf.
		const along = angle - 180;
		const grow = 0.62 + index * 0.03;
		return [
			{ x, y, turn: along - 38, size: grow },
			{ x, y, turn: along + 34, size: grow * 0.78 }
		];
	}).flat();
</script>

{#snippet branch(mirrored: boolean)}
	<span
		class="relative block h-[4.4em] w-[1.9em] shrink-0 {mirrored ? '-scale-x-100' : ''}"
		aria-hidden="true"
	>
		<!-- A pointed leaf is a square with two rounded corners; turned 45° its long axis stands up,
		     and the last translate sets its base on the stem instead of its middle. -->
		{#each leaves as leaf, index (index)}
			<span
				class="absolute block rounded-[0_100%_0_100%] bg-current"
				style:left="{leaf.x}em"
				style:top="{leaf.y}em"
				style:width="{leaf.size}em"
				style:height="{leaf.size}em"
				style:transform="translate(-50%, -50%) rotate({leaf.turn}deg) translateY(-{leaf.size *
					0.62}em) rotate(45deg)"
			></span>
		{/each}
	</span>
{/snippet}

<!-- The tip leaves lean out past the branch box (most at the top); the padding takes them in, so
     the gaps and card padding around a laurel measure from its leaves, not from its stems. -->
<span
	class="inline-flex items-center px-[0.35em] pt-[0.75em] pb-[0.35em] {scale[size]} {className}"
>
	<span class={ink}>{@render branch(false)}</span>
	<span class="gap-xs flex min-w-0 flex-col items-center px-[0.45em] text-center">
		{@render children()}
	</span>
	<span class={ink}>{@render branch(true)}</span>
</span>
