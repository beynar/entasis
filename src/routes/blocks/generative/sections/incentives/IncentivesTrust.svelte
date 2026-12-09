<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Rating } from 'entasis/rating';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { checkCircleIcon } from 'entasis/icons/checkCircle';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import { frameworks, statusLabels, type Framework } from '../compliance/copy.js';
	import { pressMarks, type WordMark } from '../logos/marks.js';
	import { aggregate, pressQuotes, ratings, trustCopy } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Layout = 'strip' | 'band' | 'split';
	type Content = 'ratings' | 'press' | 'certifications' | 'mixed';
	type Item =
		| { kind: 'rating'; key: string; rating: (typeof ratings)[number] }
		| { kind: 'press'; key: string; quote: string; mark: WordMark }
		| { kind: 'cert'; key: string; framework: Framework };

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const content = $derived(params.content as Content);
	const withRating = $derived(params.rating === true);
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const center = $derived(params.align === 'center');
	const onBrand = $derived(tone === 'brand');

	const ratingItem = (index: number): Item => ({
		kind: 'rating',
		key: ratings[index].platform,
		rating: ratings[index]
	});
	const pressItem = (index: number): Item => ({
		kind: 'press',
		key: pressQuotes[index].outlet,
		quote: pressQuotes[index].quote,
		mark: pressMarks.find((mark) => mark.name === pressQuotes[index].outlet) ?? pressMarks[0]
	});
	const certItem = (index: number): Item => ({
		kind: 'cert',
		key: frameworks[index].id,
		framework: frameworks[index]
	});
	const items = $derived.by<Item[]>(() => {
		const four = [0, 1, 2, 3];
		if (content === 'ratings') return four.map(ratingItem);
		if (content === 'press') return four.map(pressItem);
		if (content === 'certifications') return four.map(certItem);
		return [ratingItem(0), pressItem(0), certItem(0), certItem(1)];
	});

	// On the band, ink reads the band's tone; inside a card, the card's surface.
	const bare = $derived(cards === 'ghost' || layout === 'strip');
	const quiet = (inCard: boolean) =>
		onBrand && !inCard ? 'text-primary-contrast' : 'text-neutral/70';
	const glyph = (inCard: boolean) =>
		onBrand && !inCard
			? 'bg-primary-contrast/15 text-primary-contrast'
			: tone === 'tint' && !inCard
				? 'bg-surface text-primary-muted-readable'
				: 'bg-primary-muted text-primary-muted-readable';
	const rule = $derived(onBrand ? 'border-primary-contrast/30' : 'border-neutral-muted');
	const pill = $derived(
		onBrand
			? 'border border-primary-contrast/40'
			: tone === 'tint'
				? 'bg-surface'
				: 'border border-neutral-muted'
	);
	const secondary = $derived(
		onBrand ? ({ color: 'neutral', variant: 'soft' } as const) : kit.quiet()
	);
	const micro = 'font-mono text-xs tracking-wide uppercase';
</script>

{#snippet masthead(mark: WordMark, size: string)}
	<span class="gap-sm inline-flex items-center whitespace-nowrap {mark.type} {size}">
		{#if mark.icon}<span class="leading-none" aria-hidden="true">{@render mark.icon()}</span>{/if}
		{mark.name}
	</span>
{/snippet}

{#snippet summary(inCard: boolean)}
	<div class="gap-md flex items-center {center && layout !== 'split' ? 'justify-center' : ''}">
		<span class="text-4xl leading-none font-semibold tracking-tight tabular-nums">
			{aggregate.score}
		</span>
		<span class="gap-xs flex flex-col">
			<Rating value={aggregate.score} size={kit.step(0)} color="warning" />
			<span class="text-sm {quiet(inCard)}">{aggregate.reviews} across four sites</span>
		</span>
	</div>
{/snippet}

<!-- One trust signal on a single line, for the strip. -->
{#snippet compact(item: Item)}
	{#if item.kind === 'rating'}
		<span class="gap-sm flex items-center whitespace-nowrap">
			<span class="grid size-7 place-items-center rounded-sm {glyph(false)}" aria-hidden="true">
				{@render item.rating.icon()}
			</span>
			<span class="text-sm font-semibold">{item.rating.platform}</span>
			<span class="text-sm tabular-nums {quiet(false)}">{item.rating.score} / 5</span>
		</span>
	{:else if item.kind === 'press'}
		{@render masthead(item.mark, `text-lg ${quiet(false)}`)}
	{:else}
		<span
			class="gap-sm px-md flex h-8 items-center rounded-full text-sm font-medium whitespace-nowrap {pill}"
		>
			<span class="leading-none" aria-hidden="true">{@render item.framework.icon()}</span>
			{item.framework.name}
		</span>
	{/if}
{/snippet}

<!-- One trust signal as a small panel, for the band and the split. Mixed signals differ in
     height (a tile over a certificate, none over a rating), so they centre in their row. -->
{#snippet panel(item: Item, inCard: boolean)}
	<div
		class="gap-md flex h-full flex-col {content === 'mixed' ? 'justify-center' : ''} {center &&
		layout === 'band'
			? 'items-center text-center'
			: 'items-start'}"
	>
		{#if item.kind === 'rating'}
			<span class="gap-sm flex items-center">
				<span class="grid size-8 place-items-center rounded-md {glyph(inCard)}" aria-hidden="true">
					{@render item.rating.icon()}
				</span>
				<span class="text-base font-semibold">{item.rating.platform}</span>
			</span>
			<Rating value={item.rating.score} size={kit.step(-1)} color="warning" />
			<span class="text-sm {quiet(inCard)}">
				<span class="font-semibold tabular-nums {onBrand && !inCard ? '' : 'text-neutral'}">
					{item.rating.score}
				</span>
				· {item.rating.reviews}
			</span>
		{:else if item.kind === 'press'}
			{@render masthead(item.mark, 'text-lg')}
			<p class="text-base leading-snug text-pretty">“{item.quote}”</p>
		{:else}
			<span
				class="grid size-10 place-items-center rounded-md text-xl {glyph(inCard)}"
				aria-hidden="true"
			>
				{@render item.framework.icon()}
			</span>
			<span class="gap-xs flex flex-col">
				<span class="text-base font-semibold">{item.framework.name}</span>
				<!-- The mark runs inline with the status, so a status that wraps keeps it on its first
				     line, centred or flush start. -->
				<span class="text-sm text-pretty {quiet(inCard)}">
					<span class="me-xs inline-block align-[-0.125em] leading-none" aria-hidden="true">
						{@render checkCircleIcon()}
					</span>{statusLabels[item.framework.status]} · {item.framework.detail}
				</span>
			</span>
		{/if}
	</div>
{/snippet}

{#snippet panels(columns: number)}
	<!-- Review scores are short enough to pair up on a phone instead of stacking one per line. -->
	<ul
		class="gen-items {content === 'ratings' ? '@max-[36rem]/section:grid-cols-2!' : ''}"
		data-cols={columns}
	>
		{#each items as item (item.key)}
			<li class="min-w-0">
				{#if bare}
					{@render panel(item, false)}
				{:else}
					<Card
						variant={cards}
						{density}
						class="text-neutral h-full"
						theme={{ content: { base: 'flex flex-1 flex-col' } }}
					>
						{@render panel(item, true)}
					</Card>
				{/if}
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet header(align: 'start' | 'center')}
	<SectionHeader
		{align}
		headline={params.headline as Headline}
		title={trustCopy.title}
		body={trustCopy.body}
		{onBrand}
	/>
{/snippet}

<SectionShell {tone} {density} label="Reviews and trust">
	{#if layout === 'strip'}
		<div
			class="gap-x-layout-md gap-y-lg flex flex-wrap items-center {center
				? 'justify-center'
				: 'justify-center @min-[56rem]/section:justify-between'}"
		>
			{#if withRating}
				<div
					class="@min-[56rem]/section:pe-layout-md {tone === 'tint'
						? ''
						: `@min-[56rem]/section:border-e ${rule}`}"
				>
					{@render summary(false)}
				</div>
			{/if}
			{#if content === 'press'}
				<span class="{micro} {quiet(false)}">As featured in</span>
			{/if}
			<ul
				aria-label="Trust signals"
				class="gap-x-layout-md gap-y-lg flex flex-wrap items-center justify-center"
			>
				{#each items as item (item.key)}
					<li class="flex items-center">{@render compact(item)}</li>
				{/each}
			</ul>
		</div>
	{:else if layout === 'band'}
		<div class="gen-flow {center ? 'items-center' : ''}">
			{@render header(center ? 'center' : 'start')}
			{#if withRating}{@render summary(false)}{/if}
			<div class="w-full">{@render panels(4)}</div>
		</div>
	{:else}
		<div class="gen-grid items-center">
			<div class="gen-col gap-layout-md flex flex-col items-start" style:--gen-span={5}>
				{@render header('start')}
				{#if withRating}{@render summary(false)}{/if}
				<div class="gap-md flex flex-wrap">
					<Button
						href={resolve('/blocks/generative')}
						size={kit.step(0)}
						suffix={arrowRightIcon}
						{...kit.action(onBrand)}
					>
						{trustCopy.primary}
					</Button>
					<Button href={resolve('/blocks/generative')} size={kit.step(0)} {...secondary}>
						{trustCopy.secondary}
					</Button>
				</div>
			</div>
			<div class="gen-col" style:--gen-span={6} style:--gen-start={7}>
				{@render panels(2)}
			</div>
		</div>
	{/if}
</SectionShell>
