<script lang="ts">
	import { Tabbar } from 'entasis/tabbar';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import Lightbox from './Lightbox.svelte';
	import PhotoTile from './PhotoTile.svelte';
	import { galleryFilters, galleryHeader, galleryPhotos, type GalleryPhoto } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Layout = 'grid' | 'masonry' | 'bento' | 'collage' | 'editorial';
	type Caption = 'none' | 'below' | 'overlay' | 'hover';
	const tone = $derived(params.tone as Tone);
	const layout = $derived(params.layout as Layout);
	const columns = $derived(Number(params.columns));
	const caption = $derived(params.caption as Caption);
	const center = $derived(params.align === 'center');

	let filter = $state('all');
	let open = $state<number | null>(null);

	const ratioClasses: Record<string, string> = {
		landscape: 'aspect-4/3',
		square: 'aspect-square',
		portrait: 'aspect-4/5'
	};
	// Masonry mixes heights in a fixed rhythm, so neighbouring photos never line up, but every run
	// of three adds up to the same height (3 widths tall): each column holds three photos, so the
	// columns end level instead of leaving one short.
	const masonryRhythm = [
		'aspect-4/5',
		'aspect-4/3',
		'aspect-square',
		'aspect-3/2',
		'aspect-3/4',
		'aspect-square',
		'aspect-4/3',
		'aspect-square',
		'aspect-4/5',
		'aspect-3/4',
		'aspect-square',
		'aspect-3/2'
	];
	const masonryCols: Record<number, string> = {
		2: 'columns-1 @min-[36rem]/section:columns-2',
		3: 'columns-1 @min-[36rem]/section:columns-2 @min-[56rem]/section:columns-3',
		4: 'columns-2 @min-[56rem]/section:columns-4'
	};

	// How many photos a layout shows. Grids keep two full rows; masonry three photos per column;
	// the fixed compositions take what their slots hold.
	const count = $derived(
		layout === 'grid'
			? columns * 2
			: layout === 'masonry'
				? columns * 3
				: layout === 'bento'
					? 6
					: 5
	);
	// A filtered tab keeps full rows only, so a grid never ends on an orphan.
	const visible = $derived.by((): GalleryPhoto[] => {
		if (filter === 'all') return galleryPhotos.slice(0, count);
		const group = galleryPhotos.filter((photo) => photo.group === filter);
		const fit = layout === 'grid' ? Math.floor(group.length / columns) * columns : group.length;
		return group.slice(0, Math.min(count, fit));
	});

	// Bento: one feature photo, a tall one, two small and two wide, on a four-column grid.
	const bentoSlots = [
		'col-span-2 row-span-2',
		'row-span-2',
		'',
		'',
		'col-span-2 @min-[48rem]/section:col-span-2',
		'col-span-2 @min-[48rem]/section:col-span-2'
	];
	// Collage: five prints laid over each other, each with its own place and tilt, symmetric about
	// the middle: the top row spans the measure, the two lower prints centre under it. Flat on a phone,
	// the opener runs across both columns and the four under it share one portrait frame, so the
	// two rows of prints stay level.
	const collageSlots = [
		{
			style: '--x:0;--y:6%;--w:33%;--tilt:-3deg;--z:1',
			frame: 'aspect-4/3 @min-[48rem]/section:aspect-4/5'
		},
		{
			style: '--x:29%;--y:0;--w:40%;--tilt:2deg;--z:2',
			frame: 'aspect-4/5 @min-[48rem]/section:aspect-4/3'
		},
		{ style: '--x:66%;--y:9%;--w:34%;--tilt:3deg;--z:1', frame: 'aspect-4/5' },
		{
			style: '--x:17%;--y:50%;--w:32%;--tilt:2deg;--z:3',
			frame: 'aspect-4/5 @min-[48rem]/section:aspect-4/3'
		},
		{
			style: '--x:54%;--y:45%;--w:29%;--tilt:-2deg;--z:3',
			frame: 'aspect-4/5 @min-[48rem]/section:aspect-square'
		}
	];
</script>

{#snippet tile(photo: GalleryPhoto, index: number, frame: string, extra = '', print = false)}
	<PhotoTile
		{photo}
		{index}
		{frame}
		{caption}
		{print}
		class={extra}
		onOpen={() => (open = index)}
	/>
{/snippet}

<SectionShell {tone} density={params.density as SectionDensity} label="Gallery">
	<div class="gen-flow">
		<SectionHeader
			align={center ? 'center' : 'start'}
			headline={params.headline as Headline}
			eyebrow={galleryHeader.eyebrow}
			title={galleryHeader.title}
			body={galleryHeader.body}
		>
			{#if params.filter === 'tabs'}
				<div class="pt-sm flex w-full max-w-full {center ? 'justify-center' : ''}">
					<Tabbar
						items={galleryFilters.map((item) => ({ value: item.value, label: item.label }))}
						bind:value={filter}
						variant="pill"
						size={kit.step(0)}
						color={tone === 'tint' ? 'neutral' : kit.accent}
						label="Filter photos"
						scrollFade
						class="isolate"
					/>
				</div>
			{/if}
		</SectionHeader>

		{#if layout === 'grid'}
			<div class="gen-items" data-cols={columns}>
				{#each visible as photo, index (photo.src)}
					{@render tile(photo, index, ratioClasses[String(params.ratio)])}
				{/each}
			</div>
		{:else if layout === 'masonry'}
			<div class="{masonryCols[columns]} -mb-(--gen-gutter) gap-(--gen-gutter)">
				{#each visible as photo, index (photo.src)}
					{@render tile(
						photo,
						index,
						masonryRhythm[index % masonryRhythm.length],
						'break-inside-avoid pb-(--gen-gutter)'
					)}
				{/each}
			</div>
		{:else if layout === 'bento'}
			<div
				class="grid auto-rows-[9rem] grid-cols-2 gap-(--gen-gutter) @min-[48rem]/section:auto-rows-[12rem] @min-[48rem]/section:grid-cols-4"
				class:has-captions={caption === 'below'}
			>
				{#each visible as photo, index (photo.src)}
					{@render tile(photo, index, 'fill', bentoSlots[index])}
				{/each}
			</div>
		{:else if layout === 'collage'}
			<!-- Prints overlap on a wide section and fall into a two-column grid on a phone. -->
			<div class="collage relative">
				{#each visible as photo, index (photo.src)}
					<div class="collage-slot" style={collageSlots[index].style}>
						{@render tile(photo, index, collageSlots[index].frame, '', true)}
					</div>
				{/each}
			</div>
		{:else}
			<!-- Editorial: a wide opener, then two rows of a large and a small photo, mirrored. -->
			<div class="grid gap-(--gen-gutter)">
				{@render tile(visible[0], 0, 'aspect-4/3 @min-[48rem]/section:aspect-[21/8]')}
				<div class="editorial-row" data-flip="false">
					{@render tile(visible[1], 1, 'fill')}
					{@render tile(visible[2], 2, 'fill')}
				</div>
				<div class="editorial-row" data-flip="true">
					{@render tile(visible[3], 3, 'fill')}
					{@render tile(visible[4], 4, 'fill')}
				</div>
			</div>
		{/if}
	</div>
	<Lightbox photos={visible} index={open} onIndexChange={(next) => (open = next)} />
</SectionShell>

<style>
	/* Below the section breakpoint the prints sit flat in two columns. */
	.collage {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--gen-gutter);
	}
	.collage-slot:first-child {
		grid-column: 1 / -1;
	}
	.editorial-row {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		grid-auto-rows: 16rem;
		gap: var(--gen-gutter);
	}
	@container section (min-width: 48rem) {
		.collage {
			display: block;
			aspect-ratio: 16 / 10;
		}
		.collage-slot {
			position: absolute;
			left: var(--x);
			top: var(--y);
			width: var(--w);
			z-index: var(--z);
			rotate: var(--tilt);
			transition: rotate 300ms ease-out;
		}
		.collage-slot:hover,
		.collage-slot:focus-within {
			rotate: 0deg;
			z-index: 4 !important;
		}
		.editorial-row {
			grid-template-columns: 7fr 5fr;
			grid-auto-rows: auto;
			aspect-ratio: 12 / 5;
		}
		.editorial-row[data-flip='true'] {
			grid-template-columns: 5fr 7fr;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.collage-slot {
			transition: none;
		}
	}
	/* Fill tiles with a caption below keep the caption inside the slot's height. */
	.has-captions :global(figure) {
		min-height: 0;
	}
</style>
