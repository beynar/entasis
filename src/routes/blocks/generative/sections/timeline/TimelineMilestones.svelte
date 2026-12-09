<script lang="ts">
	import { Chip } from 'entasis/chip';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { useSectionKit, useSectionTone } from '../sectionKit.js';
	import { milestoneSets, timelineHeaders, type Milestone, type MilestoneSubject } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'ruler' | 'ledger' | 'vertical' | 'alternating');
	const subject = $derived(params.subject as MilestoneSubject);
	const intro = $derived(params.intro as 'top' | 'side' | 'sticky');
	const beside = $derived(intro !== 'top');
	const center = $derived(!beside && params.align === 'center');
	const withPhoto = $derived(params.media === 'photo');
	const header = $derived(timelineHeaders[subject]);
	// Fewer milestones drop from the middle of the story: the first and the latest always stay.
	const items = $derived.by(() => {
		const all = milestoneSets[subject];
		const count = Number(params.count);
		if (count >= all.length) return all;
		const skip = count === 5 ? [1] : [1, 4];
		return all.filter((_, index) => !skip.includes(index));
	});
	const toneOf = useSectionTone();
	// The chip on the latest milestone steps off a tint band the way the section eyebrow does.
	const chipVariant = $derived(toneOf() === 'tint' && kit.chip === 'soft' ? 'outline' : kit.chip);
	const chipColor = $derived(
		toneOf() === 'tint' && chipVariant === 'outline' ? 'neutral' : kit.accent
	);
	const accentInk = $derived(
		tone === 'tint' ? 'text-primary-muted-readable' : 'text-primary-readable'
	);
	// What a ruler or ledger sets large: the count, the version, or the role.
	const big = (item: Milestone) => (subject === 'career' ? item.title : item.value);
	const small = (item: Milestone) =>
		subject === 'career'
			? `${item.value} · ${item.unit}`
			: subject === 'product'
				? item.title
				: item.unit;
	const bigSize = $derived(
		subject === 'company'
			? items.length >= 6
				? 'text-4xl'
				: 'text-4xl @min-[72rem]/section:text-5xl'
			: subject === 'product'
				? 'text-3xl'
				: layout === 'ruler'
					? // A role across a ruler's narrow columns keeps to one line: a title's step there.
						items.length >= 6
						? 'text-base'
						: 'text-lg'
					: // Beside a ledger's date column a phone sets a role a step smaller, on one line.
						'text-lg @min-[40rem]/section:text-xl'
	);
	const rulerColumns: Record<number, string> = {
		4: '@min-[40rem]/section:grid-cols-2 @min-[56rem]/section:grid-cols-4',
		5: '@min-[40rem]/section:grid-cols-2 @min-[56rem]/section:grid-cols-5',
		6: '@min-[40rem]/section:grid-cols-3 @min-[64rem]/section:grid-cols-6'
	};
	// Below the full row each step draws its own stub of the line instead.
	const rulerStub: Record<number, string> = {
		4: '@min-[56rem]/section:hidden',
		5: '@min-[56rem]/section:hidden',
		6: '@min-[64rem]/section:hidden'
	};
	const rulerLine: Record<number, string> = {
		4: '@min-[56rem]/section:block',
		5: '@min-[56rem]/section:block',
		6: '@min-[64rem]/section:block'
	};
</script>

{#snippet dot(latest: boolean)}
	<span
		class="relative grid size-4 shrink-0 place-items-center rounded-full {latest
			? 'bg-primary/25'
			: ''}"
		aria-hidden="true"
	>
		<span
			class="size-2.5 rounded-full {latest
				? 'bg-primary'
				: 'bg-surface ring-primary/60 ring-2 ring-inset'}"
		></span>
	</span>
{/snippet}

{#snippet latestChip()}
	<Chip size="small" variant={chipVariant} color={chipColor}>{header.latest}</Chip>
{/snippet}

{#snippet label(item: Milestone, latest: boolean, across = false)}
	<!-- Across from its large date, a story keeps the date for screen readers only: the year
	     would otherwise read twice on one row. -->
	<span
		class="gap-sm flex min-h-5 flex-wrap items-center {across
			? '@min-[48rem]/section:min-h-0'
			: ''}"
	>
		<span
			class="text-neutral/70 font-mono text-xs tracking-widest uppercase {across
				? '@min-[48rem]/section:sr-only'
				: ''}"
		>
			{item.when}
		</span>
		{#if latest}{@render latestChip()}{/if}
	</span>
{/snippet}

{#snippet figure(item: Milestone, latest: boolean, chip: boolean)}
	<!-- In a wide ledger the caption moves beside its figure, so each step reads as one row; the
	     captions share one column, so their left edges line up whatever the figure's width. -->
	<div
		class="gap-sm flex flex-col @min-[40rem]/ledger:grid @min-[40rem]/ledger:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] @min-[40rem]/ledger:items-baseline @min-[40rem]/ledger:gap-(--gen-gutter)"
	>
		<div class="gap-x-sm gap-y-xs flex flex-wrap items-baseline">
			<!-- Counts and versions are display numerals, in lining figures so a classic face does not
			     drop them to old-style; a role is a title, set at a title's tracking. -->
			<span
				class="{bigSize} leading-tight font-semibold text-balance tabular-nums {subject === 'career'
					? 'tracking-tight'
					: 'gen-display tracking-tighter lining-nums'} {latest ? accentInk : ''}"
			>
				{big(item)}
			</span>
			<span class="text-neutral/70 text-sm">{small(item)}</span>
			{#if chip}<span class="self-center">{@render latestChip()}</span>{/if}
		</div>
		<p class="text-neutral/70 max-w-xs text-sm text-pretty">{item.caption}</p>
	</div>
{/snippet}

{#snippet photo(item: Milestone, ratio: string)}
	<div class="bg-surface-recessed overflow-hidden rounded-md {ratio}">
		<img
			src={photoOf(item.photo.subject, item.photo.index)}
			alt={item.photo.alt}
			loading="lazy"
			class="size-full object-cover"
		/>
	</div>
{/snippet}

{#snippet story(item: Milestone, latest: boolean, end: boolean, photoClass = '', across = false)}
	<!-- A milestone told as a short story: its date, its title, the figure, and a caption. -->
	<div
		class="gap-md flex flex-col {end
			? '@min-[48rem]/section:items-end @min-[48rem]/section:text-end'
			: 'items-start'}"
	>
		<!-- The date heads its title and the figure heads its caption, each a step apart, so the
		     story reads as two pairs rather than four lines at one spacing. -->
		<div class="gap-xs flex flex-col {end ? '@min-[48rem]/section:items-end' : 'items-start'}">
			{@render label(item, latest, across)}
			<h3 class="text-lg font-semibold tracking-tight text-balance">{item.title}</h3>
		</div>
		<div class="gap-xs flex flex-col {end ? '@min-[48rem]/section:items-end' : 'items-start'}">
			{#if subject === 'product'}
				<Chip size="small" variant="outline" color="neutral">{item.value} · {item.unit}</Chip>
			{:else}
				<span class="text-sm font-medium {accentInk}">
					{subject === 'career' ? `${item.value} · ${item.unit}` : `${item.value} ${item.unit}`}
				</span>
			{/if}
			<p class="text-neutral/70 max-w-md text-sm text-pretty">{item.caption}</p>
		</div>
		{#if withPhoto}
			<div class="w-full max-w-md {photoClass}">{@render photo(item, 'aspect-video')}</div>
		{/if}
	</div>
{/snippet}

{#snippet heading()}
	<SectionHeader
		align={center ? 'center' : 'start'}
		headline={params.headline as Headline}
		eyebrow={header.eyebrow}
		title={header.title}
		body={header.body}
	/>
{/snippet}

{#snippet track()}
	{#if layout === 'ruler'}
		<!-- One rule runs under every step; tick marks between them give it the feel of a ruler. -->
		<ol
			class="relative grid grid-cols-1 gap-y-(--gen-gap) {rulerColumns[
				items.length
			]} gap-x-(--gen-gutter)"
		>
			<span
				class="ruler absolute inset-x-0 top-2 hidden h-2 -translate-y-1/2 {rulerLine[items.length]}"
				aria-hidden="true"
			></span>
			{#each items as item, index (item.when)}
				{@const latest = index === items.length - 1}
				<li class="gap-lg relative flex flex-col">
					<div class="gap-md flex items-center">
						{@render dot(latest)}
						<span class="bg-primary/25 h-px flex-1 {rulerStub[items.length]}" aria-hidden="true"
						></span>
					</div>
					<!-- The date labels its figure from a step above it, closer than the dot is. -->
					<div class="gap-sm flex flex-col">
						{@render label(item, latest)}
						{@render figure(item, latest, false)}
					</div>
					{#if withPhoto}{@render photo(item, 'aspect-4/3')}{/if}
				</li>
			{/each}
		</ol>
	{:else if layout === 'ledger'}
		<!-- A ledger: dates in their own column, the line beside them, the figure after. -->
		<ol class="@container/ledger flex flex-col">
			{#each items as item, index (item.when)}
				{@const latest = index === items.length - 1}
				<li
					class="gap-x-lg grid {subject === 'career'
						? 'grid-cols-[6.5rem_auto_minmax(0,1fr)]'
						: 'grid-cols-[4.5rem_auto_minmax(0,1fr)]'}"
				>
					<span class="text-neutral/70 pt-px font-mono text-xs tracking-widest uppercase">
						{item.when}
					</span>
					<div class="flex flex-col items-center">
						{@render dot(latest)}
						{#if index < items.length - 1}
							<span class="bg-primary/25 my-xs w-px flex-1" aria-hidden="true"></span>
						{/if}
					</div>
					<!-- The latest step's chip rides beside its figure, so every row starts on its dot. -->
					<div class={index < items.length - 1 ? 'pb-layout-md' : ''}>
						{@render figure(item, latest, latest)}
					</div>
				</li>
			{/each}
		</ol>
	{:else if layout === 'vertical'}
		<!-- A dot timeline: one line down the start edge, a short story at every dot. -->
		<ol class="flex flex-col">
			{#each items as item, index (item.when)}
				{@const latest = index === items.length - 1}
				<li class="gap-x-lg grid grid-cols-[auto_minmax(0,1fr)]">
					<div class="pt-xs flex flex-col items-center">
						{@render dot(latest)}
						{#if index < items.length - 1}
							<span class="bg-primary/25 my-xs w-px flex-1" aria-hidden="true"></span>
						{/if}
					</div>
					<div class={index < items.length - 1 ? 'pb-layout-md' : ''}>
						{@render story(item, latest, false)}
					</div>
				</li>
			{/each}
		</ol>
	{:else}
		<!-- Alternating: the line runs down the middle and the stories take turns on either side,
		     each across from its large date. A phone keeps the line at the start edge. -->
		<ol class="relative flex flex-col">
			<span
				class="bg-primary/25 absolute inset-y-0 start-2 w-px @min-[48rem]/section:start-1/2"
				aria-hidden="true"
			></span>
			{#each items as item, index (item.when)}
				{@const latest = index === items.length - 1}
				{@const flip = index % 2 === 1}
				<li
					class="gap-x-lg relative grid grid-cols-[auto_minmax(0,1fr)] @min-[48rem]/section:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @min-[48rem]/section:gap-x-(--gen-gutter) {index <
					items.length - 1
						? 'pb-layout-md'
						: ''}"
				>
					<!-- Across from each story: its large date and, with pictures, the picture, so neither
					     side of the line stands empty. A phone keeps the picture in the story. -->
					<div
						class="gap-lg hidden flex-col @min-[48rem]/section:flex {flip
							? '@min-[48rem]/section:col-start-3 @min-[48rem]/section:items-start'
							: '@min-[48rem]/section:col-start-1 @min-[48rem]/section:items-end @min-[48rem]/section:text-end'} @min-[48rem]/section:row-start-1"
						aria-hidden="true"
					>
						<span
							class="gen-display text-5xl leading-none font-semibold tracking-tighter lining-nums tabular-nums {latest
								? accentInk
								: 'text-neutral/70'}"
						>
							{subject === 'career'
								? item.when.split(' ')[0]
								: subject === 'product'
									? item.value
									: item.when}
						</span>
						{#if withPhoto}
							<div class="w-full max-w-md">{@render photo(item, 'aspect-video')}</div>
						{/if}
					</div>
					<div class="pt-xs col-start-1 row-start-1 @min-[48rem]/section:col-start-2">
						{@render dot(latest)}
					</div>
					<div
						class="col-start-2 row-start-1 {flip
							? '@min-[48rem]/section:col-start-1'
							: '@min-[48rem]/section:col-start-3'}"
					>
						{@render story(
							item,
							latest,
							flip,
							'@min-[48rem]/section:hidden',
							subject === 'company'
						)}
					</div>
				</li>
			{/each}
		</ol>
	{/if}
{/snippet}

<SectionShell {tone} {density} label="Milestones">
	{#if beside}
		<div class="gen-grid">
			<div
				class="gen-col gap-xl flex flex-col self-start {intro === 'sticky'
					? '@min-[48rem]/section:top-layout-lg @min-[48rem]/section:sticky'
					: ''}"
				style:--gen-span={5}
			>
				{@render heading()}
				{#if intro === 'sticky'}
					<div
						class="bg-surface-recessed hidden aspect-4/3 overflow-hidden rounded-lg @min-[48rem]/section:block"
					>
						<img
							src={photoOf('workplace', 3)}
							alt="The Meridian studio, a bright room with a staircase and long desks"
							loading="lazy"
							class="size-full object-cover"
						/>
					</div>
				{/if}
			</div>
			<div class="gen-col" style:--gen-span={6} style:--gen-start={7}>{@render track()}</div>
		</div>
	{:else}
		<div class="gen-flow">
			{@render heading()}
			<!-- A ledger or a dot timeline reads down one column: under a full-width heading it keeps
			     a reading measure, so a caption never drifts to the far edge of the page. -->
			<div
				class={layout === 'ledger' || layout === 'vertical'
					? `w-full max-w-3xl ${center ? 'mx-auto' : ''}`
					: ''}
			>
				{@render track()}
			</div>
		</div>
	{/if}
</SectionShell>

<style>
	/* A hairline with a minor tick every 1.5rem and the primary role at low strength, so it reads on
	   every tone the section allows. */
	.ruler {
		background:
			linear-gradient(var(--color-primary), var(--color-primary)) center / 100% 1px no-repeat,
			repeating-linear-gradient(to right, var(--color-primary) 0 1px, transparent 1px 1.5rem);
		opacity: 0.3;
		mask-image: linear-gradient(to right, black 85%, transparent);
	}
</style>
