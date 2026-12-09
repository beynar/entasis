<script lang="ts">
	import { Card } from 'entasis/card';
	import { Chart } from 'entasis/chart';
	import { Chip } from 'entasis/chip';
	import { Meter, type MeterThemeProps } from 'entasis/meter';
	import { SegmentedControl } from 'entasis/segmented-control';
	import { trendUpIcon } from 'entasis/icons/trendUp';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import {
		chartHeader,
		growth,
		heroes,
		periods,
		profile,
		quarters,
		race,
		supporting,
		type Period
	} from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Layout = 'split-start' | 'split-end' | 'stacked' | 'panel-start' | 'panel-end';
	type Kind = 'area' | 'line' | 'bars' | 'radial' | 'radar' | 'race';

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const split = $derived(layout.startsWith('split'));
	const panel = $derived(layout.startsWith('panel'));
	const chartFirst = $derived(layout.endsWith('start'));
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const kind = $derived(params.chart as Kind);
	const support = $derived(params.support as 'list' | 'cards' | 'meters');
	const toggle = $derived(params.toggle === 'period');
	const ink = $derived(kit.accent === 'neutral' ? 'neutral' : 'primary');
	const barInk = $derived(kit.accent === 'neutral' ? 'bg-neutral' : 'bg-primary');

	// Without a toggle the section shows the latest year.
	let period = $state<Period>('2026');
	const shown = $derived<Period>(toggle ? period : '2026');
	const source = $derived(
		kind === 'radial'
			? 'quarters'
			: kind === 'radar'
				? 'profile'
				: kind === 'race'
					? 'race'
					: 'growth'
	);
	const hero = $derived(heroes[source]);
	const heroValue = $derived(hero.values[shown]);
	const raceRows = $derived(race[shown]);
	const raceMax = 7;

	const thousands = (value: unknown) => `${value}k`;
	// Each kind spells its mark out: the mark union discriminates on literal `type`/`variant`.
	const cartesianMarks = $derived(
		kind === 'bars'
			? ([{ type: 'bar', x: 'month', y: 'value', fill: ink, radius: 4 }] as const)
			: kind === 'area'
				? ([
						{
							type: 'series',
							x: 'month',
							y: 'value',
							stroke: ink,
							area: true,
							fill: ink,
							fillOpacity: 0.16,
							curve: 'monotone-x'
						}
					] as const)
				: ([
						{
							type: 'series',
							x: 'month',
							y: 'value',
							stroke: ink,
							points: true,
							curve: 'monotone-x'
						}
					] as const)
	);
	const radialMarks = $derived([
		{
			type: 'polar',
			variant: 'radial-bar',
			angle: 'quarter',
			radius: 'value',
			domain: [0, 100],
			color: ink,
			innerRadius: 0.3,
			cornerRadius: 4,
			fillOpacity: 0.85,
			guides: true
		}
	] as const);
	const radarMarks = $derived([
		{
			type: 'polar',
			variant: 'radar',
			angle: 'area',
			radius: 'value',
			domain: [0, 100],
			color: ink,
			area: true,
			line: true,
			points: true,
			fillOpacity: 0.18,
			guides: true
		}
	] as const);
	// The bar restates the number above it, so the Meter's own percentage tag is hidden.
	const meterTheme: MeterThemeProps = { indicator: { base: 'hidden' }, track: { base: 'mt-0' } };
	const ruleInk = 'border-neutral-muted';
</script>

{#snippet heroRow()}
	<div class="gap-md flex flex-wrap items-start justify-between">
		<div class="gap-xs flex min-w-0 flex-col">
			<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase">
				{toggle ? 'Year' : 'Jan – Dec'}
				{shown}
			</span>
			<div class="gap-x-md flex flex-wrap items-baseline">
				<span
					class="text-neutral text-5xl font-semibold tracking-tighter tabular-nums @min-[40rem]/chart:text-6xl"
				>
					{heroValue.value}
				</span>
				<span class="text-neutral/70 text-base">{hero.label}</span>
			</div>
		</div>
		{#if toggle}
			<SegmentedControl
				label="Year shown"
				size={kit.step(-1)}
				items={periods.map((value) => ({ value, label: value }))}
				value={period}
				onValueChange={(value) => (period = value as Period)}
			/>
		{:else}
			<Chip variant="soft" color="success" size={kit.step(-1)} prefix={trendUpIcon}>
				{heroValue.trend}
			</Chip>
		{/if}
	</div>
{/snippet}

{#snippet plot()}
	{#if kind === 'race'}
		<!-- A race: one bar per planning method, Meridian in the accent and the rest in neutral. -->
		<ol class="gap-md flex flex-col" aria-label={hero.caption}>
			{#each raceRows as row (row.name)}
				<li class="gap-xs flex flex-col">
					<div class="flex items-baseline justify-between text-sm">
						<span class={row.own ? 'font-semibold' : 'text-neutral/70'}>{row.name}</span>
						<span class="font-medium tabular-nums">{row.value} h</span>
					</div>
					<span class="bg-neutral/8 block h-3 overflow-hidden rounded-full" aria-hidden="true">
						<span
							class="block h-full rounded-full transition-[width] duration-700 motion-reduce:transition-none {row.own
								? barInk
								: 'bg-neutral/30'}"
							style:width="{(row.value / raceMax) * 100}%"
						></span>
					</span>
				</li>
			{/each}
		</ol>
	{:else if kind === 'radial'}
		<Chart
			class="mx-auto h-64 w-full max-w-md [--chart-fill:transparent]"
			data={quarters[shown]}
			marks={radialMarks}
			tooltip
			label={hero.caption}
		/>
	{:else if kind === 'radar'}
		<Chart
			class="mx-auto h-64 w-full max-w-md [--chart-fill:transparent]"
			data={profile[shown]}
			marks={radarMarks}
			tooltip
			label={hero.caption}
		/>
	{:else}
		<Chart
			class="h-56 [--chart-fill:transparent] @min-[40rem]/chart:h-64"
			data={growth[shown]}
			x={kind === 'bars'
				? { scale: { type: 'band', padding: 0.3 }, axis: { line: false } }
				: { scale: { type: 'point' }, axis: { line: false } }}
			y={{
				scale: { type: 'linear', domain: [0, 10] },
				grid: true,
				axis: { line: false, ticks: { count: 5, format: thousands } }
			}}
			marks={cartesianMarks}
			tooltip
			label={hero.caption}
		/>
	{/if}
{/snippet}

{#snippet chartPanel()}
	{#snippet body()}
		<div class="gap-lg @container/chart flex h-full flex-col">
			{@render heroRow()}
			<div class="flex flex-1 flex-col justify-center">{@render plot()}</div>
		</div>
	{/snippet}
	{#if cards === 'ghost'}
		{@render body()}
	{:else}
		<Card
			variant={cards}
			{density}
			class="h-full"
			theme={{ content: { base: 'flex flex-1 flex-col' } }}
		>
			{@render body()}
		</Card>
	{/if}
{/snippet}

{#snippet metric(item: (typeof supporting)[number])}
	<div class="gap-xs flex flex-col">
		<span class="text-neutral text-3xl font-semibold tracking-tight tabular-nums">
			{item.value}
		</span>
		<span class="text-sm font-medium">{item.label}</span>
		{#if support === 'meters'}
			<div class="pt-sm" aria-hidden="true">
				<Meter {...item.meter} size={kit.step(-1)} color={ink} theme={meterTheme} />
			</div>
		{:else}
			<span class="text-neutral/70 text-xs">{item.trend}</span>
		{/if}
	</div>
{/snippet}

<!-- Supporting metrics: a column beside the chart, or a row under it. -->
{#snippet metrics(row: boolean)}
	{#if support === 'cards'}
		<div
			class={row ? 'gen-items' : 'grid h-full grid-cols-1 gap-(--gen-gutter)'}
			data-cols={row ? supporting.length : undefined}
		>
			{#each supporting as item (item.label)}
				<Card
					variant={cards}
					density="compact"
					class="h-full"
					theme={{ content: { base: 'flex flex-1 flex-col justify-center' } }}
				>
					{@render metric(item)}
				</Card>
			{/each}
		</div>
	{:else}
		<ul
			class={row ? 'gen-items' : `flex h-full flex-col justify-between border-b ${ruleInk}`}
			data-cols={row ? supporting.length : undefined}
		>
			{#each supporting as item (item.label)}
				<li class="pt-lg border-t {ruleInk} {row ? '' : 'pb-lg'}">{@render metric(item)}</li>
			{/each}
		</ul>
	{/if}
{/snippet}

{#snippet header()}
	<SectionHeader
		headline={params.headline as Headline}
		eyebrow={chartHeader.eyebrow}
		title={chartHeader.title}
		body={chartHeader.body}
	/>
{/snippet}

<SectionShell {tone} {density} label="Growth">
	{#if panel}
		<!-- The heading beside one panel that holds the chart and its metrics. -->
		<div class="gen-grid items-center">
			<div
				class="gen-col"
				style:--gen-span={5}
				style:--gen-start={chartFirst ? 8 : 1}
				style:--gen-row={1}
			>
				{@render header()}
			</div>
			<div
				class="gen-col gen-flow"
				style:--gen-span={7}
				style:--gen-start={chartFirst ? 1 : 6}
				style:--gen-row={1}
			>
				{@render chartPanel()}
				{@render metrics(true)}
			</div>
		</div>
	{:else}
		<div class="gen-flow">
			{@render header()}
			{#if split}
				<div class="gen-grid items-stretch">
					<div
						class="gen-col"
						style:--gen-span={8}
						style:--gen-start={chartFirst ? 1 : 5}
						style:--gen-row={1}
					>
						{@render chartPanel()}
					</div>
					<div
						class="gen-col"
						style:--gen-span={4}
						style:--gen-start={chartFirst ? 9 : 1}
						style:--gen-row={1}
					>
						{@render metrics(false)}
					</div>
				</div>
			{:else}
				{@render chartPanel()}
				{@render metrics(true)}
			{/if}
		</div>
	{/if}
</SectionShell>
