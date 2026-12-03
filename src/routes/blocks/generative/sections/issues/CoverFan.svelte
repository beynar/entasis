<script lang="ts">
	import Cover, { type CoverData, type CoverFill, type CoverStyle } from './Cover.svelte';

	/**
	 * Covers fanned from one hinge, back to front: the last cover sits on top. Spread and tilt
	 * narrow as the fan grows so it always stays inside its own frame, and it opens a little
	 * further under the pointer (never under reduced motion).
	 */
	interface Props {
		covers: Array<{ cover: CoverData; fill: CoverFill; art: number }>;
		style: CoverStyle;
		class?: string;
	}

	let { covers, style, class: className = '' }: Props = $props();

	const n = $derived(covers.length);
	const mid = $derived((n - 1) / 2);
	// Horizontal step as a share of one cover's width, and the tilt per step.
	const step = $derived(n <= 3 ? 42 : n === 4 ? 32 : 25);
	const tilt = $derived(n <= 3 ? 7 : 5.5);
</script>

<div class="fan group relative mx-auto aspect-4/3 w-full max-w-xl {className}">
	{#each covers as item, index (item.cover.number + item.cover.masthead)}
		<div
			class="fan-leaf absolute start-1/2 bottom-[6%] w-[42%]"
			style:--k={index - mid}
			style:--step="{step}%"
			style:--tilt="{tilt}deg"
			style:z-index={index + 1}
		>
			<Cover cover={item.cover} {style} fill={item.fill} art={item.art} lifted />
		</div>
	{/each}
</div>

<style>
	.fan-leaf {
		transform-origin: 50% 100%;
		transform: translateX(calc(-50% + var(--k) * var(--step))) rotate(calc(var(--k) * var(--tilt)));
		transition: transform 420ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	:global([dir='rtl']) .fan-leaf {
		transform: translateX(calc(50% - var(--k) * var(--step))) rotate(calc(var(--k) * var(--tilt)));
	}
	.fan:hover .fan-leaf {
		transform: translateX(calc(-50% + var(--k) * var(--step) * 1.12))
			rotate(calc(var(--k) * var(--tilt) * 1.25));
	}
	:global([dir='rtl']) .fan:hover .fan-leaf {
		transform: translateX(calc(50% - var(--k) * var(--step) * 1.12))
			rotate(calc(var(--k) * var(--tilt) * 1.25));
	}
	@media (prefers-reduced-motion: reduce) {
		.fan-leaf {
			transition: none;
		}
		.fan:hover .fan-leaf {
			transform: translateX(calc(-50% + var(--k) * var(--step)))
				rotate(calc(var(--k) * var(--tilt)));
		}
	}
</style>
