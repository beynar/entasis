<script lang="ts">
	import { resolve } from '$app/paths';
	import { Avatar } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Marquee } from 'entasis/marquee';
	import { Rating } from 'entasis/rating';
	import { linkedinLogoIconFill } from 'entasis/icons/linkedinLogo';
	import { quotesIconFill } from 'entasis/icons/quotes';
	import { xLogoIcon } from 'entasis/icons/xLogo';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { markForRole } from '../logos/marks.js';
	import { useSectionKit } from '../sectionKit.js';
	import { voices, wallHeader, type Voice } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'grid' | 'masonry' | 'bento' | 'marquee' | 'columns');
	const side = $derived(params.align === 'side');
	const center = $derived(params.align === 'center');
	const columns = $derived(Number(params.columns));
	const depth = $derived(params.depth as 'short' | 'tall' | 'fade');
	const faded = $derived(depth === 'fade');
	const rows = $derived(depth === 'short' ? 1 : depth === 'tall' ? 2 : 3);
	const source = $derived(params.source as 'none' | 'rating' | 'icons' | 'logos');
	const cards = $derived(params.cards as 'outline' | 'soft' | 'solid');
	// How many quotes each layout shows: a grid fills whole rows; masonry runs two or three deep;
	// a bento's featured voice takes four cells (two on a two-column wall) and the rest fill rows.
	const count = $derived.by(() => {
		if (layout === 'grid') return columns * rows;
		if (layout === 'masonry') return columns * (rows === 2 ? 2 : 3);
		if (layout === 'bento') return 1 + (columns === 3 ? 2 + 3 * (rows - 1) : 2 * rows);
		return voices.length;
	});
	const items = $derived(voices.slice(0, count));
	// A long wall that collapses to one column keeps four quotes, the last two under the fade,
	// instead of a phone-length column of nine.
	const phoneHidden = (index: number) =>
		!faded || index < 4
			? ''
			: columns === 3
				? '@max-[36rem]/wall:hidden'
				: '@max-[32rem]/wall:hidden';
	// The featured voice is display type, but it stays a step under the section heading (Heading
	// h2 is text-3xl, h3 text-2xl): a wide bento lets it grow to that step and no further.
	const featureStep = $derived(params.headline === 'h2' ? '@min-[56rem]/wall:text-2xl' : '');
	const portraitOf = (voice: Voice) =>
		voice.portrait === undefined ? undefined : photoOf('portrait', voice.portrait);
	const columnClasses: Record<number, string> = {
		2: '@min-[32rem]/wall:grid-cols-2',
		3: '@min-[36rem]/wall:grid-cols-2 @min-[56rem]/wall:grid-cols-3'
	};
	const masonryClasses: Record<number, string> = {
		2: '@min-[32rem]/wall:columns-2',
		3: '@min-[36rem]/wall:columns-2 @min-[56rem]/wall:columns-3'
	};
	// A marquee card is as wide as a grid column would be, so `columns` still sets how many quotes
	// are in view; a phone shows one and the edge of the next.
	const marqueeWidths: Record<number, string> = {
		2: 'w-[85cqw] @min-[32rem]/wall:w-[calc((100cqw-var(--gen-gutter))/2)]',
		3: 'w-[85cqw] @min-[36rem]/wall:w-[calc((100cqw-var(--gen-gutter))/2)] @min-[56rem]/wall:w-[calc((100cqw-var(--gen-gutter)*2)/3)]'
	};
	// Scrolling columns: each takes every n-th quote, and alternate columns drift the other way.
	const streams = $derived(
		Array.from({ length: columns }, (_, column) =>
			voices.filter((_, index) => index % columns === column)
		)
	);
	const streamVisibility = (column: number) =>
		column === 0
			? ''
			: column === 1
				? 'hidden @min-[32rem]/wall:block'
				: 'hidden @min-[56rem]/wall:block';
</script>

{#snippet header()}
	<SectionHeader
		align={center ? 'center' : 'start'}
		headline={params.headline as Headline}
		eyebrow={wallHeader.eyebrow}
		title={wallHeader.title}
		body={wallHeader.body}
	/>
{/snippet}

{#snippet who(voice: Voice, size: 'large' | 'normal')}
	<div class="gap-md flex min-w-0 items-center">
		<Avatar
			name={voice.name}
			src={portraitOf(voice)}
			alt=""
			size={size === 'large' ? kit.step(1) : kit.size}
		/>
		<div class="flex min-w-0 flex-col">
			<span class="truncate text-sm font-semibold">{voice.name}</span>
			<span class="text-neutral/70 truncate text-sm">
				{source === 'icons'
					? `@${voice.handle}`
					: source === 'logos'
						? voice.role.split(', ')[0]
						: voice.role}
			</span>
		</div>
	</div>
{/snippet}

{#snippet quoteCard(voice: Voice, feature: boolean)}
	{@const company = markForRole(voice.role)}
	<Card
		variant={cards}
		{density}
		class="h-full"
		theme={{ content: { base: 'flex flex-1 flex-col' } }}
	>
		<figure class="gap-lg flex flex-1 flex-col {feature ? 'justify-between' : ''}">
			{#if feature && source === 'none'}
				<span class="text-primary-readable text-5xl leading-none" aria-hidden="true">
					{@render quotesIconFill()}
				</span>
			{:else if source === 'icons'}
				<!-- A post-style card: who posted it and where, then the post. -->
				<div class="gap-md flex items-start justify-between">
					{@render who(voice, feature ? 'large' : 'normal')}
					<span class="text-neutral/70 text-lg leading-none" aria-hidden="true">
						{@render (voice.network === 'x' ? xLogoIcon : linkedinLogoIconFill)()}
					</span>
					<span class="sr-only">Posted on {voice.network === 'x' ? 'X' : 'LinkedIn'}</span>
				</div>
			{:else if source === 'rating'}
				<Rating value={5} size={kit.step(-1)} color="warning" />
			{:else if source === 'logos' && company}
				<span class="gap-sm text-neutral/80 inline-flex items-center text-lg {company.type}">
					<span class="leading-none" aria-hidden="true">{@render company.icon()}</span>
					{company.name}
				</span>
			{/if}
			<blockquote
				class="text-pretty {feature
					? `gen-display text-xl font-medium tracking-tight ${featureStep}`
					: columns === 2
						? 'text-base @min-[52rem]/wall:text-lg'
						: 'text-base'}"
			>
				<p>“{voice.quote}”</p>
			</blockquote>
			{#if source !== 'icons'}
				<figcaption class="mt-auto">{@render who(voice, feature ? 'large' : 'normal')}</figcaption>
			{/if}
		</figure>
	</Card>
{/snippet}

{#snippet stillWall()}
	{#if layout === 'masonry'}
		<ul class="-mb-(--gen-gutter) gap-(--gen-gutter) {masonryClasses[columns]}">
			{#each items as voice, index (voice.name)}
				<li class="break-inside-avoid pb-(--gen-gutter) {phoneHidden(index)}">
					{@render quoteCard(voice, false)}
				</li>
			{/each}
		</ul>
	{:else if layout === 'bento'}
		<!-- The featured voice takes two columns and, on a three-column wall, two rows. -->
		<ul
			class="grid grid-flow-row-dense grid-cols-1 gap-(--gen-gutter) {columns === 3
				? '@min-[36rem]/wall:grid-cols-2 @min-[56rem]/wall:grid-cols-3'
				: '@min-[32rem]/wall:grid-cols-2'}"
		>
			{#each items as voice, index (voice.name)}
				<li
					class="min-w-0 {phoneHidden(index)} {index === 0
						? columns === 3
							? '@min-[36rem]/wall:col-span-2 @min-[56rem]/wall:row-span-2'
							: '@min-[32rem]/wall:col-span-2'
						: ''}"
				>
					{@render quoteCard(voice, index === 0)}
				</li>
			{/each}
		</ul>
	{:else}
		<ul class="grid grid-cols-1 gap-(--gen-gutter) {columnClasses[columns]}">
			{#each items as voice, index (voice.name)}
				<li class="min-w-0 {phoneHidden(index)}">{@render quoteCard(voice, false)}</li>
			{/each}
		</ul>
	{/if}
{/snippet}

{#snippet wall()}
	<div class="@container/wall">
		{#if layout === 'marquee'}
			<!-- One or two rows; the second runs the other way with the other six voices. -->
			<div class="flex flex-col gap-(--gen-gutter)">
				{#each rows === 2 ? [0, 1] : [0] as row (row)}
					<Marquee speed={90} reverse={row === 1} class="[--gap:var(--gen-gutter)]">
						<ul class="py-sm flex gap-(--gen-gutter)">
							{#each voices.slice(row * 6, row * 6 + 6) as voice (voice.name)}
								<li class="shrink-0 whitespace-normal {marqueeWidths[columns]}">
									{@render quoteCard(voice, false)}
								</li>
							{/each}
						</ul>
					</Marquee>
				{/each}
			</div>
		{:else if layout === 'columns'}
			<!-- Columns of quotes drifting up past a fade, alternate columns the other way; a phone keeps
			     one column. Each column pads its cards for their outline and shadow room; the grid
			     pulls that padding back out of the edges and the gutter, so the cards sit on the
			     content edges and one gutter apart, as the still walls do. -->
			<div
				class="-mx-xs grid grid-cols-1 gap-x-[calc(var(--gen-gutter)-var(--space-xs)*2)] gap-y-(--gen-gutter) {columnClasses[
					columns
				]} {rows === 2 ? 'h-[44rem]' : 'h-[32rem]'}"
			>
				{#each streams as stream, column (column)}
					<Marquee
						direction="up"
						speed={70 + column * 12}
						reverse={column % 2 === 1}
						class="h-full [--gap:var(--gen-gutter)] {streamVisibility(column)}"
					>
						<ul class="px-xs flex flex-col gap-(--gen-gutter) whitespace-normal">
							{#each stream as voice (voice.name)}
								<li>{@render quoteCard(voice, false)}</li>
							{/each}
						</ul>
					</Marquee>
				{/each}
			</div>
		{:else if faded}
			<!-- The long wall: a third row fades out into the band, under a link to every story. -->
			<div class="relative">
				<div class="[mask-image:linear-gradient(to_bottom,black_50%,transparent_92%)]">
					{@render stillWall()}
				</div>
				<div class="bottom-layout-md absolute inset-x-0 flex justify-center">
					<Button href={resolve('/blocks/generative')} size={kit.size} {...kit.action()}>
						{wallHeader.more}
					</Button>
				</div>
			</div>
		{:else}
			{@render stillWall()}
		{/if}
	</div>
{/snippet}

<SectionShell {tone} {density} label="Customer quotes">
	{#if side}
		<div class="gen-grid items-start">
			<div
				class="gen-col @min-[48rem]/section:top-layout-lg self-start @min-[48rem]/section:sticky"
				style:--gen-span={4}
			>
				{@render header()}
			</div>
			<div class="gen-col" style:--gen-span={8} style:--gen-start={5}>{@render wall()}</div>
		</div>
	{:else}
		<div class="gen-flow">
			{@render header()}
			{@render wall()}
		</div>
	{/if}
</SectionShell>
