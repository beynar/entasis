<script lang="ts">
	import { Card } from 'entasis/card';
	import { Marquee } from 'entasis/marquee';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import Laurel from './Laurel.svelte';
	import { awards, awardsCopy, type Award } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Layout = 'cards' | 'bento' | 'laurels' | 'marquee';
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const count = $derived(Number(params.count));
	const laurelMark = $derived(params.mark === 'laurel');
	const featured = $derived(params.featured === true);
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const center = $derived(params.align === 'center');
	const onBrand = $derived(tone === 'brand');

	// Items sitting straight on the band read its tone; items inside a card read the card's surface.
	const bare = $derived(cards === 'ghost' || layout === 'laurels');
	const leafInk = $derived(
		bare && onBrand
			? 'text-primary-contrast'
			: bare && tone === 'tint'
				? 'text-primary-muted-readable'
				: 'text-primary-readable'
	);
	const quiet = $derived(bare && onBrand ? 'text-primary-contrast' : 'text-neutral/70');
	const tileFill = $derived(
		bare && onBrand
			? 'bg-primary-contrast/15 text-primary-contrast'
			: 'bg-primary-muted text-primary-muted-readable'
	);

	const lead = awards[0];
	const shown = $derived(awards.slice(0, count));
	const rest = $derived(featured || layout === 'bento' ? shown.slice(1) : shown);
	const micro = 'font-mono text-xs tracking-wide uppercase';
	// Even rows: four sit across, six fall into two rows of three.
	const across = (n: number) => (n === 4 ? 4 : n === 2 ? 2 : 3);
	const laurelColumns: Record<number, string> = {
		6: 'grid-cols-1 @min-[36rem]/section:grid-cols-2 @min-[56rem]/section:grid-cols-3'
	};
	// Three or more across (and a bento's side tiles) set titles on the grid step; two across, larger.
	const serif = $derived(kit.display !== 'sans');
	const titleSize = $derived(
		layout === 'bento' || across(rest.length) >= 3 ? 'text-base' : 'text-lg'
	);
</script>

{#snippet logo(award: Award)}
	<!-- Two lines of a long issuer name fit the tile's height, so a wrapped name does not push its
	     card's title below its neighbours'. -->
	<span class="gap-md flex items-center">
		<span
			class="grid size-10 shrink-0 place-items-center rounded-md text-xl {tileFill}"
			aria-hidden="true"
		>
			{@render award.issuer.icon()}
		</span>
		<span class="text-base leading-[1.125] {award.issuer.type}">{award.issuer.name}</span>
	</span>
{/snippet}

{#snippet yearLaurel(award: Award)}
	<Laurel size="small" ink={leafInk}>
		<span class="text-lg leading-none font-semibold tabular-nums">{award.year}</span>
	</Laurel>
{/snippet}

{#snippet item(award: Award, side = false, wide = false)}
	<!-- The two tiles beside a bento's lead stretch to half its height: their content gathers in the
	     middle instead of leaving an empty band under it. Tiles sharing a row start at the top, so
	     their marks line up whatever length their notes run to. -->
	<!-- The bento's last tile under four awards runs the full row: its mark, title and note sit side
	     by side there instead of stacking at one end of an empty band. -->
	<div
		class="gap-lg flex h-full flex-1 flex-col {center
			? 'items-center text-center'
			: 'items-start'} {side ? '@min-[48rem]/section:justify-center' : ''} {wide
			? `@min-[48rem]/section:gap-xl @min-[48rem]/section:flex-row @min-[48rem]/section:items-center @min-[48rem]/section:text-start ${center ? '@min-[48rem]/section:justify-center' : ''}`
			: ''}"
	>
		{#if laurelMark}
			{@render yearLaurel(award)}
		{:else}
			{@render logo(award)}
		{/if}
		<div class="gap-xs flex flex-col">
			<h3 class="{titleSize} leading-snug font-semibold text-balance">{award.title}</h3>
			<p class="text-sm text-balance {quiet}">
				{laurelMark ? award.issuer.name : award.year} · {award.project}
			</p>
		</div>
		{#if layout === 'bento'}
			<p
				class="text-sm text-pretty {quiet} {wide
					? '@min-[48rem]/section:ps-xl @min-[48rem]/section:max-w-xs @min-[48rem]/section:border-s @min-[48rem]/section:border-current/15'
					: ''}"
			>
				{award.note}
			</p>
		{/if}
	</div>
{/snippet}

{#snippet boxed(award: Award, side = false, wide = false)}
	{#if cards === 'ghost'}
		<div class="h-full">{@render item(award, side, wide)}</div>
	{:else}
		<Card
			variant={cards}
			{density}
			class="h-full"
			theme={{ content: { base: 'flex flex-1 flex-col' } }}
		>
			{@render item(award, side, wide)}
		</Card>
	{/if}
{/snippet}

{#snippet bigLaurel(award: Award)}
	<Laurel size="large" ink={leafInk}>
		<span class="{micro} {quiet}">{award.issuer.name}</span>
		<span class="gen-display max-w-[10rem] text-xl leading-tight font-semibold text-balance">
			{award.short}
		</span>
		<span class="text-base font-medium tabular-nums {quiet}">{award.year}</span>
	</Laurel>
{/snippet}

{#snippet feature(award: Award, wide: boolean)}
	<!-- The lead award always stands on a card, even among bare items: it is the one to look at. -->
	<Card
		variant={cards === 'ghost' ? 'solid' : cards}
		{density}
		elevation={2}
		class="h-full overflow-hidden"
		theme={{ content: { base: 'flex flex-1 flex-col' } }}
	>
		<div
			class="gap-xl grid h-full {wide
				? '@min-[48rem]/section:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] @min-[48rem]/section:items-center'
				: ''}"
		>
			<img
				src={photoOf(award.photo[0], award.photo[1])}
				alt="{award.project}, recognised by {award.issuer.name}"
				loading="lazy"
				class="aspect-video w-full rounded-md object-cover {wide
					? '@min-[48rem]/section:aspect-4/3'
					: ''}"
			/>
			<!-- Stacked under its photo, the lead follows the heading's alignment; beside it, the copy
			     reads from the photo's edge. -->
			<div
				class="gap-lg flex flex-col {center && !wide ? 'items-center text-center' : 'items-start'}"
			>
				<span class="{micro} text-neutral/70">{awardsCopy.featured}</span>
				{#if laurelMark}
					<Laurel size="normal" ink="text-primary-readable">
						<span class="text-neutral/70 font-mono text-xs tracking-wide uppercase">Winner</span>
						<span class="text-xl leading-none font-semibold tabular-nums">{award.year}</span>
					</Laurel>
				{:else}
					{@render logo(award)}
				{/if}
				<h3 class="text-2xl leading-tight font-semibold text-balance">{award.title}</h3>
				<p class="text-neutral/70 text-base text-pretty">{award.note}</p>
				<!-- The issuer mark already names the issuer: under it, the line gives the year instead. -->
				<p class="text-sm font-medium">
					{laurelMark ? award.issuer.name : award.year} · {award.project}
				</p>
			</div>
		</div>
	</Card>
{/snippet}

{#snippet marqueeItem(award: Award)}
	<div class="gap-md flex items-center whitespace-nowrap">
		{#if laurelMark}
			<Laurel size="small" ink={leafInk}>
				<span class="text-sm leading-tight font-semibold">{award.short}</span>
				<span class="text-xs tabular-nums {quiet}">{award.issuer.name} · {award.year}</span>
			</Laurel>
		{:else}
			{@render logo(award)}
			<span class="text-sm {quiet}">{award.short} · {award.year}</span>
		{/if}
	</div>
{/snippet}

{#snippet body()}
	{#if layout === 'marquee'}
		<Marquee
			size="large"
			speed="slow"
			class="w-full {cards === 'ghost' ? '' : '[--gap:var(--space-md)]'}"
		>
			<ul aria-label="Awards" class="flex items-stretch gap-(--gap)">
				{#each shown as award (award.id)}
					<li class="flex shrink-0">
						{#if cards === 'ghost'}
							{@render marqueeItem(award)}
						{:else}
							<Card variant={cards} density="compact" class="justify-center">
								{@render marqueeItem(award)}
							</Card>
						{/if}
					</li>
				{/each}
			</ul>
		</Marquee>
	{:else if layout === 'laurels'}
		<div class="gap-layout-md flex flex-col items-center">
			{#if featured}
				{@render bigLaurel(lead)}
			{/if}
			<!-- Up to four wreaths share one centred row; six settle into two rows of three. -->
			<ul
				aria-label="Awards"
				class="gap-y-layout-md w-full {rest.length === 6
					? `gap-x-lg grid justify-items-center ${laurelColumns[6]}`
					: 'gap-x-layout-lg flex flex-wrap justify-center'}"
			>
				{#each rest as award (award.id)}
					<!-- Items in a row share its height and each wreath fills its item, so wreaths line up
					     however many lines their award takes. -->
					<!-- The issuer and the title each keep two lines' room, so every wreath in a row holds
					     its issuer, title and year on the same lines however many each one wraps to. -->
					<li class="flex">
						<Laurel size="normal" ink={leafInk}>
							<span
								class="{micro} {quiet} flex min-h-[2lh] max-w-[8rem] items-end justify-center text-balance"
							>
								{award.issuer.name}
							</span>
							<span
								class="gen-display flex min-h-[2lh] max-w-[8rem] items-center justify-center {serif
									? 'text-lg'
									: 'text-base'} leading-tight font-semibold text-balance"
							>
								{award.short}
							</span>
							<span class="text-sm tabular-nums {quiet}">{award.year}</span>
						</Laurel>
					</li>
				{/each}
			</ul>
		</div>
	{:else if layout === 'bento'}
		<ul
			aria-label="Awards"
			class="grid grid-cols-1 gap-(--gen-gutter) @min-[36rem]/section:grid-cols-2 @min-[48rem]/section:grid-cols-3"
		>
			<li class="min-w-0 @min-[36rem]/section:col-span-2 @min-[48rem]/section:row-span-2">
				{@render feature(lead, false)}
			</li>
			{#each rest as award, index (award.id)}
				{@const wide = count === 4 && index === 2}
				<li
					class="min-w-0 {wide
						? '@min-[36rem]/section:col-span-2 @min-[48rem]/section:col-span-3'
						: ''}"
				>
					{@render boxed(award, index < 2, wide)}
				</li>
			{/each}
		</ul>
	{:else}
		<div class="gen-flow">
			{#if featured}
				{@render feature(lead, true)}
			{/if}
			<ul aria-label="Awards" class="gen-items" data-cols={across(rest.length)}>
				{#each rest as award (award.id)}
					<li class="min-w-0">{@render boxed(award)}</li>
				{/each}
			</ul>
		</div>
	{/if}
{/snippet}

<SectionShell {tone} {density} label="Awards">
	<div class="gen-flow">
		<SectionHeader
			align={center ? 'center' : 'start'}
			headline={params.headline as Headline}
			eyebrow={awardsCopy.eyebrow}
			title={awardsCopy.title}
			body={awardsCopy.body}
			{onBrand}
		/>
		{@render body()}
	</div>
</SectionShell>
