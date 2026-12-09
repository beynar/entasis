<script lang="ts">
	import { resolve } from '$app/paths';
	import { Avatar } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Carousel } from 'entasis/carousel';
	import { Chip } from 'entasis/chip';
	import { Select } from 'entasis/select';
	import { Tabbar } from 'entasis/tabbar';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import {
		blogCategories,
		blogHeader,
		categoryLabel,
		postsIn,
		type BlogCategory,
		type Post
	} from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	const uid = $props.id();

	type Layout = 'grid-2' | 'grid-3' | 'grid-4' | 'featured' | 'bento' | 'carousel';
	type Size = 'lead' | 'normal' | 'small' | 'wide';
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const cover = $derived(params.cover as 'photo' | 'overlay' | 'none');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const header = $derived(params.header as 'link' | 'tabs' | 'select');
	const center = $derived(params.align === 'center');
	const href = resolve('/blocks/generative');
	// A lead post reads two steps under the section heading (the house lead-story step), so the
	// heading still leads on a phone, where the lead runs the full column.
	const leadTitle = $derived(params.headline === 'h3' ? 'text-lg' : 'text-xl');
	// Three or more posts across share the grid title step; two across read a step larger.
	const columns = $derived(
		layout === 'carousel' ? 3 : layout.startsWith('grid-') ? Number(layout.slice(5)) : 1
	);
	// The carousel gap follows the section gutter, measured, so its slides line up with any grid.
	let gutter = $state(24);
	const perView = { xs: 1, sm: 2, lg: 3 };
	// The library leaves one gap after the last visible slide: a negative peek of gap / slides
	// gives it back, so the visible slides span the content column edge to edge.
	const fit = $derived({ xs: -gutter, sm: -gutter / 2, lg: -gutter / 3 });
	// Centred, the controls gather under the middle of the track: a short progress line, then the
	// arrows, on the axis of the centred heading and the link under them.
	const carouselTheme = $derived(
		center
			? {
					footer: { base: 'justify-center gap-xl' },
					progress: { base: 'w-40 flex-none' },
					navigation: { base: 'ms-0' }
				}
			: {}
	);

	// Every layout shows a whole number of rows; a desk has four posts, so a filter never leaves a hole.
	const counts: Record<Layout, number> = {
		'grid-2': 2,
		'grid-3': 3,
		'grid-4': 4,
		featured: 4,
		bento: 4,
		carousel: 6
	};
	// Four desk pills overrun a phone column and clip the last one: under 30rem the centred
	// tabs take the slimmer underline, as start-aligned tabs always do, and a large kit steps
	// its tabs down to normal there, so all four desks hold one line.
	let filterWidth = $state(0);
	const narrow = $derived(filterWidth > 0 && filterWidth < 480);
	const pills = $derived(center && !narrow);
	const tabSize = $derived(narrow && kit.size === 'large' ? 'normal' : kit.size);
	let chosen = $state<BlogCategory | 'all'>('all');
	const tabs = [
		{ value: 'all', label: 'All posts' },
		...blogCategories.map((category) => ({ value: category.id, label: category.label }))
	];
	const tabIndex = $derived(
		Math.max(
			0,
			tabs.findIndex((tab) => tab.value === chosen)
		)
	);
	const items = $derived(postsIn(header === 'link' ? 'all' : chosen, counts[layout]));

	// A veil of the section's own surface carries text laid over a photo. It is solid behind the
	// text and fades only across the padding above it, so a kicker never sits on bare photo.
	const veils: Record<Tone, string> = {
		plain: 'var(--color-surface)',
		muted: 'var(--color-surface-recessed)',
		tint: 'var(--color-primary-muted)',
		inverse: 'var(--color-surface)',
		brand: 'var(--color-primary)'
	};
	// Soft chips match a tint band; there they take a neutral outline, as the section header does.
	const bare = $derived(cards === 'ghost');
	const chipVariant = $derived(
		tone === 'tint' && bare && kit.chip === 'soft' ? 'outline' : kit.chip
	);
	const chipColor = $derived(
		tone === 'tint' && bare && chipVariant === 'outline' ? 'neutral' : kit.accent
	);
	const rules = $derived(tone !== 'tint');
	// A flush picture leaves the text its own padding, on the card's density step.
	const panePad: Record<SectionDensity, string> = {
		compact: 'p-lg',
		normal: 'p-xl',
		comfortable: 'p-layout-md'
	};
	const ratios: Record<Layout, string> = {
		'grid-2': 'aspect-video',
		'grid-3': 'aspect-3/2',
		'grid-4': 'aspect-4/3',
		featured: 'aspect-video',
		bento: 'aspect-video',
		carousel: 'aspect-3/2'
	};
	const zoom =
		'transition-transform duration-500 ease-out group-hover:scale-[1.03] group-hover/card:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100 motion-reduce:group-hover/card:scale-100';
	// Initials sit on a tinted disc so a byline reads as a person, not two loose letters. A soft card
	// is as light as primary-muted, so there the disc takes the base surface to stay visible.
	const fill = $derived({
		avatarInitials: {
			base:
				tone === 'tint' && bare
					? 'bg-surface text-neutral'
					: cards === 'soft' && cover !== 'overlay'
						? 'bg-surface text-primary-readable'
						: 'bg-primary-muted text-primary-muted-readable'
		}
	});
</script>

{#snippet image(post: Post, ratio: string, fill = false)}
	<div
		class="bg-surface-recessed relative overflow-hidden {bare ? 'rounded-lg' : ''} {fill
			? 'min-h-48 w-full flex-1'
			: ratio}"
	>
		<img
			src={photoOf(post.cover.subject, post.cover.index)}
			alt=""
			aria-hidden="true"
			loading="lazy"
			class="absolute inset-0 size-full object-cover {zoom}"
		/>
	</div>
{/snippet}

{#snippet kicker(post: Post)}
	<div class="gap-sm flex flex-wrap items-center">
		<Chip size={kit.step(-1)} variant={chipVariant} color={chipColor}>
			{categoryLabel(post.category)}
		</Chip>
		<span class="text-neutral/70 text-xs">{post.minutes} min read</span>
	</div>
{/snippet}

{#snippet byline(post: Post, compact: boolean)}
	{#if compact}
		<p class="text-neutral/70 text-xs">
			<time datetime={post.date}>{post.dateLabel}</time> · {post.author}
		</p>
	{:else}
		<div class="gap-sm flex min-w-0 items-center">
			<Avatar name={post.author} size={kit.step(-1)} theme={fill} />
			<div class="flex min-w-0 flex-col leading-tight">
				<span class="truncate text-sm font-medium">{post.author}</span>
				<time datetime={post.date} class="text-neutral/70 text-xs">{post.dateLabel}</time>
			</div>
		</div>
	{/if}
{/snippet}

{#snippet text(post: Post, size: Size, settle = true)}
	<div class="gap-md flex flex-1 flex-col">
		{@render kicker(post)}
		<h3
			class="font-semibold tracking-tight text-balance {size === 'lead'
				? leadTitle
				: size === 'small' || columns > 2
					? 'text-base'
					: 'text-lg'}"
		>
			{post.title}
		</h3>
		{#if size !== 'small'}
			<!-- A lead post's excerpt is prose under a larger title: it reads at the body step. -->
			<p
				class="text-neutral/70 line-clamp-3 text-pretty {size === 'lead' ? 'text-base' : 'text-sm'}"
			>
				{post.excerpt}
			</p>
		{/if}
		<div class="pt-xs {settle ? 'mt-auto' : ''}">{@render byline(post, size === 'small')}</div>
	</div>
{/snippet}

{#snippet overlay(post: Post, size: Size)}
	<!-- Text over a photo always sits on a veil of the section's surface. -->
	<a
		{href}
		class="group bg-surface-recessed relative isolate flex h-full flex-col justify-end overflow-hidden rounded-lg {size ===
		'lead'
			? 'min-h-96 @min-[48rem]/section:min-h-[30rem]'
			: size === 'wide'
				? 'min-h-72'
				: 'min-h-80'}"
	>
		<img
			src={photoOf(post.cover.subject, post.cover.index)}
			alt=""
			aria-hidden="true"
			loading="lazy"
			class="absolute inset-0 -z-10 size-full object-cover {zoom}"
		/>
		<div
			style:--veil={veils[tone]}
			class="veil pt-layout-xl {size === 'lead' ? 'p-layout-md' : 'p-lg'}"
		>
			{@render text(post, size === 'lead' ? 'lead' : 'small')}
		</div>
	</a>
{/snippet}

{#snippet post(post: Post, size: Size)}
	{@const picture = cover === 'photo'}
	{#if cover === 'overlay'}
		{@render overlay(post, size)}
	{:else if bare}
		<a
			{href}
			class="group gap-lg flex h-full flex-col {size === 'wide'
				? '@min-[36rem]/section:grid @min-[36rem]/section:grid-cols-2'
				: ''} {!picture && rules ? 'border-neutral-muted pt-lg border-t' : ''}"
		>
			{#if picture}{@render image(post, ratios[layout], size === 'lead')}{/if}
			<!-- A bare lead with no picture keeps its byline under the excerpt; pushed to the foot of a
			     taller side list it left an empty band inside the story. -->
			{@render text(post, size, picture || layout !== 'featured')}
		</a>
	{:else if size === 'wide' && picture}
		<!-- The picture runs flush to the card edge, as the covers of the tiles above it do. -->
		<Card
			{href}
			variant={cards}
			{density}
			class="h-full overflow-hidden py-0"
			theme={{ content: { base: 'grid h-full px-0 @min-[36rem]/section:grid-cols-2' } }}
		>
			<div class="flex overflow-hidden">{@render image(post, '', true)}</div>
			<div class="flex {panePad[density]}">{@render text(post, 'small')}</div>
		</Card>
	{:else if picture}
		<Card
			{href}
			variant={cards}
			{density}
			class="h-full overflow-hidden"
			theme={{ content: { base: 'flex flex-1 flex-col' } }}
		>
			{#snippet cover()}
				{@render image(post, size === 'lead' ? 'aspect-video' : ratios[layout])}
			{/snippet}
			{@render text(post, size)}
		</Card>
	{:else}
		<Card
			{href}
			variant={cards}
			{density}
			class="h-full"
			theme={{ content: { base: 'flex flex-1 flex-col' } }}
		>
			{@render text(post, size)}
		</Card>
	{/if}
{/snippet}

{#snippet sideRow(post: Post)}
	<!-- A compact entry beside the lead post: a thumbnail, its desk, the title, and the date. -->
	<div class="gap-lg flex items-start">
		{#if cover !== 'none'}
			<div class="bg-surface-recessed relative size-20 shrink-0 overflow-hidden rounded-md">
				<img
					src={photoOf(post.cover.subject, post.cover.index)}
					alt=""
					aria-hidden="true"
					loading="lazy"
					class="absolute inset-0 size-full object-cover {zoom}"
				/>
			</div>
		{/if}
		<div class="gap-xs flex min-w-0 flex-col">
			<span class="text-neutral/70 text-xs font-medium tracking-wide uppercase">
				{categoryLabel(post.category)} · {post.minutes} min
			</span>
			<h3 class="text-base font-semibold tracking-tight text-balance">{post.title}</h3>
			<time datetime={post.date} class="text-neutral/70 text-xs">{post.dateLabel}</time>
		</div>
	</div>
{/snippet}

{#snippet filter()}
	{#if header === 'tabs'}
		<div class="flex min-w-0 {center ? 'justify-center' : ''}" bind:clientWidth={filterWidth}>
			<Tabbar
				id={uid}
				controlsPanels
				label="Journal desks"
				items={tabs}
				value={tabs[tabIndex].value}
				onValueChange={({ value }) => (chosen = value as BlogCategory | 'all')}
				variant={pills ? 'pill' : 'underline'}
				size={tabSize}
				color={kit.accent}
				scrollFade
			/>
		</div>
	{:else if header === 'select'}
		<div class="w-48 shrink-0">
			<Select
				size={kit.step(0)}
				items={tabs}
				value={chosen}
				onValueChange={(value) => (chosen = (value ?? 'all') as BlogCategory | 'all')}
				triggerAttrs={{ 'aria-label': 'Filter posts by desk' }}
			/>
		</div>
	{/if}
{/snippet}

{#snippet more()}
	<Button {href} size={kit.step(0)} suffix={arrowRightIcon} {...kit.quiet()}>
		{blogHeader.more}
	</Button>
{/snippet}

{#snippet posts()}
	{#if layout === 'featured'}
		<div class="gen-grid">
			<div class="gen-col" style:--gen-span={7}>{@render post(items[0], 'lead')}</div>
			<div class="gen-col" style:--gen-span={5} style:--gen-start={8}>
				{#if bare}
					<!-- Ruled like the lead beside it: a lead without a picture opens on a hairline, so the
					     list opens on one too and both start on the same line. -->
					<div
						class="flex h-full flex-col {rules
							? 'divide-neutral-muted divide-y'
							: 'gap-lg'} {rules && cover === 'none' ? 'border-neutral-muted pt-lg border-t' : ''}"
					>
						{#each items.slice(1) as entry (entry.slug)}
							<a
								{href}
								class="group flex flex-1 flex-col justify-center {rules
									? 'py-lg first:pt-0 last:pb-0'
									: ''}"
							>
								{@render sideRow(entry)}
							</a>
						{/each}
					</div>
				{:else}
					<div class="flex h-full flex-col gap-(--gen-gutter)">
						{#each items.slice(1) as entry (entry.slug)}
							<Card {href} variant={cards} density="compact" class="flex-1 justify-center">
								{@render sideRow(entry)}
							</Card>
						{/each}
					</div>
				{/if}
			</div>
		</div>
	{:else if layout === 'bento'}
		<!-- The lead post holds two rows; two tiles share the first, a wide one runs under them. -->
		<div class="gen-grid">
			<div class="gen-col" style:--gen-span={6} style:--gen-row="1 / span 2">
				{@render post(items[0], 'lead')}
			</div>
			{#each items.slice(1, 3) as entry, index (entry.slug)}
				<div class="gen-col" style:--gen-span={3} style:--gen-start={7 + index * 3}>
					{@render post(entry, 'small')}
				</div>
			{/each}
			{#if items[3]}
				<div class="gen-col" style:--gen-span={6} style:--gen-start={7}>
					{@render post(items[3], 'wide')}
				</div>
			{/if}
		</div>
	{:else if layout === 'carousel'}
		<div>
			<div aria-hidden="true" class="h-0 w-(--gen-gutter)" bind:clientWidth={gutter}></div>
			{#key items}
				<Carousel
					{items}
					snapAlign="start"
					layout={perView}
					gaps={gutter}
					partialDelta={fit}
					theme={carouselTheme}
					navigationButton={{ color: 'neutral', size: kit.size }}
					pagination={{ variant: 'line', color: kit.accent }}
				>
					{#snippet children({ item })}
						{@render post(item, 'normal')}
					{/snippet}
				</Carousel>
			{/key}
		</div>
	{:else}
		<div class="gen-items" data-cols={columns}>
			{#each items as entry (entry.slug)}
				{@render post(entry, columns === 4 ? 'small' : 'normal')}
			{/each}
		</div>
	{/if}
{/snippet}

<SectionShell {tone} {density} label="Journal">
	<div class="gen-flow">
		{#if center}
			<SectionHeader
				align="center"
				headline={params.headline as Headline}
				eyebrow={blogHeader.eyebrow}
				title={blogHeader.title}
				body={blogHeader.body}
			/>
			{#if header !== 'tabs'}{@render filter()}{/if}
		{:else}
			<div
				class="gap-lg flex flex-col items-start @min-[48rem]/section:flex-row @min-[48rem]/section:items-end @min-[48rem]/section:justify-between"
			>
				<SectionHeader
					class="max-w-3xl"
					headline={params.headline as Headline}
					eyebrow={blogHeader.eyebrow}
					title={blogHeader.title}
					body={blogHeader.body}
				/>
				{#if header === 'link'}{@render more()}{:else if header === 'select'}{@render filter()}{/if}
			</div>
		{/if}
		{#if header === 'tabs'}
			<!-- The desk tabs sit with the posts they filter, a step closer than the heading. -->
			<div class="gap-xl flex flex-col">
				{@render filter()}
				<div role="tabpanel" id="{uid}-panel-{tabIndex}" aria-labelledby="{uid}-tab-{tabIndex}">
					{@render posts()}
				</div>
			</div>
		{:else}
			{@render posts()}
		{/if}
		{#if center && header === 'link'}
			<div class="flex justify-center">{@render more()}</div>
		{/if}
	</div>
</SectionShell>

<style>
	.veil {
		background-image: linear-gradient(
			to top,
			var(--veil),
			color-mix(in oklab, var(--veil) 94%, transparent) calc(100% - var(--layout-space-xl)),
			transparent
		);
	}
</style>
