<script lang="ts">
	import { resolve } from '$app/paths';
	import { Heading } from 'entasis/heading';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import { essayRows, rowLink, rowsIntro } from './copy.js';

	/**
	 * A photo essay in rows: each a photograph beside a numbered kicker, a title and a short
	 * paragraph, alternating sides or keeping one. Halves share the measure; offset rows give the
	 * photograph most of it and drop the text to its foot; bleed rows run the photograph to the
	 * section's edge with nothing between the rows. The essay's own heading sits above or in a
	 * side column.
	 */
	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Layout = 'halves' | 'offset' | 'bleed';
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const headline = $derived(params.headline as Headline);
	const flow = $derived(params.flow as 'zigzag' | 'start' | 'end');
	const caption = $derived(params.caption as 'none' | 'credit' | 'folio');
	const ruled = $derived(params.rules === true);
	const side = $derived(params.intro === 'side');
	const rows = $derived(essayRows.slice(0, Number(params.count)));
	const total = $derived(String(rows.length).padStart(2, '0'));
	const href = resolve('/blocks/generative');
	const label = 'font-mono text-xs tracking-wider uppercase';
	const frame = 'bg-surface-recessed';
	const ratioClass = $derived(
		{ landscape: 'aspect-4/3', portrait: 'aspect-4/5', square: 'aspect-square' }[
			params.ratio as 'landscape' | 'portrait' | 'square'
		]
	);
	// Rows stand two or three to the essay: their titles sit two steps under its heading, at the
	// size a featured item takes, so a row never competes with the essay's own title. A display
	// serif sets narrower and at a regular weight: two steps down it read no larger than the
	// paragraph under it, so it keeps one step.
	const serif = $derived(kit.display !== 'sans');
	const rowTitle = $derived(headline === 'h3' ? (serif ? 'h4' : 'h5') : serif ? 'h3' : 'h4');
	const photoEnd = (index: number) => flow === 'end' || (flow === 'zigzag' && index % 2 === 1);
	const number = (index: number) => String(index + 1).padStart(2, '0');
</script>

{#snippet intro()}
	<div class="{headline === 'h3' ? 'gap-lg' : 'gap-xl'} flex flex-col items-start">
		<span class="{label} text-neutral/70">{rowsIntro.kicker}</span>
		<Heading as="h2" class="gen-heading" size={headline} weight="bold" balanced>
			{rowsIntro.title}
		</Heading>
		<p class="text-neutral/70 max-w-2xl text-base text-balance">{rowsIntro.body}</p>
	</div>
{/snippet}

{#snippet folio(index: number)}
	<span
		class="bg-surface/90 text-neutral px-xs py-micro absolute end-3 top-3 rounded-sm font-mono text-xs tabular-nums"
		aria-hidden="true"
	>
		{number(index)} / {total}
	</span>
{/snippet}

{#snippet text(row: (typeof essayRows)[number], index: number)}
	<div class="gap-md flex max-w-md flex-col items-start">
		<span class="{label} text-neutral/70">No. {number(index)} · {row.year} — {row.kicker}</span>
		<Heading as="h3" class="gen-display" size={rowTitle} weight="bold" balanced>
			{row.title}
		</Heading>
		<span class="border-neutral-muted mt-xs w-12 border-t" aria-hidden="true"></span>
		<p class="text-neutral/70 text-base text-pretty">{row.body}</p>
		<a
			{href}
			class="gap-xs hover:text-primary-readable mt-xs inline-flex items-center text-sm font-medium transition-colors"
		>
			{rowLink}<span class="sr-only">: {row.title}</span><span aria-hidden="true">
				{@render arrowRightIcon()}
			</span>
		</a>
	</div>
{/snippet}

{#snippet photo(row: (typeof essayRows)[number], index: number, extra: string)}
	<figure class="gap-sm m-0 flex flex-col">
		<div class="relative overflow-hidden {extra} {frame}">
			<img src={row.photo.src} alt={row.photo.alt} loading="lazy" class="size-full object-cover" />
			{#if caption === 'folio'}{@render folio(index)}{/if}
		</div>
		{#if caption === 'credit'}
			<figcaption class="gap-x-md text-neutral/70 flex flex-wrap justify-between font-mono text-xs">
				<span>Fig. {index + 1} — {row.photo.title}</span>
				<span>{row.photo.place}</span>
			</figcaption>
		{/if}
	</figure>
{/snippet}

{#snippet rowList()}
	<!-- Rows sit as far apart as the heading sits from them; a rule splits that space in two. -->
	<div class="flex flex-col" style:row-gap={ruled ? undefined : 'var(--gen-gap)'}>
		{#each rows as row, index (row.title)}
			{@const end = photoEnd(index)}
			<article
				class="grid grid-cols-1 {ruled && index > 0
					? 'border-neutral-muted border-t'
					: ''} {layout === 'halves'
					? 'items-center @min-[48rem]/section:grid-cols-2'
					: 'items-end @min-[48rem]/section:grid-cols-12'}"
				style:column-gap="var(--gen-gutter)"
				style:row-gap="var(--layout-space-md)"
				style:padding-top={ruled && index > 0 ? 'calc(var(--gen-gap) / 2)' : undefined}
				style:margin-top={ruled && index > 0 ? 'calc(var(--gen-gap) / 2)' : undefined}
			>
				<div
					class={layout === 'offset'
						? end
							? '@min-[48rem]/section:col-span-7 @min-[48rem]/section:col-start-6 @min-[48rem]/section:row-start-1'
							: '@min-[48rem]/section:col-span-7 @min-[48rem]/section:row-start-1'
						: end
							? '@min-[48rem]/section:col-start-2 @min-[48rem]/section:row-start-1'
							: '@min-[48rem]/section:row-start-1'}
				>
					{@render photo(row, index, `rounded-lg ${ratioClass}`)}
				</div>
				<div
					class={layout === 'offset'
						? end
							? '@min-[48rem]/section:col-span-4 @min-[48rem]/section:col-start-1 @min-[48rem]/section:row-start-1'
							: '@min-[48rem]/section:col-span-4 @min-[48rem]/section:col-start-9 @min-[48rem]/section:row-start-1'
						: end
							? '@min-[48rem]/section:pe-layout-md @min-[48rem]/section:col-start-1 @min-[48rem]/section:row-start-1'
							: '@min-[48rem]/section:ps-layout-md @min-[48rem]/section:col-start-2 @min-[48rem]/section:row-start-1'}
				>
					{@render text(row, index)}
				</div>
			</article>
		{/each}
	</div>
{/snippet}

<SectionShell {tone} {density} label={rowsIntro.title}>
	{#if layout === 'bleed'}
		<div class="gen-flow">
			<div class="gen-grid items-baseline-last">
				<div class="gen-col" style:--gen-span={7}>{@render intro()}</div>
				<p
					class="gen-col {label} text-neutral/70 @min-[48rem]/section:text-end"
					style:--gen-span={4}
					style:--gen-start={9}
				>
					{total} essays · {rowsIntro.credit}
				</p>
			</div>
			<!-- The rows run edge to edge: negative inline margins widen them to the section's width. -->
			<div class="bleed flex flex-col">
				{#each rows as row, index (row.title)}
					{@const end = photoEnd(index)}
					<article class="grid grid-cols-1 @min-[48rem]/section:grid-cols-2">
						<figure
							class="relative m-0 overflow-hidden {ratioClass} {frame} {end
								? '@min-[48rem]/section:order-last'
								: ''}"
						>
							<img
								src={row.photo.src}
								alt={row.photo.alt}
								loading="lazy"
								class="absolute inset-0 size-full object-cover"
							/>
							{#if caption === 'folio'}{@render folio(index)}{/if}
							{#if caption === 'credit'}
								<figcaption
									class="bg-surface/90 text-neutral px-xs py-micro absolute start-3 bottom-3 rounded-sm font-mono text-xs"
								>
									Fig. {index + 1} — {row.photo.title}, {row.photo.place}
								</figcaption>
							{/if}
						</figure>
						<div
							class="bleed-text px-layout-md py-layout-lg @min-[48rem]/section:px-layout-xl flex items-center"
							data-end={end || undefined}
						>
							{@render text(row, index)}
						</div>
					</article>
				{/each}
			</div>
		</div>
	{:else if side}
		<div class="gen-grid">
			<div class="gen-col" style:--gen-span={4}>
				<div class="gap-lg flex flex-col @min-[48rem]/section:sticky @min-[48rem]/section:top-8">
					{@render intro()}
					<p class="{label} text-neutral/70 border-neutral-muted pt-sm border-t">
						{total} essays · {rowsIntro.credit}
					</p>
				</div>
			</div>
			<div class="gen-col" style:--gen-span={8} style:--gen-start={5}>
				{@render rowList()}
			</div>
		</div>
	{:else}
		<div class="gen-flow">
			<div class="gen-grid items-baseline-last">
				<div class="gen-col" style:--gen-span={7}>{@render intro()}</div>
				<p
					class="gen-col {label} text-neutral/70 @min-[48rem]/section:text-end"
					style:--gen-span={4}
					style:--gen-start={9}
				>
					{total} essays · {rowsIntro.credit}
				</p>
			</div>
			{@render rowList()}
		</div>
	{/if}
</SectionShell>

<style>
	/* Bleed rows widen to the section's own width (container units), centred on the measure. */
	.bleed {
		margin-inline: calc(50% - 50cqi);
	}
	/* Text on the start side of a bleed row lines up with the heading's left edge: the measure
	   sits max(50cqi - 36rem, inline padding) in from the section's edge. */
	@container section (min-width: 48rem) {
		.bleed-text[data-end] {
			padding-inline-start: max(calc(50cqi - 36rem), var(--layout-space-xl));
		}
	}
</style>
