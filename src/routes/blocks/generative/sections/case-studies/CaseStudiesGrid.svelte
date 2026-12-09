<script lang="ts">
	import { resolve } from '$app/paths';
	import { Avatar } from 'entasis/avatar';
	import { Card } from 'entasis/card';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { brand, photoOf } from '../content.js';
	import { logoMarks } from '../logos/marks.js';
	import { useSectionKit } from '../sectionKit.js';
	import { cases, casesHeader, portraitOf } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Story = (typeof cases)[number];
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'grid' | 'featured' | 'rows' | 'metrics');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const media = $derived(params.media as 'none' | 'photo' | 'cover');
	const split = $derived(params.align === 'split');
	const center = $derived(params.align === 'center');
	const count = $derived(Number(params.count));
	// A display serif reads a step smaller than the sans at the same size: its titles step up one.
	const serif = $derived(kit.display !== 'sans');
	const items = $derived(cases.slice(0, count));
	// Six stories sit three by two; fewer sit in one row.
	const cols = $derived(count === 6 ? 3 : count);
	const href = resolve('/blocks/generative');
	const markOf = (story: Story) => logoMarks.find((mark) => mark.name === story.company);
	// On a tint band or a soft card the primary ink steps to its readable-on-muted shade.
	const linkInk = $derived(
		tone === 'tint' || cards === 'soft' ? 'text-primary-muted-readable' : 'text-primary-readable'
	);
	// Hairlines step to the primary role on a tint, where the neutral line matches the band.
	const rule = $derived(tone === 'tint' ? 'border-primary/20' : 'border-neutral-muted');
	// A cover bleeds to the card's edges: it pulls out by the padding the card's density sets.
	const coverBleed = $derived(
		density === 'comfortable' ? '-mx-layout-md -mt-layout-md' : '-mx-xl -mt-xl'
	);
	// Metric cards size their number to the column it sits in: three or four across, the longest
	// figure (“5 days → 4 h”) still holds one line, so neighbouring labels share a baseline.
	const metricSize = $derived(
		cols === 4
			? 'text-3xl @min-[56rem]/section:text-2xl'
			: cols === 3
				? 'text-3xl @min-[36rem]/section:text-4xl'
				: 'text-3xl @min-[36rem]/section:text-4xl @min-[72rem]/section:text-5xl'
	);
	const photoUrl = (story: Story) => photoOf(story.photo.subject, story.photo.index);
	// A phone stacks one story per row: six stories keep their first three (metric cards, shorter,
	// their first four) rather than a column as tall as the page.
	const phoneHidden = (index: number) =>
		count === 6 && index >= (layout === 'metrics' ? 4 : 3) ? '@max-[36rem]/section:hidden' : '';
</script>

{#snippet mark(story: Story, size = 'text-lg')}
	{@const company = markOf(story)}
	{#if company}
		<span class="gap-sm inline-flex items-center {size} {company.type}">
			<span class="leading-none" aria-hidden="true">{@render company.icon()}</span>
			{company.name}
		</span>
	{/if}
{/snippet}

{#snippet figure(story: Story, size: 'large' | 'normal')}
	<div class="gap-xs flex flex-col">
		<span
			class="{size === 'large'
				? 'text-5xl @min-[56rem]/section:text-6xl'
				: cols === 4 && layout !== 'rows'
					? 'text-4xl @min-[36rem]/section:text-3xl @min-[56rem]/section:text-2xl'
					: 'text-4xl'} leading-none font-semibold tracking-tighter tabular-nums"
		>
			{story.metric}
		</span>
		<span class="text-neutral/70 text-sm">{story.measure}</span>
	</div>
{/snippet}

{#snippet person(story: Story)}
	<div class="gap-md flex min-w-0 items-center">
		<Avatar name={story.name} src={portraitOf(story.name)} alt="" size={kit.step(-1)} />
		<div class="flex min-w-0 flex-col">
			<span class="truncate text-sm font-semibold">{story.name}</span>
			<span class="text-neutral/70 truncate text-xs">{story.role}, {story.company}</span>
		</div>
	</div>
{/snippet}

{#snippet more(label = 'Read the story')}
	<span class="gap-xs inline-flex items-center text-sm font-medium whitespace-nowrap {linkInk}">
		{label} <span aria-hidden="true">{@render arrowRightIcon()}</span>
	</span>
{/snippet}

{#snippet picture(story: Story, lead: boolean)}
	<!-- A photo inset in the card, or a cover bleeding to its edges with a co-branded badge. A lead
	     story's picture grows into the height its neighbours give the row. -->
	<div
		class="bg-surface-recessed relative overflow-hidden {media === 'cover'
			? coverBleed
			: 'rounded-md'} {lead
			? 'aspect-video @min-[48rem]/section:aspect-auto @min-[48rem]/section:min-h-56 @min-[48rem]/section:flex-1'
			: media === 'cover'
				? 'aspect-[16/9]'
				: 'aspect-[16/8]'}"
	>
		<img
			src={photoUrl(story)}
			alt={story.photo.alt}
			loading="lazy"
			class="absolute inset-0 size-full object-cover"
		/>
		{#if media === 'cover'}
			<span
				class="bg-surface text-neutral bottom-md px-md py-xs gap-sm lift-1 absolute start-[var(--space-md)] flex items-center rounded-md text-sm"
			>
				<span class="font-semibold">{brand.name}</span>
				<span class="text-neutral/70" aria-hidden="true">×</span>
				{@render mark(story, 'text-sm')}
			</span>
		{/if}
	</div>
{/snippet}

{#snippet story(item: Story, lead: boolean)}
	<Card
		{href}
		variant={cards}
		{density}
		class="h-full overflow-hidden"
		theme={{ content: { base: 'flex flex-1 flex-col' } }}
	>
		<article class="gap-xl flex flex-1 flex-col">
			{#if media !== 'none'}{@render picture(item, lead)}{/if}
			{#if media !== 'cover'}
				<!-- One line each: a narrow card cuts the industry short rather than wrapping it beside
				     the mark, which would push its card's number below its neighbours'. -->
				<div class="gap-lg flex items-center justify-between">
					<span class="shrink-0">{@render mark(item)}</span>
					<span class="text-neutral/70 min-w-0 truncate text-xs">{item.industry}</span>
				</div>
			{/if}
			{#if lead && media === 'none'}
				<!-- Without a picture the lead story names itself, then sets its number low, over a
				     larger quote. -->
				<h3
					class="gen-display {serif
						? 'text-3xl'
						: 'text-2xl'} font-semibold tracking-tight text-balance"
				>
					{item.title}
				</h3>
				<div class="hidden flex-1 @min-[48rem]/section:block"></div>
			{/if}
			{#if media === 'cover'}
				<!-- Two lines held once cards sit side by side (a featured layout stacks the others, so it
				     holds none), so a one-line title never lifts its
				     number above its neighbours'. Three across, the title steps down to the grid's item
				     scale; a lead keeps the larger step. Under an h3 section heading (text-2xl) a serif's step
				     up would match the heading, so only a lead or an h2 heading leaves room for it. -->
				<h3
					class="gen-display font-semibold tracking-tight text-balance {layout === 'featured'
						? ''
						: '@min-[36rem]/section:min-h-[2lh]'} {cols >= 3 && !lead
						? serif
							? 'text-xl'
							: 'text-lg'
						: serif && (lead || params.headline === 'h2')
							? 'text-2xl'
							: 'text-xl'}"
				>
					{item.title}
				</h3>
			{/if}
			{@render figure(item, lead ? 'large' : 'normal')}
			<!-- The lead's quote sits one step under its title, so the story still reads title first. -->
			<blockquote
				class="{lead
					? media !== 'none'
						? 'text-lg'
						: `gen-display ${serif ? 'text-2xl' : 'text-xl'} font-medium tracking-tight`
					: 'text-base'} text-pretty"
			>
				<p>“{item.quote}”</p>
			</blockquote>
			<div class="pt-lg gap-md mt-auto flex flex-wrap items-center justify-between border-t {rule}">
				{@render person(item)}
				{@render more()}
			</div>
		</article>
	</Card>
{/snippet}

{#snippet metricTile(item: Story)}
	<!-- A metric card: the number leads, the company and the second number follow. -->
	<article class="gap-lg flex h-full flex-col">
		{#if media === 'cover'}{@render picture(item, false)}{/if}
		{@render mark(item)}
		<div class="gap-xs flex flex-col">
			<span
				class="{metricSize} leading-none font-semibold tracking-tighter text-balance tabular-nums {tone ===
				'tint'
					? 'text-primary-muted-readable'
					: 'text-primary-readable'}"
			>
				{item.metric}
			</span>
			<span class="text-base font-medium">{item.measure}</span>
		</div>
		<p class="text-neutral/70 text-sm text-pretty">{item.title}.</p>
		<div class="pt-md gap-md mt-auto flex items-center justify-between border-t {rule}">
			<span class="text-sm">
				<span class="font-semibold tabular-nums">{item.metric2}</span>
				<span class="text-neutral/70">{item.measure2}</span>
			</span>
			<span class={linkInk} aria-hidden="true">{@render arrowRightIcon()}</span>
		</div>
	</article>
{/snippet}

{#snippet row(item: Story)}
	<!-- One story per row: the company and its number, the quote, and the way in. -->
	<article
		class="gap-lg grid grid-cols-1 items-center @min-[48rem]/section:grid-cols-[minmax(0,4fr)_minmax(0,6fr)_auto] @min-[48rem]/section:gap-(--gen-gutter)"
	>
		<div class="gap-lg flex flex-col">
			{@render mark(item)}
			{@render figure(item, 'normal')}
		</div>
		<div class="gap-md flex flex-col">
			<blockquote class="text-lg text-pretty"><p>“{item.quote}”</p></blockquote>
			{@render person(item)}
		</div>
		{@render more()}
	</article>
{/snippet}

{#snippet header()}
	{#if split}
		<!-- Side by side the two halves share one row; stacked on a phone, the body sits as close
		     under the heading as a plain section header keeps it, not a whole section gap away. -->
		<div class="gen-grid items-end" style:row-gap="var(--space-lg)">
			<div class="gen-col" style:--gen-span={7}>
				<SectionHeader
					headline={params.headline as Headline}
					eyebrow={casesHeader.eyebrow}
					title={casesHeader.title}
				/>
			</div>
			<div
				class="gen-col gap-lg flex flex-col items-start"
				style:--gen-span={4}
				style:--gen-start={9}
			>
				<p class="text-neutral/70 text-base text-pretty">{casesHeader.body}</p>
				<a {href} class="rounded-sm">{@render more(casesHeader.more)}</a>
			</div>
		</div>
	{:else}
		<SectionHeader
			align={center ? 'center' : 'start'}
			headline={params.headline as Headline}
			eyebrow={casesHeader.eyebrow}
			title={casesHeader.title}
			body={casesHeader.body}
		/>
	{/if}
{/snippet}

<SectionShell {tone} {density} label="Customer stories">
	<div class="gen-flow">
		{@render header()}
		{#if layout === 'featured'}
			<div class="gen-grid">
				<div class="gen-col" style:--gen-span={7} style:--gen-row="1 / span {count - 1}">
					{@render story(items[0], true)}
				</div>
				{#each items.slice(1) as item (item.company)}
					<div class="gen-col" style:--gen-span={5} style:--gen-start={8}>
						{@render story(item, false)}
					</div>
				{/each}
			</div>
		{:else if layout === 'rows'}
			{#if cards === 'ghost'}
				<div class="flex flex-col border-b {rule}">
					{#each items as item (item.company)}
						<a {href} class="py-layout-md group block border-t {rule}">
							{@render row(item)}
						</a>
					{/each}
				</div>
			{:else}
				<div class="gen-items" data-cols="1">
					{#each items as item (item.company)}
						<Card {href} variant={cards} {density}>{@render row(item)}</Card>
					{/each}
				</div>
			{/if}
		{:else if layout === 'metrics'}
			<ul class="gen-items" data-cols={cols}>
				{#each items as item, index (item.company)}
					<li class="min-w-0 {phoneHidden(index)}">
						{#if cards === 'ghost'}
							<a {href} class="pt-lg border-primary/60 block h-full border-t-2">
								{@render metricTile(item)}
							</a>
						{:else}
							<Card
								{href}
								variant={cards}
								{density}
								class="h-full overflow-hidden"
								theme={{ content: { base: 'flex flex-1 flex-col' } }}
							>
								{@render metricTile(item)}
							</Card>
						{/if}
					</li>
				{/each}
			</ul>
		{:else}
			<ul class="gen-items" data-cols={cols}>
				{#each items as item, index (item.company)}
					<li class="min-w-0 {phoneHidden(index)}">{@render story(item, false)}</li>
				{/each}
			</ul>
		{/if}
	</div>
</SectionShell>
