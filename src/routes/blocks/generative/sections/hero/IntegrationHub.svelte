<script lang="ts">
	import type { Snippet } from 'svelte';
	import { compassIcon } from 'entasis/icons/compass';
	import { dropboxLogoIcon } from 'entasis/icons/dropboxLogo';
	import { figmaLogoIcon } from 'entasis/icons/figmaLogo';
	import { githubLogoIcon } from 'entasis/icons/githubLogo';
	import { gitlabLogoIcon } from 'entasis/icons/gitlabLogo';
	import { googleDriveLogoIcon } from 'entasis/icons/googleDriveLogo';
	import { notionLogoIcon } from 'entasis/icons/notionLogo';
	import { slackLogoIcon } from 'entasis/icons/slackLogo';
	import { stripeLogoIcon } from 'entasis/icons/stripeLogo';
	import type { Tone } from '../../engine/levers.js';
	import { hubTools } from './copy.js';

	/**
	 * Meridian at the centre of the tools it syncs with: eight tiles on a 3 × 3 board, each joined
	 * to the hub by a dashed line that carries a slow pulse. Lines and tiles share one coordinate
	 * system, so they meet whatever the size.
	 */
	let { tone }: { tone: Tone } = $props();
	const frameClass = $derived(
		tone === 'tint' || tone === 'brand' ? 'bg-surface-recessed' : 'bg-primary-muted'
	);
	const icons: Record<string, Snippet> = {
		Slack: slackLogoIcon,
		GitHub: githubLogoIcon,
		Figma: figmaLogoIcon,
		Notion: notionLogoIcon,
		'Google Drive': googleDriveLogoIcon,
		GitLab: gitlabLogoIcon,
		Stripe: stripeLogoIcon,
		Dropbox: dropboxLogoIcon
	};
	// Cells of the 3 × 3 board in reading order, skipping the centre.
	const cells = [0, 1, 2, 3, 5, 6, 7, 8];
	const centre = (cell: number) => ({
		x: (cell % 3) * 100 + 50,
		y: Math.floor(cell / 3) * 100 + 50
	});
</script>

<figure class="p-layout-md @container/hub rounded-lg {frameClass}">
	<div class="relative mx-auto aspect-square w-full max-w-[26rem]">
		<svg
			viewBox="0 0 300 300"
			class="text-primary-readable absolute inset-0 size-full"
			fill="none"
			aria-hidden="true"
		>
			{#each cells as cell (cell)}
				{@const point = centre(cell)}
				<line
					x1="150"
					y1="150"
					x2={point.x}
					y2={point.y}
					stroke="currentColor"
					stroke-opacity="0.35"
					stroke-width="1.25"
					stroke-dasharray="3 4"
					class="hub-line"
				/>
			{/each}
		</svg>
		<ul class="relative grid size-full grid-cols-3 grid-rows-3" aria-label="Connected tools">
			{#each [0, 1, 2, 3, 4, 5, 6, 7, 8] as cell (cell)}
				<li class="grid place-items-center">
					{#if cell === 4}
						<span
							class="bg-primary text-primary-contrast raised-lg grid size-[62%] place-items-center rounded-xl text-3xl"
						>
							<span aria-hidden="true">{@render compassIcon()}</span><span class="sr-only">
								Meridian
							</span>
						</span>
					{:else}
						{@const tool = hubTools[cells.indexOf(cell)]}
						<span
							class="bg-surface-raised text-neutral raised-md grid size-[48%] place-items-center rounded-lg text-2xl"
							title={tool}
						>
							<span aria-hidden="true">{@render icons[tool]()}</span><span class="sr-only">
								{tool}
							</span>
						</span>
					{/if}
				</li>
			{/each}
		</ul>
	</div>
	<figcaption class="text-neutral/70 pt-md text-center text-sm">
		Two-way sync with {hubTools.length} tools, and 60 more
	</figcaption>
</figure>

<style>
	@media (prefers-reduced-motion: no-preference) {
		.hub-line {
			animation: hub-flow 1.6s linear infinite;
		}
	}
	@keyframes hub-flow {
		to {
			stroke-dashoffset: -14;
		}
	}
</style>
