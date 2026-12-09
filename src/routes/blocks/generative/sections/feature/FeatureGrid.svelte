<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Snippet } from 'svelte';
	import { Card } from 'entasis/card';
	import { Carousel } from 'entasis/carousel';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { arrowUpRightIcon } from 'entasis/icons/arrowUpRight';
	import { arrowsClockwiseIcon } from 'entasis/icons/arrowsClockwise';
	import { bellIcon } from 'entasis/icons/bell';
	import { chartLineUpIcon } from 'entasis/icons/chartLineUp';
	import { clockCounterClockwiseIcon } from 'entasis/icons/clockCounterClockwise';
	import { mapTrifoldIcon } from 'entasis/icons/mapTrifold';
	import { treeStructureIcon } from 'entasis/icons/treeStructure';
	import { userPlusIcon } from 'entasis/icons/userPlus';
	import { usersThreeIcon } from 'entasis/icons/usersThree';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { features } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { featurePhotoAlts, featurePhotos, gridHeader } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Layout =
		| 'grid'
		| 'grid-3'
		| 'grid-4'
		| 'grid-8'
		| 'grid-side'
		| 'list'
		| 'list-side'
		| 'rows'
		| 'carousel';
	type Item = 'tile' | 'ring' | 'plain' | 'number' | 'image' | 'overlay' | 'text';
	type Feature = (typeof features)[number];

	/** Each layout fixes how many features show and how many tracks they take. */
	const structures: Record<Layout, { count: number; cols: number; side?: boolean }> = {
		grid: { count: 6, cols: 3 },
		'grid-3': { count: 3, cols: 3 },
		'grid-4': { count: 4, cols: 4 },
		'grid-8': { count: 8, cols: 4 },
		'grid-side': { count: 4, cols: 2, side: true },
		list: { count: 6, cols: 2 },
		'list-side': { count: 4, cols: 1, side: true },
		rows: { count: 4, cols: 1 },
		carousel: { count: 8, cols: 3 }
	};
	const icons: Snippet[] = [
		mapTrifoldIcon,
		treeStructureIcon,
		bellIcon,
		usersThreeIcon,
		chartLineUpIcon,
		userPlusIcon,
		arrowsClockwiseIcon,
		clockCounterClockwiseIcon
	];

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const structure = $derived(structures[layout]);
	const item = $derived(params.item as Item);
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const bare = $derived(cards === 'ghost');
	const ruled = $derived(layout === 'list' || layout === 'list-side' || layout === 'rows');
	const center = $derived(params.align === 'center' && !structure.side && !ruled);
	const items = $derived(features.slice(0, structure.count));
	// Primary ink loses contrast on a tint band; a solid card brings back its own surface.
	const onTint = $derived(tone === 'tint' && bare);
	// A soft card is as light as primary-muted too: its ink takes the same readable shade.
	const ink = $derived(
		onTint || cards === 'soft' ? 'text-primary-muted-readable' : 'text-primary-readable'
	);
	const tileClass = $derived(
		onTint ? 'bg-surface text-primary-readable' : 'bg-primary-muted text-primary-muted-readable'
	);
	// Text over a photo sits on a veil of the surface around it, so it keeps that surface's contrast.
	const veils: Record<Tone, { solid: string; fade: string }> = {
		plain: { solid: 'bg-surface', fade: 'from-surface via-surface/90' },
		muted: { solid: 'bg-surface-recessed', fade: 'from-surface-recessed via-surface-recessed/90' },
		tint: { solid: 'bg-primary-muted', fade: 'from-primary-muted via-primary-muted/90' },
		inverse: { solid: 'bg-surface', fade: 'from-surface via-surface/90' },
		brand: { solid: 'bg-surface', fade: 'from-surface via-surface/90' }
	};
	// A card carries its own surface: the floating caption reads on the card rung, not the band's.
	const captionChrome = $derived(
		cards === 'outline'
			? `${veils[tone].solid} ring-1 ring-neutral-muted`
			: cards === 'soft'
				? `${veils[tone].solid}`
				: 'bg-surface lift-2'
	);
	const numberLabel = (index: number) => String(index + 1).padStart(2, '0');
	// Item titles step up only where few items share a row: three featured items, or the two
	// columns beside the heading. A grid of three or more photos keeps the base step.
	const largeTitle = $derived(layout === 'grid-3' || structure.side === true);
	// Six or eight bare icons or numerals are short enough to sit two across on a phone; cards,
	// photos and linked copy keep one per row there.
	const pairedOnPhone = $derived(
		bare &&
			(layout === 'grid' || layout === 'grid-8') &&
			(item === 'tile' || item === 'ring' || item === 'plain' || item === 'number')
	);
	// A ruled list in two columns is one grid that fills column by column, so neighbouring rows
	// share a height and line up across the gutter.
	const half = $derived(Math.ceil(items.length / 2));
	// Rules between ruled rows. Bare, every row opens on a rule and each column closes on one; in a
	// card, the card's edge stands in for the outer rules, so each column's ends drop theirs.
	const ruleClass = (index: number) => {
		const two = layout === 'list';
		const last = index === items.length - 1;
		const columnEnd = two && index === half - 1;
		const columnStart = two && index === half;
		if (bare)
			return `${last ? 'border-b' : ''} ${columnEnd ? '@min-[36rem]/section:border-b' : ''}`;
		return `${index === 0 ? 'border-t-0 pt-0' : ''} ${last ? 'pb-0' : ''} ${
			columnEnd ? '@min-[36rem]/section:pb-0' : ''
		} ${columnStart ? '@min-[36rem]/section:border-t-0 @min-[36rem]/section:pt-0' : ''}`;
	};
</script>

{#snippet photo(index: number, ratio: string)}
	<img
		src={featurePhotos[index]}
		alt={featurePhotoAlts[index]}
		loading="lazy"
		class="bg-surface-recessed w-full object-cover {ratio}"
	/>
{/snippet}

{#snippet marker(index: number, size: 'list' | 'card')}
	{#if item === 'tile'}
		<span
			class="grid size-10 shrink-0 place-items-center rounded-md {tileClass}"
			aria-hidden="true"
		>
			{@render icons[index]()}
		</span>
	{:else if item === 'ring'}
		<span
			class="grid size-11 shrink-0 place-items-center rounded-full border border-current/25 bg-current/5 text-lg {ink}"
			aria-hidden="true"
		>
			<span class="contents">{@render icons[index]()}</span>
		</span>
	{:else if item === 'plain'}
		<span class="shrink-0 text-2xl {ink}" aria-hidden="true">{@render icons[index]()}</span>
	{:else if item === 'number'}
		<span
			class="shrink-0 font-mono leading-none font-semibold tracking-tighter tabular-nums {ink} {size ===
			'card'
				? 'text-3xl'
				: 'min-w-8 self-baseline text-sm'}"
			aria-hidden="true"
		>
			{numberLabel(index)}
		</span>
	{:else if item === 'image' && size === 'list'}
		<span class="w-20 shrink-0 overflow-hidden rounded-md">
			{@render photo(index, 'aspect-4/3')}
		</span>
	{/if}
{/snippet}

{#snippet learnMore(feature: Feature)}
	<a
		href={resolve('/blocks/generative')}
		class="gap-xs inline-flex items-center text-sm font-medium hover:underline {ink}"
	>
		Learn more<span class="sr-only"> about {feature.title.toLowerCase()}</span>
		<span aria-hidden="true" class="rtl:-scale-x-100">{@render arrowRightIcon()}</span>
	</a>
{/snippet}

{#snippet copy(feature: Feature, large = false)}
	<div class="gap-xs flex flex-col {center ? 'items-center' : 'items-start'}">
		<h3 class="font-semibold tracking-tight text-balance {large ? 'text-lg' : 'text-base'}">
			{feature.title}
		</h3>
		<p class="text-neutral/70 text-sm text-pretty">{feature.body}</p>
	</div>
{/snippet}

<!-- One feature as a grid cell or a slide: marker, copy, and a link when the item carries one. -->
{#snippet cell(feature: Feature, index: number)}
	{#if item === 'overlay'}
		<div class="relative isolate h-full min-h-80 overflow-hidden rounded-lg">
			<img
				src={featurePhotos[index]}
				alt={featurePhotoAlts[index]}
				loading="lazy"
				class="bg-surface-recessed absolute inset-0 -z-10 size-full object-cover"
			/>
			{#if bare}
				<!-- The veil holds near full strength up to the title and fades out above it, so the
				     copy never sits on the photo's busy middle. -->
				<div
					class="pt-layout-lg p-lg gap-sm absolute inset-x-0 bottom-0 flex flex-col bg-linear-to-t via-60% to-transparent {veils[
						tone
					].fade} {center ? 'items-center text-center' : ''}"
				>
					{@render copy(feature, largeTitle)}
				</div>
			{:else}
				<div
					class="bottom-md p-md gap-md absolute inset-x-(--space-md) flex items-end justify-between rounded-md {captionChrome} {center
						? 'text-center'
						: ''}"
				>
					<div class="min-w-0 flex-1">{@render copy(feature)}</div>
					{#if !center}
						<span class="text-neutral/70 shrink-0 text-lg" aria-hidden="true">
							{@render arrowUpRightIcon()}
						</span>
					{/if}
				</div>
			{/if}
		</div>
	{:else if item === 'image'}
		{#if bare}
			<div class="gap-lg flex h-full flex-col {center ? 'items-center text-center' : ''}">
				<div class="w-full overflow-hidden rounded-lg">{@render photo(index, 'aspect-16/10')}</div>
				{@render copy(feature, largeTitle)}
				<div class="mt-auto">{@render learnMore(feature)}</div>
			</div>
		{:else}
			<Card
				variant={cards}
				{density}
				class="h-full overflow-hidden"
				theme={{ content: { base: 'flex flex-1 flex-col' } }}
			>
				{#snippet cover()}{@render photo(index, 'aspect-16/10')}{/snippet}
				<div class="gap-lg flex flex-1 flex-col {center ? 'items-center text-center' : ''}">
					{@render copy(feature, largeTitle)}
					<div class="mt-auto">{@render learnMore(feature)}</div>
				</div>
			</Card>
		{/if}
	{:else}
		{@const body = item === 'text'}
		{#snippet inner()}
			<div
				class="gap-lg flex h-full flex-col {center ? 'items-center text-center' : 'items-start'}"
			>
				{@render marker(index, 'card')}
				{@render copy(feature, largeTitle)}
				{#if body}<div class="mt-auto">{@render learnMore(feature)}</div>{/if}
			</div>
		{/snippet}
		{#if bare}
			<div class="h-full {body ? 'border-neutral-muted pt-lg border-t' : ''}">
				{@render inner()}
			</div>
		{:else}
			<Card variant={cards} {density} class="h-full">{@render inner()}</Card>
		{/if}
	{/if}
{/snippet}

<!-- A ruled row: marker, title and copy; rows spread title and copy across the width. -->
{#snippet row(feature: Feature, index: number)}
	<li class="border-neutral-muted gap-lg py-lg flex items-start border-t {ruleClass(index)}">
		{@render marker(index, 'list')}
		{#if layout === 'rows'}
			<!-- Title and copy share a first baseline, so the two columns read as one line. -->
			<div
				class="gap-x-lg gap-y-xs grid min-w-0 flex-1 grid-cols-1 items-baseline @min-[40rem]/rows:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] {item ===
				'number'
					? 'self-baseline'
					: ''}"
			>
				<h3 class="text-lg font-semibold tracking-tight text-balance">{feature.title}</h3>
				<!-- Stacked under its title in a phone's narrow column, the copy takes the card step. -->
				<p class="text-neutral/70 text-sm text-pretty @min-[40rem]/rows:text-base">
					{feature.body}
				</p>
			</div>
			<a
				href={resolve('/blocks/generative')}
				class="text-neutral/70 hover:text-neutral grid size-8 shrink-0 place-items-center rounded-md text-lg"
			>
				<span class="sr-only">Learn more about {feature.title.toLowerCase()}</span><span
					aria-hidden="true"
					class="rtl:-scale-x-100"
				>
					{@render arrowUpRightIcon()}
				</span>
			</a>
		{:else}
			<div
				class="gap-sm flex min-w-0 flex-1 flex-col items-start {item === 'number'
					? 'self-baseline'
					: ''}"
			>
				{@render copy(feature)}
				{#if item === 'text'}{@render learnMore(feature)}{/if}
			</div>
		{/if}
	</li>
{/snippet}

<!-- Two columns of a list are one grid filled column by column: each column opens and closes on
     its own rule, and the rows beside each other share a height. On a phone it is one column. -->
{#snippet ruledList()}
	<ul
		class="@container/rows grid grid-cols-1 {layout === 'list'
			? 'gap-x-(--gen-gutter) @min-[36rem]/section:grid-flow-col @min-[36rem]/section:grid-cols-2 @min-[36rem]/section:grid-rows-3'
			: ''}"
	>
		{#each items as feature, index (feature.title)}
			{@render row(feature, index)}
		{/each}
	</ul>
{/snippet}

{#snippet itemsView()}
	{#if ruled}
		{#if bare}
			{@render ruledList()}
		{:else}
			<Card variant={cards} {density}>{@render ruledList()}</Card>
		{/if}
	{:else if layout === 'carousel'}
		<!-- Centred, the slides fill the track with no peek and no gap: the Carousel sizes slides as
		     if a gap trailed each one, which would pull the row a half gap off centre. The gap moves
		     inside each slide as even padding, a clip at the column's edges hides the next slide in
		     the bleed, and the arrows alone centre under the row: a progress line beside them would
		     push the pair off the slides' axis. -->
		<div class="@container/carousel min-w-0 {center ? '[clip-path:inset(-4rem_0_-4rem_0)]' : ''}">
			<Carousel
				{items}
				snapAlign="start"
				layout={{ xs: 1, sm: 2, lg: 3 }}
				gaps={center ? 0 : 24}
				partialDelta={center ? 0 : { xs: 40, sm: 48, lg: 72 }}
				theme={center
					? {
							footer: { base: 'justify-center' },
							navigation: { base: 'ms-0' }
						}
					: undefined}
				navigationButton={{ color: 'neutral', size: kit.size }}
				pagination={center
					? false
					: { variant: 'line', color: kit.accent === 'neutral' ? 'neutral' : 'primary' }}
			>
				{#snippet children({ item: feature, index })}
					{#if center}
						<div class="px-sm h-full">{@render cell(feature, index)}</div>
					{:else}
						{@render cell(feature, index)}
					{/if}
				{/snippet}
			</Carousel>
		</div>
	{:else if structure.side}
		<div class="@container/side">
			<div class="grid grid-cols-1 gap-(--gen-gutter) @min-[26rem]/side:grid-cols-2">
				{#each items as feature, index (feature.title)}
					<div>{@render cell(feature, index)}</div>
				{/each}
			</div>
		</div>
	{:else if pairedOnPhone}
		<!-- Six or eight bare markers pair up on a phone instead of stacking one per row. -->
		<div
			class="grid grid-cols-2 gap-(--gen-gutter) {structure.cols === 4
				? '@min-[56rem]/section:grid-cols-4'
				: '@min-[56rem]/section:grid-cols-3'}"
		>
			{#each items as feature, index (feature.title)}
				<div>{@render cell(feature, index)}</div>
			{/each}
		</div>
	{:else}
		<div class="gen-items" data-cols={structure.cols}>
			{#each items as feature, index (feature.title)}
				<div>{@render cell(feature, index)}</div>
			{/each}
		</div>
	{/if}
{/snippet}

<SectionShell {tone} {density} label="Features">
	{#if structure.side}
		<!-- The heading holds still beside the features. -->
		<div class="gen-grid">
			<div
				class="gen-col @min-[48rem]/section:top-layout-lg self-start @min-[48rem]/section:sticky"
				style:--gen-span={layout === 'grid-side' ? 4 : 5}
				style:--gen-row={1}
			>
				<SectionHeader
					headline={params.headline as Headline}
					eyebrow={gridHeader.eyebrow}
					title={gridHeader.title}
					body={gridHeader.body}
				/>
			</div>
			<div
				class="gen-col"
				style:--gen-span={layout === 'grid-side' ? 8 : 6}
				style:--gen-start={layout === 'grid-side' ? 5 : 7}
				style:--gen-row={1}
			>
				{@render itemsView()}
			</div>
		</div>
	{:else}
		<div class="gen-flow">
			<SectionHeader
				align={center ? 'center' : 'start'}
				headline={params.headline as Headline}
				title={gridHeader.title}
				body={gridHeader.body}
			/>
			{@render itemsView()}
		</div>
	{/if}
</SectionShell>
