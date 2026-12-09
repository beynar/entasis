<script lang="ts">
	import { resolve } from '$app/paths';
	import { Avatar } from 'entasis/avatar';
	import { Card } from 'entasis/card';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { trophyIconFill } from 'entasis/icons/trophy';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf, testimonials } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { voices } from '../testimonial/copy.js';
	import { outcomes, wallCopy, type Outcome } from './copy.js';
	import { logoMarks, markForRole, type LogoMark } from './marks.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Layout = 'grid' | 'ruled' | 'brick' | 'spotlight' | 'table';
	type Caption = 'none' | 'metric' | 'quote' | 'award' | 'year';
	interface Entry {
		mark: LogoMark;
		outcome?: Outcome;
	}

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const side = $derived(params.header === 'side');
	const center = $derived(params.header === 'center');
	const columns = $derived(Number(params.columns));
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const caption = $derived(params.caption as Caption);
	const captioned = $derived(caption !== 'none');
	// Metric and quote cells are large enough to carry their own story link; everything else
	// closes on one line under the wall.
	const cellLinks = $derived(caption === 'metric' || caption === 'quote');

	const entryOf = (mark: LogoMark): Entry => ({
		mark,
		outcome: outcomes.find((outcome) => outcome.company === mark.name)
	});
	// Captioned cells take the customers that have an outcome on file; bare marks take the deck.
	const roster = $derived<Entry[]>(
		captioned
			? outcomes.map((outcome) => ({
					outcome,
					mark: logoMarks.find((mark) => mark.name === outcome.company) ?? logoMarks[0]
				}))
			: logoMarks.map(entryOf)
	);
	// The featured customer is the one whose quote it carries; the other cells skip its mark.
	const featured = testimonials[0];
	const featuredMark = markForRole(featured.role) ?? logoMarks[0];
	// A wall fills two rows; bricks drop one from the offset row; the featured cell takes four.
	const entries = $derived(
		layout === 'table'
			? roster.slice(0, 6)
			: layout === 'brick'
				? roster.slice(0, columns * 2 - 1)
				: layout === 'spotlight'
					? roster.filter((entry) => entry.mark !== featuredMark).slice(0, columns * 2 - 4)
					: roster.slice(0, columns * 2)
	);

	// Two cells across on a phone; the full count only once each cell can hold a wordmark.
	const columnClasses: Record<number, string> = {
		3: '@min-[36rem]/section:grid-cols-3',
		4: '@min-[36rem]/section:grid-cols-2 @min-[48rem]/section:grid-cols-4',
		6: '@min-[36rem]/section:grid-cols-3 @min-[56rem]/section:grid-cols-6'
	};
	// Quotes and metrics need a cell to themselves on a phone.
	const phoneColumns = $derived(
		caption === 'quote' || caption === 'metric' ? 'grid-cols-1' : 'grid-cols-2'
	);
	// The featured cell spans two rows only once a third column sits beside it.
	const spotlightClasses: Record<number, string> = {
		3: 'col-span-full @min-[36rem]/section:col-span-2 @min-[36rem]/section:row-span-2',
		4: 'col-span-full @min-[48rem]/section:col-span-2 @min-[48rem]/section:row-span-2'
	};
	// Once the featured cell spans two rows its quote steps up, as a featured item's text does.
	const spotlightQuote: Record<number, string> = {
		3: '@min-[36rem]/section:text-xl',
		4: '@min-[48rem]/section:text-xl'
	};
	// Bricks lay every cell over two half-tracks, so a row can sit half a cell in. The phone
	// brick alternates two cells and one; the wide brick alternates the full count and one less.
	const brickTracks: Record<number, string> = {
		3: 'grid-cols-4 @min-[36rem]/section:grid-cols-6',
		4: 'grid-cols-4 @min-[48rem]/section:grid-cols-8',
		6: 'grid-cols-4 @min-[36rem]/section:grid-cols-6 @min-[56rem]/section:grid-cols-12'
	};
	const brickCell: Record<number, string> = {
		3: 'col-[var(--brick-sm)/span_2] @min-[36rem]/section:col-[var(--brick-lg)/span_2]',
		4: 'col-[var(--brick-sm)/span_2] @min-[48rem]/section:col-[var(--brick-lg)/span_2]',
		6: 'col-[var(--brick-sm)/span_2] @min-[36rem]/section:col-[var(--brick-md)/span_2] @min-[56rem]/section:col-[var(--brick-lg)/span_2]'
	};

	/** Start half-track of each cell when rows alternate `wide` and `wide - 1` cells, centring a short last row. */
	function brickStarts(count: number, wide: number) {
		const starts: number[] = [];
		for (let placed = 0, row = 0; placed < count; row += 1) {
			const inRow = Math.min(row % 2 === 0 ? wide : wide - 1, count - placed);
			for (let cell = 0; cell < inRow; cell += 1) starts.push(wide - inRow + cell * 2 + 1);
			placed += inRow;
		}
		return starts;
	}
	const bricks = $derived({
		sm: brickStarts(entries.length, 2),
		md: brickStarts(entries.length, 3),
		lg: brickStarts(entries.length, columns)
	});

	// Ruled cells: phone cells stay tight; the density lever takes over once the cells have room.
	const cellPad = $derived(
		density === 'compact'
			? 'p-lg'
			: density === 'comfortable'
				? 'p-lg @min-[48rem]/section:p-layout-md'
				: 'p-lg @min-[48rem]/section:p-xl'
	);
	const tableHeads: Record<Caption, string> = {
		none: '',
		metric: 'Outcome',
		quote: 'In their words',
		award: 'Recognition',
		year: 'Customer since'
	};
	// The ruled frame is painted in the section's own surface, so a backdrop never runs through it.
	const surface = $derived(tone === 'muted' ? 'bg-surface-recessed' : 'bg-surface');
	// A phone stacks metric and quote cells one per row: it keeps the first four.
	// Two-across cells keep four rows, and bricks their first two-one-two, so a six-across wall
	// does not become a column as tall as the page.
	const trim = (index: number) =>
		(caption === 'metric' || caption === 'quote') && index >= 4
			? 'gen-mobile-hidden'
			: index >= (layout === 'brick' ? 5 : 8)
				? '@max-[36rem]/section:hidden'
				: '';
	const micro = 'font-mono text-xs tracking-wide uppercase text-neutral/70';
	// Marks alone tile tightly as one wall; cells that carry a quote, a number or an award are cards
	// with text in them, so they take the section gutter every other card grid on the page uses.
	const cellGap = $derived(
		caption === 'metric' || caption === 'quote' || caption === 'award'
			? 'gap-(--gen-gutter)'
			: 'gap-md'
	);
	// The featured customer is pictured: the same portrait the testimonial sections show of them.
	const featuredPortrait = voices.find((voice) => voice.name === featured.name)?.portrait;
</script>

{#snippet mark(logo: LogoMark, large = false)}
	<span
		class="gap-sm inline-flex items-center whitespace-nowrap {logo.type} {captioned
			? 'text-neutral'
			: 'text-neutral/70'} {large ? 'text-2xl' : columns === 6 ? 'text-base' : 'text-lg'}"
	>
		<span class="leading-none" aria-hidden="true">{@render logo.icon()}</span>
		{logo.name}
	</span>
{/snippet}

{#snippet storyLink(company: string)}
	<a
		href={resolve('/blocks/generative')}
		class="gap-xs text-neutral/75 hover:text-neutral inline-flex items-center text-sm font-medium underline-offset-4 hover:underline"
	>
		Read the {company} story<span aria-hidden="true">{@render arrowRightIcon()}</span>
	</a>
{/snippet}

{#snippet captionOf(entry: Entry)}
	{@const outcome = entry.outcome}
	{#if outcome}
		{#if caption === 'metric'}
			<div class="gap-xs flex flex-col">
				<span class="text-4xl leading-none font-semibold tracking-tight tabular-nums">
					{outcome.value}
				</span>
				<span class="text-neutral/70 text-sm text-pretty">{outcome.label}</span>
			</div>
		{:else if caption === 'quote'}
			<p class="text-base leading-snug font-medium text-pretty">“{outcome.quote}”</p>
		{:else if caption === 'award'}
			<p class="gap-sm text-neutral/70 flex items-start text-sm text-pretty">
				<span class="text-primary-readable mt-px leading-none" aria-hidden="true">
					{@render trophyIconFill()}
				</span>
				<!-- The year holds to the award's last word, so a wrap never opens a line on “· 2026”. -->
				<span><span class="text-neutral font-medium">{outcome.award}</span>&nbsp;·&nbsp;2026</span>
			</p>
		{:else if caption === 'year'}
			<span class={micro}>Since {outcome.since}</span>
		{/if}
	{/if}
{/snippet}

{#snippet cellBody(entry: Entry)}
	{#if !captioned}
		<div class="flex min-h-16 items-center justify-center">{@render mark(entry.mark)}</div>
	{:else if caption === 'year'}
		<div class="gap-md flex min-h-20 flex-col items-center justify-center text-center">
			{@render mark(entry.mark)}
			{@render captionOf(entry)}
		</div>
	{:else}
		<!-- The caption hangs from the mark, so numbers and quotes start on one line across a row
		     whatever their labels wrap to; only the story link drops to the cell's foot. -->
		<div class="gap-layout-md flex h-full flex-col">
			{@render mark(entry.mark)}
			<div class="gap-lg flex flex-1 flex-col">
				{@render captionOf(entry)}
				{#if cellLinks}<div class="mt-auto">{@render storyLink(entry.mark.name)}</div>{/if}
			</div>
		</div>
	{/if}
{/snippet}

{#snippet cell(entry: Entry)}
	{#if cards === 'ghost'}
		<div class="h-full {captioned && caption !== 'year' ? 'py-md' : ''}">
			{@render cellBody(entry)}
		</div>
	{:else}
		<Card
			variant={cards}
			{density}
			class="h-full"
			theme={{ content: { base: 'flex flex-1 flex-col justify-center' } }}
		>
			{@render cellBody(entry)}
		</Card>
	{/if}
{/snippet}

{#snippet closing()}
	{#if !cellLinks && layout !== 'table'}
		<p class="text-neutral/70 text-sm text-pretty {center ? 'text-center' : ''}">
			{caption === 'award' ? wallCopy.awards : wallCopy.more}
			<a
				href={resolve('/blocks/generative')}
				class="gap-xs inline-flex items-center font-medium hover:underline {tone === 'tint'
					? 'text-primary-muted-readable'
					: 'text-primary-readable'}"
			>
				{caption === 'award' ? 'See every winner' : wallCopy.explore}<span aria-hidden="true">
					{@render arrowRightIcon()}
				</span>
			</a>
		</p>
	{/if}
{/snippet}

{#snippet table()}
	<table class="w-full border-collapse text-start">
		<thead>
			<tr class="border-neutral-muted border-b">
				<th scope="col" class="pb-md pe-lg text-start font-normal {micro}">Customer</th>
				<th scope="col" class="gen-mobile-hidden pb-md pe-lg text-start font-normal {micro}">
					Industry
				</th>
				{#if captioned}
					<th scope="col" class="pb-md pe-lg text-start font-normal {micro}">
						{tableHeads[caption]}
					</th>
				{/if}
				<th scope="col" class="pb-md text-end font-normal {micro}">
					<span class="sr-only">Story</span>
				</th>
			</tr>
		</thead>
		<tbody>
			{#each entries as entry (entry.mark.name)}
				<tr class="border-neutral-muted border-b align-middle">
					<td class="py-lg pe-lg">{@render mark(entry.mark)}</td>
					<td class="gen-mobile-hidden py-lg pe-lg text-neutral/70 text-sm">
						{entry.outcome?.sector}
					</td>
					{#if captioned}
						<td class="py-lg pe-lg">
							{#if caption === 'metric' && entry.outcome}
								<span class="gap-sm flex flex-wrap items-baseline">
									<span class="text-2xl leading-none font-semibold tracking-tight tabular-nums">
										{entry.outcome.value}
									</span>
									<span class="gen-mobile-hidden text-neutral/70 text-sm">
										{entry.outcome.label}
									</span>
								</span>
							{:else if caption === 'year'}
								<span class="text-sm tabular-nums">{entry.outcome?.since}</span>
							{:else}
								{@render captionOf(entry)}
							{/if}
						</td>
					{/if}
					<td class="py-lg text-end">
						<a
							href={resolve('/blocks/generative')}
							class="text-neutral/75 hover:text-neutral gap-xs inline-flex items-center text-sm font-medium whitespace-nowrap underline-offset-4 hover:underline"
						>
							<span class="gen-mobile-hidden">Story</span><span class="sr-only">
								{entry.mark.name} story
							</span><span aria-hidden="true">{@render arrowRightIcon()}</span>
						</a>
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/snippet}

{#snippet wall()}
	<div class="gap-xl flex flex-col {center ? 'items-center' : 'items-start'}">
		{#if layout === 'table'}
			{@render table()}
		{:else if layout === 'ruled'}
			<!-- Hairline cells: each cell rules its end and bottom edges one pixel past itself, so the
			     frame clips the outer ones onto its own border and every line is drawn once. -->
			<ul
				aria-label="Customers"
				class="border-neutral-muted grid w-full overflow-hidden rounded-lg border {surface} {phoneColumns} {columnClasses[
					columns
				]}"
			>
				{#each entries as entry, index (entry.mark.name)}
					<li
						class="border-neutral-muted -me-px -mb-px min-w-0 border-e border-b {cellPad} {trim(
							index
						)}"
					>
						{@render cellBody(entry)}
					</li>
				{/each}
			</ul>
		{:else if layout === 'brick'}
			<ul aria-label="Customers" class="gap-md grid w-full {brickTracks[columns]}">
				{#each entries as entry, index (entry.mark.name)}
					<li
						class="min-w-0 {brickCell[columns]} {trim(index)}"
						style:--brick-sm={bricks.sm[index]}
						style:--brick-md={bricks.md[index]}
						style:--brick-lg={bricks.lg[index]}
					>
						{@render cell(entry)}
					</li>
				{/each}
			</ul>
		{:else}
			<ul
				aria-label="Customers"
				class="{cellGap} grid w-full {phoneColumns} {columnClasses[columns]}"
			>
				{#if layout === 'spotlight'}
					<li class="min-w-0 {spotlightClasses[columns]}">
						<Card
							variant={cards === 'ghost' ? 'outline' : cards}
							{density}
							elevation={2}
							class="h-full"
							theme={{ content: { base: 'flex flex-1 flex-col' } }}
						>
							<figure class="gap-lg flex flex-1 flex-col">
								{@render mark(featuredMark, true)}
								<blockquote class="text-lg text-pretty {spotlightQuote[columns]}">
									<p>“{featured.quote}”</p>
								</blockquote>
								<figcaption class="gap-md mt-auto flex items-center">
									<Avatar
										name={featured.name}
										src={featuredPortrait === undefined
											? undefined
											: photoOf('portrait', featuredPortrait)}
										alt=""
										size={kit.size}
									/>
									<div class="flex min-w-0 flex-col">
										<span class="text-sm font-semibold">{featured.name}</span>
										<span class="text-neutral/70 text-sm">{featured.role}</span>
									</div>
								</figcaption>
							</figure>
						</Card>
					</li>
				{/if}
				{#each entries as entry, index (entry.mark.name)}
					<li class="min-w-0 {trim(index)}">{@render cell(entry)}</li>
				{/each}
			</ul>
		{/if}
		{@render closing()}
	</div>
{/snippet}

{#snippet header()}
	<SectionHeader
		align={center ? 'center' : 'start'}
		headline={params.headline as Headline}
		eyebrow={side ? wallCopy.eyebrow : undefined}
		title={wallCopy.title}
		body={wallCopy.body}
	/>
{/snippet}

<SectionShell {tone} {density} label="Customers">
	{#if side}
		<div class="gen-grid items-start">
			<!-- The heading holds still beside a tall wall or table while it scrolls past. -->
			<div
				class="gen-col @min-[48rem]/section:top-layout-lg self-start @min-[48rem]/section:sticky"
				style:--gen-span={4}
			>
				{@render header()}
			</div>
			<div class="gen-col" style:--gen-span={8} style:--gen-start={5}>
				{@render wall()}
			</div>
		</div>
	{:else}
		<div class="gen-flow">
			{@render header()}
			{@render wall()}
		</div>
	{/if}
</SectionShell>
