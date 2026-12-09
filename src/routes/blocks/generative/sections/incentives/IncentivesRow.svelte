<script lang="ts">
	import { Card } from 'entasis/card';
	import { Marquee } from 'entasis/marquee';
	import type { SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionShell from '../SectionShell.svelte';
	import { perks, type Perk } from './copy.js';

	let { params }: { params: Params } = $props();

	type Layout = 'row' | 'grid' | 'marquee';
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const count = $derived(Number(params.count));
	const icon = $derived(params.icon as 'plain' | 'tile' | 'ring');
	const withBody = $derived(params.body === true);
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const divided = $derived(params.divider === true);
	const center = $derived(params.align === 'center');
	const onBrand = $derived(tone === 'brand');
	const items = $derived(perks.slice(0, count));

	// Perks on the band read its tone; perks inside a card read the card's surface.
	const bare = $derived(cards === 'ghost');
	const brandInk = $derived(bare && onBrand);
	const quiet = $derived(brandInk ? 'text-primary-contrast' : 'text-neutral/70');
	const rule = $derived(onBrand ? 'border-primary-contrast/25' : 'border-neutral-muted');
	const ruleBefore = $derived(
		onBrand ? 'before:border-primary-contrast/25' : 'before:border-neutral-muted'
	);
	const glyph = $derived.by(() => {
		if (icon === 'tile')
			return brandInk
				? 'size-10 rounded-md bg-primary-contrast/15 text-primary-contrast text-xl'
				: 'size-10 rounded-md bg-primary-muted text-primary-muted-readable text-xl';
		if (icon === 'ring')
			return brandInk
				? 'size-11 rounded-full border border-primary-contrast/40 text-primary-contrast text-xl'
				: `size-11 rounded-full border border-neutral-muted text-xl ${tone === 'tint' && bare ? 'text-primary-muted-readable' : 'text-primary-readable'}`;
		return brandInk
			? 'text-primary-contrast text-2xl'
			: tone === 'tint' && bare
				? 'text-primary-muted-readable text-2xl'
				: 'text-primary-readable text-2xl';
	});
	// A row keeps every perk on one line; a grid stacks them two or three across.
	const across = $derived(layout === 'grid' ? (count === 4 ? 2 : 3) : count);
	// Icons sit beside the text when the perk reads flush start and has room; centred perks stack.
	const beside = $derived(!center && (layout === 'grid' || count <= 4));
	// Beside its icon, a title's first line centres on the glyph: half of what the glyph overhangs
	// the line by (a 40px tile, a 44px ring, or a bare glyph one display step tall).
	const titlePad = $derived(
		!beside
			? ''
			: icon === 'tile'
				? 'pt-[calc((2.5rem_-_1lh)/2)]'
				: icon === 'ring'
					? 'pt-[calc((2.75rem_-_1lh)/2)]'
					: 'pt-[calc((var(--text-2xl)_-_1lh)/2)]'
	);
	// Ruled cells: a row rules between perks, a grid draws one hairline frame.
	const ruled = $derived(divided && bare);
</script>

{#snippet perk(item: Perk)}
	<div
		class="gap-md flex h-full {beside
			? 'flex-row items-start'
			: center
				? 'flex-col items-center text-center'
				: 'flex-col items-start'}"
	>
		<span class="grid shrink-0 place-items-center leading-none {glyph}" aria-hidden="true">
			{@render item.icon()}
		</span>
		<div class="gap-xs flex min-w-0 flex-col">
			<p class="text-base leading-snug font-semibold text-balance {titlePad}">{item.title}</p>
			{#if withBody}
				<p class="text-sm text-pretty {quiet}">{item.body}</p>
			{/if}
		</div>
	</div>
{/snippet}

{#snippet boxed(item: Perk)}
	{#if bare}
		{@render perk(item)}
	{:else}
		<Card
			variant={cards}
			{density}
			class="text-neutral h-full"
			theme={{ content: { base: 'flex flex-1 flex-col' } }}
		>
			{@render perk(item)}
		</Card>
	{/if}
{/snippet}

<SectionShell {tone} {density} label="Why teams choose Meridian">
	{#if layout === 'marquee'}
		<Marquee size="large" speed="slow" class="w-full {bare ? '' : '[--gap:var(--space-md)]'}">
			<ul class="flex items-center gap-(--gap)">
				{#each items as item (item.title)}
					<li class="shrink-0">
						{#if bare}
							<span class="gap-md flex items-center whitespace-nowrap">
								<span
									class="grid shrink-0 place-items-center leading-none {glyph}"
									aria-hidden="true"
								>
									{@render item.icon()}
								</span>
								<span class="text-base font-semibold">{item.title}</span>
							</span>
						{:else}
							<Card variant={cards} density="compact" class="text-neutral">
								<span class="gap-md flex items-center whitespace-nowrap">
									<span
										class="grid shrink-0 place-items-center leading-none {glyph}"
										aria-hidden="true"
									>
										{@render item.icon()}
									</span>
									<span class="text-base font-semibold">{item.title}</span>
								</span>
							</Card>
						{/if}
					</li>
				{/each}
			</ul>
		</Marquee>
	{:else if ruled && layout === 'grid'}
		<!-- One hairline frame: each cell rules its end and bottom edge and the frame clips the outer ones. -->
		<div class="overflow-hidden rounded-lg border {rule}">
			<ul class="gen-items -me-px -mb-px gap-0!" data-cols={across}>
				{#each items as item (item.title)}
					<li class="p-xl border-e border-b {rule}">{@render perk(item)}</li>
				{/each}
			</ul>
		</div>
	{:else}
		<!-- Titles alone pair up on a phone instead of stacking one per line. -->
		<ul class="gen-items {withBody ? '' : '@max-[36rem]/section:grid-cols-2!'}" data-cols={across}>
			{#each items as item, index (item.title)}
				<!-- A rule stands in the middle of the gutter, so every perk keeps the same measure. -->
				<li
					class="relative min-w-0 {ruled && index > 0
						? `@min-[56rem]/section:before:absolute @min-[56rem]/section:before:inset-y-0 @min-[56rem]/section:before:start-[calc(var(--gen-gutter)/-2)] @min-[56rem]/section:before:border-s @min-[56rem]/section:before:content-[''] ${ruleBefore}`
						: ''}"
				>
					{@render boxed(item)}
				</li>
			{/each}
		</ul>
	{/if}
</SectionShell>
