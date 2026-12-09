<script lang="ts">
	import { Button } from 'entasis/button';
	import { Carousel } from 'entasis/carousel';
	import { Marquee } from 'entasis/marquee';
	import { arrowLeftIcon } from 'entasis/icons/arrowLeft';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { arrowsOutIcon } from 'entasis/icons/arrowsOut';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import Lightbox from './Lightbox.svelte';
	import PhotoTile from './PhotoTile.svelte';
	import { galleryPhotos, motionHeader } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Layout = 'carousel' | 'marquee' | 'coverflow' | 'accordion' | 'slider' | 'thumbnails';
	const tone = $derived(params.tone as Tone);
	const layout = $derived(params.layout as Layout);
	const per = $derived(Number(params.per));
	const navigation = $derived(params.navigation as 'arrows' | 'dots' | 'progress');
	const caption = $derived(params.caption as 'none' | 'below' | 'overlay');
	const intro = $derived(params.intro as 'start' | 'center' | 'side');
	const side = $derived(intro === 'side');

	// Seven photos for the moving layouts; the accordion keeps five so every panel stays legible.
	const photos = $derived(galleryPhotos.slice(0, layout === 'accordion' ? 5 : 7));
	let active = $state(0);
	let open = $state<number | null>(null);
	const go = (index: number) => {
		active = (index + photos.length) % photos.length;
	};

	// Fills and dots read on every tone: primary ink, neutral on a tint band.
	const ink = $derived(tone === 'tint' ? 'bg-neutral' : 'bg-primary');
	// The library's progress track is the recessed surface, which vanishes on a muted band and
	// darkens on an inverse one; the slider sits at its start, so the line read as nothing at all.
	// The track takes the same faint ink as the self-built pagers' lines.
	const track = 'bg-neutral/15';
	const pad = (value: number) => String(value).padStart(2, '0');

	// The carousel shares the section gutter. The library leaves one gap after the last visible
	// slide, so a negative peek of gap / slides gives it back and the slides span the content column
	// edge to edge; a phone keeps its deliberate peek of the next photo when several share the view.
	let gutter = $state(24);
	const fit = $derived(per === 1 ? -gutter : { xs: 48, sm: -gutter / 2, lg: -gutter / per });
	const carouselFrames: Record<number, string> = {
		1: 'aspect-4/3 @min-[48rem]/section:aspect-[21/9]',
		2: 'aspect-4/3',
		3: 'aspect-4/5'
	};
	const marqueeColumns = $derived([
		galleryPhotos.filter((_, index) => index % 3 === 0),
		galleryPhotos.filter((_, index) => index % 3 === 1),
		galleryPhotos.filter((_, index) => index % 3 === 2)
	]);
	const marqueeRows = $derived([galleryPhotos.slice(0, 7), galleryPhotos.slice(7, 14)]);
	const rowFrames = ['aspect-4/3', 'aspect-4/5', 'aspect-3/2', 'aspect-square'];
	// Marquee rows share one height; widths vary so the strip reads as prints of different sizes.
	const rowWidths = ['w-64', 'w-48', 'w-72', 'w-56'];

	/** Coverflow offset of a photo from the active one, wrapped to the nearest side. */
	const offsetOf = (index: number) => {
		let offset = index - active;
		const half = Math.floor(photos.length / 2);
		if (offset > half) offset -= photos.length;
		if (offset < -half) offset += photos.length;
		return offset;
	};
	const keys = (event: KeyboardEvent) => {
		if (event.key === 'ArrowRight') go(active + 1);
		if (event.key === 'ArrowLeft') go(active - 1);
	};
</script>

{#snippet header()}
	<SectionHeader
		align={intro === 'center' ? 'center' : 'start'}
		headline={params.headline as Headline}
		eyebrow={motionHeader.eyebrow}
		title={motionHeader.title}
		body={motionHeader.body}
	/>
{/snippet}

{#snippet arrows()}
	<span class="gap-sm flex shrink-0">
		<Button
			size={kit.step(0)}
			{...kit.quiet()}
			squared
			label="Previous photo"
			onclick={() => go(active - 1)}
		>
			{@render arrowLeftIcon()}
		</Button>
		<Button
			size={kit.step(0)}
			{...kit.quiet()}
			squared
			label="Next photo"
			onclick={() => go(active + 1)}
		>
			{@render arrowRightIcon()}
		</Button>
	</span>
{/snippet}

{#snippet pager(centered: boolean)}
	<!-- The pager the self-built layouts share: arrows, clickable dots, or a progress line. -->
	<div class="gap-lg flex items-center {centered ? 'justify-center' : 'justify-between'}">
		{#if navigation === 'dots'}
			<div class="gap-xs flex items-center" role="group" aria-label="Choose a photo">
				{#each photos as photo, index (photo.src)}
					<button
						type="button"
						class="grid size-6 place-items-center rounded-full"
						aria-label="Show photo {index + 1}: {photo.title}"
						aria-current={index === active ? 'true' : undefined}
						onclick={() => go(index)}
					>
						<span
							class="block h-2 rounded-full transition-[width] duration-300 motion-reduce:transition-none {index ===
							active
								? `w-6 ${ink}`
								: 'bg-neutral/30 w-2'}"
						></span>
					</button>
				{/each}
			</div>
		{:else if navigation === 'progress'}
			<div class="gap-md flex min-w-0 flex-1 items-center">
				<span class="font-mono text-sm tabular-nums" aria-live="polite">
					{pad(active + 1)}<span class="text-neutral/70">{` / ${pad(photos.length)}`}</span>
				</span>
				<span
					class="bg-neutral/15 relative h-0.5 max-w-64 min-w-0 flex-1 overflow-hidden rounded-full"
				>
					<span
						class="absolute inset-y-0 start-0 rounded-full transition-[width] duration-500 motion-reduce:transition-none {ink}"
						style:width="{((active + 1) / photos.length) * 100}%"
					></span>
				</span>
			</div>
			{@render arrows()}
		{:else}
			<span class="font-mono text-sm tabular-nums {centered ? 'sr-only' : ''}" aria-live="polite">
				{pad(active + 1)}<span class="text-neutral/70">{` / ${pad(photos.length)}`}</span>
			</span>
			{@render arrows()}
		{/if}
	</div>
{/snippet}

{#snippet activeCaption(centered: boolean)}
	{#if caption === 'below'}
		<div
			class="gap-xs flex flex-col {centered ? 'items-center text-center' : ''}"
			aria-live="polite"
		>
			<span class="text-lg font-semibold tracking-tight">{photos[active].title}</span>
			<span class="text-neutral/70 text-sm">{photos[active].place}</span>
		</div>
	{/if}
{/snippet}

{#snippet stage()}
	{#if layout === 'carousel'}
		<!-- The track's bleed keeps the photos' focus rings; a clip just outside the column hides the
		     neighbours waiting in it (and keeps them from widening a phone's page), so the visible
		     photos meet the column's edges exactly. The shell starts the slides flush with the
		     carousel, so the photos sit at the section's gap under the heading like every other
		     layout. -->
		<div class="overflow-clip [overflow-clip-margin:0.75rem]">
			<div aria-hidden="true" class="h-0 w-(--gen-gutter)" bind:clientWidth={gutter}></div>
			<Carousel
				items={photos}
				snapAlign="start"
				layout={per === 1 ? 1 : { xs: 1, sm: 2, lg: per }}
				gaps={gutter}
				partialDelta={fit}
				theme={intro === 'center'
					? {
							footer: { base: 'justify-center gap-xl' },
							navigation: { base: 'ms-0' },
							dots: { base: 'flex-none' },
							progress: { base: `w-48 flex-none ${track}` }
						}
					: { progress: { base: track } }}
				navigationButton={navigation === 'dots' ? false : { color: 'neutral', size: kit.size }}
				pagination={navigation === 'arrows'
					? false
					: navigation === 'dots'
						? { variant: 'dots', color: tone === 'tint' ? 'neutral' : kit.accent }
						: { variant: 'line', color: tone === 'tint' ? 'neutral' : kit.accent }}
			>
				{#snippet children({ item, index })}
					<PhotoTile
						photo={item}
						{index}
						{caption}
						frame={carouselFrames[per]}
						onOpen={() => (open = index)}
					/>
				{/snippet}
			</Carousel>
		</div>
	{:else if layout === 'marquee'}
		{#if per === 3}
			<!-- Three columns drift upward at different speeds; the middle one runs against them. -->
			<div
				class="grid h-[34rem] grid-cols-2 gap-(--gen-gutter) overflow-hidden @min-[48rem]/section:grid-cols-3"
			>
				{#each marqueeColumns as column, col (col)}
					<Marquee
						direction="up"
						reverse={col === 1}
						speed={50 + col * 12}
						class="h-full [--gap:var(--gen-gutter)] {col === 2
							? '@max-[48rem]/section:hidden'
							: ''}"
					>
						<div class="flex flex-col gap-(--gen-gutter)">
							{#each column as photo, index (photo.src)}
								<PhotoTile
									{photo}
									index={galleryPhotos.indexOf(photo)}
									caption={caption === 'below' ? 'overlay' : caption}
									frame={rowFrames[(index + col) % rowFrames.length]}
									onOpen={() => (open = galleryPhotos.indexOf(photo))}
								/>
							{/each}
						</div>
					</Marquee>
				{/each}
			</div>
		{:else}
			<div class="flex flex-col gap-(--gen-gutter) overflow-hidden">
				{#each marqueeRows.slice(0, per) as row, r (r)}
					<Marquee speed={70 + r * 15} reverse={r === 1} class="[--gap:var(--gen-gutter)]">
						<div class="flex gap-(--gen-gutter)">
							{#each row as photo, index (photo.src)}
								<PhotoTile
									{photo}
									index={galleryPhotos.indexOf(photo)}
									{caption}
									stack
									frame="fill"
									class="shrink-0 {rowWidths[(index + r) % rowWidths.length]} {per === 1
										? 'h-64 @min-[48rem]/section:h-80'
										: 'h-52 @min-[48rem]/section:h-60'}"
									onOpen={() => (open = galleryPhotos.indexOf(photo))}
								/>
							{/each}
						</div>
					</Marquee>
				{/each}
			</div>
		{/if}
	{:else if layout === 'coverflow'}
		<div class="gap-lg flex flex-col">
			<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
			<div
				class="coverflow relative h-72 overflow-hidden @min-[48rem]/section:h-[26rem]"
				role="group"
				aria-roledescription="carousel"
				aria-label="Photos, use the arrow keys to browse"
				onkeydown={keys}
			>
				{#each photos as photo, index (photo.src)}
					{@const offset = offsetOf(index)}
					{@const hidden = Math.abs(offset) > 2}
					<div
						class="cover"
						style:--offset={offset}
						style:--depth={Math.abs(offset)}
						style:z-index={10 - Math.abs(offset)}
						data-side={offset < 0 ? 'start' : offset > 0 ? 'end' : 'center'}
						data-hidden={hidden || undefined}
						aria-hidden={hidden || undefined}
					>
						<button
							type="button"
							tabindex={hidden ? -1 : 0}
							class="bg-surface-recessed focus-visible:outline-primary relative block aspect-4/5 w-full overflow-hidden rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 {offset ===
							0
								? 'lift-3 cursor-zoom-in'
								: 'cursor-pointer'}"
							onclick={() => (offset === 0 ? (open = index) : go(index))}
						>
							<img src={photo.src} alt={photo.alt} loading="lazy" class="size-full object-cover" />
							{#if caption === 'overlay' && offset === 0}
								<span
									class="bg-surface text-neutral px-md py-sm bottom-sm absolute inset-x-[var(--space-sm)] flex flex-col items-start rounded-md text-start"
								>
									<span class="text-sm font-medium">{photo.title}</span>
									<span class="text-neutral/70 text-xs">{photo.place}</span>
								</span>
							{/if}
						</button>
					</div>
				{/each}
			</div>
			{@render activeCaption(true)}
			{@render pager(true)}
		</div>
	{:else if layout === 'accordion'}
		<!-- Panels widen as they are hovered, focused or pressed; the open one carries the caption. -->
		<div
			class="gap-sm flex h-[30rem] flex-col @min-[48rem]/section:h-[28rem] @min-[48rem]/section:flex-row"
		>
			{#each photos as photo, index (photo.src)}
				{@const current = index === active}
				<button
					type="button"
					class="panel bg-surface-recessed focus-visible:outline-primary relative min-h-0 min-w-0 overflow-hidden rounded-lg text-start focus-visible:outline-2 focus-visible:outline-offset-2"
					style:flex-grow={current ? 5 : 1}
					aria-expanded={current}
					onpointerenter={(event) => {
						if (event.pointerType === 'mouse') go(index);
					}}
					onfocus={() => go(index)}
					onclick={() => (current ? (open = index) : go(index))}
				>
					<img
						src={photo.src}
						alt={photo.alt}
						loading="lazy"
						class="absolute inset-0 size-full object-cover"
					/>
					{#if current && caption !== 'none'}
						<span
							class="bg-surface text-neutral px-md py-sm bottom-sm gap-md absolute inset-x-[var(--space-sm)] flex items-center justify-between rounded-md"
						>
							<span class="flex min-w-0 flex-col">
								<span class="truncate text-sm font-medium">{photo.title}</span>
								<span class="text-neutral/70 truncate text-xs">{photo.place}</span>
							</span>
							<span class="text-neutral/70 shrink-0" aria-hidden="true">
								{@render arrowsOutIcon()}
							</span>
						</span>
					{:else if !current}
						<span
							class="bg-surface text-neutral px-sm py-xs top-sm absolute start-[var(--space-sm)] rounded-sm font-mono text-xs tabular-nums"
							aria-hidden="true"
						>
							{pad(index + 1)}
						</span>
					{/if}
				</button>
			{/each}
		</div>
	{:else if layout === 'slider'}
		<!-- The current photo large, the next one waiting beside it. On a phone the side column
		     drops under the photo with only its caption and pager: they keep the thumbnails'
		     step from the photo instead of the section's gap, so the caption stays with it. -->
		{@const next = (active + 1) % photos.length}
		<div class="gen-grid items-end" style:row-gap="var(--space-md)">
			<div class="gen-col gap-md flex flex-col" style:--gen-span={8}>
				{#key active}
					<div class="slide-in">
						<PhotoTile
							photo={photos[active]}
							index={active}
							caption={caption === 'overlay' ? 'overlay' : 'none'}
							frame="aspect-4/3 @min-[48rem]/section:aspect-3/2"
							onOpen={() => (open = active)}
						/>
					</div>
				{/key}
			</div>
			<div class="gen-col gap-lg flex flex-col" style:--gen-span={4} style:--gen-start={9}>
				<button
					type="button"
					class="group gap-sm flex flex-col text-start @max-[48rem]/section:hidden"
					onclick={() => go(next)}
				>
					<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase">Next up</span>
					<!-- A landscape frame keeps the side column shorter than the current photo, so the
					     photo starts at the section's gap and both columns end on one line. -->
					<span class="bg-surface-recessed block aspect-4/3 overflow-hidden rounded-md">
						<img
							src={photos[next].src}
							alt={photos[next].alt}
							loading="lazy"
							class="size-full object-cover transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none"
						/>
					</span>
					<span class="text-neutral/70 text-sm">{photos[next].title}</span>
				</button>
				<span class="border-neutral-muted border-t @max-[48rem]/section:hidden" aria-hidden="true"
				></span>
				{@render activeCaption(false)}
				{@render pager(false)}
			</div>
		</div>
	{:else}
		<!-- One photo large, the whole set as a strip of thumbnails beneath it. -->
		<div class="gap-md flex flex-col">
			{#key active}
				<div class="slide-in">
					<PhotoTile
						photo={photos[active]}
						index={active}
						caption={caption === 'overlay' ? 'overlay' : 'none'}
						frame="aspect-4/3 @min-[48rem]/section:aspect-video"
						onOpen={() => (open = active)}
					/>
				</div>
			{/key}
			<!-- Without a caption below, the arrows keep to the heading's side: centred under a centred
			     heading, at the end otherwise. -->
			<div
				class="gap-md flex items-center {caption === 'below'
					? 'justify-between'
					: intro === 'center'
						? 'justify-center'
						: 'justify-end'}"
			>
				{@render activeCaption(false)}
				{@render arrows()}
			</div>
			<div class="gap-sm grid grid-cols-7" role="group" aria-label="Choose a photo">
				{#each photos as photo, index (photo.src)}
					<button
						type="button"
						class="bg-surface-recessed focus-visible:outline-primary aspect-square overflow-hidden rounded-md transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none {index ===
						active
							? 'ring-primary ring-2 ring-offset-2 ring-offset-(--color-surface)'
							: 'opacity-70 hover:opacity-100'}"
						aria-label="Show photo {index + 1}: {photo.title}"
						aria-current={index === active ? 'true' : undefined}
						onclick={() => go(index)}
					>
						<img
							src={photo.src}
							alt=""
							aria-hidden="true"
							loading="lazy"
							class="size-full object-cover"
						/>
					</button>
				{/each}
			</div>
		</div>
	{/if}
{/snippet}

<SectionShell {tone} density={params.density as SectionDensity} label="Photo gallery">
	{#if side}
		<div class="gen-grid items-center">
			<div class="gen-col" style:--gen-span={4}>{@render header()}</div>
			<div class="gen-col" style:--gen-span={8} style:--gen-start={5}>{@render stage()}</div>
		</div>
	{:else}
		<div class="gen-flow">
			{@render header()}
			{@render stage()}
		</div>
	{/if}
	<Lightbox
		photos={layout === 'marquee' ? galleryPhotos : photos}
		index={open}
		onIndexChange={(next) => (open = next)}
	/>
</SectionShell>

<style>
	/* Coverflow: the active print faces the viewer, its neighbours turn away in 3D. */
	.coverflow {
		perspective: 1400px;
	}
	.cover {
		position: absolute;
		top: 50%;
		left: 50%;
		width: min(62%, 20rem);
		translate: -50% -50%;
		transform: translateX(calc(var(--offset) * 58%)) translateZ(calc(var(--depth) * -140px))
			rotateY(0deg);
		transition:
			transform 600ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 400ms ease-out;
	}
	.cover[data-side='start'] {
		transform: translateX(calc(var(--offset) * 58%)) translateZ(calc(var(--depth) * -140px))
			rotateY(38deg);
	}
	.cover[data-side='end'] {
		transform: translateX(calc(var(--offset) * 58%)) translateZ(calc(var(--depth) * -140px))
			rotateY(-38deg);
	}
	.cover[data-hidden] {
		opacity: 0;
		pointer-events: none;
	}
	/* Reduced motion: a flat row, side photos stepped back by scale, nothing turns or glides. */
	@media (prefers-reduced-motion: reduce) {
		.cover,
		.cover[data-side] {
			transform: translateX(calc(var(--offset) * 106%)) scale(calc(1 - var(--depth) * 0.12));
			transition: none;
		}
	}
	:global(html[data-entasis-reduce-motion]) .cover,
	:global(html[data-entasis-reduce-motion]) .cover[data-side] {
		transform: translateX(calc(var(--offset) * 106%)) scale(calc(1 - var(--depth) * 0.12));
		transition: none;
	}
	.panel {
		flex-basis: 0;
		transition: flex-grow 500ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.slide-in {
		animation: slide-in 450ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	@keyframes slide-in {
		from {
			opacity: 0;
			translate: 0 0.5rem;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.panel {
			transition: none;
		}
		.slide-in {
			animation: none;
		}
	}
</style>
