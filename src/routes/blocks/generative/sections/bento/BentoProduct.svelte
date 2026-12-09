<script lang="ts">
	import { AvatarGroup } from 'entasis/avatar';
	import { Card } from 'entasis/card';
	import { Chip } from 'entasis/chip';
	import { useTheme } from 'entasis/theme';
	import { trendUpIcon } from 'entasis/icons/trendUp';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { useSectionScope } from '../sectionScope.js';
	import ShowcaseVignette from './ShowcaseVignette.svelte';
	import { mixedTiles, showcaseHeader, showcaseTiles, type ShowcaseTile } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	const theme = useTheme();
	const scope = useSectionScope();

	type Arrangement = 'mosaic' | 'spotlight' | 'pairs' | 'wide-narrow' | 'six';
	interface Placement {
		tile: ShowcaseTile;
		/** Spans on the bento's own grid: one column below 36rem, two up to 56rem, three above. */
		span: string;
		wide?: boolean;
		/** What a mixed bento puts here instead of the vignette. */
		swap?: 'photo' | 'stat';
	}
	const wide = '@min-[36rem]/bento:col-span-2';
	// Each template fills every row at two and at three tracks, so no tile is ever left alone.
	const templates: Record<Arrangement, Placement[]> = {
		mosaic: [
			{ tile: 'trend', span: wide, wide: true },
			{ tile: 'sync', span: '', swap: 'photo' },
			{ tile: 'presence', span: '' },
			{ tile: 'command', span: '', swap: 'stat' },
			{ tile: 'milestones', span: '' }
		],
		spotlight: [
			{
				tile: 'milestones',
				span: `${wide} @min-[56rem]/bento:row-span-2`,
				wide: true
			},
			{ tile: 'sync', span: '' },
			{ tile: 'digest', span: '', swap: 'photo' },
			{ tile: 'trend', span: '', swap: 'stat' },
			{ tile: 'presence', span: '' },
			{ tile: 'command', span: '@min-[36rem]/bento:col-span-2 @min-[56rem]/bento:col-span-1' }
		],
		pairs: [
			{ tile: 'trend', span: wide, wide: true },
			{ tile: 'digest', span: '', swap: 'stat' },
			{ tile: 'command', span: '' },
			{ tile: 'sync', span: wide, wide: true, swap: 'photo' }
		],
		'wide-narrow': [
			{ tile: 'milestones', span: `${wide} @min-[56rem]/bento:row-span-2`, wide: true },
			{ tile: 'presence', span: '', swap: 'photo' },
			{ tile: 'digest', span: '', swap: 'stat' },
			{ tile: 'trend', span: `${wide} @min-[56rem]/bento:col-span-3`, wide: true }
		],
		six: [
			{ tile: 'trend', span: '' },
			{ tile: 'sync', span: '', swap: 'photo' },
			{ tile: 'presence', span: '' },
			{ tile: 'command', span: '', swap: 'stat' },
			{ tile: 'milestones', span: '' },
			{ tile: 'digest', span: '' }
		]
	};

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const cards = $derived(params.cards as 'outline' | 'soft' | 'solid');
	const header = $derived(params.header as 'top' | 'split' | 'none');
	const center = $derived(header === 'top' && params.align === 'center');
	const mixed = $derived(params.tiles === 'mixed');
	const tiles = $derived(templates[params.arrangement as Arrangement]);
	const captionsFirst = $derived(params.captions === 'top');
	const inverted = $derived(params.captions === 'inverted');
	// The vignette panel steps off the card: a solid card is raised, so the panel recesses; a soft
	// card is already a fill, and an outline card shows the band, so on muted the panel lifts.
	const frame = $derived(
		cards === 'solid' || (cards === 'outline' && tone !== 'muted')
			? 'bg-surface-recessed'
			: 'bg-surface'
	);
	// The inverted lead tile flips the colour scheme for its subtree, like an inverse band does.
	const flipped = $derived(theme.resolvedTheme === 'dark' ? 'light' : 'dark');
</script>

<!-- Once tiles share a row, every caption keeps room for two lines of copy, so the titles and the
     pictures beside each other start on one line whether a neighbour's copy wraps or not. -->
{#snippet caption(title: string, body: string)}
	<div class="gap-xs flex flex-col">
		<h3 class="text-base font-semibold tracking-tight text-balance">{title}</h3>
		<p class="text-neutral/70 text-sm text-pretty @min-[36rem]/bento:min-h-[2lh]">{body}</p>
	</div>
{/snippet}

{#snippet picture(placement: Placement, panel: string)}
	{#if mixed && placement.swap === 'photo'}
		<div class="relative min-h-44 flex-1 overflow-hidden rounded-md {panel}">
			<img
				src={photoOf('workplace', 1)}
				alt={mixedTiles.photo.alt}
				loading="lazy"
				class="absolute inset-0 size-full object-cover"
			/>
		</div>
	{:else if mixed && placement.swap === 'stat'}
		<div class="p-lg gap-md flex min-h-44 flex-1 flex-col justify-between rounded-md {panel}">
			<div class="flex items-center justify-between">
				<AvatarGroup
					size={kit.stack(-1)}
					items={[{ name: 'Maya Chen' }, { name: 'Theo Park' }, { name: 'Ravi Shah' }]}
				/>
				<Chip size="small" variant="soft" color="success" prefix={trendUpIcon}>
					{mixedTiles.stat.trend}
				</Chip>
			</div>
			<!-- A giant numeral; while tiles run one or two across it steps down, so it never
			     outsizes the section heading on a phone. -->
			<span
				class="text-5xl leading-none font-semibold tracking-tighter tabular-nums @min-[56rem]/bento:text-6xl"
			>
				{mixedTiles.stat.value}
			</span>
		</div>
	{:else}
		<ShowcaseVignette tile={placement.tile} frame={panel} wide={placement.wide} />
	{/if}
{/snippet}

{#snippet tile(placement: Placement, index: number)}
	{@const copy =
		mixed && placement.swap ? mixedTiles[placement.swap] : showcaseTiles[placement.tile]}
	{@const flip = inverted && index === 0}
	<div
		class="flex h-full {placement.span} {flip ? `${flipped} text-neutral` : ''}"
		style={flip ? scope.inverseStyle?.() : undefined}
		style:color-scheme={flip ? flipped : undefined}
	>
		<Card
			variant={flip ? 'solid' : cards}
			{density}
			class="w-full {flip ? 'bg-surface' : ''}"
			theme={{ content: { base: 'flex flex-1 flex-col' } }}
		>
			<div class="gap-lg flex flex-1 flex-col">
				{#if captionsFirst}{@render caption(copy.title, copy.body)}{/if}
				{@render picture(placement, flip ? 'bg-surface-recessed' : frame)}
				{#if !captionsFirst}{@render caption(copy.title, copy.body)}{/if}
			</div>
		</Card>
	</div>
{/snippet}

<SectionShell {tone} {density} label="Product tour">
	<div class="gen-flow">
		{#if header === 'split'}
			<!-- The heading and its supporting copy share one row, flush to the bento's edges. Stacked
			     on a phone, the copy keeps the heading group's own gap rather than the section's. -->
			<div class="gen-grid items-end" style:row-gap="var(--space-lg)">
				<div class="gen-col" style:--gen-span={7}>
					<SectionHeader
						headline={params.headline as Headline}
						eyebrow={showcaseHeader.eyebrow}
						title={showcaseHeader.title}
					/>
				</div>
				<p
					class="gen-col text-neutral/70 text-base text-pretty"
					style:--gen-span={4}
					style:--gen-start={9}
				>
					{showcaseHeader.body}
				</p>
			</div>
		{:else if header === 'top'}
			<SectionHeader
				align={center ? 'center' : 'start'}
				headline={params.headline as Headline}
				eyebrow={showcaseHeader.eyebrow}
				title={showcaseHeader.title}
				body={showcaseHeader.body}
			/>
		{:else}
			<h2 class="sr-only">{showcaseHeader.title}</h2>
		{/if}
		<div class="@container/bento">
			<div
				class="grid grid-cols-1 gap-(--gen-gutter) @min-[36rem]/bento:grid-cols-2 @min-[56rem]/bento:grid-cols-3"
			>
				{#each tiles as placement, index (placement.tile)}
					{@render tile(placement, index)}
				{/each}
			</div>
		</div>
	</div>
</SectionShell>
