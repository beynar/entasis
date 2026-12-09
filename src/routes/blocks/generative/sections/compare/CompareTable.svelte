<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Chip } from 'entasis/chip';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { checkIcon } from 'entasis/icons/check';
	import { xIcon } from 'entasis/icons/x';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import {
		compareRows,
		contenders,
		contendersFor,
		metrics,
		metricsFootnote,
		tableHeader,
		type Cell,
		type Contender
	} from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'table' | 'checklist' | 'metrics');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const center = $derived(params.align === 'center');
	const highlight = $derived(params.highlight === 'us');
	const logos = $derived(Boolean(params.logos));
	const shown = $derived(contendersFor(Number(params.columns)));
	const indexOf = (contender: Contender) => contenders.indexOf(contender);
	const valueOf = <T,>(cells: readonly T[], contender: Contender): T => cells[indexOf(contender)];
	const cellPad = $derived(
		density === 'compact' ? 'py-sm' : density === 'comfortable' ? 'py-lg' : 'py-md'
	);
	// The highlighted column is washed in the primary role; inside a solid card it still reads.
	const wash = 'bg-primary-muted/45';
	const chipColor = $derived(kit.accent === 'neutral' ? 'neutral' : 'primary');
</script>

{#snippet logo(contender: Contender, size: 'small' | 'normal')}
	<span
		class="grid shrink-0 place-items-center rounded-md {size === 'small'
			? 'size-6 text-xs'
			: 'size-9 text-base'} {contender.id === 'us'
			? 'bg-primary text-primary-contrast'
			: 'bg-surface-recessed text-neutral ring-neutral-muted ring-1'}"
		aria-hidden="true"
	>
		{@render contender.icon()}
	</span>
{/snippet}

{#snippet value(cell: Cell, strong: boolean)}
	<!-- Every answer sits in a check's 24px line box, so text, check and cross rows share one height
	     and a cross centres on the checks above it. -->
	{#if typeof cell === 'string'}
		<span
			class="flex min-h-6 items-center justify-center text-center text-xs font-medium @min-[36rem]/section:justify-start @min-[36rem]/section:text-start @min-[36rem]/section:text-sm"
		>
			{cell}
		</span>
	{:else if cell}
		<span
			class="mx-auto grid size-6 place-items-center rounded-full text-sm @min-[36rem]/section:mx-0 {strong
				? 'bg-primary text-primary-contrast'
				: 'bg-primary-muted text-primary-muted-readable'}"
			role="img"
			aria-label="Included"
		>
			{@render checkIcon()}
		</span>
	{:else}
		<span
			class="text-neutral/70 mx-auto grid size-6 place-items-center text-sm @min-[36rem]/section:mx-0"
			role="img"
			aria-label="Not included"
		>
			{@render xIcon()}
		</span>
	{/if}
{/snippet}

{#snippet header()}
	<SectionHeader
		align={center ? 'center' : 'start'}
		headline={params.headline as Headline}
		eyebrow={tableHeader.eyebrow}
		title={tableHeader.title}
		body={tableHeader.body}
	/>
{/snippet}

{#snippet table()}
	<table class="w-full table-fixed border-separate border-spacing-0 text-start">
		<caption class="sr-only">Meridian compared with the alternatives, feature by feature</caption>
		<colgroup>
			<col class="w-[40%] @min-[48rem]/section:w-[34%]" />
			{#each shown as contender (contender.id)}<col />{/each}
		</colgroup>
		<thead>
			<tr>
				<th scope="col" class="pe-md pb-md text-start align-bottom font-normal">
					<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase">Feature</span>
				</th>
				{#each shown as contender (contender.id)}
					{@const featured = highlight && contender.id === 'us'}
					<th
						scope="col"
						class="px-xs pt-md pb-md @min-[36rem]/section:px-md text-center align-bottom font-normal @min-[36rem]/section:text-start {featured
							? `${wash} rounded-t-lg`
							: ''}"
					>
						<!-- On a phone a column is a few words wide: its mark, short name and answers centre. -->
						<div class="gap-sm flex flex-col items-center @min-[36rem]/section:items-stretch">
							{#if featured}
								<span class="@max-[36rem]/section:hidden">
									<Chip size="small" variant="solid" color={chipColor}>Recommended</Chip>
								</span>
							{/if}
							<div class="gap-sm flex flex-col items-center @min-[36rem]/section:flex-row">
								{#if logos}{@render logo(contender, 'normal')}{/if}
								<span class="min-w-0 text-xs font-semibold @min-[36rem]/section:hidden">
									{contender.short}
								</span>
								<span class="min-w-0 text-base font-semibold @max-[36rem]/section:hidden">
									{contender.name}
								</span>
							</div>
						</div>
					</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each compareRows as row (row.feature)}
				<tr>
					<th
						scope="row"
						class="border-neutral-muted pe-md border-t text-start align-middle font-normal {cellPad}"
					>
						<span class="block text-sm font-medium text-pretty">{row.feature}</span>
						<span class="text-neutral/70 hidden text-xs text-pretty @min-[48rem]/section:block">
							{row.hint}
						</span>
					</th>
					{#each shown as contender (contender.id)}
						{@const featured = highlight && contender.id === 'us'}
						<td
							class="border-neutral-muted px-xs @min-[36rem]/section:px-md border-t align-middle {cellPad} {featured
								? wash
								: ''}"
						>
							{@render value(valueOf(row.values, contender), featured)}
						</td>
					{/each}
				</tr>
			{/each}
			{#if highlight}
				<tr aria-hidden="true">
					<td class="h-[var(--space-md)] p-0"></td>
					{#each shown as contender (contender.id)}
						<td
							class="h-[var(--space-md)] p-0 {contender.id === 'us' ? `${wash} rounded-b-lg` : ''}"
						></td>
					{/each}
				</tr>
			{/if}
		</tbody>
	</table>
{/snippet}

{#snippet checklistColumn(contender: Contender)}
	{@const featured = highlight && contender.id === 'us'}
	<div class="gap-lg flex flex-col">
		<!-- The badge rides on the name's line, so every tagline keeps the full width and the lists
		     below start level across the cards. -->
		<div class="gap-md flex items-center">
			{#if logos}{@render logo(contender, 'normal')}{/if}
			<div class="flex min-w-0 flex-1 flex-col">
				<div class="gap-x-sm gap-y-xs flex flex-wrap items-center justify-between">
					<h3 class="{shown.length > 2 ? 'text-base' : 'text-lg'} font-semibold tracking-tight">
						{contender.name}
					</h3>
					{#if featured}
						<Chip size={kit.step(-1)} variant="solid" color={chipColor}>Recommended</Chip>
					{/if}
				</div>
				<p class="text-neutral/70 text-sm">{contender.tagline}</p>
			</div>
		</div>
		<ul class="gap-sm flex flex-col">
			{#each compareRows as row (row.feature)}
				{@const cell = valueOf(row.values, contender)}
				<li class="gap-sm flex items-start text-sm">
					{#if cell === false}
						<span
							class="text-neutral/70 flex h-[1lh] shrink-0 items-center"
							role="img"
							aria-label="Not included"
						>
							{@render xIcon()}
						</span>
						<span class="text-neutral/70">{row.feature}</span>
					{:else}
						<span
							class="flex h-[1lh] shrink-0 items-center {featured
								? 'text-primary-readable'
								: 'text-neutral'}"
							role="img"
							aria-label="Included"
						>
							{@render checkIcon()}
						</span>
						<span>
							{row.feature}{#if typeof cell === 'string'}<span
									class="text-neutral/70 whitespace-nowrap"
								>
									{` · ${cell}`}
								</span>{/if}
						</span>
					{/if}
				</li>
			{/each}
		</ul>
	</div>
{/snippet}

{#snippet checklist()}
	<ul class="gen-items" data-cols={shown.length}>
		{#each shown as contender (contender.id)}
			{@const featured = highlight && contender.id === 'us'}
			<li class="flex">
				{#if cards === 'ghost'}
					<div class="p-lg w-full rounded-lg {featured ? wash : ''}">
						{@render checklistColumn(contender)}
					</div>
				{:else}
					<Card
						variant={cards}
						{density}
						elevation={featured ? 3 : 1}
						class="text-neutral w-full {featured ? 'ring-primary ring-2' : ''}"
					>
						{@render checklistColumn(contender)}
					</Card>
				{/if}
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet metricList()}
	<ul class="flex flex-col">
		{#each metrics as metric, index (metric.label)}
			{@const max = Math.max(...shown.map((contender) => valueOf(metric.values, contender)))}
			<li
				class="gap-x-layout-md gap-y-md grid {cellPad} @min-[48rem]/section:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] {index >
				0
					? 'border-neutral-muted border-t'
					: ''}"
			>
				<div class="gap-xs flex flex-col">
					<h3 class="text-base font-semibold tracking-tight">{metric.label}</h3>
					<p class="text-neutral/70 text-sm text-pretty">{metric.hint}</p>
					<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase">
						{metric.lowerWins ? 'Lower is better' : 'Higher is better'}
					</span>
				</div>
				<dl class="gap-sm flex flex-col justify-center">
					{#each shown as contender (contender.id)}
						{@const amount = valueOf(metric.values, contender)}
						{@const ours = contender.id === 'us'}
						<!-- On a phone the bar takes its own line under the name and the amount, at full width. -->
						<div
							class="gap-x-md gap-y-xs grid grid-cols-[minmax(0,1fr)_auto] items-center @min-[36rem]/section:grid-cols-[minmax(0,8rem)_minmax(0,1fr)_auto] @min-[36rem]/section:gap-y-0"
						>
							<dt class="gap-sm flex min-w-0 items-center text-xs {ours ? 'font-semibold' : ''}">
								{#if logos}{@render logo(contender, 'small')}{/if}
								<span class="truncate">{contender.name}</span>
							</dt>
							<span
								class="bg-neutral/10 col-span-2 row-start-2 h-2 overflow-hidden rounded-full @min-[36rem]/section:col-span-1 @min-[36rem]/section:col-start-2 @min-[36rem]/section:row-start-1"
								aria-hidden="true"
							>
								<span
									class="block h-full rounded-full {highlight && ours
										? 'bg-primary'
										: highlight
											? 'bg-neutral/30'
											: 'bg-neutral/50'}"
									style:width="{(amount / max) * 100}%"
								></span>
							</span>
							<dd
								class="text-end text-sm tabular-nums @min-[36rem]/section:w-24 {ours
									? 'font-semibold'
									: ''}"
							>
								{amount}{metric.unit === '%' ? '%' : ` ${metric.unit}`}
							</dd>
						</div>
					{/each}
				</dl>
			</li>
		{/each}
	</ul>
	<p class="text-neutral/70 pt-md text-xs">{metricsFootnote}</p>
{/snippet}

{#snippet body()}
	{#if layout === 'table'}
		{@render table()}
	{:else}
		{@render metricList()}
	{/if}
{/snippet}

<SectionShell {tone} {density} label="Compare">
	<div class="gen-flow">
		{@render header()}
		{#if layout === 'checklist'}
			{@render checklist()}
		{:else if cards === 'ghost'}
			<div>{@render body()}</div>
		{:else}
			<Card variant={cards} elevation={2} {density} class="text-neutral">{@render body()}</Card>
		{/if}
		{#if params.cta}
			<div class="gap-sm flex flex-wrap {center ? 'justify-center' : 'justify-start'}">
				<Button
					href={resolve('/blocks/generative')}
					size={kit.step(1)}
					{...kit.action()}
					suffix={arrowRightIcon}
				>
					Start free
				</Button>
				<Button href={resolve('/blocks/generative')} size={kit.step(1)} {...kit.quiet()}>
					Book a migration call
				</Button>
			</div>
		{/if}
	</div>
</SectionShell>
