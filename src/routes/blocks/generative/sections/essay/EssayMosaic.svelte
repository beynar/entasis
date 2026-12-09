<script lang="ts">
	import { Heading } from 'entasis/heading';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionShell from '../SectionShell.svelte';
	import { mosaicIntro, mosaicPhotos } from './copy.js';
	import { mosaicTemplates, type Arrangement } from './mosaic.js';

	/**
	 * A captioned photo mosaic: a heading block above the photographs or in a column beside them,
	 * the photographs placed by one of several templates, and captions under each frame, as mono
	 * numbers keyed to a legend, or on a veil over the picture. Credits and the folio close it.
	 */
	let { params }: { params: Params } = $props();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const headline = $derived(params.headline as Headline);
	const arrangement = $derived(params.arrangement as Arrangement);
	const count = $derived(Number(params.count) as 4 | 5 | 6);
	const caption = $derived(params.caption as 'below' | 'index' | 'overlay');
	const side = $derived(params.intro === 'side');
	const center = $derived(params.align === 'center');
	const credits = $derived(params.credits === true);
	const tiles = $derived(mosaicTemplates[arrangement][count]);
	const photos = $derived(mosaicPhotos.slice(0, count));
	const label = 'font-mono text-xs tracking-wider uppercase';
	// Frames in one row share its height, so a caption that wraps shortens its photo. Where any frame
	// is narrow (a contact strip, a three-column frame, or the eight columns beside a side heading),
	// every caption stacks title over place: the same two lines under every photo.
	const stacked = $derived(side || tiles.some((tile) => tile[1] <= 3));
	const centered = $derived(center && !side);
	const number = (index: number) => String(index + 1).padStart(2, '0');
	// Below the breakpoint the mosaic is two columns: the first frame, and the last one when the rest
	// would leave it alone on its row, run across both.
	const wide = (index: number) => index === 0 || (count % 2 === 0 && index === count - 1);
</script>

{#snippet legend()}
	<ol
		class="gap-y-xs {centered
			? 'gap-x-layout-md flex flex-wrap justify-center'
			: `gap-x-lg grid grid-cols-1 ${side ? '' : '@min-[36rem]/section:grid-cols-2'}`}"
	>
		{#each photos as photo, index (photo.src)}
			<li class="gap-sm text-neutral/70 flex font-mono text-xs">
				<span class="text-neutral tabular-nums">{number(index)}</span>
				<span>{photo.title}, {photo.place}</span>
			</li>
		{/each}
	</ol>
{/snippet}

{#snippet creditLine()}
	<p
		class="gap-x-lg gap-y-xs text-neutral/70 flex flex-wrap {label} {centered
			? 'justify-center'
			: 'justify-between'}"
	>
		<span>{mosaicIntro.credits}</span>
		{#if centered}<span aria-hidden="true">·</span>{/if}
		<span>{mosaicIntro.folio}</span>
	</p>
{/snippet}

{#snippet heading(middle: boolean)}
	<div
		class="{headline === 'h3' ? 'gap-lg' : 'gap-xl'} flex flex-col {middle
			? 'items-center text-center'
			: 'items-start'}"
	>
		<span class="{label} text-neutral/70">{mosaicIntro.kicker}</span>
		<Heading
			as="h2"
			class="gen-heading"
			size={headline}
			weight="bold"
			balanced
			align={middle ? 'center' : 'left'}
		>
			{mosaicIntro.title}
		</Heading>
		<p class="text-neutral/70 max-w-2xl text-base text-balance">{mosaicIntro.body}</p>
	</div>
{/snippet}

{#snippet mosaic()}
	<div class="mosaic-frame">
		<div class="mosaic" data-caption={caption}>
			{#each photos as photo, index (photo.src)}
				{@const tile = tiles[index]}
				<figure
					class="tile group gap-sm relative m-0 flex min-w-0 flex-col {wide(index)
						? 'col-span-2'
						: ''}"
					style:--c={tile[0]}
					style:--cs={tile[1]}
					style:--r={tile[2]}
					style:--rs={tile[3]}
				>
					<div
						class="media bg-surface-recessed relative overflow-hidden rounded-md {wide(index)
							? 'aspect-4/3'
							: 'aspect-4/5'}"
					>
						<img
							src={photo.src}
							alt={photo.alt}
							loading="lazy"
							class="absolute inset-0 size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
						/>
						{#if caption === 'index'}
							<span
								class="bg-surface/90 text-neutral px-xs py-micro absolute start-2 top-2 rounded-sm font-mono text-xs tabular-nums"
								aria-hidden="true"
							>
								{number(index)}
							</span>
						{/if}
					</div>
					{#if caption === 'overlay'}
						<figcaption
							class="bg-surface/90 text-neutral px-sm py-xs gap-x-sm absolute inset-x-2 bottom-2 flex flex-wrap items-baseline justify-between rounded-sm"
						>
							<span class="text-sm font-medium">{photo.title}</span>
							<span class="text-neutral/70 font-mono text-xs">{photo.place}</span>
						</figcaption>
					{/if}
					{#if caption === 'below'}
						<figcaption
							class="gap-x-sm flex {stacked
								? 'flex-col'
								: 'flex-wrap items-baseline justify-between'}"
						>
							<span class="gap-sm flex min-w-0 items-baseline">
								<span class="text-neutral/70 font-mono text-xs tabular-nums">{number(index)}</span>
								<span class="text-sm font-medium">{photo.title}</span>
							</span>
							<span class="text-neutral/70 font-mono text-xs">{photo.place}</span>
						</figcaption>
					{/if}
				</figure>
			{/each}
		</div>
	</div>
{/snippet}

<SectionShell {tone} {density} label={mosaicIntro.title}>
	{#if side}
		<div class="gen-grid">
			<div class="gen-col gap-lg flex flex-col justify-between" style:--gen-span={4}>
				{@render heading(false)}
				{#if caption === 'index' || credits}
					<div class="gap-md border-neutral-muted pt-md flex flex-col border-t">
						{#if caption === 'index'}{@render legend()}{/if}
						{#if credits}{@render creditLine()}{/if}
					</div>
				{/if}
			</div>
			<div class="gen-col" style:--gen-span={8} style:--gen-start={5}>
				{@render mosaic()}
			</div>
		</div>
	{:else}
		<div class="gen-flow">
			{#if center}
				<div class="gap-lg flex flex-col items-center">
					{@render heading(true)}
					{#if caption === 'index'}<div class="w-full max-w-3xl">{@render legend()}</div>{/if}
				</div>
			{:else}
				<div class="gen-grid items-baseline-last">
					<div class="gen-col" style:--gen-span={6}>{@render heading(false)}</div>
					{#if caption === 'index'}
						<div class="gen-col" style:--gen-span={5} style:--gen-start={8}>
							{@render legend()}
						</div>
					{/if}
				</div>
			{/if}
			{@render mosaic()}
			{#if credits}
				<div class="border-neutral-muted pt-sm border-t">{@render creditLine()}</div>
			{/if}
		</div>
	{/if}
</SectionShell>

<style>
	/* The mosaic measures its own width, so its row unit follows the column it sits in. */
	.mosaic-frame {
		container-type: inline-size;
	}
	.mosaic {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--gen-gutter);
		--unit: 6cqi;
	}
	.mosaic[data-caption='below'] {
		--unit: 6.8cqi;
	}
	@container section (min-width: 48rem) {
		.mosaic {
			grid-template-columns: repeat(12, minmax(0, 1fr));
			grid-auto-rows: var(--unit);
		}
		.tile {
			grid-column: var(--c) / span var(--cs);
			grid-row: var(--r) / span var(--rs);
		}
		.media {
			flex: 1 1 0%;
			min-height: 0;
			aspect-ratio: auto;
		}
	}
</style>
