<script lang="ts">
	import { resolve } from '$app/paths';
	import { Accordion } from 'entasis/accordion';
	import { arrowUpRightIcon } from 'entasis/icons/arrowUpRight';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { awards, awardsCopy, type Award } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Layout = 'table' | 'list' | 'index';
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const withProject = $derived(Number(params.columns) === 4);
	const withLogo = $derived(params.logo === true);
	const preview = $derived(params.preview as 'none' | 'hover' | 'side');
	const sticky = $derived(params.header === 'sticky');
	const grouped = $derived(params.group === 'year');
	const onBrand = $derived(tone === 'brand');

	const quiet = $derived(onBrand ? 'text-primary-contrast' : 'text-neutral/70');
	const rule = $derived(onBrand ? 'border-primary-contrast/25' : 'border-neutral-muted');
	const tileFill = $derived(
		onBrand
			? 'bg-primary-contrast/15 text-primary-contrast'
			: 'bg-primary-muted text-primary-muted-readable'
	);
	const micro = $derived(`font-mono text-xs tracking-wide uppercase ${quiet}`);
	// A side preview tints the active row, so its rows inset their text: the listing bleeds out by
	// the same inset, which keeps every line of text on the heading's edge and lets the tint and
	// the rules hang just past it.
	const inset = $derived(preview === 'side');
	// The active row steps off the band: a recessed band takes the base surface instead. On brand
	// colour any tint lightens the fill under white text below 4.5:1, so the row is outlined.
	const activeFill = $derived(
		onBrand
			? 'ring-1 ring-inset ring-primary-contrast/50'
			: tone === 'muted'
				? 'bg-surface'
				: 'bg-surface-recessed'
	);
	// The index sets its titles as display type, on the same step as the line boxes beside them.
	const line = 'text-2xl leading-tight @min-[48rem]/section:text-3xl';
	const display = `gen-display ${line} font-semibold tracking-tight`;

	const years = [...new Set(awards.map((award) => award.year))];
	const groups = years.map((year) => ({
		id: String(year),
		title: String(year),
		description: `${awards.filter((award) => award.year === year).length} awards`,
		awards: awards.filter((award) => award.year === year)
	}));

	// The side preview follows the row a pointer or the keyboard is on, and stays on the last one.
	let active = $state(awards[0].id);
	const activeAward = $derived(awards.find((award) => award.id === active) ?? awards[0]);
	const follow = (award: Award) => () => (active = award.id);

	// Grouped tables drop the year column: the column left last closes on the end edge instead, as
	// the year does, so the rows still end flush with the accordion's rules.
	// On a phone the project column hides and the issuer is left last: there it closes the row too.
	const lastCell = (last: boolean) =>
		last && grouped ? `text-end ${inset ? 'pe-sm' : ''}` : 'pe-lg text-start';
	const issuerCell = $derived(
		grouped && withProject
			? `${lastCell(false)} @max-[48rem]/section:text-end ${inset ? '@max-[48rem]/section:pe-sm' : '@max-[48rem]/section:pe-0'}`
			: lastCell(!withProject)
	);
	const issuerEnd = $derived(
		grouped ? (withProject ? '@max-[48rem]/section:justify-end' : 'justify-end') : ''
	);

	// Rows share one column template, so a table, a list and an index line up the same way.
	const template = $derived(
		layout === 'index'
			? 'grid-cols-[3rem_minmax(0,1fr)] @min-[48rem]/section:grid-cols-[4rem_minmax(0,1fr)_minmax(0,14rem)]'
			: 'grid-cols-[minmax(0,1fr)_auto]'
	);
</script>

{#snippet issuer(award: Award, end = '')}
	<span class="gap-sm flex items-center {end}">
		{#if withLogo}
			<span
				class="grid size-7 shrink-0 place-items-center rounded-sm text-base {tileFill}"
				aria-hidden="true"
			>
				{@render award.issuer.icon()}
			</span>
		{/if}
		<span class="text-sm {award.issuer.type}">{award.issuer.name}</span>
	</span>
{/snippet}

{#snippet hoverPreview(award: Award)}
	{#if preview === 'hover'}
		<img
			src={photoOf(award.photo[0], award.photo[1])}
			alt=""
			aria-hidden="true"
			loading="lazy"
			class="awards-peek pointer-events-none absolute end-[22%] top-1/2 z-10 hidden aspect-4/3 w-44 rounded-md object-cover shadow-lg @min-[48rem]/section:block"
		/>
	{/if}
{/snippet}

{#snippet titleLink(award: Award, size: string)}
	<a
		href={resolve('/blocks/generative')}
		class="decoration-1 underline-offset-4 outline-none group-hover:underline focus-visible:underline {size}"
		onfocus={follow(award)}
	>
		{award.title}
	</a>
{/snippet}

{#snippet table(rows: Award[])}
	<table class="w-full border-collapse text-start">
		<thead>
			<tr class="border-b {rule}">
				<th scope="col" class="pb-md pe-lg text-start font-normal {inset ? 'ps-sm' : ''} {micro}">
					Award
				</th>
				<th scope="col" class="pb-md font-normal {issuerCell} {micro}">Issuer</th>
				{#if withProject}
					<th scope="col" class="gen-mobile-hidden pb-md font-normal {lastCell(true)} {micro}">
						Project
					</th>
				{/if}
				{#if !grouped}
					<th scope="col" class="pb-md text-end font-normal {inset ? 'pe-sm' : ''} {micro}">
						Year
					</th>
				{/if}
			</tr>
		</thead>
		<tbody>
			{#each rows as award (award.id)}
				<tr
					class="group relative border-b {grouped ? 'last:border-b-0' : ''} {rule} {active ===
						award.id && preview === 'side'
						? activeFill
						: ''}"
					onpointerenter={follow(award)}
				>
					<td class="py-lg pe-lg align-middle font-medium text-pretty {inset ? 'ps-sm' : ''}">
						{@render titleLink(award, 'text-base')}
						{@render hoverPreview(award)}
					</td>
					<td class="py-lg align-middle {issuerCell}">
						{@render issuer(award, issuerEnd)}
					</td>
					{#if withProject}
						<td class="gen-mobile-hidden py-lg align-middle text-sm {lastCell(true)} {quiet}">
							{award.project}
						</td>
					{/if}
					{#if !grouped}
						<td
							class="py-lg text-end align-middle text-sm tabular-nums {inset
								? 'pe-sm'
								: ''} {quiet}"
						>
							{award.year}
						</td>
					{/if}
				</tr>
			{/each}
		</tbody>
	</table>
{/snippet}

{#snippet rowsList(rows: Award[])}
	<!-- Grouped, the accordion rules each year off; the list adds no closing rule of its own. -->
	<ol class={grouped ? '' : `border-b ${rule}`}>
		{#each rows as award, index (award.id)}
			<li
				class="group gap-x-lg gap-y-xs relative grid border-t {rule} {template} {layout === 'index'
					? 'py-xl items-start'
					: 'py-lg items-center'} {active === award.id && preview === 'side'
					? activeFill
					: ''} {inset ? 'px-sm' : ''}"
				onpointerenter={follow(award)}
			>
				{#if layout === 'index'}
					<!-- The numeral and the issuer sit in a line box cut like the title's, so they share
					     its first baseline and its middle whatever face the kit sets titles in. -->
					<span class={display}>
						<span class="font-mono text-sm font-normal tracking-normal tabular-nums {quiet}">
							{String(index + 1).padStart(2, '0')}
						</span>
					</span>
					<div class="gap-xs flex min-w-0 flex-col">
						<span class="{display} text-balance">
							{@render titleLink(award, '')}
						</span>
						{#if withProject}<span class="text-sm {quiet}">{award.project}</span>{/if}
					</div>
					<div
						class="gap-xs col-start-2 flex flex-col @min-[48rem]/section:col-start-auto @min-[48rem]/section:items-end @min-[48rem]/section:text-end"
					>
						<span
							class="flex items-center @min-[48rem]/section:h-lh @min-[48rem]/section:text-3xl @min-[48rem]/section:leading-tight"
						>
							{@render issuer(award)}
						</span>
						{#if !grouped}<span class={micro}>{award.year}</span>{/if}
					</div>
				{:else}
					<div class="gap-xs flex min-w-0 flex-col">
						<!-- Titles follow the kit's heading face, as the cards' h3 titles do. -->
						<span class="gen-display text-lg leading-snug font-semibold text-balance">
							{@render titleLink(award, '')}
						</span>
						<!-- A narrow row stacks the project under its issuer, so no line starts on the dot. -->
						<span
							class="gap-x-xs gap-y-xs flex flex-col items-start @min-[30rem]/section:flex-row @min-[30rem]/section:flex-wrap @min-[30rem]/section:items-center"
						>
							{@render issuer(award)}
							{#if withProject}<span class="text-sm {quiet}">
									<span class="hidden @min-[30rem]/section:inline">· </span>{award.project}
								</span>{/if}
						</span>
					</div>
					<span class="gap-md flex items-center text-sm tabular-nums {quiet}">
						{#if !grouped}{award.year}{/if}
						<span
							aria-hidden="true"
							class="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
						>
							{@render arrowUpRightIcon()}
						</span>
					</span>
				{/if}
				{@render hoverPreview(award)}
			</li>
		{/each}
	</ol>
{/snippet}

{#snippet rows(list: Award[])}
	{#if layout === 'table'}
		{@render table(list)}
	{:else}
		{@render rowsList(list)}
	{/if}
{/snippet}

{#snippet listing()}
	{#if grouped}
		<Accordion
			items={groups}
			{density}
			size={kit.step(1)}
			headingLevel={3}
			defaultValue={[groups[0].id]}
			theme={{
				trigger: { base: inset ? 'px-sm' : '' },
				description: { base: 'font-sans tracking-normal' }
			}}
		>
			{#snippet content({ item })}
				{@render rows(item.awards)}
			{/snippet}
		</Accordion>
	{:else}
		{@render rows(awards)}
	{/if}
{/snippet}

{#snippet sidePanel()}
	<figure
		class="gap-md @min-[48rem]/section:top-layout-lg flex flex-col @min-[48rem]/section:sticky"
	>
		<img
			src={photoOf(activeAward.photo[0], activeAward.photo[1])}
			alt="{activeAward.project}, recognised by {activeAward.issuer.name}"
			class="aspect-4/3 w-full rounded-lg object-cover"
		/>
		<figcaption class="gap-xs flex flex-col">
			<span class={micro}>{activeAward.issuer.name} · {activeAward.year}</span>
			<span class="gen-display text-lg leading-snug font-semibold text-balance">
				{activeAward.title}
			</span>
			<span class="text-sm text-pretty {quiet}">{activeAward.note}</span>
		</figcaption>
	</figure>
{/snippet}

{#snippet header()}
	<SectionHeader
		headline={params.headline as Headline}
		eyebrow={awardsCopy.eyebrow}
		title={awardsCopy.title}
		body={awardsCopy.body}
		{onBrand}
	/>
{/snippet}

<SectionShell {tone} {density} label="Awards">
	{#if sticky}
		<div class="gen-grid items-start">
			<div
				class="gen-col @min-[48rem]/section:top-layout-lg self-start @min-[48rem]/section:sticky"
				style:--gen-span={4}
			>
				{@render header()}
			</div>
			<div class="gen-col" style:--gen-span={8} style:--gen-start={5}>
				{@render listing()}
			</div>
		</div>
	{:else}
		<div class="gen-flow">
			{@render header()}
			{#if preview === 'side'}
				<div class="gen-grid items-start">
					<div class="gen-col" style:--gen-span={7}>
						<div class="-mx-sm">{@render listing()}</div>
					</div>
					<div
						class="gen-col gen-mobile-hidden self-stretch"
						style:--gen-span={5}
						style:--gen-start={8}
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
	/* The hover peek rises in beside the row the pointer or keyboard is on. */
	.awards-peek {
		opacity: 0;
		transform: translateY(-50%) scale(0.95) rotate(-2deg);
		transition:
			opacity 160ms ease,
			transform 200ms ease;
	}
	:global(.group:hover) > * > .awards-peek,
	:global(.group:hover) > .awards-peek,
	:global(.group:focus-within) > * > .awards-peek,
	:global(.group:focus-within) > .awards-peek {
		opacity: 1;
		transform: translateY(-50%) scale(1) rotate(-2deg);
	}
	@media (prefers-reduced-motion: reduce) {
		.awards-peek {
			transition: none;
		}
	}
</style>
