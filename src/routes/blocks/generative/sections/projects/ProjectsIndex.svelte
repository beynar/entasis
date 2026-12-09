<script lang="ts">
	import { resolve } from '$app/paths';
	import { Accordion } from 'entasis/accordion';
	import { Button } from 'entasis/button';
	import { Chip } from 'entasis/chip';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { arrowUpRightIcon } from 'entasis/icons/arrowUpRight';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import { indexHeader, projects, type Project } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Layout = 'rows' | 'numbered' | 'expandable' | 'editorial';
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const preview = $derived(params.preview as 'none' | 'hover' | 'thumb');
	const columns = $derived(Number(params.columns));
	const side = $derived(params.intro === 'side');
	const items = $derived(projects.slice(0, Number(params.count)));
	const href = resolve('/blocks/generative');

	// Which data columns follow the title: the year always, then the client, then the kind.
	const showClient = $derived(columns >= 3);
	const showCategory = $derived(columns >= 4);
	const rowPad = $derived(
		density === 'compact' ? 'py-md' : density === 'comfortable' ? 'py-xl' : 'py-lg'
	);
	// Beside a held heading the titles share eight columns with the data: one step down, so a
	// title keeps to a line or two instead of stacking word by word.
	const titleSize = $derived(
		layout === 'editorial'
			? side
				? 'gen-display text-2xl @min-[48rem]/section:text-3xl'
				: 'gen-display text-2xl @min-[48rem]/section:text-4xl'
			: layout === 'numbered' && !side
				? 'text-lg @min-[48rem]/section:text-2xl'
				: 'text-lg @min-[48rem]/section:text-xl'
	);
	const pad = (value: number) => String(value + 1).padStart(2, '0');
	const rowAlign = $derived(preview === 'thumb' ? 'items-center' : 'items-baseline');

	// The hover preview follows the pointer over the list; it is decoration, never the only way in.
	let hovered = $state<number | null>(null);
	let point = $state({ x: 0, y: 0 });
	let list = $state<HTMLElement | null>(null);
	const track = (event: PointerEvent, index: number) => {
		if (event.pointerType !== 'mouse' || !list) return;
		const box = list.getBoundingClientRect();
		point = { x: event.clientX - box.left, y: event.clientY - box.top };
		hovered = index;
	};
	const accordionItems = $derived(
		items.map((project, index) => ({ ...project, id: project.title, index }))
	);
</script>

{#snippet header()}
	<SectionHeader
		headline={params.headline as Headline}
		eyebrow={indexHeader.eyebrow}
		title={indexHeader.title}
		body={indexHeader.body}
	>
		{#if side}
			<div class="pt-sm">
				<Button
					{href}
					size={kit.step(0)}
					class={kit.flush(kit.step(0))}
					{...kit.quiet()}
					suffix={arrowRightIcon}
				>
					{indexHeader.link}
				</Button>
			</div>
		{/if}
	</SectionHeader>
{/snippet}

{#snippet thumb(project: Project, large = false)}
	<span
		class="bg-surface-recessed block shrink-0 overflow-hidden rounded-md {large
			? 'aspect-4/3 w-full'
			: 'aspect-4/3 w-14 @min-[48rem]/section:w-28'}"
	>
		<img
			src={project.cover}
			alt={large ? project.alt : ''}
			aria-hidden={large ? undefined : 'true'}
			loading="lazy"
			class="size-full object-cover"
		/>
	</span>
{/snippet}

{#snippet cells(project: Project)}
	{#if showClient}
		<span class="text-neutral/70 text-sm @max-[48rem]/section:hidden">{project.client}</span>
	{/if}
	{#if showCategory}
		<span class="text-neutral/70 text-sm @max-[48rem]/section:hidden">{project.category}</span>
	{/if}
	<span class="text-neutral/70 font-mono text-sm tabular-nums">{project.year}</span>
{/snippet}

{#snippet row(project: Project, index: number)}
	<!-- Without a thumbnail the data columns sit on the title's first baseline; a thumbnail row
	     centres on the picture instead. -->
	<a
		{href}
		class="group gap-lg {rowPad} focus-visible:outline-primary index-row relative grid {rowAlign} focus-visible:outline-2 focus-visible:-outline-offset-2"
		onpointermove={(event) => track(event, index)}
		onpointerleave={() => (hovered = null)}
	>
		<span class="gap-md @min-[48rem]/section:gap-lg flex min-w-0 {rowAlign}">
			{#if layout === 'numbered'}
				<span
					class="text-primary-readable w-6 shrink-0 font-mono text-sm font-semibold tabular-nums @min-[48rem]/section:w-10"
					aria-hidden="true"
				>
					{pad(index)}
				</span>
			{/if}
			{#if preview === 'thumb'}{@render thumb(project)}{/if}
			<span class="gap-xs flex min-w-0 flex-col">
				<span
					class="{titleSize} font-semibold tracking-tight text-balance transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
				>
					{project.title}
				</span>
				{#if layout === 'editorial'}
					<span class="text-neutral/70 text-sm">{project.result}</span>
				{/if}
			</span>
		</span>
		{@render cells(project)}
		<span
			class="text-neutral/70 group-hover:text-primary-readable flex justify-self-end transition-transform *:size-5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
			aria-hidden="true"
		>
			{@render arrowUpRightIcon()}
		</span>
	</a>
{/snippet}

{#snippet indexList()}
	{#if layout === 'expandable'}
		<!-- The sign sits on the title's first line (a text-lg line box), so a title that wraps on a
		     phone keeps it beside its start, level with the year. -->
		<Accordion
			items={accordionItems}
			icon="plus-minus"
			size={kit.step(0)}
			{density}
			headingLevel={3}
			defaultValue={[accordionItems[0].id]}
			theme={{
				iconWrapper: { base: 'flex h-lh translate-y-0 items-center text-lg' },
				header: { base: 'items-stretch' },
				title: { base: 'w-full group-hover/accordion-trigger:no-underline' }
			}}
		>
			{#snippet title({ item: project })}
				<span class="gap-lg flex w-full items-baseline justify-between">
					<span class="gap-lg flex min-w-0 items-baseline">
						<span class="text-primary-readable font-mono text-sm tabular-nums" aria-hidden="true">
							{pad(project.index)}
						</span>
						<span class="text-lg font-semibold tracking-tight">{project.title}</span>
					</span>
					<!-- The data columns keep the theme face: the heading's display serif is for the title. -->
					<span class="gap-lg flex shrink-0 items-baseline font-sans tracking-normal">
						{#if showClient}
							<span class="text-neutral/70 text-sm font-normal @max-[48rem]/section:hidden">
								{project.client}
							</span>
						{/if}
						{#if showCategory}
							<span class="text-neutral/70 text-sm font-normal @max-[48rem]/section:hidden">
								{project.category}
							</span>
						{/if}
						<span class="text-neutral/70 font-mono text-sm font-normal tabular-nums">
							{project.year}
						</span>
					</span>
				</span>
			{/snippet}
			{#snippet content({ item: project })}
				<div
					class="gap-lg @min-[48rem]/section:gap-x-layout-md pb-md grid @min-[48rem]/section:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
				>
					{#if preview === 'thumb'}{@render thumb(project, true)}{/if}
					<div
						class="gap-md flex flex-col items-start {preview === 'thumb'
							? ''
							: 'max-w-2xl @min-[48rem]/section:col-span-2'}"
					>
						<p class="text-neutral/70 text-base text-pretty">{project.summary}</p>
						<p class="text-base font-semibold">{project.result}</p>
						<span class="gap-xs flex flex-wrap">
							{#each project.tags as tag (tag)}
								<Chip size={kit.step(-1)} variant="outline" color="neutral">{tag}</Chip>
							{/each}
						</span>
						<Button
							{href}
							size={kit.step(-1)}
							class={kit.flush(kit.step(-1))}
							{...kit.quiet()}
							suffix={arrowRightIcon}
						>
							Read the story
						</Button>
					</div>
				</div>
			{/snippet}
		</Accordion>
	{:else}
		<div
			class="relative"
			bind:this={list}
			style:--index-cols="minmax(0,1fr) {showClient ? 'minmax(0,10rem) ' : ''}{showCategory
				? 'minmax(0,8rem) '
				: ''}4rem 1.25rem"
		>
			<div
				class="text-neutral/70 gap-lg pb-sm index-row grid font-mono text-xs tracking-widest uppercase @max-[48rem]/section:hidden"
				aria-hidden="true"
			>
				<span class="gap-md @min-[48rem]/section:gap-lg flex">
					{#if layout === 'numbered'}<span class="w-6 shrink-0 @min-[48rem]/section:w-10"
						></span>{/if}
					Project
				</span>
				{#if showClient}<span>Client</span>{/if}
				{#if showCategory}<span>Kind</span>{/if}
				<span>Year</span>
				<span></span>
			</div>
			<ul class="border-neutral-muted border-t">
				{#each items as project, index (project.title)}
					<li class="border-neutral-muted border-b">{@render row(project, index)}</li>
				{/each}
			</ul>
			{#if preview === 'hover'}
				<div
					class="preview pointer-events-none absolute top-0 left-0 z-10 w-56 [@media(hover:none)]:hidden"
					style:translate="{point.x + 24}px {point.y - 80}px"
					data-visible={hovered !== null || undefined}
					aria-hidden="true"
				>
					{#each items as project, index (project.title)}
						<img
							src={project.cover}
							alt=""
							loading="lazy"
							class="lift-3 absolute inset-x-0 top-0 aspect-4/3 w-full rounded-md object-cover transition-opacity duration-200 {hovered ===
							index
								? 'opacity-100'
								: 'opacity-0'}"
						/>
					{/each}
				</div>
			{/if}
		</div>
	{/if}
{/snippet}

<SectionShell {tone} {density} label="Project index">
	{#if side}
		<div class="gen-grid">
			<div
				class="gen-col @min-[48rem]/section:top-layout-lg self-start @min-[48rem]/section:sticky"
				style:--gen-span={4}
			>
				{@render header()}
			</div>
			<div class="gen-col" style:--gen-span={8} style:--gen-start={5}>{@render indexList()}</div>
		</div>
	{:else}
		<div class="gen-flow">
			<!-- On a phone the link closes the heading group at the group's own gap. -->
			<div class="gen-grid items-end" style:row-gap="var(--space-lg)">
				<div class="gen-col" style:--gen-span={8}>{@render header()}</div>
				<div
					class="gen-col flex @min-[48rem]/section:justify-end"
					style:--gen-span={4}
					style:--gen-start={9}
				>
					<Button {href} size={kit.step(0)} {...kit.quiet()} suffix={arrowRightIcon}>
						{indexHeader.link}
					</Button>
				</div>
			</div>
			{@render indexList()}
		</div>
	{/if}
</SectionShell>

<style>
	/* A phone keeps the title, the year and the arrow; the wide grid adds client and kind. */
	/* Fixed year and arrow tracks: the header row and every project row size them alike. */
	.index-row {
		grid-template-columns: minmax(0, 1fr) 4rem 1.25rem;
	}
	@container section (min-width: 48rem) {
		.index-row {
			grid-template-columns: var(--index-cols);
		}
	}
	.preview {
		opacity: 0;
		scale: 0.96;
		transition:
			opacity 200ms ease-out,
			scale 200ms ease-out;
	}
	.preview[data-visible] {
		opacity: 1;
		scale: 1;
	}
	@media (prefers-reduced-motion: reduce) {
		.preview {
			transition: none;
		}
	}
</style>
