<script lang="ts">
	import { resolve } from '$app/paths';
	import { Avatar } from 'entasis/avatar';
	import { arrowUpRightIcon } from 'entasis/icons/arrowUpRight';
	import { mapPinIcon } from 'entasis/icons/mapPin';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { mediaHeader, mediaPhotos, mediaQuote, mediaStat } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Arrangement = 'collage' | 'asymmetric' | 'staggered' | 'four' | 'panorama' | 'mosaic';
	interface Cell {
		/** Grid column and row on the desktop template. */
		col: string;
		row: string;
		/** Spans both tracks of the two-column phone grid. */
		wide?: boolean;
	}
	interface Template {
		cols: number;
		rows: string;
		cells: Cell[];
		/** Which cell a stat or a quote takes when the tiles mix one in. */
		stat: number;
		quote: number;
	}
	// Every template fills its rectangle on the desktop grid and pairs evenly on the phone grid.
	const templates: Record<Arrangement, Template> = {
		collage: {
			cols: 4,
			rows: 'repeat(2, 12rem)',
			cells: [
				{ col: '1 / 3', row: '1 / 3', wide: true },
				{ col: '3', row: '1' },
				{ col: '4', row: '1' },
				{ col: '3', row: '2' },
				{ col: '4', row: '2' }
			],
			stat: 2,
			quote: 3
		},
		asymmetric: {
			cols: 3,
			rows: 'repeat(2, 13rem)',
			cells: [
				{ col: '1 / 3', row: '1', wide: true },
				{ col: '3', row: '1 / 3' },
				{ col: '1', row: '2' },
				{ col: '2', row: '2', wide: true }
			],
			stat: 2,
			quote: 1
		},
		staggered: {
			cols: 3,
			rows: 'repeat(6, 4.5rem)',
			cells: [
				{ col: '1', row: '1 / 5' },
				{ col: '2', row: '1 / 3' },
				{ col: '3', row: '1 / 5' },
				{ col: '1', row: '5 / 7' },
				{ col: '2', row: '3 / 7' },
				{ col: '3', row: '5 / 7' }
			],
			stat: 3,
			quote: 4
		},
		four: {
			cols: 4,
			rows: '24rem',
			cells: [
				{ col: '1', row: '1' },
				{ col: '2', row: '1' },
				{ col: '3', row: '1' },
				{ col: '4', row: '1' }
			],
			stat: 1,
			quote: 2
		},
		panorama: {
			cols: 3,
			rows: '15rem 12rem',
			cells: [
				{ col: '1 / 4', row: '1', wide: true },
				{ col: '1', row: '2' },
				{ col: '2', row: '2' },
				{ col: '3', row: '2', wide: true }
			],
			stat: 2,
			quote: 3
		},
		mosaic: {
			cols: 4,
			rows: 'repeat(2, 12rem)',
			cells: [
				{ col: '1 / 3', row: '1', wide: true },
				{ col: '3', row: '1' },
				{ col: '4', row: '1 / 3' },
				{ col: '1', row: '2' },
				{ col: '2', row: '2' },
				{ col: '3', row: '2', wide: true }
			],
			stat: 3,
			quote: 2
		}
	};

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const template = $derived(templates[params.arrangement as Arrangement]);
	const tiles = $derived(params.tiles as 'photo' | 'photo-stat' | 'photo-quote');
	const overlay = $derived(params.overlay as 'none' | 'caption' | 'hover');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const center = $derived(params.align === 'center');
	const swapAt = $derived(
		tiles === 'photo-stat' ? template.stat : tiles === 'photo-quote' ? template.quote : -1
	);
	// The mat around each picture is the item's card: an outline ring, a soft fill one rung off the
	// band, or a raised surface.
	const mat = $derived(
		cards === 'outline'
			? 'p-xs ring-1 ring-neutral-muted'
			: cards === 'soft'
				? `p-sm ${tone === 'muted' ? 'bg-surface' : 'bg-surface-recessed'}`
				: cards === 'solid'
					? 'p-sm bg-surface lift-2'
					: ''
	);
	// A veil over a photo is the section's own surface, so its text keeps the section's contrast.
	const veils: Record<Tone, string> = {
		plain: 'bg-surface',
		muted: 'bg-surface-recessed',
		tint: 'bg-primary-muted',
		inverse: 'bg-surface',
		brand: 'bg-surface'
	};
	const quoteSurface = $derived(
		tone === 'plain' || tone === 'inverse' ? 'bg-surface-recessed' : 'bg-surface'
	);
	// Collage and panorama quote from a small square cell, so their quote steps down a size.
	const quoteLarge = $derived(
		params.arrangement !== 'collage' && params.arrangement !== 'panorama'
	);
	// Photos run in order past the swapped cell; a panorama leads with the widest landscape.
	const photoOrder = $derived(
		params.arrangement === 'panorama' ? [5, 0, 2, 3, 4, 1] : [0, 1, 2, 3, 4, 5]
	);
	const photoIndex = (cell: number) => photoOrder[swapAt >= 0 && cell > swapAt ? cell - 1 : cell];
</script>

{#snippet label(photo: (typeof mediaPhotos)[number])}
	<span class="gap-xs flex min-w-0 flex-col">
		<span class="truncate text-sm font-semibold">{photo.title}</span>
		<span class="text-neutral/70 gap-xs flex items-center text-xs">
			<span aria-hidden="true">{@render mapPinIcon()}</span>{photo.place}
		</span>
	</span>
{/snippet}

{#snippet picture(photo: (typeof mediaPhotos)[number])}
	<img
		src={photoOf(photo.subject, photo.index)}
		alt={photo.alt}
		loading="lazy"
		class="bg-surface-recessed absolute inset-0 size-full object-cover object-[center_30%] transition-transform duration-500 motion-reduce:transition-none {overlay ===
		'hover'
			? 'group-hover/photo:scale-105 group-focus-visible/photo:scale-105'
			: ''}"
	/>
{/snippet}

{#snippet photoTile(photo: (typeof mediaPhotos)[number])}
	{#if overlay === 'hover'}
		<!-- A link to the story: its caption rises on hover or focus, and stays up without hover. -->
		<a
			href={resolve('/blocks/generative')}
			class="group/photo relative block size-full overflow-hidden rounded-md"
		>
			{@render picture(photo)}
			<span
				class="bottom-sm p-sm gap-sm absolute inset-x-(--space-sm) flex translate-y-2 items-center justify-between rounded-md opacity-0 shadow-sm transition-[opacity,translate] duration-300 group-hover/photo:translate-y-0 group-hover/photo:opacity-100 group-focus-visible/photo:translate-y-0 group-focus-visible/photo:opacity-100 motion-reduce:translate-y-0 motion-reduce:transition-none [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100 {veils[
					tone
				]} text-neutral"
			>
				{@render label(photo)}
				<span class="text-neutral/70 shrink-0" aria-hidden="true">
					{@render arrowUpRightIcon()}
				</span>
			</span>
		</a>
	{:else}
		<div class="relative size-full overflow-hidden rounded-md">
			{@render picture(photo)}
			{#if overlay === 'caption'}
				<span
					class="bottom-sm px-sm py-xs text-neutral absolute start-(--space-sm) max-w-[calc(100%-var(--space-sm)*2)] rounded-md shadow-sm {veils[
						tone
					]}"
				>
					{@render label(photo)}
				</span>
			{/if}
		</div>
	{/if}
{/snippet}

{#snippet statTile()}
	<div
		class="bg-primary text-primary-contrast p-lg flex size-full flex-col justify-between overflow-hidden rounded-md"
	>
		<span class="text-sm font-medium">{mediaStat.detail}</span>
		<span class="flex flex-col">
			<span class="text-5xl leading-none font-semibold tracking-tighter tabular-nums">
				{mediaStat.value}
			</span>
			<span class="pt-xs text-sm text-pretty">{mediaStat.label}</span>
		</span>
	</div>
{/snippet}

{#snippet quoteTile()}
	<figure
		class="p-lg gap-md text-neutral flex size-full flex-col justify-between overflow-hidden rounded-md {quoteSurface}"
	>
		<!-- On a phone every quote cell but the panorama's is half the width, so the quote keeps
		     the small step there and only grows on the desktop template. -->
		<blockquote
			class="font-medium text-pretty {quoteLarge
				? 'text-sm @min-[48rem]/bento:text-xl @min-[48rem]/bento:tracking-tight'
				: 'text-sm'}"
		>
			“{mediaQuote.quote}”
		</blockquote>
		<!-- The speaker's portrait, as in the testimonials; her role wraps rather than clipping in
		     a narrow cell. -->
		<figcaption class="gap-sm flex items-center">
			<Avatar
				name={mediaQuote.name}
				src={photoOf('portrait', mediaQuote.portrait)}
				alt=""
				size={kit.step(-1)}
			/>
			<span class="flex min-w-0 flex-col">
				<span class="truncate text-sm font-semibold">{mediaQuote.name}</span>
				<span class="text-neutral/70 text-xs text-pretty">{mediaQuote.role}</span>
			</span>
		</figcaption>
	</figure>
{/snippet}

<SectionShell {tone} {density} label="Life at Meridian">
	<div class="gen-flow">
		<SectionHeader
			align={center ? 'center' : 'start'}
			headline={params.headline as Headline}
			eyebrow={mediaHeader.eyebrow}
			title={mediaHeader.title}
			body={mediaHeader.body}
		/>
		<div class="@container/bento">
			<ul
				class="bento gap-(--gen-gutter)"
				style:--bento-cols={template.cols}
				style:--bento-rows={template.rows}
			>
				{#each template.cells as cell, index (index)}
					<li
						class="bento-cell rounded-lg {mat}"
						data-wide={cell.wide || undefined}
						style:--bento-col={cell.col}
						style:--bento-row={cell.row}
					>
						{#if index === swapAt && tiles === 'photo-stat'}
							{@render statTile()}
						{:else if index === swapAt}
							{@render quoteTile()}
						{:else}
							{@render photoTile(mediaPhotos[photoIndex(index)])}
						{/if}
					</li>
				{/each}
			</ul>
		</div>
	</div>
</SectionShell>

<style>
	/* Phones: two tracks of square-ish cells, wide cells across both. */
	.bento {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		grid-auto-rows: minmax(11rem, auto);
	}
	.bento-cell {
		min-width: 0;
		min-height: 0;
	}
	.bento-cell[data-wide] {
		grid-column: span 2;
	}
	/* From 48rem of bento width, each arrangement places its cells on its own template. */
	@container bento (min-width: 48rem) {
		.bento {
			grid-template-columns: repeat(var(--bento-cols), minmax(0, 1fr));
			grid-template-rows: var(--bento-rows);
			grid-auto-rows: auto;
		}
		.bento-cell,
		.bento-cell[data-wide] {
			grid-column: var(--bento-col);
			grid-row: var(--bento-row);
		}
	}
</style>
