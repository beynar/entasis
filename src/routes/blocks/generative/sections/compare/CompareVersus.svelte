<script lang="ts">
	import { BeforeAfter } from 'entasis/before-after';
	import { Card } from 'entasis/card';
	import { arrowDownIcon } from 'entasis/icons/arrowDown';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { checkIcon } from 'entasis/icons/check';
	import { xIcon } from 'entasis/icons/x';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { versus } from './copy.js';
	import VersusVignette from './VersusVignette.svelte';

	let { params }: { params: Params } = $props();

	type Side = 'before' | 'after';
	const sides: Side[] = ['before', 'after'];
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'split' | 'before-after' | 'pain-gain' | 'cards');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const center = $derived(params.align === 'center');
	const media = $derived(params.media as 'none' | 'photo' | 'product');
	const narrative = $derived(params.list === 'narrative');
	const pill = $derived(params.pill === 'or');
	// A vignette frame steps off what it sits on: the recessed rung on a raised card or a plain
	// band, the base surface on a soft card or a muted band.
	const frame = $derived(
		cards === 'solid' || (cards !== 'soft' && (tone === 'plain' || tone === 'inverse'))
			? 'bg-surface-recessed'
			: 'bg-surface'
	);
	const rowPad = $derived(
		density === 'compact' ? 'py-md' : density === 'comfortable' ? 'py-xl' : 'py-lg'
	);
	const photos: Record<Side, { src: string; alt: string }> = {
		before: { src: photoOf('desk', 1), alt: 'A desk covered in printed plans and notes' },
		after: { src: photoOf('workplace', 1), alt: 'A team reviewing a plan together on one screen' }
	};
</script>

{#snippet marker(side: Side)}
	{#if side === 'before'}
		<span
			class="bg-neutral/10 text-neutral/70 grid size-6 shrink-0 place-items-center rounded-full text-xs"
			role="img"
			aria-label="Before"
		>
			{@render xIcon()}
		</span>
	{:else}
		<span
			class="bg-primary text-primary-contrast grid size-6 shrink-0 place-items-center rounded-full text-xs"
			role="img"
			aria-label="After"
		>
			{@render checkIcon()}
		</span>
	{/if}
{/snippet}

{#snippet sideLabel(side: Side)}
	<span
		class="font-mono text-xs tracking-widest uppercase {side === 'after'
			? tone === 'tint'
				? 'text-primary-muted-readable'
				: cards === 'soft'
					? 'text-neutral'
					: 'text-primary-readable'
			: 'text-neutral/70'}"
	>
		{versus[side].label}
	</span>
{/snippet}

{#snippet list(side: Side)}
	<ul class="flex flex-col {narrative ? 'gap-lg' : 'gap-md'}">
		{#each versus[side].items as item (item.title)}
			<li class="gap-md flex items-start">
				{@render marker(side)}
				{#if narrative}
					<!-- The title's 20px line centres on the 24px marker beside it. -->
					<div class="gap-xs flex flex-col pt-0.5">
						<span class="text-sm font-semibold">{item.title}</span>
						<span class="text-neutral/70 text-sm text-pretty">{item.body}</span>
					</div>
				{:else}
					<span class="pt-0.5 text-sm {side === 'before' ? 'text-neutral/70' : 'font-medium'}">
						{item.title}
					</span>
				{/if}
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet visual(side: Side)}
	{#if media === 'photo'}
		<div class="aspect-video overflow-hidden rounded-lg {frame}">
			<img
				src={photos[side].src}
				alt={photos[side].alt}
				loading="lazy"
				class="size-full object-cover {side === 'before' ? 'grayscale' : ''}"
			/>
		</div>
	{:else if media === 'product'}
		<div class="aspect-video">
			<VersusVignette kind={side} {frame} />
		</div>
	{/if}
{/snippet}

{#snippet half(side: Side)}
	<div class="gap-lg flex flex-col">
		{#if media !== 'none'}{@render visual(side)}{/if}
		<div class="gap-xs flex flex-col">
			{@render sideLabel(side)}
			<h3 class="text-xl font-semibold tracking-tight text-balance">{versus[side].title}</h3>
		</div>
		{@render list(side)}
	</div>
{/snippet}

{#snippet orPill()}
	<span
		class="bg-surface ring-neutral-muted text-neutral grid size-11 place-items-center rounded-full font-mono text-xs font-semibold tracking-widest uppercase shadow-md ring-1"
		aria-hidden="true"
	>
		or
	</span>
{/snippet}

{#snippet split()}
	<div class="relative grid @min-[48rem]/section:grid-cols-2">
		<div class="pb-layout-md @min-[48rem]/section:pe-layout-lg @min-[48rem]/section:pb-0">
			{@render half('before')}
		</div>
		<div
			class="pt-layout-md @min-[48rem]/section:ps-layout-lg {tone === 'tint' && cards === 'ghost'
				? ''
				: 'border-neutral-muted border-t @min-[48rem]/section:border-s @min-[48rem]/section:border-t-0'} @min-[48rem]/section:pt-0"
		>
			{@render half('after')}
		</div>
		{#if pill}
			<div
				class="absolute start-1/2 top-1/2 hidden -translate-1/2 @min-[48rem]/section:block rtl:translate-x-1/2"
			>
				{@render orPill()}
			</div>
		{/if}
	</div>
{/snippet}

{#snippet cardPair()}
	<div class="relative grid gap-(--gen-gutter) @min-[48rem]/section:grid-cols-2">
		{#each sides as side (side)}
			<Card
				variant={cards}
				{density}
				elevation={side === 'after' ? 3 : 1}
				class="text-neutral w-full {side === 'after' ? 'ring-primary ring-2' : ''}"
			>
				{@render half(side)}
			</Card>
		{/each}
		{#if pill}
			<div
				class="absolute start-1/2 top-1/2 z-10 -translate-1/2 @max-[48rem]/section:hidden rtl:translate-x-1/2"
			>
				{@render orPill()}
			</div>
		{/if}
	</div>
{/snippet}

{#snippet painRow(index: number)}
	{@const pain = versus.before.items[index]}
	{@const gain = versus.after.items[index]}
	<div
		class="gap-md @min-[48rem]/section:gap-x-layout-md grid items-center @min-[48rem]/section:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
	>
		<div class="gap-md flex items-start">
			{@render marker('before')}
			<div class="gap-xs flex flex-col pt-0.5">
				<span class="text-neutral/70 text-sm font-semibold">{pain.title}</span>
				{#if narrative}<span class="text-neutral/70 text-sm text-pretty">{pain.body}</span>{/if}
			</div>
		</div>
		<!-- Beside the rows the arrow points across; stacked, it points down from the marker above, so it
		     centres in the marker's 24px column. -->
		<span
			class="text-primary-readable @min-[48rem]/section:ps-xs flex text-lg @max-[48rem]/section:w-6 @max-[48rem]/section:justify-center"
			aria-hidden="true"
		>
			<span class="@max-[48rem]/section:hidden rtl:-scale-x-100">{@render arrowRightIcon()}</span>
			<span class="@min-[48rem]/section:hidden">{@render arrowDownIcon()}</span>
		</span>
		<div class="gap-md flex items-start">
			{@render marker('after')}
			<div class="gap-xs flex flex-col pt-0.5">
				<span class="text-sm font-semibold">{gain.title}</span>
				{#if narrative}<span class="text-neutral/70 text-sm text-pretty">{gain.body}</span>{/if}
			</div>
		</div>
	</div>
{/snippet}

{#snippet painGain()}
	<div class="flex flex-col">
		<!-- Carded rows pad their content: the labels above step in by the same padding. -->
		<div
			class="gen-mobile-hidden pb-md gap-x-layout-md grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] {cards ===
			'ghost'
				? ''
				: 'px-lg'}"
			aria-hidden="true"
		>
			{@render sideLabel('before')}
			<span class="ps-xs invisible flex text-lg">{@render arrowRightIcon()}</span>
			{@render sideLabel('after')}
		</div>
		{#if cards === 'ghost'}
			<ul class="flex flex-col">
				{#each versus.before.items as item, index (item.title)}
					<li class="border-neutral-muted border-t {rowPad}">{@render painRow(index)}</li>
				{/each}
			</ul>
		{:else}
			<ul class="gap-md flex flex-col">
				{#each versus.before.items as item, index (item.title)}
					<li>
						<Card variant={cards} density="compact" class="text-neutral w-full">
							{@render painRow(index)}
						</Card>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
{/snippet}

<!-- The after side washes in the primary tint; on a tint band that wash is the band, so it lifts
     to the base surface. -->
{#snippet sliderSide(side: Side)}
	<VersusVignette
		kind={side}
		scale="large"
		class="aspect-[4/3] @min-[36rem]/section:aspect-video"
		frame={side === 'before'
			? 'bg-surface-recessed'
			: tone === 'tint'
				? 'bg-surface'
				: 'bg-primary-muted'}
	/>
{/snippet}
{#snippet sliderBefore()}{@render sliderSide('before')}{/snippet}
{#snippet sliderAfter()}{@render sliderSide('after')}{/snippet}

{#snippet beforeAfter()}
	<!-- The slider and the two lists under it share one measure, centred with the header or flush
	     with its start edge. A phone stage is 4:3, so the corner labels clear the pictures. -->
	<div class="gen-flow w-full max-w-4xl {center ? 'mx-auto' : ''}">
		<BeforeAfter
			before={sliderBefore}
			after={sliderAfter}
			labels={{ before: versus.before.label, after: versus.after.label }}
			label="Drag to compare planning without and with Meridian"
			defaultValue={50}
			class="ring-neutral-muted aspect-[4/3] w-full overflow-hidden rounded-lg ring-1 @min-[36rem]/section:aspect-video"
		/>
		<div class="gen-items" data-cols="2">
			{#each sides as side (side)}
				{#if cards === 'ghost'}
					<div class="gap-md flex flex-col">
						{@render sideLabel(side)}
						{@render list(side)}
					</div>
				{:else}
					<Card variant={cards} {density} class="text-neutral w-full">
						<div class="gap-md flex flex-col">
							{@render sideLabel(side)}
							{@render list(side)}
						</div>
					</Card>
				{/if}
			{/each}
		</div>
	</div>
{/snippet}

<SectionShell {tone} {density} label="Before and after">
	<div class="gen-flow">
		<SectionHeader
			align={center ? 'center' : 'start'}
			headline={params.headline as Headline}
			eyebrow={versus.header.eyebrow}
			title={versus.header.title}
			body={versus.header.body}
		/>
		{#if layout === 'split'}
			{#if cards === 'ghost'}
				{@render split()}
			{:else}
				<Card variant={cards} {density} elevation={2} class="text-neutral">{@render split()}</Card>
			{/if}
		{:else if layout === 'cards'}
			{@render cardPair()}
		{:else if layout === 'pain-gain'}
			{@render painGain()}
		{:else}
			{@render beforeAfter()}
		{/if}
	</div>
</SectionShell>
