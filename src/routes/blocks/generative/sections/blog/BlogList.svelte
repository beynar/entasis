<script lang="ts">
	import { resolve } from '$app/paths';
	import { Avatar } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Chip } from 'entasis/chip';
	import { TextInput } from 'entasis/text-input';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { arrowUpRightIcon } from 'entasis/icons/arrowUpRight';
	import { envelopeSimpleIcon } from 'entasis/icons/envelopeSimple';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import {
		blogCategories,
		blogListHeader,
		blogNewsletter,
		categoryLabel,
		popularTags,
		posts,
		type Post
	} from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	const uid = $props.id();

	type Layout = 'rows' | 'thumbs' | 'media' | 'archive';
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const bare = $derived(cards === 'ghost');
	const aside = $derived(params.aside as 'none' | 'topics' | 'newsletter');
	const count = $derived(Number(params.count));
	const excerpt = $derived(Boolean(params.excerpt));
	const alternate = $derived(Boolean(params.alternate));
	const href = resolve('/blocks/generative');
	// Half-row picture titles and full-width text rows take the house lead-story step, two under the
	// section heading, so a phone, where the picture stacks over the title, still reads the heading first.
	const largeTitle = $derived(params.headline === 'h3' ? 'text-lg' : 'text-xl');
	// Archive years are numerals that mark the groups: one step under the section heading.
	const yearTitle = $derived(params.headline === 'h3' ? 'text-xl' : 'text-2xl');

	const items = $derived(posts.slice(0, count));
	const years = $derived(
		[2026, 2025].map((year) => ({
			year,
			posts: posts.filter((post) => post.year === year).slice(0, count)
		}))
	);
	const linePad = $derived(
		density === 'compact' ? 'py-lg' : density === 'comfortable' ? 'py-layout-md' : 'py-xl'
	);
	// The aside panel steps off the section: bare lists get a soft panel, carded lists match.
	const panel = $derived(bare ? 'soft' : cards);
	let submitted = $state(false);
	const zoom =
		'transition-transform duration-500 ease-out group-hover:scale-[1.03] group-hover/card:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100 motion-reduce:group-hover/card:scale-100';
	const topicCount = (id: string) => posts.filter((post) => post.category === id).length;
	// Initials sit on a tinted disc so a byline reads as a person, not two loose letters. A soft card
	// is as light as primary-muted, so there the disc takes the base surface to stay visible.
	const fill = $derived({
		avatarInitials: {
			base:
				tone === 'tint' && bare
					? 'bg-surface text-neutral'
					: cards === 'soft'
						? 'bg-surface text-primary-readable'
						: 'bg-primary-muted text-primary-muted-readable'
		}
	});
</script>

{#snippet arrow()}
	<span
		aria-hidden="true"
		class="border-neutral-muted text-neutral/70 group-hover:text-neutral group-hover/card:text-neutral grid size-9 shrink-0 place-items-center rounded-full border transition-colors"
	>
		{@render arrowUpRightIcon()}
	</span>
{/snippet}

{#snippet stamp(post: Post)}
	<span class="text-neutral/70 font-mono text-xs tracking-wide uppercase">
		<time datetime={post.date}>{post.dateLabel}</time>
	</span>
{/snippet}

{#snippet tagsOf(post: Post)}
	<div class="gap-xs flex flex-wrap">
		{#each post.tags as tag (tag)}
			<!-- An outline chip's hairline is the soft card's own grey: it sits on the base surface there. -->
			<Chip
				size="small"
				variant="outline"
				color="neutral"
				class={cards === 'soft' ? 'bg-surface' : ''}
			>
				{tag}
			</Chip>
		{/each}
	</div>
{/snippet}

{#snippet byline(post: Post)}
	<div class="gap-sm flex items-center">
		<Avatar name={post.author} size={kit.step(-1)} theme={fill} />
		<span class="text-sm font-medium">{post.author}</span>
		<span class="text-neutral/70 text-sm">· {post.minutes} min read</span>
	</div>
{/snippet}

{#snippet textRow(post: Post)}
	<!-- Date and desk on the start rail, the post in the middle, the way in at the end. -->
	<div
		class="gap-md grid grid-cols-1 items-start @min-[40rem]/list:grid-cols-[10rem_minmax(0,1fr)_auto] @min-[40rem]/list:gap-x-(--gen-gutter)"
	>
		<div class="gap-xs flex flex-col">
			{@render stamp(post)}
			<span class="text-sm font-medium">{categoryLabel(post.category)}</span>
		</div>
		<div class="gap-md flex min-w-0 flex-col">
			<h3 class="font-semibold tracking-tight text-balance {largeTitle}">{post.title}</h3>
			{#if excerpt}<p class="text-neutral/70 max-w-2xl text-base text-pretty">
					{post.excerpt}
				</p>{/if}
			{@render tagsOf(post)}
		</div>
		<div class="hidden @min-[40rem]/list:block">{@render arrow()}</div>
	</div>
{/snippet}

{#snippet thumbRow(post: Post)}
	<div class="gap-lg flex items-start @min-[40rem]/list:gap-(--gen-gutter)">
		<div
			class="bg-surface-recessed relative size-20 shrink-0 overflow-hidden rounded-md @min-[40rem]/list:size-32"
		>
			<img
				src={photoOf(post.cover.subject, post.cover.index)}
				alt=""
				aria-hidden="true"
				loading="lazy"
				class="absolute inset-0 size-full object-cover {zoom}"
			/>
		</div>
		<div class="gap-sm flex min-w-0 flex-1 flex-col">
			<span class="text-neutral/70 text-xs font-medium tracking-wide uppercase">
				{categoryLabel(post.category)} · <time datetime={post.date}>{post.dateLabel}</time>
			</span>
			<!-- Beside a thumbnail the title is a list entry: the body step on a phone, where the column is
			     narrow, one step up from 40rem. -->
			<h3 class="text-base font-semibold tracking-tight text-balance @min-[40rem]/list:text-lg">
				{post.title}
			</h3>
			{#if excerpt}<p class="text-neutral/70 line-clamp-2 max-w-2xl text-sm text-pretty">
					{post.excerpt}
				</p>{/if}
			<div class="pt-xs">{@render byline(post)}</div>
		</div>
		<div class="hidden self-center @min-[40rem]/list:block">{@render arrow()}</div>
	</div>
{/snippet}

{#snippet mediaRow(post: Post, index: number)}
	{@const flip = alternate && index % 2 === 1}
	<div
		class="gap-lg grid grid-cols-1 items-center @min-[40rem]/list:gap-(--gen-gutter) {flip
			? '@min-[40rem]/list:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]'
			: '@min-[40rem]/list:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]'}"
	>
		<div
			class="bg-surface-recessed relative aspect-3/2 overflow-hidden rounded-lg {flip
				? '@min-[40rem]/list:order-2'
				: ''}"
		>
			<img
				src={photoOf(post.cover.subject, post.cover.index)}
				alt=""
				aria-hidden="true"
				loading="lazy"
				class="absolute inset-0 size-full object-cover {zoom}"
			/>
		</div>
		<div class="gap-md flex min-w-0 flex-col">
			<div class="gap-sm flex flex-wrap items-center">
				<Chip size={kit.step(-1)} variant={kit.chip} color={kit.accent}>
					{categoryLabel(post.category)}
				</Chip>
				{@render stamp(post)}
			</div>
			<h3 class="font-semibold tracking-tight text-balance {largeTitle}">{post.title}</h3>
			{#if excerpt}<p class="text-neutral/70 text-base text-pretty">{post.excerpt}</p>{/if}
			<div class="pt-xs">{@render byline(post)}</div>
		</div>
	</div>
{/snippet}

{#snippet row(post: Post, index: number)}
	{#if layout === 'thumbs'}
		{@render thumbRow(post)}
	{:else if layout === 'media'}
		{@render mediaRow(post, index)}
	{:else}
		{@render textRow(post)}
	{/if}
{/snippet}

{#snippet list()}
	{#if bare}
		<div class="border-neutral-muted flex flex-col border-b">
			{#each items as post, index (post.slug)}
				<a {href} class="group border-neutral-muted block border-t {linePad}">
					{@render row(post, index)}
				</a>
			{/each}
		</div>
	{:else}
		<div class="flex flex-col gap-(--gen-gutter)">
			{#each items as post, index (post.slug)}
				<Card {href} variant={cards} {density}>{@render row(post, index)}</Card>
			{/each}
		</div>
	{/if}
{/snippet}

{#snippet archiveYear(group: { year: number; posts: Post[] })}
	<div class="gap-lg grid grid-cols-1 @min-[40rem]/list:grid-cols-[8rem_minmax(0,1fr)]">
		<h3 class="font-semibold tracking-tight tabular-nums {yearTitle}">{group.year}</h3>
		<ul class="flex flex-col">
			{#each group.posts as post (post.slug)}
				<li class="border-neutral-muted border-t first:border-t-0 @min-[40rem]/list:first:border-t">
					<a
						{href}
						class="group gap-x-lg gap-y-xs py-md grid grid-cols-[minmax(0,1fr)_auto] items-baseline @min-[40rem]/list:grid-cols-[6.5rem_minmax(0,1fr)_auto]"
					>
						<span
							class="text-neutral/70 col-span-2 font-mono text-xs tracking-wide uppercase @min-[40rem]/list:col-span-1"
						>
							<time datetime={post.date}>{post.dateLabel.replace(/, \d{4}$/, '')}</time>
						</span>
						<!-- A title in the archive is the post's headline: it takes the display face. -->
						<span class="gen-display text-base font-medium group-hover:underline">
							{post.title}
						</span>
						<span class="text-neutral/70 text-xs">{categoryLabel(post.category)}</span>
					</a>
				</li>
			{/each}
		</ul>
	</div>
{/snippet}

{#snippet archive()}
	{#if bare}
		<div class="gap-layout-md flex flex-col">
			{#each years as group (group.year)}
				{@render archiveYear(group)}
			{/each}
		</div>
	{:else}
		<div class="flex flex-col gap-(--gen-gutter)">
			{#each years as group (group.year)}
				<Card variant={cards} {density}>{@render archiveYear(group)}</Card>
			{/each}
		</div>
	{/if}
{/snippet}

{#snippet sidePanel()}
	<Card variant={panel} {density} class="@min-[48rem]/section:sticky @min-[48rem]/section:top-8">
		{#if aside === 'topics'}
			<div class="gap-xl flex flex-col">
				<div class="gap-md flex flex-col">
					<!-- Micro-labels, not headings: an editorial kit sets every heading in its serif. -->
					<p id="{uid}-desks" class="text-neutral/70 text-xs font-medium tracking-wide uppercase">
						Browse by desk
					</p>
					<ul class="flex flex-col" aria-labelledby="{uid}-desks">
						{#each blogCategories as category (category.id)}
							<li>
								<a
									{href}
									class="hover:bg-surface-recessed px-sm py-sm -mx-sm flex items-center justify-between rounded-md text-sm font-medium transition-colors"
								>
									{category.label}
									<span class="text-neutral/70 tabular-nums">{topicCount(category.id)}</span>
								</a>
							</li>
						{/each}
					</ul>
				</div>
				<div class="gap-md flex flex-col">
					<p id="{uid}-tags" class="text-neutral/70 text-xs font-medium tracking-wide uppercase">
						Popular tags
					</p>
					<div class="gap-xs flex flex-wrap" role="group" aria-labelledby="{uid}-tags">
						{#each popularTags as tag (tag)}
							<Chip
								{href}
								size={kit.step(-1)}
								variant="outline"
								color="neutral"
								class={panel === 'soft' ? 'bg-surface' : ''}
							>
								{tag}
							</Chip>
						{/each}
					</div>
				</div>
			</div>
		{:else}
			<form
				class="gap-lg flex flex-col"
				onsubmit={(event) => {
					event.preventDefault();
					submitted = true;
				}}
			>
				<!-- On a soft panel primary-muted matches the panel: the tile takes the base surface there. -->
				<span
					class="grid size-10 place-items-center rounded-md text-lg {panel === 'soft'
						? 'bg-surface text-primary-readable'
						: 'bg-primary-muted text-primary-muted-readable'}"
					aria-hidden="true"
				>
					{@render envelopeSimpleIcon()}
				</span>
				<div class="gap-xs flex flex-col">
					<h3 class="text-lg font-semibold tracking-tight">{blogNewsletter.title}</h3>
					<p class="text-neutral/70 text-sm text-pretty">{blogNewsletter.body}</p>
				</div>
				<TextInput
					type="email"
					placeholder="you@company.com"
					size={kit.step(0)}
					inputAttrs={{ 'aria-label': 'Email address', autocomplete: 'email' }}
				/>
				<Button type="submit" size={kit.step(0)} fullWidth {...kit.action()}>Subscribe</Button>
				<p role="status" class="text-neutral/70 text-xs">
					{submitted ? blogNewsletter.done : 'Every other Tuesday. Unsubscribe anytime.'}
				</p>
			</form>
		{/if}
	</Card>
{/snippet}

<SectionShell {tone} {density} label="Journal">
	<div class="gen-flow">
		<div
			class="gap-lg flex flex-col items-start @min-[48rem]/section:flex-row @min-[48rem]/section:items-end @min-[48rem]/section:justify-between"
		>
			<SectionHeader
				class="max-w-3xl"
				headline={params.headline as Headline}
				eyebrow={blogListHeader.eyebrow}
				title={blogListHeader.title}
				body={blogListHeader.body}
			/>
			<Button {href} size={kit.step(0)} suffix={arrowRightIcon} {...kit.quiet()}>
				{blogListHeader.more}
			</Button>
		</div>
		<div class="gen-grid items-start">
			<div class="gen-col @container/list" style:--gen-span={aside === 'none' ? 12 : 8}>
				{#if layout === 'archive'}{@render archive()}{:else}{@render list()}{/if}
			</div>
			{#if aside !== 'none'}
				<aside
					class="gen-col"
					style:--gen-span={4}
					style:--gen-start={9}
					aria-label={aside === 'topics' ? 'Desks and tags' : 'Newsletter'}
				>
					{@render sidePanel()}
				</aside>
			{/if}
		</div>
	</div>
</SectionShell>
