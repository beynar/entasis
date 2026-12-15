<script lang="ts">
	import type { Proposal } from './proposals.js';
	let { item }: { item: Proposal } = $props();
	const gradientId = $props.id();
</script>

<svg
	role="img"
	aria-label={item.alt}
	viewBox="0 0 360 160"
	class="text-neutral w-full max-w-sm fill-current tabular-nums"
	font-size="12"
>
	<defs>
		<linearGradient id={gradientId}>
			<stop stop-color="var(--color-info)" />
			<stop offset=".5" stop-color="var(--color-success)" />
			<stop offset=".75" stop-color="var(--color-warning)" />
			<stop offset="1" stop-color="var(--color-danger)" />
		</linearGradient>
	</defs>
	<rect x="24" y="68" width="312" height="18" rx="5" fill="url(#{gradientId})" />
	<text x="223.68" y="44" text-anchor="middle" font-weight="600" font-size="16">22°C</text>
	<path d="M223.68 54V94" class="stroke-surface" stroke-width="7" stroke-linecap="round" />
	<path d="M223.68 54V94" class="stroke-neutral" stroke-width="3" stroke-linecap="round" />
	{#each [-10, 0, 10, 20, 30, 40] as temp, i (temp)}
		<text x={24 + 62.4 * i} y="113" text-anchor="middle" class="fill-neutral/70">{temp}°</text>
	{/each}
</svg>
