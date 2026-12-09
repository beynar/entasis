<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Carousel } from 'entasis/carousel';
	import { Chip } from 'entasis/chip';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { arrowUpRightIcon } from 'entasis/icons/arrowUpRight';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import { projectCategories, projects, projectsHeader, type Project } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Layout = 'grid' | 'staggered' | 'masonry' | 'carousel';
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const columns = $derived(Number(params.columns));
	const caption = $derived(params.caption as 'below' | 'overlay' | 'hover');
	const meta = $derived(params.meta as 'kind' | 'year' | 'tags');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const href = resolve('/blocks/generative');

	let category = $state<string>('All');
	const count = $derived(
		layout === 'carousel' ? 8 : layout === 'masonry' ? 6 : layout === 'staggered' ? 4 : columns * 2
	);
	const shown = $derived(
		(category === 'All'
			? projects
			: projects.filter((project) => project.category === category)
		).slice(0, count)
	);

	const masonryFrames = [
		'aspect-4/5',
		'aspect-4/3',
		'aspect-square',
		'aspect-square',
		'aspect-4/3',
		'aspect-4/5'
	];
	// Frames: an even grid shares one; staggered and masonry alternate so the columns drift apart.
	const frameOf = (index: number) => {
		if (layout === 'grid') return columns === 3 ? 'aspect-4/5' : 'aspect-4/3';
		// Each column takes one tall and one wide frame, so both end level before the offset.
		if (layout === 'staggered')
			return index % 2 === Math.floor(index / 2) % 2 ? 'aspect-4/5' : 'aspect-4/3';
		// Tops drift (tall, square, wide) while every column of two or three sums to the same
		// height, so the wall ends level.
		if (layout === 'masonry') return masonryFrames[index % masonryFrames.length];
		return columns === 3 ? 'aspect-4/5' : 'aspect-4/3';
	};
	const masonryCols: Record<number, string> = {
		2: 'columns-1 @min-[36rem]/section:columns-2',
		3: 'columns-1 @min-[36rem]/section:columns-2 @min-[56rem]/section:columns-3'
	};
	// The library leaves one gap after the last slide in view; a negative peek of gap / slides
	// hands it back, so the slides in view run flush with both edges of the content column.
	let gutter = $state(24);
	// Chips step off a tint band in neutral ink: primary text on primary-muted falls under 4.5:1.
	// Three covers to a row take the grid's item title; two or a stagger take the larger step.
	const titleSize = $derived(columns === 3 && layout !== 'staggered' ? 'text-base' : 'text-lg');
	const chipColor = $derived(tone === 'tint' ? 'neutral' : kit.accent);
</script>

{#snippet metaLine(project: Project)}
	<span
		class="gap-sm text-neutral/70 flex items-center text-xs font-medium tracking-widest uppercase"
	>
		<span>{project.client}</span>
		{#if meta === 'year'}
			<span aria-hidden="true">·</span>
			<span class="font-mono tabular-nums">{project.year}</span>
		{:else}
			<span aria-hidden="true">·</span>
			<span>{project.category}</span>
		{/if}
	</span>
{/snippet}

{#snippet tags(project: Project)}
	{#if meta === 'tags'}
		<span class="gap-xs flex flex-wrap">
			{#each project.tags as tag (tag)}
				<Chip size={kit.step(-1)} variant="outline" color="neutral">{tag}</Chip>
			{/each}
		</span>
	{/if}
{/snippet}

{#snippet cover(project: Project, frameClass: string)}
	<span class="bg-surface-recessed relative block overflow-hidden rounded-md {frameClass}">
		<img
			src={project.cover}
			alt={project.alt}
			loading="lazy"
			class="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
		/>
		{#if caption === 'overlay' || caption === 'hover'}
			<!-- The caption sits on a panel of the section surface: text never lies on the photo. -->
			<span
				class="bg-surface text-neutral p-md bottom-sm gap-xs absolute start-(--space-sm) end-(--space-sm) flex flex-col rounded-md transition-[opacity,translate] duration-300 motion-reduce:transition-none {caption ===
				'hover'
					? '[@media(hover:hover)]:translate-y-2 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:translate-y-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-visible:translate-y-0 [@media(hover:hover)]:group-focus-visible:opacity-100'
					: ''}"
			>
				{@render metaLine(project)}
				<span class="gap-md flex items-center justify-between">
					<span class="text-base font-semibold tracking-tight text-balance">{project.title}</span>
					<span class="text-primary-readable shrink-0" aria-hidden="true">
						{@render arrowUpRightIcon()}
					</span>
				</span>
				{#if caption === 'hover'}
					<span class="text-neutral/70 text-sm text-pretty">{project.result}</span>
				{/if}
			</span>
		{/if}
	</span>
{/snippet}

{#snippet body(project: Project)}
	<!-- The result closes the caption on the item's foot, so results line up along a row. -->
	<span class="gap-sm flex flex-1 flex-col">
		{@render metaLine(project)}
		<span class="gap-md flex items-start justify-between">
			<span class="{titleSize} font-semibold tracking-tight text-balance">{project.title}</span>
			<span
				class="text-neutral/70 group-hover:text-primary-readable mt-1 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
				aria-hidden="true"
			>
				{@render arrowUpRightIcon()}
			</span>
		</span>
		<span class="text-neutral/70 text-sm text-pretty">{project.summary}</span>
		<span class="pt-xs mt-auto text-sm font-medium">{project.result}</span>
		{@render tags(project)}
	</span>
{/snippet}

{#snippet item(project: Project, index: number)}
	{#if caption === 'below' && cards !== 'ghost'}
		<Card
			variant={cards}
			{density}
			{href}
			class="group {layout === 'staggered' || layout === 'masonry' ? '' : 'h-full'}"
			elevation={cards === 'solid' ? 2 : 1}
			theme={{ content: { base: 'flex flex-1 flex-col' } }}
		>
			<span class="gap-lg flex flex-1 flex-col">
				{@render cover(project, frameOf(index))}
				{@render body(project)}
			</span>
		</Card>
	{:else}
		<a
			{href}
			class="group gap-lg focus-visible:outline-primary flex flex-col rounded-md focus-visible:outline-2 focus-visible:outline-offset-4"
		>
			{@render cover(project, frameOf(index))}
			{#if caption === 'below'}
				{@render body(project)}
			{:else}
				<span class="sr-only">{project.title}, {project.client}</span>
				{@render tags(project)}
			{/if}
		</a>
	{/if}
{/snippet}

<SectionShell {tone} {density} label="Projects">
	<div class="gen-flow">
		<!-- On a phone the link closes the heading group at the group's own gap. -->
		<div class="gen-grid items-end" style:row-gap="var(--space-lg)">
			<div class="gen-col" style:--gen-span={8}>
				<SectionHeader
					headline={params.headline as Headline}
					eyebrow={projectsHeader.eyebrow}
					title={projectsHeader.title}
					body={projectsHeader.body}
				/>
			</div>
			<div
				class="gen-col flex @min-[48rem]/section:justify-end"
				style:--gen-span={4}
				style:--gen-start={9}
			>
				<Button {href} size={kit.step(0)} {...kit.quiet()} suffix={arrowRightIcon}>
					{projectsHeader.link}
				</Button>
			</div>
		</div>

		{#if params.filter === 'pills'}
			<div class="gap-sm flex flex-wrap" role="group" aria-label="Filter projects by kind">
				{#each projectCategories as name (name)}
					<Chip
						size={kit.step(0)}
						variant={category === name ? 'solid' : 'outline'}
						color={category === name ? chipColor : 'neutral'}
						selected={category === name}
						onclick={() => (category = name)}
					>
						{name}
					</Chip>
				{/each}
			</div>
		{/if}

		{#if layout === 'carousel'}
			<div class="min-w-0">
				<!-- Measures the section gutter, so the slides keep the grid's gap. -->
				<div aria-hidden="true" class="h-0 w-(--gen-gutter)" bind:clientWidth={gutter}></div>
				<Carousel
					items={shown}
					snapAlign="start"
					layout={columns === 3 ? { xs: 1, sm: 2, lg: 3 } : { xs: 1, sm: 2 }}
					gaps={gutter}
					partialDelta={columns === 3
						? { xs: 40, sm: -gutter / 2, lg: -gutter / 3 }
						: { xs: 40, sm: -gutter / 2 }}
					navigationButton={{ color: 'neutral', size: kit.size }}
					pagination={{ variant: 'line', color: chipColor }}
				>
					{#snippet children({ item: project, index })}
						{@render item(project, index)}
					{/snippet}
				</Carousel>
			</div>
		{:else if layout === 'masonry'}
			<div class="{masonryCols[columns]} -mb-(--gen-gutter) gap-(--gen-gutter)">
				{#each shown as project, index (project.title)}
					<div class="break-inside-avoid pb-(--gen-gutter)">{@render item(project, index)}</div>
				{/each}
			</div>
		{:else if layout === 'staggered'}
			<!-- Two columns, the second set half a card lower, so the eye zigzags down the work. -->
			<div class="gen-items items-start" data-cols="2">
				{#each shown as project, index (project.title)}
					<div
						class={index % 2 === 1
							? '@min-[36rem]/section:translate-y-[calc(var(--gen-gap)*1.5)]'
							: ''}
					>
						{@render item(project, index)}
					</div>
				{/each}
			</div>
			<div
				class="h-[calc(var(--gen-gap)*0.5)] @max-[36rem]/section:hidden"
				aria-hidden="true"
			></div>
		{:else}
			<div class="gen-items" data-cols={columns}>
				{#each shown as project, index (project.title)}
					{@render item(project, index)}
				{/each}
			</div>
		{/if}
	</div>
</SectionShell>
