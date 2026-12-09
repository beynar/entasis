<script lang="ts">
	import { resolve } from '$app/paths';
	import { Heading } from 'entasis/heading';
	import { arrowUpRightIcon } from 'entasis/icons/arrowUpRight';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf, type PhotoSubject } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { archive, honours, indexCopy, topics } from './copy.js';

	type Kind = 'topics' | 'honours' | 'archive';

	let { params }: { params: Params } = $props();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const headline = $derived(params.headline as Headline);
	const kind = $derived(params.kind as Kind);
	const rows = $derived(Number(params.rows));
	const full = $derived(Number(params.columns) === 3);
	const preview = $derived(params.preview as 'none' | 'hover' | 'side');
	const side = $derived(params.header === 'side');
	const summary = $derived(params.summary === true);
	const center = $derived(params.align === 'center');
	const copy = $derived(indexCopy[kind]);
	const kit = useSectionKit();
	// Topic names and honours are display lines. A display serif sets wider, so it keeps a step
	// smaller, and a smaller one still in the eight columns beside a sticky heading: a name never
	// runs into the recent titles beside it.
	const serif = $derived(kit.display !== 'sans');
	const topicSize = $derived(
		!serif
			? 'text-3xl @min-[48rem]/section:text-4xl'
			: side
				? 'text-2xl'
				: 'text-2xl @min-[48rem]/section:text-3xl'
	);
	// The newest honour leads by one step. Honours are phrases, not single words: a step larger
	// matches an H1 heading and wraps the lead to two lines in the eight columns beside a preview.
	const honourSize = (first: boolean) =>
		serif
			? first
				? 'text-xl @min-[48rem]/section:text-2xl'
				: 'text-lg @min-[48rem]/section:text-xl'
			: first
				? 'text-2xl @min-[48rem]/section:text-3xl'
				: 'text-xl @min-[48rem]/section:text-2xl';

	const quiet = 'text-neutral/70';
	const micro = 'font-mono text-xs tracking-wider uppercase text-neutral/70';
	const rule = 'border-neutral-muted';
	const rowPad = $derived(
		{ compact: 'py-md', normal: 'py-lg', comfortable: 'py-xl' }[density] ?? 'py-lg'
	);
	const href = resolve('/blocks/generative');
	const pad = (n: number) => String(n).padStart(2, '0');

	/** One row of any kind, reduced to what the previews need. */
	interface Entry {
		id: string;
		label: string;
		caption: string;
		photo: [PhotoSubject, number];
	}

	const topicRows = $derived(topics.slice(0, rows));
	const honourRows = $derived(honours.slice(0, rows));
	const archiveRows = $derived(archive.slice(0, rows));
	const years = $derived([...new Set(archiveRows.map((entry) => entry.year))]);

	const entries = $derived<Entry[]>(
		kind === 'topics'
			? topicRows.map((topic) => ({
					id: topic.id,
					label: topic.name,
					caption: `${topic.count} stories · ${topic.description}`,
					photo: topic.photo
				}))
			: kind === 'honours'
				? honourRows.map((honour) => ({
						id: honour.id,
						label: honour.title,
						caption: `${honour.issuer} · ${honour.year}`,
						photo: honour.photo
					}))
				: archiveRows.map((entry) => ({
						id: entry.id,
						label: `No. ${entry.number} · ${entry.title}`,
						caption: `Edited by ${entry.editor} · ${entry.date}, ${entry.year}`,
						photo: entry.photo
					}))
	);

	// The side preview follows the row a pointer or the keyboard is on, and stays on the last one.
	let active = $state<string | null>(null);
	const activeEntry = $derived(entries.find((entry) => entry.id === active) ?? entries[0]);
	const follow = (id: string) => () => (active = id);
	// Only a followed row is filled. The fill bleeds a step past the row on both sides, so every
	// row's text keeps the heading's edge.
	const highlight = (id: string) =>
		preview === 'side' && activeEntry?.id === id ? 'index-fill bg-surface-recessed' : '';
	const entryFor = (id: string) => entries.find((entry) => entry.id === id);

	// Rows of one kind share a column template, so every row lines up the same way.
	const topicCols = $derived(
		full
			? 'grid-cols-[2.5rem_minmax(0,1fr)] @min-[48rem]/section:grid-cols-[4rem_minmax(0,5fr)_minmax(0,4fr)_auto]'
			: 'grid-cols-[2.5rem_minmax(0,1fr)] @min-[48rem]/section:grid-cols-[4rem_minmax(0,1fr)_auto]'
	);
	const honourCols = $derived(
		full
			? 'grid-cols-[3.5rem_minmax(0,1fr)] @min-[48rem]/section:grid-cols-[6rem_minmax(0,3fr)_minmax(0,2fr)]'
			: 'grid-cols-[3.5rem_minmax(0,1fr)] @min-[48rem]/section:grid-cols-[6rem_minmax(0,1fr)]'
	);
	const archiveCols = $derived(
		full
			? 'grid-cols-[3.5rem_minmax(0,1fr)_auto] @min-[48rem]/section:grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,11rem)_4.5rem]'
			: 'grid-cols-[3.5rem_minmax(0,1fr)_auto] @min-[48rem]/section:grid-cols-[4.5rem_minmax(0,1fr)_4.5rem]'
	);
</script>

{#snippet peek(id: string)}
	{#if preview === 'hover'}
		{@const entry = entryFor(id)}
		{#if entry}
			<img
				src={photoOf(entry.photo[0], entry.photo[1])}
				alt=""
				aria-hidden="true"
				loading="lazy"
				class="index-peek pointer-events-none absolute end-[30%] top-1/2 z-10 hidden aspect-4/5 w-36 rounded-sm object-cover @min-[48rem]/section:block"
			/>
		{/if}
	{/if}
{/snippet}

{#snippet rowLink(id: string, text: string, size: string)}
	<a
		{href}
		class="decoration-1 underline-offset-4 outline-none group-hover:underline focus-visible:underline {size}"
		onfocus={follow(id)}
	>
		{text}
	</a>
{/snippet}

{#snippet topicList()}
	<ol class="border-t border-b {rule}">
		{#each topicRows as topic, index (topic.id)}
			<li
				class="group gap-x-lg gap-y-md relative grid items-start border-t first:border-t-0 {rule} {topicCols} {rowPad} {highlight(
					topic.id
				)}"
				onpointerenter={follow(topic.id)}
			>
				<span class="pt-sm font-mono text-sm tabular-nums {quiet}">{pad(index + 1)}</span>
				<div class="gap-sm flex min-w-0 flex-col">
					<h3 class="gen-display leading-tight tracking-tight {topicSize}">
						{@render rowLink(topic.id, topic.name, '')}<sup
							aria-hidden="true"
							class="ms-xs align-super font-mono text-xs font-normal tracking-normal {quiet}"
						>
							{topic.count}
						</sup><span class="sr-only">, {topic.count} stories</span>
					</h3>
					<p class="max-w-sm text-sm text-pretty {quiet}">{topic.description}</p>
				</div>
				{#if full}
					<ul
						class="gap-xs @min-[48rem]/section:pt-sm col-start-2 flex flex-col text-sm font-medium @min-[48rem]/section:col-start-auto"
						aria-label="Recent in {topic.name}"
					>
						{#each topic.recent as title (title)}
							<li class="text-pretty">{title}</li>
						{/each}
					</ul>
				{/if}
				<span
					aria-hidden="true"
					class="gen-mobile-hidden border-neutral-muted mt-xs grid size-9 place-items-center rounded-full border transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
				>
					{@render arrowUpRightIcon()}
				</span>
				{@render peek(topic.id)}
			</li>
		{/each}
	</ol>
{/snippet}

{#snippet honourList()}
	<ol class="border-t border-b {rule}">
		{#each honourRows as honour, index (honour.id)}
			<li
				class="group gap-x-lg gap-y-xs relative grid items-baseline border-t first:border-t-0 {rule} {honourCols} {rowPad} {highlight(
					honour.id
				)}"
				onpointerenter={follow(honour.id)}
			>
				<span class="font-mono text-sm tabular-nums {quiet}">{honour.year}</span>
				<div class="gap-xs flex min-w-0 flex-col">
					<h3
						class="gen-display leading-tight tracking-tight text-balance {honourSize(index === 0)}"
					>
						{@render rowLink(honour.id, honour.title, '')}
					</h3>
					{#if !full}<span class="text-sm {quiet}">{honour.issuer} · {honour.note}</span>{/if}
				</div>
				{#if full}
					<div class="gap-xs col-start-2 flex flex-col @min-[48rem]/section:col-start-auto">
						<span class="text-sm font-medium">{honour.issuer}</span>
						<span class="text-sm {quiet}">{honour.note}</span>
					</div>
				{/if}
				{@render peek(honour.id)}
			</li>
		{/each}
	</ol>
{/snippet}

{#snippet archiveList()}
	<div class="border-t border-b {rule}">
		{#each years as year, yearIndex (year)}
			<section
				aria-label="Issues from {year}"
				class="gap-x-lg grid grid-cols-1 border-t first:border-t-0 {rule} @min-[48rem]/section:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]"
			>
				<h3
					class="gen-display pt-lg text-4xl leading-none tabular-nums @min-[48rem]/section:text-5xl {yearIndex ===
					0
						? ''
						: quiet}"
				>
					{year}
				</h3>
				<ol>
					{#each archiveRows.filter((entry) => entry.year === year) as entry (entry.id)}
						<li
							class="group gap-x-lg relative grid items-baseline border-t first:border-t-0 {rule} {archiveCols} {rowPad} {highlight(
								entry.id
							)}"
							onpointerenter={follow(entry.id)}
						>
							<span class="font-mono text-sm tabular-nums {quiet}">No. {entry.number}</span>
							<!-- Issue titles set in the display face, as topics and honours do: in a serif kit
							     a sans title would outweigh the serif heading above it. -->
							<span
								class="gen-display min-w-0 text-lg font-medium text-balance @min-[48rem]/section:text-xl"
							>
								{@render rowLink(entry.id, entry.title, '')}
							</span>
							{#if full}
								<span class="gen-mobile-hidden text-sm {quiet}">{entry.editor}</span>
							{/if}
							<span class="text-end font-mono text-sm tabular-nums {quiet}">{entry.date}</span>
							{@render peek(entry.id)}
						</li>
					{/each}
				</ol>
			</section>
		{/each}
	</div>
{/snippet}

{#snippet listing()}
	{#if kind === 'topics'}
		{@render topicList()}
	{:else if kind === 'honours'}
		{@render honourList()}
	{:else}
		{@render archiveList()}
	{/if}
{/snippet}

{#snippet stats()}
	<dl class="gap-x-layout-lg gap-y-md flex flex-wrap {center ? 'justify-center' : ''}">
		{#each copy.summary as item (item.label)}
			<div class="gap-xs flex flex-col-reverse {center ? 'items-center' : ''}">
				<dt class={micro}>{item.label}</dt>
				<dd class="gen-display text-3xl leading-none font-semibold tabular-nums">{item.value}</dd>
			</div>
		{/each}
	</dl>
{/snippet}

{#snippet heading(stacked: boolean)}
	<div
		class="{headline === 'h3' ? 'gap-lg' : 'gap-xl'} flex flex-col {center
			? 'items-center text-center'
			: 'items-start'}"
	>
		<span class={micro}>{copy.label}</span>
		<Heading
			as="h2"
			class="gen-heading"
			size={headline}
			weight="bold"
			balanced
			align={center ? 'center' : 'left'}
		>
			{copy.title}
		</Heading>
		<p class="max-w-2xl text-base text-balance {quiet}">{copy.body}</p>
		{#if summary && stacked}
			<div class="pt-md">{@render stats()}</div>
		{/if}
	</div>
{/snippet}

{#snippet sidePanel()}
	{#if activeEntry}
		<figure
			class="gap-md @min-[48rem]/section:top-layout-lg flex flex-col @min-[48rem]/section:sticky"
		>
			<img
				src={photoOf(activeEntry.photo[0], activeEntry.photo[1])}
				alt="Photograph for {activeEntry.label}"
				class="aspect-4/5 w-full rounded-sm object-cover"
			/>
			<figcaption class="gap-xs flex flex-col">
				<span class="text-base font-medium text-balance">{activeEntry.label}</span>
				<span class="text-sm text-pretty {quiet}">{activeEntry.caption}</span>
			</figcaption>
		</figure>
	{/if}
{/snippet}

<SectionShell {tone} {density} label={copy.title}>
	{#if side}
		<div class="gen-grid items-start">
			<div
				class="gen-col @min-[48rem]/section:top-layout-lg self-start @min-[48rem]/section:sticky"
				style:--gen-span={4}
			>
				{@render heading(true)}
			</div>
			<div class="gen-col" style:--gen-span={8} style:--gen-start={5}>
				{@render listing()}
			</div>
		</div>
	{:else}
		<div class="gen-flow">
			{#if center || !summary}
				{@render heading(true)}
			{:else}
				<div
					class="gap-lg flex flex-col @min-[48rem]/section:flex-row @min-[48rem]/section:items-end @min-[48rem]/section:justify-between"
				>
					{@render heading(false)}
					<div class="shrink-0">{@render stats()}</div>
				</div>
			{/if}
			{#if preview === 'side'}
				<div class="gen-grid items-start">
					<div class="gen-col" style:--gen-span={8}>{@render listing()}</div>
					<div
						class="gen-col gen-mobile-hidden self-stretch"
						style:--gen-span={4}
						style:--gen-start={9}
					>
						{@render sidePanel()}
					</div>
				</div>
			{:else}
				{@render listing()}
			{/if}
		</div>
	{/if}
</SectionShell>

<style>
	/* The followed row's fill reaches a step past its text on both sides. */
	.index-fill {
		box-shadow:
			calc(-1 * var(--space-sm)) 0 0 0 var(--color-surface-recessed),
			var(--space-sm) 0 0 0 var(--color-surface-recessed);
	}
	/* The hover peek rises in beside the row the pointer or keyboard is on. */
	.index-peek {
		opacity: 0;
		transform: translateY(-50%) scale(0.95) rotate(-2deg);
		transition:
			opacity 160ms ease,
			transform 200ms ease;
	}
	:global(.group:hover) > .index-peek,
	:global(.group:focus-within) > .index-peek {
		opacity: 1;
		transform: translateY(-50%) scale(1) rotate(-2deg);
	}
	@media (prefers-reduced-motion: reduce) {
		.index-peek {
			transition: none;
		}
	}
</style>
