<script lang="ts">
	import { resolve } from '$app/paths';
	import { Avatar } from 'entasis/avatar';
	import { Card } from 'entasis/card';
	import { Carousel } from 'entasis/carousel';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { logoMarks } from '../logos/marks.js';
	import { useSectionKit } from '../sectionKit.js';
	import { carouselHeader, cases, portraitOf } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Story = (typeof cases)[number];
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const per = $derived(Number(params.per));
	const masked = $derived(Boolean(params.mask));
	const kind = $derived(params.card as 'landscape' | 'logo' | 'testimonial');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const withStats = $derived(Boolean(params.stats));
	const center = $derived(params.align === 'center');
	// Story titles stay at least a step under the section heading (Heading h2 is text-3xl, h3
	// text-2xl). One story at a time takes the step just under it. Two or three across sit lower; a
	// display serif reads a step smaller than the sans, so those step up one where the heading still
	// clears them.
	const large = $derived(params.headline === 'h2');
	const stepUp = $derived(kit.display !== 'sans' && large);
	// One story at a time lays its picture beside its text once the carousel is wide enough.
	const spotlight = $derived(per === 1);
	const href = resolve('/blocks/generative');
	const markOf = (story: Story) => logoMarks.find((mark) => mark.name === story.company);
	// On a tint band or a soft card the primary ink steps to its readable-on-muted shade.
	const linkInk = $derived(
		tone === 'tint' || cards === 'soft' ? 'text-primary-muted-readable' : 'text-primary-readable'
	);
	const rule = $derived(tone === 'tint' ? 'border-primary/20' : 'border-neutral-muted');
	// The logo panel steps off whatever the card or the band paints.
	const panel = $derived(
		cards === 'solid' || tone === 'tint' ? 'bg-primary-muted' : 'bg-surface-recessed'
	);
	const layoutByWidth = $derived(
		per === 1 ? 1 : per === 2 ? { xs: 1, md: 2 } : { xs: 1, md: 2, lg: 3 }
	);
	// Masked, the next slide peeks in at the trailing edge and fades into the band.
	const maskClass =
		'[mask-image:linear-gradient(to_right,black_75%,transparent)] rtl:[mask-image:linear-gradient(to_left,black_75%,transparent)]';
	// The peek width is taken from every slide in view, so it is split between them. Unmasked, the
	// Carousel sizes a slide as its share of the track less one whole gap, which leaves a gap's width
	// empty after the last story in view: handing each slide back its share of that gap (a negative
	// peek) makes the stories in view span the track exactly, so they line up with the heading on
	// both edges and sit on its centre line.
	const peek = $derived(
		!masked
			? per === 1
				? -24
				: per === 2
					? { xs: -24, md: -12 }
					: { xs: -24, md: -12, lg: -8 }
			: per === 1
				? { xs: 48, md: 160 }
				: per === 2
					? { xs: 48, md: 48 }
					: { xs: 48, md: 48, lg: 32 }
	);
</script>

{#snippet mark(story: Story, size: string)}
	{@const company = markOf(story)}
	{#if company}
		<span class="gap-sm inline-flex items-center {size} {company.type}">
			<span class="leading-none" aria-hidden="true">{@render company.icon()}</span>
			{company.name}
		</span>
	{/if}
{/snippet}

{#snippet more()}
	<span class="gap-xs inline-flex items-center text-sm font-medium whitespace-nowrap {linkInk}">
		Read the case study <span aria-hidden="true">{@render arrowRightIcon()}</span>
	</span>
{/snippet}

<!-- The numbers size to the story they sit in: two to a row, the longest (“5 days → 4 h”) holds
     one line at the larger step only once the story is 26rem wide. A phone, a tablet showing two,
     or three across take the smaller step, so neighbouring labels share a baseline. A story
     narrowed by a phone's peek stacks them. -->
{#snippet stats(story: Story)}
	<dl
		class="gap-x-xl gap-y-lg pt-lg grid grid-cols-1 border-t @min-[18rem]/story:grid-cols-2 {rule}"
	>
		{#each [[story.metric, story.measure], [story.metric2, story.measure2]] as [value, label] (label)}
			<div class="gap-xs flex flex-col">
				<dt class="text-neutral/70 order-2 text-xs">{label}</dt>
				<dd
					class="text-lg leading-tight font-semibold tracking-tight text-balance tabular-nums @min-[26rem]/story:text-2xl"
				>
					{value}
				</dd>
			</div>
		{/each}
	</dl>
{/snippet}

{#snippet visual(story: Story)}
	{#if kind === 'logo'}
		<div
			class="grid aspect-[16/10] w-full place-items-center rounded-md {panel} {spotlight
				? 'h-full @min-[42rem]/carousel:aspect-auto @min-[42rem]/carousel:min-h-72'
				: ''}"
		>
			{@render mark(story, 'text-3xl')}
		</div>
	{:else}
		<div
			class="bg-surface-recessed relative aspect-[16/10] overflow-hidden rounded-md {spotlight
				? '@min-[42rem]/carousel:aspect-auto @min-[42rem]/carousel:h-full @min-[42rem]/carousel:min-h-72'
				: ''}"
		>
			<img
				src={photoOf(story.photo.subject, story.photo.index)}
				alt={story.photo.alt}
				loading="lazy"
				class="absolute inset-0 size-full object-cover"
			/>
		</div>
	{/if}
{/snippet}

{#snippet body(story: Story)}
	<div class="gap-lg @container/story flex flex-1 flex-col">
		{#if kind === 'testimonial'}
			<div class="gap-md flex items-center justify-between">
				{@render mark(story, 'text-lg')}
				<span class="text-neutral/70 text-xs">{story.industry}</span>
			</div>
			<!-- Display type under the titles' cap: one story at a time grows to the step under the
			     heading, three across shrink with the titles. -->
			<blockquote
				class="gen-display font-medium tracking-tight text-pretty {spotlight
					? large
						? 'text-xl @min-[42rem]/carousel:text-2xl'
						: 'text-xl'
					: per === 3
						? 'text-xl @min-[56rem]/carousel:text-lg'
						: 'text-xl'}"
			>
				<p>“{story.quote}”</p>
			</blockquote>
			<div class="gap-md flex items-center">
				<Avatar name={story.name} src={portraitOf(story.name)} alt="" size={kit.step(0)} />
				<div class="flex min-w-0 flex-col">
					<span class="text-sm font-semibold">{story.name}</span>
					<span class="text-neutral/70 text-sm">{story.role}, {story.company}</span>
				</div>
			</div>
		{:else}
			<div class="gap-sm flex flex-col">
				{#if kind === 'landscape'}
					<div class="gap-md flex items-center justify-between">
						{@render mark(story, 'text-base')}
						<span class="text-neutral/70 text-xs">{story.industry}</span>
					</div>
				{:else}
					<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase">
						{story.industry}
					</span>
				{/if}
				<h3
					class="gen-display font-semibold tracking-tight text-balance {spotlight
						? large
							? 'text-2xl'
							: 'text-xl'
						: per === 3
							? stepUp
								? 'text-2xl @min-[56rem]/carousel:text-xl'
								: 'text-xl @min-[56rem]/carousel:text-lg'
							: stepUp
								? 'text-2xl'
								: 'text-xl'}"
				>
					{story.title}
				</h3>
			</div>
			{#if !withStats}
				<p class="text-neutral/70 text-base text-pretty">“{story.quote}” — {story.name}</p>
			{/if}
		{/if}
		<div class="mt-auto flex flex-col gap-(--gen-gutter)">
			{#if withStats}{@render stats(story)}{/if}
			{@render more()}
		</div>
	</div>
{/snippet}

{#snippet slide(story: Story)}
	{#if kind === 'testimonial'}
		{@render body(story)}
	{:else if spotlight}
		<div
			class="grid h-full grid-cols-1 gap-(--gen-gutter) @min-[42rem]/carousel:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]"
		>
			{@render visual(story)}
			<div class="@min-[42rem]/carousel:py-md flex">{@render body(story)}</div>
		</div>
	{:else}
		<div class="gap-xl flex h-full flex-col">
			{@render visual(story)}
			{@render body(story)}
		</div>
	{/if}
{/snippet}

<SectionShell {tone} {density} label="Case studies">
	<div class="gen-flow">
		<SectionHeader
			align={center ? 'center' : 'start'}
			headline={params.headline as Headline}
			eyebrow={carouselHeader.eyebrow}
			title={carouselHeader.title}
			body={carouselHeader.body}
		/>
		<!-- Unmasked, the stories in view span the track and the next one starts a gap past its edge:
		     a clip half a gap outside each edge keeps the outer cards' borders, rings and shadows and
		     hides their neighbours. Masked, the next slide peeks in and fades into the band. -->
		<div class={masked ? '' : '[clip-path:inset(-4rem_-0.75rem)]'}>
			<Carousel
				items={cases}
				snapAlign="start"
				layout={layoutByWidth}
				gaps={24}
				partialDelta={peek}
				theme={{
					...(masked ? { slider: { base: maskClass } } : {}),
					// Centred, the dots stop filling the footer so they centre with the arrows' row.
					...(center
						? {
								footer: { base: 'justify-center gap-xl' },
								navigation: { base: 'ms-0' },
								dots: { base: 'flex-none' }
							}
						: {})
				}}
				navigationButton={params.navigation === 'dots'
					? false
					: { color: 'neutral', size: kit.size }}
				pagination={params.navigation === 'dots'
					? { variant: 'dots', color: kit.accent, size: kit.size }
					: false}
			>
				{#snippet children({ item })}
					<div class="h-full whitespace-normal">
						<!-- A bare story has no edge to pad inside: its picture and text sit on the
						     heading's edge rather than a card's padding in from it. -->
						<Card
							{href}
							variant={cards}
							{density}
							class="h-full {cards === 'ghost' ? 'py-0' : ''}"
							theme={{
								content: { base: `flex flex-1 flex-col ${cards === 'ghost' ? 'px-0' : ''}` }
							}}
						>
							{@render slide(item)}
						</Card>
					</div>
				{/snippet}
			</Carousel>
		</div>
	</div>
</SectionShell>
