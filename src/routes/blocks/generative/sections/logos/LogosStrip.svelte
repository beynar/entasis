<script lang="ts">
	import { Marquee } from 'entasis/marquee';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { stripCopy } from './copy.js';
	import { backerMarks, logoMarks, pressMarks, type WordMark } from './marks.js';

	let { params }: { params: Params } = $props();

	type Layout = 'marks' | 'label' | 'title' | 'beside' | 'divided';
	type Cells = 'bare' | 'ruled' | 'boxed' | 'pills';
	type Subject = keyof typeof stripCopy;

	const tone = $derived(params.tone as Tone);
	const onBrand = $derived(tone === 'brand');
	const layout = $derived(params.layout as Layout);
	const beside = $derived(layout === 'beside' || layout === 'divided');
	const center = $derived(!beside && params.align === 'center');
	const marquee = $derived(params.motion === 'marquee');
	const double = $derived(params.rows === 2);
	const cells = $derived(params.cells as Cells);
	const subject = $derived(params.subject as Subject);
	const copy = $derived(stripCopy[subject]);
	const roster = $derived<WordMark[]>(
		subject === 'backers' ? backerMarks : subject === 'press' ? pressMarks : logoMarks
	);
	const accent = $derived(params.treatment === 'accent');

	// A static row holds what fits one line: six marks across, four cells or pills beside a label
	// (cells are wider than bare marks), five bare marks beside one. Backers' and mastheads' names
	// run longer than customers' wordmarks, so their rows hold one fewer. A marquee loops eight, or
	// six per row when two rows run against each other.
	const long = $derived(subject !== 'customers');
	const perRow = $derived.by(() => {
		if (marquee) return double ? 6 : 8;
		// Backers' pills carry their round, so fewer fit a line than customers' bare names.
		if (cells === 'pills') return subject === 'backers' ? (beside ? 3 : 4) : beside ? 4 : 6;
		// Two still rows of bare marks share a grid, so each mark gets a column of its own.
		if (cells === 'bare') return double ? (beside ? 4 : 5) : beside ? (long ? 4 : 5) : long ? 5 : 6;
		return beside ? 4 : long ? 5 : 6;
	});
	// A phone wraps a still band two across: it keeps three rows of marks (two of backers' wide
	// pills) rather than a column as tall as the page, and a grid of cells keeps whole rows.
	const phoneCap = $derived(
		cells === 'pills'
			? subject === 'backers'
				? 4
				: 6
			: cells === 'bare' && !double
				? 6
				: Math.min(6, Math.floor((perRow * (double ? 2 : 1)) / 2) * 2)
	);
	const phoneHidden = (index: number) => (index >= phoneCap ? '@max-[36rem]/section:hidden' : '');
	const rows = $derived(
		double ? [roster.slice(0, perRow), roster.slice(perRow, perRow * 2)] : [roster.slice(0, perRow)]
	);

	// Muted marks sit at the secondary-text step; accent marks take full ink and a primary glyph.
	const markInk = $derived(
		onBrand ? 'text-primary-contrast' : accent ? 'text-neutral' : 'text-neutral/70'
	);
	const glyphInk = $derived(
		accent ? (tone === 'tint' ? 'text-primary-muted-readable' : 'text-primary-readable') : ''
	);
	const labelInk = $derived(onBrand ? 'text-primary-contrast' : 'text-neutral/70');
	const ruleInk = $derived(onBrand ? 'border-primary-contrast/25' : 'border-neutral-muted');
	// Tiles and pills step one rung off the surface they sit on, never onto the same one.
	const fill = $derived(
		onBrand
			? 'bg-primary-contrast/10'
			: tone === 'muted' || tone === 'tint'
				? 'bg-surface'
				: 'bg-surface-recessed'
	);
	// On a tint a hairline vanishes: pills there are filled instead of outlined.
	const pillClass = $derived(
		tone === 'tint'
			? 'bg-surface'
			: `border ${onBrand ? 'border-primary-contrast/30' : 'border-neutral-muted'}`
	);
	// Still cells split the row evenly, so their marks stay one step smaller than drifting ones.
	const gridded = $derived(!marquee && (cells === 'ruled' || cells === 'boxed' || double));
	// Backers' and mastheads' long names (“Harbor Ventures”, “BUILD REVIEW”) fill a still cell
	// almost edge to edge at the step customers' marks take: theirs stay one step smaller.
	const markSize = $derived(
		cells === 'pills'
			? 'text-base'
			: gridded && long
				? 'text-sm @min-[36rem]/section:text-base'
				: beside || gridded
					? 'text-base @min-[48rem]/section:text-lg'
					: 'text-lg @min-[48rem]/section:text-xl'
	);
	const cellClass = $derived(
		cells === 'ruled'
			? `h-20 @min-[48rem]/section:h-24 ${marquee ? 'px-layout-md' : 'px-md'}`
			: cells === 'boxed'
				? `h-16 rounded-lg @min-[48rem]/section:h-20 ${marquee ? 'px-xl' : 'px-md'} ${fill}`
				: cells === 'pills'
					? `h-11 rounded-full px-lg ${pillClass}`
					: 'h-12'
	);
	// The marquee's one spacing value: ruled cells touch, tiles and pills keep a small gutter, bare
	// marks breathe on the layout scale. The list inside each copy reuses it, so the loop is seamless.
	const gap = $derived(
		cells === 'ruled'
			? '[--gap:0px]'
			: cells === 'bare'
				? '[--gap:var(--layout-space-lg)]'
				: '[--gap:var(--space-md)]'
	);
	// Static cells share a grid so two rows line up column for column; a phone keeps two across.
	const gridColumns: Record<number, string> = {
		4: 'grid-cols-2 @min-[48rem]/section:grid-cols-4',
		5: 'grid-cols-2 @min-[36rem]/section:grid-cols-3 @min-[48rem]/section:grid-cols-5',
		6: 'grid-cols-2 @min-[36rem]/section:grid-cols-3 @min-[56rem]/section:grid-cols-6'
	};
	const listLabel = $derived(
		subject === 'backers' ? 'Investors' : subject === 'press' ? 'Press' : 'Customers'
	);
</script>

{#snippet mark(item: WordMark)}
	<span
		class="gap-sm inline-flex items-center leading-none whitespace-nowrap {item.type} {markInk} {markSize}"
	>
		{#if item.icon}
			<span class="leading-none {glyphInk}" aria-hidden="true">{@render item.icon()}</span>
		{/if}
		{item.name}
	</span>
	{#if cells === 'pills' && item.note}
		<span class="text-xs font-medium whitespace-nowrap {labelInk}">{item.note}</span>
	{/if}
{/snippet}

{#snippet moving(marks: WordMark[], reverse: boolean)}
	<Marquee size="large" speed={double ? 'slow' : 'normal'} {reverse} class="w-full {gap}">
		<ul aria-label={listLabel} class="flex items-center gap-(--gap)">
			{#each marks as item (item.name)}
				<li
					class="gap-md flex shrink-0 items-center justify-center {cellClass} {cells === 'ruled'
						? `border-e ${ruleInk}`
						: ''}"
				>
					{@render mark(item)}
				</li>
			{/each}
		</ul>
	</Marquee>
{/snippet}

{#snippet still(marks: WordMark[])}
	{#if cells === 'bare' && !double}
		<!-- A wrapped line of bare marks keeps the same air above as beside, so a phone's rows do not
		     read as one crowded block. -->
		<ul
			aria-label={listLabel}
			class="gap-layout-md flex flex-wrap items-center {center
				? 'justify-center'
				: 'justify-start @min-[48rem]/section:justify-between'}"
		>
			{#each marks as item, index (item.name)}
				<li class="flex items-center {phoneHidden(index)}">{@render mark(item)}</li>
			{/each}
		</ul>
	{:else if cells === 'pills'}
		<ul
			aria-label={listLabel}
			class="gap-md flex flex-wrap items-center {center ? 'justify-center' : ''}"
		>
			{#each marks as item, index (item.name)}
				{#if double && index === perRow}
					<!-- Breaks the pills onto their second row. -->
					<li class="h-0 basis-full {phoneHidden(index)}" aria-hidden="true"></li>
				{/if}
				<li class="gap-md flex items-center {cellClass} {phoneHidden(index)}">
					{@render mark(item)}
				</li>
			{/each}
		</ul>
	{:else}
		<ul
			aria-label={listLabel}
			class="grid {gridColumns[perRow]} {cells === 'boxed' ? 'gap-md' : '-me-px -mb-px'}"
		>
			{#each marks as item, index (item.name)}
				<li
					class="flex min-w-0 items-center justify-center {cellClass} {cells === 'ruled'
						? `border-e border-b ${ruleInk}`
						: ''} {phoneHidden(index)}"
				>
					{@render mark(item)}
				</li>
			{/each}
		</ul>
	{/if}
{/snippet}

{#snippet band()}
	{#if marquee}
		<!-- A ruled band is one hairline strip: its rows share the rule between them. -->
		<div
			class="flex min-w-0 flex-col {cells === 'ruled'
				? `border-y ${ruleInk} divide-y ${onBrand ? 'divide-primary-contrast/25' : 'divide-neutral-muted'}`
				: 'gap-md'}"
		>
			{#each rows as marks, index (index)}
				{@render moving(marks, index === 1)}
			{/each}
		</div>
	{:else if cells === 'ruled'}
		<!-- Each cell rules its end and bottom edge; the band clips the outer ones onto its own rules. -->
		<div class="min-w-0 overflow-hidden border-y {ruleInk}">
			{@render still(rows.flat())}
		</div>
	{:else}
		<div class="gap-md flex min-w-0 flex-col">
			{#if double && cells === 'bare'}
				<ul
					aria-label={listLabel}
					class="gap-y-lg gap-x-md grid {gridColumns[perRow]} items-center justify-items-center"
				>
					{#each rows.flat() as item, index (item.name)}
						<li class="flex h-12 items-center {phoneHidden(index)}">{@render mark(item)}</li>
					{/each}
				</ul>
			{:else}
				{@render still(rows.flat())}
			{/if}
		</div>
	{/if}
{/snippet}

<SectionShell {tone} density={params.density as SectionDensity} label={listLabel}>
	{#if beside}
		<div class="gen-grid items-center">
			<p
				class="gen-col max-w-xs text-base font-medium text-balance {labelInk}"
				style:--gen-span={3}
			>
				{copy.label}
			</p>
			<div
				class="gen-col min-w-0 {layout === 'divided'
					? `@min-[48rem]/section:ps-layout-lg @min-[48rem]/section:border-s ${ruleInk}`
					: ''}"
				style:--gen-span={9}
			>
				{@render band()}
			</div>
		</div>
	{:else}
		<div class="gen-flow">
			{#if layout === 'title'}
				<SectionHeader
					align={center ? 'center' : 'start'}
					headline={params.headline as Headline}
					title={copy.title}
					body={copy.body}
					{onBrand}
				/>
			{:else if layout === 'label'}
				<p class="text-sm font-medium text-balance {labelInk} {center ? 'text-center' : ''}">
					{copy.label}
				</p>
			{/if}
			{@render band()}
		</div>
	{/if}
</SectionShell>
