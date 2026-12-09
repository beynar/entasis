<script lang="ts">
	import { resolve } from '$app/paths';
	import { Accordion } from 'entasis/accordion';
	import { Button } from 'entasis/button';
	import { Progress } from 'entasis/progress';
	import { Tabbar } from 'entasis/tabbar';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { checkCircleIcon } from 'entasis/icons/checkCircle';
	import { checkIcon } from 'entasis/icons/check';
	import { pauseIconFill } from 'entasis/icons/pause';
	import { playIconFill } from 'entasis/icons/play';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import Media from '../Media.svelte';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import ShowcaseVignette from '../bento/ShowcaseVignette.svelte';
	import type { ShowcaseTile } from '../bento/copy.js';
	import { features } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { dualPhotos, featurePoints, splitHeader, spotlightPhotos, tour } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	const uid = $props.id();

	type Layout = 'split' | 'tabs' | 'accordion' | 'rows' | 'dual' | 'video';
	type Feature = (typeof features)[number];

	/** The product picture that belongs to each of the first four features. */
	const vignettes: ShowcaseTile[] = ['milestones', 'command', 'digest', 'presence'];
	const counts: Record<Layout, number> = {
		split: 3,
		tabs: 4,
		accordion: 4,
		rows: 3,
		dual: 3,
		video: 4
	};

	const tone = $derived(params.tone as Tone);
	const layout = $derived(params.layout as Layout);
	const textCols = $derived(Number(params.textCols));
	const mediaCols = $derived(12 - textCols);
	const mediaFirst = $derived(params.mediaSide === 'start');
	const media = $derived(params.media as 'product' | 'photo' | 'pattern');
	const list = $derived(params.list as 'checks' | 'numbered' | 'none');
	const items = $derived(features.slice(0, counts[layout]));
	const ratio = $derived(mediaCols >= 7 ? 'landscape' : mediaCols === 6 ? 'square' : 'portrait');
	const ratioClass = $derived(
		ratio === 'landscape' ? 'aspect-4/3' : ratio === 'square' ? 'aspect-square' : 'aspect-4/5'
	);
	// The frame steps off the band: a tint or brand band takes the recessed rung.
	const frameClass = $derived(tone === 'tint' ? 'bg-surface' : 'bg-primary-muted');
	const ink = $derived(tone === 'tint' ? 'text-primary-muted-readable' : 'text-primary-readable');

	// Tabs and the accordion share one chosen feature; the media follows it.
	let chosen = $state(features[0].title);
	const activeIndex = $derived(
		Math.max(
			0,
			items.findIndex((feature) => feature.title === chosen)
		)
	);
	const active = $derived(items[activeIndex]);
	const accordionItems = $derived(
		items.map((feature) => ({ id: feature.title, title: feature.title, content: feature.body }))
	);

	// The tour plays as a simulated clip: the button toggles it and the bar advances while it runs.
	let playing = $state(false);
	let elapsed = $state(0);
	$effect(() => {
		if (!playing) return;
		const timer = setInterval(() => {
			elapsed = elapsed >= 100 ? 0 : elapsed + 1;
		}, 300);
		return () => clearInterval(timer);
	});
	const numberLabel = (index: number) => String(index + 1).padStart(2, '0');
</script>

{#snippet header(align: 'start' | 'center' = 'start')}
	<SectionHeader
		{align}
		headline={params.headline as Headline}
		eyebrow={params.eyebrow ? splitHeader.eyebrow : undefined}
		title={splitHeader.title}
		body={splitHeader.body}
	/>
{/snippet}

{#snippet photo(src: string, alt: string, className: string)}
	<div class="overflow-hidden rounded-lg {frameClass} {className}">
		<img {src} {alt} loading="lazy" class="size-full object-cover" />
	</div>
{/snippet}

<!-- A product vignette in a framed panel: the picture of one feature. Where one panel swaps its
     vignette (tabs, the accordion), the photo's ratio is its floor, so switching never makes the
     section jump. The ratio is only a floor: the panel keeps its automatic minimum height, so a
     vignette taller than the ratio (a narrow phone column) grows the panel instead of spilling
     over the tab list above it. Down alternating rows, the vignettes keep their compact cut, so
     every row's panel settles at the same floor instead of the first towering over the rest; on a
     phone that floor drops, as a full-width panel around a compact cut would stand mostly empty. -->
{#snippet vignette(index: number, ratioFloor: string, wide = true)}
	<div
		class="p-layout-md flex items-center rounded-lg {frameClass} {ratioFloor
			? ratioFloor
			: 'min-h-56 @min-[48rem]/section:min-h-80'}"
	>
		<div class="flex w-full flex-col">
			<ShowcaseVignette
				tile={vignettes[index % vignettes.length]}
				frame="bg-surface lift-2"
				{wide}
			/>
		</div>
	</div>
{/snippet}

{#snippet entry(feature: Feature, index: number)}
	<li class="gap-md flex items-start">
		{#if list === 'numbered'}
			<span
				class="pt-xs min-w-8 border-t border-current/25 font-mono text-sm font-semibold tabular-nums {ink}"
				aria-hidden="true"
			>
				{numberLabel(index)}
			</span>
		{:else if list === 'checks'}
			<span class="pt-xs {ink}" aria-hidden="true">{@render checkCircleIcon()}</span>
		{/if}
		<div class="gap-xs flex flex-col">
			<h3 class="text-base font-semibold">{feature.title}</h3>
			<p class="text-neutral/70 text-sm text-pretty">{feature.body}</p>
		</div>
	</li>
{/snippet}

{#snippet entries()}
	{#if list === 'none'}
		<div class="gap-md flex flex-wrap items-center">
			<Button
				href={resolve('/blocks/generative')}
				size={kit.step(0)}
				{...kit.action()}
				suffix={arrowRightIcon}
			>
				Start free
			</Button>
			<Button href={resolve('/blocks/generative')} size={kit.step(0)} {...kit.quiet()}>
				See how it works
			</Button>
		</div>
	{:else}
		<ol class="gap-lg flex flex-col">
			{#each items as feature, index (feature.title)}
				{@render entry(feature, index)}
			{/each}
		</ol>
	{/if}
{/snippet}

<!-- The media column for a split, an accordion, or the dual pictures. -->
{#snippet sideMedia()}
	{#if layout === 'dual'}
		<div class="grid grid-cols-2 items-start gap-(--gen-gutter)">
			{@render photo(dualPhotos[0].src, dualPhotos[0].alt, 'aspect-3/4')}
			{@render photo(dualPhotos[1].src, dualPhotos[1].alt, 'mt-layout-lg aspect-3/4')}
		</div>
	{:else if layout === 'accordion' && media === 'photo'}
		{@render photo(spotlightPhotos[activeIndex].src, spotlightPhotos[activeIndex].alt, ratioClass)}
	{:else if layout === 'accordion' && media === 'product'}
		{@render vignette(activeIndex, ratioClass)}
	{:else if media === 'photo'}
		{@render photo(spotlightPhotos[0].src, spotlightPhotos[0].alt, ratioClass)}
	{:else}
		<Media kind={media} {ratio} {tone} />
	{/if}
{/snippet}

<SectionShell {tone} density={params.density as SectionDensity} label="Feature spotlight">
	{#if layout === 'video'}
		<!-- The tour: a wide poster that plays, then the features as columns under it. -->
		<div class="gen-flow">
			{@render header()}
			<div class="relative isolate overflow-hidden rounded-lg {frameClass}">
				<img
					src={tour.photo}
					alt={tour.alt}
					loading="lazy"
					class="aspect-video w-full object-cover transition-[filter] duration-500 motion-reduce:transition-none @min-[48rem]/section:aspect-[2/1] {playing
						? 'brightness-75'
						: ''}"
				/>
				<div class="absolute inset-0 grid place-items-center">
					<Button
						size={kit.step(1)}
						color="neutral"
						variant="solid"
						squared
						class="size-14! rounded-full text-xl shadow-lg @min-[40rem]/section:size-16!"
						prefix={playing ? pauseIconFill : playIconFill}
						label={playing ? 'Pause the tour' : 'Play the tour'}
						onclick={() => (playing = !playing)}
					/>
				</div>
				<div class="p-md @min-[40rem]/section:p-lg absolute inset-x-0 bottom-0">
					<div
						class="bg-surface text-neutral gap-md px-md py-sm flex min-w-0 items-center rounded-md shadow-sm"
					>
						<span class="min-w-0 flex-1 truncate text-sm font-medium">{tour.title}</span>
						<Progress
							value={elapsed}
							size="small"
							color={kit.accent === 'neutral' ? 'neutral' : 'primary'}
							class="hidden w-32 @min-[40rem]/section:flex"
							getAriaValueText={({ formattedValue }) => `${formattedValue} of the tour played`}
						/>
						<span class="text-neutral/70 font-mono text-xs tabular-nums">{tour.duration}</span>
					</div>
				</div>
			</div>
			<ol class="gen-items" data-cols={items.length}>
				{#each items as feature, index (feature.title)}
					{@render entry(feature, index)}
				{/each}
			</ol>
		</div>
	{:else if layout === 'rows'}
		<!-- Rows: one feature per row, its picture alternating sides down the section. -->
		<div class="gen-flow">
			{@render header()}
			<!-- Rows stand further apart than a row's copy from its picture, so each pair reads as
			     one when they stack on a phone. -->
			<div class="flex flex-col gap-[calc(var(--gen-gap)*1.5)]">
				{#each items as feature, index (feature.title)}
					{@const flip = (index % 2 === 1) !== mediaFirst}
					<div class="gen-grid items-center">
						<div
							class="gen-col"
							style:--gen-span={textCols}
							style:--gen-start={flip ? mediaCols + 1 : 1}
							style:--gen-row={1}
						>
							<div class="gap-md flex flex-col items-start">
								{#if list === 'numbered'}
									<span class="font-mono text-sm font-semibold tracking-widest tabular-nums {ink}">
										{numberLabel(index)}
									</span>
								{/if}
								<h3 class="text-xl font-semibold tracking-tight text-balance">{feature.title}</h3>
								<p class="text-neutral/70 text-base text-pretty">{feature.body}</p>
								{#if list === 'checks'}
									<ul class="gap-sm pt-xs flex flex-col">
										{#each featurePoints[index] as point (point)}
											<li class="gap-sm flex items-center text-sm">
												<span class={ink} aria-hidden="true">{@render checkIcon()}</span>{point}
											</li>
										{/each}
									</ul>
								{:else}
									<a
										href={resolve('/blocks/generative')}
										class="gap-xs inline-flex items-center text-sm font-medium hover:underline {ink}"
									>
										Learn more<span class="sr-only"> about {feature.title.toLowerCase()}</span><span
											aria-hidden="true"
											class="rtl:-scale-x-100"
										>
											{@render arrowRightIcon()}
										</span>
									</a>
								{/if}
							</div>
						</div>
						<div
							class="gen-col"
							style:--gen-span={mediaCols}
							style:--gen-start={flip ? 1 : textCols + 1}
							style:--gen-row={1}
						>
							{#if media === 'product'}
								{@render vignette(index, '', false)}
							{:else}
								{@render photo(
									spotlightPhotos[index].src,
									spotlightPhotos[index].alt,
									'aspect-4/3'
								)}
							{/if}
						</div>
					</div>
				{/each}
			</div>
		</div>
	{:else}
		<div class="gen-grid items-center">
			<div
				class="gen-col"
				style:--gen-span={textCols}
				style:--gen-start={mediaFirst ? mediaCols + 1 : 1}
				style:--gen-row={1}
			>
				<div class="gen-flow">
					{@render header()}
					{#if layout === 'tabs'}
						<!-- The features become a vertical tab list; the media column is its panel. -->
						<Tabbar
							id={uid}
							controlsPanels
							label="Features"
							items={items.map((feature) => feature.title)}
							value={active.title}
							onValueChange={({ value }) => (chosen = value)}
							orientation="vertical"
							variant="pill"
							size={kit.step(1)}
							color={kit.accent}
							fullWidth
							theme={{ tab: { base: 'justify-start' } }}
						/>
					{:else if layout === 'accordion'}
						<!-- Titles and copy take the list's item step, so the accordion keeps the
						     features' type scale: a semibold title over quieter, smaller copy. -->
						<Accordion
							size={kit.size}
							theme={{
								title: { base: 'text-base font-semibold' },
								content: { base: 'text-neutral/70 text-sm text-pretty' }
							}}
							items={accordionItems}
							value={[active.title]}
							onValueChange={(value) => {
								if (value[0]) chosen = value[0];
							}}
							oneAtATime
							headingLevel={3}
						/>
					{:else}
						{@render entries()}
					{/if}
				</div>
			</div>
			<div
				class="gen-col"
				style:--gen-span={mediaCols}
				style:--gen-start={mediaFirst ? 1 : textCols + 1}
				style:--gen-row={1}
			>
				{#if layout === 'tabs'}
					<div
						role="tabpanel"
						id="{uid}-panel-{activeIndex}"
						aria-labelledby="{uid}-tab-{activeIndex}"
						class="relative"
					>
						{#if media === 'product'}
							{@render vignette(activeIndex, ratioClass)}
						{:else}
							{@render photo(
								spotlightPhotos[activeIndex].src,
								spotlightPhotos[activeIndex].alt,
								ratioClass
							)}
							<div
								class="bg-surface text-neutral left-md right-md bottom-md p-md gap-xs lift-2 absolute flex flex-col rounded-md"
							>
								<h3 class="text-base font-semibold">{active.title}</h3>
								<p class="text-neutral/70 text-sm text-pretty">{active.body}</p>
							</div>
						{/if}
					</div>
				{:else}
					{@render sideMedia()}
				{/if}
			</div>
		</div>
	{/if}
</SectionShell>
