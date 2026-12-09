<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { AnimatedNumber } from 'entasis/animated-number';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Carousel } from 'entasis/carousel';
	import { Meter, type MeterThemeProps } from 'entasis/meter';
	import { Rating } from 'entasis/rating';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { armchairIcon } from 'entasis/icons/armchair';
	import { babyIcon } from 'entasis/icons/baby';
	import { chartLineUpIcon } from 'entasis/icons/chartLineUp';
	import { globeIcon } from 'entasis/icons/globe';
	import { graduationCapIcon } from 'entasis/icons/graduationCap';
	import { sunHorizonIcon } from 'entasis/icons/sunHorizon';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import {
		perks,
		scores,
		values,
		workplacePhotos,
		type CultureItem,
		type Score,
		type WorkplacePhoto
	} from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Panel = 'values' | 'perks' | 'scores' | 'photos';
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'reasons' | 'beside' | 'photo' | 'slider');
	const panel = $derived(params.panel as Panel);
	const count = $derived(Number(params.count));
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const center = $derived(params.align === 'center');
	const cta = $derived(params.cta as 'none' | 'button' | 'link');

	const perkIcons: Snippet[] = [
		globeIcon,
		sunHorizonIcon,
		graduationCapIcon,
		chartLineUpIcon,
		babyIcon,
		armchairIcon
	];
	// A slider pages through the whole set; the other layouts show `count` of it.
	const pool = $derived(
		panel === 'values'
			? values.length
			: panel === 'perks'
				? perks.length
				: panel === 'scores'
					? scores.length
					: workplacePhotos.length
	);
	const shown = $derived(layout === 'slider' ? pool : count);
	const indices = $derived(Array.from({ length: shown }, (_, index) => index));

	// The surface each tone paints, so a veil over a photo reads as the section itself.
	const toneSurface: Record<Tone, string> = {
		plain: 'bg-surface',
		muted: 'bg-surface-recessed',
		tint: 'bg-primary-muted',
		inverse: 'bg-surface',
		brand: 'bg-primary'
	};
	// An icon tile steps off what it sits on: a soft card already paints a muted rung.
	const tileClass = $derived(
		cards === 'soft'
			? 'bg-surface text-primary-readable'
			: 'bg-primary-muted text-primary-muted-readable'
	);
	const accent = $derived(kit.accent === 'neutral' ? 'neutral' : 'primary');
	const meterTheme: MeterThemeProps = { indicator: { base: 'hidden' }, track: { base: 'mt-0' } };
	const innerGap = $derived(density === 'comfortable' ? 'gap-lg' : 'gap-md');
	// Under a centred heading the reasons centre their own copy, so the block reads as one column.
	const centerItems = $derived(center ? 'items-center text-center' : '');
	// Centred copy balances its lines, so a short last line never hangs alone under a full one.
	const bodyWrap = $derived(center ? 'text-balance' : 'text-pretty');
	const pad = (index: number) => String(index + 1).padStart(2, '0');
	const heroPhoto = workplacePhotos[2];
	// Each slide is a share of the track less one gap, which leaves a gap's worth of the next slide
	// at the trailing edge. Handing each slide back its share of that gap lays the visible slides
	// flush with both edges of the content column, so the row centres like a grid does.
	const slideGap = 24;
	const slideLayout = $derived(
		count === 4 ? { xs: 1, sm: 2, lg: 3, xl: 4 } : { xs: 1, sm: 2, lg: 3 }
	);
	const flush = $derived(
		Object.fromEntries(
			Object.entries(slideLayout).map(([step, size]) => [step, -slideGap / size])
		) as Record<keyof typeof slideLayout, number>
	);
	// The progress track is the recessed rung, which a muted band already paints: it takes a
	// neutral wash that holds on every tone.
	const carouselTheme = $derived({
		progress: { base: `bg-neutral/10 ${center ? 'w-40 flex-none' : ''}` },
		...(center ? { footer: { base: 'justify-center gap-xl' }, navigation: { base: 'ms-0' } } : {})
	});
</script>

{#snippet microLabel(text: string)}
	<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase tabular-nums">
		{text}
	</span>
{/snippet}

{#snippet value(item: CultureItem, index: number, inline: boolean)}
	<div
		class="flex {inline ? 'gap-lg flex-row items-baseline' : `flex-col ${innerGap} ${centerItems}`}"
	>
		{@render microLabel(pad(index))}
		<div class="gap-xs flex flex-col">
			<h3 class="text-base font-semibold text-balance">{item.title}</h3>
			<p class="text-neutral/70 text-sm {bodyWrap}">{item.body}</p>
		</div>
	</div>
{/snippet}

{#snippet perk(item: CultureItem, index: number, inline: boolean)}
	<div
		class="flex {inline
			? 'gap-md flex-row items-start'
			: `flex-col ${centerItems || 'items-start'} ${innerGap}`}"
	>
		<span
			class="grid size-10 shrink-0 place-items-center rounded-md text-lg {tileClass}"
			aria-hidden="true"
		>
			{@render perkIcons[index % perkIcons.length]()}
		</span>
		<div class="gap-xs flex flex-col">
			<h3 class="text-base font-semibold text-balance">{item.title}</h3>
			<p class="text-neutral/70 text-sm {bodyWrap}">{item.body}</p>
		</div>
	</div>
{/snippet}

{#snippet score(item: Score)}
	<div class="flex h-full flex-col {innerGap} {centerItems}">
		<!-- The label heads the score but reads as a mono label: its face sits on an inner span, so
		     an editorial display face on headings does not reach it. -->
		<h3 class="text-neutral/70 text-xs font-normal">
			<span class="font-mono tracking-widest uppercase">{item.label}</span>
		</h3>
		<!-- A score is a display numeral: it outranks the copy around it, as a figure should. -->
		<span class="gen-display text-4xl font-bold tracking-tight lining-nums tabular-nums">
			<AnimatedNumber
				value={item.value}
				suffix={item.suffix}
				locale="en-US"
				format={item.decimals
					? { minimumFractionDigits: item.decimals, maximumFractionDigits: item.decimals }
					: undefined}
			/>
		</span>
		<!-- Every score keeps a vignette row, empty or not, so the details line up across a row. -->
		<div class="flex h-5 w-full items-center {center ? 'justify-center' : ''}">
			{#if item.vignette === 'rating'}
				<Rating value={item.value} size={kit.step(-1)} color="warning" />
			{:else if item.vignette === 'meter'}
				<div class="w-full" aria-hidden="true">
					<Meter value={item.value} size={kit.step(-1)} color={accent} theme={meterTheme} />
				</div>
			{/if}
		</div>
		<p class="text-neutral/70 text-sm {bodyWrap}">{item.detail}</p>
	</div>
{/snippet}

{#snippet photo(item: WorkplacePhoto, ratio: string)}
	<figure class="gap-md flex flex-col">
		<img
			src={photoOf('workplace', item.index)}
			alt={item.alt}
			loading="lazy"
			class="w-full rounded-lg object-cover {ratio}"
		/>
		<figcaption class="gap-sm flex items-baseline text-sm">
			<span class="text-neutral/70 font-mono text-xs tabular-nums" aria-hidden="true">
				{pad(workplacePhotos.indexOf(item))}
			</span>
			<span class="text-pretty">{item.caption}</span>
		</figcaption>
	</figure>
{/snippet}

{#snippet content(index: number, inline: boolean)}
	{#if panel === 'values'}
		{@render value(values[index], index, inline)}
	{:else if panel === 'perks'}
		{@render perk(perks[index], index, inline)}
	{:else if panel === 'scores'}
		{@render score(scores[index])}
	{/if}
{/snippet}

{#snippet item(index: number, inline: boolean)}
	{#if panel === 'photos'}
		{@render photo(workplacePhotos[index], count === 3 ? 'aspect-4/5' : 'aspect-3/4')}
	{:else if cards === 'ghost'}
		<div class="border-neutral-muted pt-lg h-full border-t">{@render content(index, inline)}</div>
	{:else}
		<Card variant={cards} {density} class="text-neutral h-full">
			{@render content(index, inline)}
		</Card>
	{/if}
{/snippet}

{#snippet action()}
	{#if cta === 'button'}
		<div class="pt-sm">
			<Button
				href={resolve('/blocks/generative')}
				size={kit.step(1)}
				{...kit.action()}
				suffix={arrowRightIcon}
			>
				See open roles
			</Button>
		</div>
	{:else if cta === 'link'}
		<a
			href={resolve('/blocks/generative')}
			class="gap-xs inline-flex items-center text-sm font-medium hover:underline {tone === 'tint'
				? 'text-primary-muted-readable'
				: 'text-primary-readable'}"
		>
			Read how we work {@render arrowRightIcon()}
		</a>
	{/if}
{/snippet}

{#snippet header(align: 'start' | 'center')}
	<SectionHeader
		{align}
		headline={params.headline as Headline}
		eyebrow="Careers at Meridian"
		title="Calm work, done well, with people who care."
		body="Twenty-four people in twelve countries, planning the way we ask our customers to: written down, unhurried, and shipped every week."
	>
		{@render action()}
	</SectionHeader>
{/snippet}

{#snippet mosaic()}
	<!-- Three photos: one tall beside two; four: two columns, the second set lower. A caption
	     sits on a chip of the section's own surface, never on the bare picture. -->
	<div
		class="gap-md grid grid-cols-2 {count === 3
			? 'grid-rows-2'
			: '@min-[36rem]/section:pb-(--gen-gap)'}"
	>
		{#each indices as index (index)}
			{@const item = workplacePhotos[index]}
			<figure
				class="relative overflow-hidden rounded-lg {count === 3 && index === 0
					? 'row-span-2'
					: count === 3
						? 'aspect-4/3'
						: 'aspect-4/5'} {count === 4 && index % 2 === 1
					? '@min-[36rem]/section:translate-y-(--gen-gap)'
					: ''}"
			>
				<img
					src={photoOf('workplace', item.index)}
					alt={item.alt}
					loading="lazy"
					class="absolute inset-0 size-full object-cover"
				/>
				<figcaption
					class="bottom-sm px-sm py-xs text-neutral absolute start-[var(--space-sm)] end-[var(--space-sm)] w-fit max-w-[calc(100%-var(--space-sm)*2)] truncate rounded-md text-xs font-medium @max-[36rem]/section:hidden {toneSurface[
						tone
					]}"
				>
					{item.caption}
				</figcaption>
			</figure>
		{/each}
	</div>
{/snippet}

{#snippet besidePanel()}
	{#if panel === 'photos'}
		{@render mosaic()}
	{:else if count === 4}
		<div class="gen-items" data-cols="2">
			{#each indices as index (index)}
				{@render item(index, false)}
			{/each}
		</div>
	{:else}
		<!-- Three reasons run down the column, each a single line of marker and copy. -->
		<div class="flex flex-col gap-(--gen-gutter)">
			{#each indices as index (index)}
				{@render item(index, true)}
			{/each}
		</div>
	{/if}
{/snippet}

{#snippet row()}
	<div class="gen-items" data-cols={count}>
		{#each indices as index (index)}
			{@render item(index, false)}
		{/each}
	</div>
{/snippet}

<SectionShell {tone} {density} label="Careers">
	{#if layout === 'beside'}
		<div class="gen-grid items-center">
			<div class="gen-col" style:--gen-span={5} style:--gen-row={1}>
				{@render header('start')}
			</div>
			<div class="gen-col" style:--gen-span={7} style:--gen-start={6} style:--gen-row={1}>
				{@render besidePanel()}
			</div>
		</div>
	{:else if layout === 'photo'}
		<div class="gen-flow">
			<!-- The header sits in a notch cut from the photo's lower corner, in the section's own
			     surface, so the copy never lies on the picture itself. -->
			<div class="relative">
				<img
					src={photoOf('workplace', heroPhoto.index)}
					alt={heroPhoto.alt}
					class="aspect-4/3 w-full rounded-lg object-cover @min-[48rem]/section:aspect-[21/10]"
				/>
				<div
					class="pt-lg @min-[48rem]/section:pe-xl @min-[48rem]/section:pt-xl {toneSurface[
						tone
					]} @min-[48rem]/section:absolute @min-[48rem]/section:start-0 @min-[48rem]/section:bottom-0 @min-[48rem]/section:w-[min(38rem,60%)] @min-[48rem]/section:rounded-se-lg"
				>
					{@render header('start')}
				</div>
			</div>
			{@render row()}
		</div>
	{:else if layout === 'slider'}
		<div class="gen-flow">
			<div class="gen-grid">
				<div
					class="gen-col"
					style:--gen-span={8}
					style:--gen-start={center ? 3 : 1}
					style:--gen-row={1}
				>
					{@render header(center ? 'center' : 'start')}
				</div>
			</div>
			<!-- The slider bleeds past its box for shadow room: a clip just past the content edge keeps
			     the next slide, a gap away, out of view, and each slide keeps a pixel for its ring.
			     Centred, the progress line and the arrows centre under the track. -->
			<div class="-ms-px ps-px [clip-path:inset(-4rem_-2px_-4rem_0)]">
				<Carousel
					items={indices}
					snapAlign="start"
					layout={slideLayout}
					gaps={slideGap}
					partialDelta={flush}
					navigationButton={{ color: 'neutral', size: kit.size }}
					pagination={{ variant: 'line', color: kit.accent }}
					theme={carouselTheme}
				>
					{#snippet children({ item: index })}
						<div class="h-full p-px">{@render item(index, false)}</div>
					{/snippet}
				</Carousel>
			</div>
		</div>
	{:else}
		<div class="gen-flow">
			<div class="gen-grid">
				<div
					class="gen-col"
					style:--gen-span={center ? 8 : 7}
					style:--gen-start={center ? 3 : 1}
					style:--gen-row={1}
				>
					{@render header(center ? 'center' : 'start')}
				</div>
			</div>
			{@render row()}
		</div>
	{/if}
</SectionShell>
