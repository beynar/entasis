<script lang="ts">
	import type { Proposal } from './proposals.js';
	let { item }: { item: Proposal } = $props();
	const gradientId = $props.id();
	const team = [
		['JA', 'Jules Allen', 'Lead'],
		['MK', 'Mina Kim', 'Designer'],
		['SR', 'Sam Rivera', 'Designer']
	];
</script>

<svg
	role="img"
	aria-label={item.alt}
	viewBox="0 0 360 160"
	class="text-neutral w-full max-w-sm fill-current tabular-nums"
	font-size="12"
>
	{#if item.id === 'data-list'}
		<rect x="14" y="4" width="332" height="152" rx="8" class="fill-surface stroke-neutral/15" />
		<text x="30" y="25" font-weight="600">Design</text>
		<text x="328" y="25" text-anchor="end" class="fill-neutral/70">3 people</text>
		{#each team as person, i (person[0])}
			<g transform="translate(24 {34 + i * 38})">
				{#if i === 1}<rect width="312" height="36" rx="5" class="fill-primary/10" />{/if}
				<rect
					x="8"
					y="12"
					width="12"
					height="12"
					rx="3"
					class={i === 1 ? 'fill-primary' : 'stroke-neutral/45 fill-none'}
				/>
				{#if i === 1}<path
						d="M10 18l3 3 5-6"
						class="stroke-primary-contrast fill-none"
						stroke-width="1.5"
					/>{/if}
				<circle cx="43" cy="18" r="13" class="fill-neutral/10" />
				<text x="43" y="22" text-anchor="middle" font-size="10">{person[0]}</text>
				<text x="66" y="22" font-weight="500">{person[1]}</text>
				<text x="176" y="22" class="fill-neutral/70">{person[2]}</text>
				<circle cx="264" cy="18" r="4" class={i === 2 ? 'fill-warning' : 'fill-success'} />
				{#each [288, 294, 300] as x (x)}<circle cx={x} cy="18" r="1.5" />{/each}
			</g>
		{/each}
	{:else}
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
	{/if}
</svg>
