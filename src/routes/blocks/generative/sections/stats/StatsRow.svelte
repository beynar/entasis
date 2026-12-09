<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Sizes } from 'entasis/types';
	import { AvatarGroup } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Meter, type MeterThemeProps } from 'entasis/meter';
	import { Stat, type StatPart, type StatThemeProps } from 'entasis/stat';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { starIconFill } from 'entasis/icons/star';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { metrics, proof, rowActions, rowHeader } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Layout = 'row' | 'big' | 'ruled' | 'grid' | 'bento' | 'side';
	type Metric = (typeof metrics)[number];
	const counts: Record<Layout, number> = { row: 4, big: 3, ruled: 4, grid: 6, bento: 4, side: 4 };

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const side = $derived(layout === 'side');
	const center = $derived(!side && params.align === 'center');
	const items = $derived(metrics.slice(0, counts[layout]));
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const bare = $derived(cards === 'ghost');
	const indicator = $derived(params.indicator as 'none' | 'trend' | 'meter' | 'avatars');
	const actions = $derived(Number(params.actions));
	const onBrand = $derived(tone === 'brand');
	// Bare metrics on brand colour take the contrast ink; a solid card brings its own surface.
	// A ruled panel is one card around every metric, so its metrics are never bare inside it.
	const brandInk = $derived(onBrand && bare);
	const statVariant = $derived(layout === 'ruled' ? 'ghost' : cards);
	const order = $derived<StatPart[]>(
		indicator === 'trend'
			? ['value', 'label', 'trend']
			: indicator === 'meter'
				? ['value', 'label', 'description']
				: ['value', 'label']
	);
	// Numbers that carry the section on their own step past Stat's scale, one type step per kit
	// size so the kit still moves them; the big layout steps further still. A large kit's figures
	// wait for room: two phone columns hold a 99.98% only at the normal step.
	const display: Record<Sizes, string> = {
		small: 'text-3xl',
		normal: 'text-4xl',
		large: 'text-3xl @min-[30rem]/metrics:text-5xl'
	};
	const huge: Record<Sizes, string> = {
		small: 'text-6xl',
		normal: 'text-7xl',
		large: 'text-8xl'
	};
	const statTheme = (valueSize: string): StatThemeProps => ({
		value: {
			base: `${valueSize} tracking-tighter ${center ? 'justify-center' : ''}`
		},
		trend: { base: center ? 'justify-center' : '' },
		// A trend that wraps in a narrow card keeps its arrow after its last word: set inline, the
		// arrow follows the text instead of being pushed to the far edge of a stretched flex box.
		trendText: {
			base: 'inline leading-snug text-pretty [&_svg]:inline-block [&_svg]:h-[1em] [&_svg]:align-[-0.125em]'
		},
		...(brandInk
			? {
					label: { base: 'text-primary-contrast' },
					trendText: { base: 'text-primary-contrast' }
				}
			: {})
	});
	const valueSize = $derived(
		layout === 'big'
			? huge[kit.size]
			: bare || layout === 'ruled' || layout === 'bento'
				? display[kit.size]
				: ''
	);
	const rowTheme = $derived(statTheme(valueSize));
	const heroTheme = $derived<StatThemeProps>({
		...statTheme(huge[kit.size]),
		root: { base: 'h-full content-stretch grid-rows-[auto_auto_minmax(0,1fr)]' },
		// The track's height lives on the sparkline region: a taller chart inside the default
		// region would overflow it and the card would crop all but the curve's last rise.
		sparkline: { base: 'self-end h-28' }
	});
	// The hero tile's spare height goes to the trend behind its number.
	const heroTrend = [22, 24, 23, 27, 26, 29, 31, 30, 33, 35, 36, 38];
	const meterTheme: MeterThemeProps = { indicator: { base: 'hidden' }, track: { base: 'mt-0' } };
	// The proof row's faces: the shared portraits of the same four customers, so the stack reads
	// as people rather than a row of initials.
	const proofPeople = proof.people.map((person, index) => ({
		...person,
		src: photoOf('portrait', index),
		alt: ''
	}));
	const meterColor = $derived(kit.accent === 'neutral' ? 'neutral' : 'primary');
	// The metrics measure their own column: beside an intro they get 7 of 12, above it all 12.
	const gridClasses: Record<Layout, string> = {
		row: '@min-[20rem]/metrics:grid-cols-2 @min-[52rem]/metrics:grid-cols-4',
		big: '@min-[36rem]/metrics:grid-cols-3',
		ruled: '@min-[20rem]/metrics:grid-cols-2 @min-[52rem]/metrics:grid-cols-4',
		grid: '@min-[20rem]/metrics:grid-cols-2 @min-[48rem]/metrics:grid-cols-3',
		bento: '',
		side: '@min-[20rem]/metrics:grid-cols-2'
	};
	// Inside a card the rules take the card's own ink, so they read on any fill.
	const ruleInk = $derived(
		onBrand && bare
			? 'border-primary-contrast/40'
			: bare
				? 'border-neutral-muted'
				: 'border-current/15'
	);
</script>

{#snippet meter(item: Metric)}
	<div class="pt-sm {center ? 'mx-auto w-3/4' : ''}" aria-hidden="true">
		<Meter
			{...item.meter}
			size={kit.step(-1)}
			color={brandInk ? 'neutral' : meterColor}
			theme={meterTheme}
		/>
	</div>
{/snippet}

{#snippet metric(
	item: Metric,
	size: Sizes,
	theme: StatThemeProps,
	variant = statVariant,
	spark = false
)}
	{#snippet description()}{@render meter(item)}{/snippet}
	<Stat
		{variant}
		{size}
		{density}
		order={spark ? [...order, 'sparkline'] : order}
		sparkline={spark
			? {
					data: heroTrend,
					variant: 'area',
					curved: true,
					color: meterColor,
					label: 'Monthly trend'
				}
			: undefined}
		sparklineBleed={spark}
		value={item.value}
		label={item.label}
		trend={item.trend}
		trendDirection={!brandInk && item.trend.startsWith('+') ? 'up' : 'neutral'}
		{description}
		{theme}
		class="h-full {variant === 'ghost' ? 'p-0' : ''} {brandInk
			? 'text-primary-contrast'
			: ''} {center ? 'text-center' : ''}"
	/>
{/snippet}

{#snippet header()}
	<SectionHeader
		align={center ? 'center' : 'start'}
		{onBrand}
		headline={params.headline as Headline}
		eyebrow={side ? rowHeader.eyebrow : undefined}
		title={rowHeader.title}
		body={rowHeader.body}
	>
		{#if indicator === 'avatars'}
			<div class="gap-md flex flex-wrap items-center {center ? 'justify-center' : ''}">
				<AvatarGroup size={kit.stack(-1)} items={proofPeople} />
				<span class="gap-xs flex items-center text-sm font-medium">
					<span
						class="flex {onBrand ? 'text-primary-contrast' : 'text-warning'}"
						aria-hidden="true"
					>
						{#each [0, 1, 2, 3, 4] as star (star)}{@render starIconFill()}{/each}
					</span>
					{proof.text}
				</span>
			</div>
		{/if}
		{#if actions > 0}
			<div class="gap-md flex flex-wrap items-center {center ? 'justify-center' : ''}">
				<Button
					href={resolve('/blocks/generative')}
					size={kit.step(0)}
					{...kit.action(onBrand)}
					suffix={arrowRightIcon}
				>
					{rowActions.primary}
				</Button>
				{#if actions === 2}
					<Button
						href={resolve('/blocks/generative')}
						size={kit.step(0)}
						{...onBrand ? { color: 'neutral', variant: 'outline' } : kit.quiet()}
						class={onBrand ? 'text-primary-contrast border-primary-contrast/60' : ''}
					>
						{rowActions.secondary}
					</Button>
				{/if}
			</div>
		{/if}
	</SectionHeader>
{/snippet}

{#snippet metricsView()}
	<div class="@container/metrics">
		{#if layout === 'bento'}
			<!-- One hero tile beside a stack of the rest; below 30rem they all stack. -->
			<div class="grid grid-cols-1 gap-(--gen-gutter) @min-[30rem]/metrics:grid-cols-2">
				<div class="@min-[30rem]/metrics:row-span-3">
					{@render metric(items[0], kit.step(1), heroTheme, statVariant, true)}
				</div>
				{#each items.slice(1) as item (item.label)}
					<div>{@render metric(item, kit.size, statTheme(''))}</div>
				{/each}
			</div>
		{:else if layout === 'ruled'}
			<!-- Columns split by hairlines: bare on the band, or inside one panel. -->
			{#snippet ruledRow()}
				<div class="grid grid-cols-1 {gridClasses.ruled}">
					{#each items as item, index (item.label)}
						<div
							class="py-lg @min-[52rem]/metrics:px-lg border-t first:border-t-0 @min-[52rem]/metrics:border-s @min-[52rem]/metrics:border-t-0 @min-[52rem]/metrics:first:border-s-0 @min-[52rem]/metrics:first:ps-0 @min-[52rem]/metrics:last:pe-0 @min-[20rem]/metrics:[&:nth-child(2)]:border-t-0 {ruleInk} {index %
								2 ===
							1
								? '@min-[20rem]/metrics:ps-lg'
								: ''}"
						>
							{@render metric(item, kit.step(1), rowTheme, 'ghost')}
						</div>
					{/each}
				</div>
			{/snippet}
			{#if bare}
				<div class="border-y {ruleInk}">{@render ruledRow()}</div>
			{:else}
				<Card variant={cards} {density}>{@render ruledRow()}</Card>
			{/if}
		{:else}
			<div class="grid grid-cols-1 gap-(--gen-gutter) {gridClasses[layout]}">
				{#each items as item (item.label)}
					<div>{@render metric(item, kit.step(1), rowTheme)}</div>
				{/each}
			</div>
		{/if}
	</div>
{/snippet}

<SectionShell {tone} {density} label="Results">
	{#if side}
		<div class="gen-grid items-center">
			<div class="gen-col" style:--gen-span={5}>{@render header()}</div>
			<div class="gen-col" style:--gen-span={7} style:--gen-start={6}>
				{@render metricsView()}
			</div>
		</div>
	{:else}
		<div class="gen-flow">
			{@render header()}
			{@render metricsView()}
		</div>
	{/if}
</SectionShell>
