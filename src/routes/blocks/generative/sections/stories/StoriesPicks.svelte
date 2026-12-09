<script lang="ts">
	import { resolve } from '$app/paths';
	import { Avatar } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { Heading } from 'entasis/heading';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf, team } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { leadStory, picksCopy, stories, type Story } from './copy.js';

	type Layout = 'lead-list' | 'lead-grid' | 'row' | 'columns';
	type Marker = 'thumb' | 'number' | 'none';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const headline = $derived(params.headline as Headline);
	const layout = $derived(params.layout as Layout);
	const count = $derived(Number(params.count));
	const marker = $derived(params.marker as Marker);
	const byline = $derived(params.byline === true);
	const ruled = $derived(params.rules === true);
	const header = $derived(params.header as 'ruled' | 'stacked');
	const center = $derived(params.align === 'center');
	const serif = $derived(kit.display !== 'sans');

	// Item titles in a tile or a narrow column take the grid size. A display serif sets them at a
	// regular weight, where the grid size reads no larger than the standfirst: it takes a step up.
	const itemTitle = $derived(
		serif ? 'text-lg leading-snug' : 'text-base font-semibold leading-snug'
	);
	const quiet = 'text-neutral/70';
	const micro = 'font-mono text-xs tracking-wider uppercase text-neutral/70';
	const rule = 'border-neutral-muted';
	// Rows breathe with the density lever, on the spacing scale.
	const rowPad = $derived(
		{ compact: 'py-md', normal: 'py-lg', comfortable: 'py-xl' }[density] ?? 'py-lg'
	);
	// A list's first row pads like the others; pulling it up by the same step tops it with the lead.
	const listPull = $derived(
		{ compact: '-mt-md', normal: '-mt-lg', comfortable: '-mt-xl' }[density] ?? '-mt-lg'
	);
	const stackGap = $derived(
		{ compact: 'gap-sm', normal: 'gap-md', comfortable: 'gap-lg' }[density] ?? 'gap-md'
	);

	// A row has no lead: the first pick joins the others, so the row holds `count` stories.
	const picks = $derived(
		layout === 'row' ? [leadStory, ...stories].slice(0, count) : stories.slice(0, count)
	);
	// Columns split the picks evenly round the lead (the extra one goes right), so neither newspaper
	// column runs long beside an empty one.
	const half = $derived(Math.floor(picks.length / 2));
	const leftPicks = $derived(picks.slice(0, half));
	const rightPicks = $derived(picks.slice(half));

	const authorPhoto = (name: string) => {
		const index = team.findIndex((member) => member.name === name);
		return photoOf('portrait', index < 0 ? 0 : index);
	};
	const pad = (n: number) => String(n).padStart(2, '0');
	const href = resolve('/blocks/generative');
</script>

{#snippet meta(story: Story, large: boolean)}
	{#if byline}
		<div class="gap-sm flex items-center">
			<span aria-hidden="true" class="shrink-0">
				<Avatar
					name={story.author}
					src={authorPhoto(story.author)}
					alt=""
					size={large ? kit.step(0) : kit.step(-1)}
				/>
			</span>
			<span class="text-sm">
				<span class="font-medium">{story.author}</span>
				<span class={quiet}>· {story.minutes} min read</span>
			</span>
		</div>
	{:else}
		<span class={micro}>{story.minutes} min · {story.date}</span>
	{/if}
{/snippet}

{#snippet storyTitle(story: Story, size: string)}
	<h3 class="gen-display text-balance {size}">
		<a
			{href}
			class="decoration-1 underline-offset-4 outline-none group-hover:underline focus-visible:underline"
		>
			{story.title}
		</a>
	</h3>
{/snippet}

{#snippet photo(story: Story, ratio: string, alt: boolean)}
	<div class="bg-surface-recessed overflow-hidden rounded-sm {ratio}">
		<img
			src={photoOf(story.photo[0], story.photo[1])}
			alt={alt ? `Photograph for “${story.title}”` : ''}
			aria-hidden={alt ? undefined : 'true'}
			loading="lazy"
			class="picks-photo size-full object-cover"
		/>
	</div>
{/snippet}

{#snippet lead(beside: boolean)}
	<article class="group gap-lg flex flex-col">
		{#if beside}
			<div class="gen-grid items-end">
				<figure class="gen-col gap-sm flex flex-col" style:--gen-span={7}>
					{@render photo(leadStory, 'aspect-3/2', true)}
					<figcaption class={micro}>Photograph · Field Notes</figcaption>
				</figure>
				<div class="gen-col gap-lg flex flex-col" style:--gen-span={5} style:--gen-start={8}>
					{@render leadText()}
				</div>
			</div>
		{:else}
			<figure class="gap-sm flex flex-col">
				{@render photo(leadStory, layout === 'columns' ? 'aspect-4/3' : 'aspect-5/4', true)}
				<figcaption class={micro}>Photograph · Field Notes</figcaption>
			</figure>
			{@render leadText()}
		{/if}
	</article>
{/snippet}

{#snippet leadText()}
	<div class="{stackGap} flex flex-col">
		<span class="text-primary-readable font-mono text-xs tracking-wider uppercase">
			{leadStory.kicker}
		</span>
		<!-- The lead is the page's display line: a step under the section heading beside the
		     photograph, and the heading's own step over a column of seven or six. A display serif
		     sets wider, so beside the photograph it keeps the smaller step; the lead stays at three
		     or four lines. -->
		{@render storyTitle(
			leadStory,
			`gen-display font-medium leading-[1.08] tracking-tight ${
				layout === 'lead-grid'
					? serif
						? 'text-2xl'
						: 'text-2xl @min-[48rem]/section:text-3xl'
					: 'text-3xl'
			}`
		)}
		<!-- Beside the photograph the lead keeps five columns: its standfirst reads at the body size so
		     the display line above it stays the dominant one. -->
		<p class="text-pretty {layout === 'lead-grid' ? 'text-base' : 'text-lg'} {quiet}">
			{leadStory.standfirst}
		</p>
	</div>
	{@render meta(leadStory, true)}
{/snippet}

{#snippet markerFor(story: Story, index: number, tile: boolean)}
	{#if marker === 'thumb'}
		{#if tile}
			{@render photo(story, 'aspect-4/3', false)}
		{:else}
			<div class="w-20 shrink-0 @min-[48rem]/section:w-24">
				{@render photo(story, 'aspect-square', false)}
			</div>
		{/if}
	{:else if marker === 'number'}
		<span
			aria-hidden="true"
			class="gen-display text-primary-readable shrink-0 leading-none tabular-nums {tile
				? 'text-5xl'
				: 'min-w-12 text-4xl'}"
		>
			{pad(index + 1)}
		</span>
	{/if}
{/snippet}

<!-- A list row. Beside the lead the list has five columns: the marker on the start side, the story
     beside it with a larger title. A newspaper column of three is too narrow to share: the marker
     stands on top at the tile size, as in a row of tiles. -->
{#snippet listItem(story: Story, index: number, beside: boolean)}
	<li
		class="group flex {beside ? 'gap-lg items-start' : `${stackGap} flex-col`} {rowPad} {ruled
			? `border-t ${rule} first:border-t-0`
			: ''}"
	>
		{@render markerFor(story, index, !beside)}
		<article class="gap-sm flex min-w-0 flex-1 flex-col">
			<span class={micro}>{story.kicker}</span>
			{@render storyTitle(story, beside ? 'text-lg font-semibold leading-snug' : itemTitle)}
			<p class="text-sm text-pretty {quiet}">{story.standfirst}</p>
			{@render meta(story, false)}
		</article>
	</li>
{/snippet}

<!-- A vertical tile: the marker on top, a standfirst under the title. Tiles stand three or four to a
     row, so the title keeps the grid size. -->
{#snippet tile(story: Story, index: number)}
	<li class="group {stackGap} flex min-w-0 flex-col {ruled ? `border-t ${rule} pt-lg` : ''}">
		{@render markerFor(story, index, true)}
		<!-- The story grows to the row's tallest, so every byline in a row sits on one line. -->
		<article class="gap-sm flex flex-1 flex-col">
			<span class={micro}>{story.kicker}</span>
			{@render storyTitle(story, itemTitle)}
			<p class="text-sm text-pretty {quiet}">{story.standfirst}</p>
		</article>
		{@render meta(story, false)}
	</li>
{/snippet}

{#snippet link()}
	<Button {href} size={kit.step(-1)} {...kit.quiet()} suffix={arrowRightIcon}>
		{picksCopy.link}
	</Button>
{/snippet}

{#snippet heading()}
	{#if header === 'ruled'}
		<header
			class="gap-lg pb-lg flex flex-col border-b {rule} {center
				? 'pt-lg items-center border-t text-center'
				: 'items-start @min-[48rem]/section:flex-row @min-[48rem]/section:items-end @min-[48rem]/section:justify-between'}"
		>
			<div class="gap-sm flex flex-col {center ? 'items-center' : ''}">
				<span class={micro}>{picksCopy.issue}</span>
				<Heading
					as="h2"
					class="gen-heading"
					size={headline}
					weight="bold"
					balanced
					align={center ? 'center' : 'left'}
				>
					{picksCopy.title}
				</Heading>
			</div>
			{@render link()}
		</header>
	{:else}
		<header class="gap-lg flex flex-col {center ? 'items-center text-center' : 'items-start'}">
			<span class={micro}>{picksCopy.issue}</span>
			<Heading
				as="h2"
				class="gen-heading"
				size={headline}
				weight="bold"
				balanced
				align={center ? 'center' : 'left'}
			>
				{picksCopy.title}
			</Heading>
			<p class="max-w-2xl text-base text-pretty {quiet}">{picksCopy.standfirst}</p>
			{@render link()}
		</header>
	{/if}
{/snippet}

<!-- A ruled column stretches to the row's tallest, so its hairline runs the lead's full height like
     a newspaper's column rule. -->
<SectionShell {tone} {density} label="Editor’s picks">
	<div class="gen-flow">
		{@render heading()}

		{#if layout === 'lead-list'}
			<div class="gen-grid items-start">
				<div class="gen-col" style:--gen-span={7}>{@render lead(false)}</div>
				<div
					class="gen-col {ruled
						? `@min-[48rem]/section:border-s ${rule} self-stretch @min-[48rem]/section:ps-[var(--gen-gutter)]`
						: ''}"
					style:--gen-span={5}
					style:--gen-start={8}
				>
					<ol class="flex flex-col {listPull}">
						{#each picks as story, index (story.id)}
							{@render listItem(story, index + 1, true)}
						{/each}
					</ol>
				</div>
			</div>
		{:else if layout === 'lead-grid'}
			{@render lead(true)}
			<ol class="gen-items" data-cols={count}>
				{#each picks as story, index (story.id)}
					{@render tile(story, index + 1)}
				{/each}
			</ol>
		{:else if layout === 'row'}
			<ol class="gen-items" data-cols={count}>
				{#each picks as story, index (story.id)}
					{@render tile(story, index)}
				{/each}
			</ol>
		{:else}
			<div class="gen-grid items-start">
				<div
					class="gen-col {ruled
						? `@min-[48rem]/section:border-s ${rule} self-stretch @min-[48rem]/section:ps-[var(--gen-gutter)]`
						: ''}"
					style:--gen-span={6}
					style:--gen-start={4}
					style:--gen-row={1}
				>
					{@render lead(false)}
				</div>
				<div class="gen-col" style:--gen-span={3} style:--gen-start={1} style:--gen-row={1}>
					<ol class="flex flex-col {listPull}">
						{#each leftPicks as story, index (story.id)}
							{@render listItem(story, index + 1, false)}
						{/each}
					</ol>
				</div>
				<div
					class="gen-col {ruled
						? `@min-[48rem]/section:border-s ${rule} self-stretch @min-[48rem]/section:ps-[var(--gen-gutter)]`
						: ''}"
					style:--gen-span={3}
					style:--gen-start={10}
					style:--gen-row={1}
				>
					<ol class="flex flex-col {listPull}">
						{#each rightPicks as story, index (story.id)}
							{@render listItem(story, index + half + 1, false)}
						{/each}
					</ol>
				</div>
			</div>
		{/if}
	</div>
</SectionShell>

<style>
	.picks-photo {
		transition: transform 400ms ease;
	}
	:global(.group:hover) .picks-photo {
		transform: scale(1.03);
	}
	@media (prefers-reduced-motion: reduce) {
		.picks-photo {
			transition: none;
		}
		:global(.group:hover) .picks-photo {
			transform: none;
		}
	}
</style>
