<script lang="ts">
	import { Avatar } from 'entasis/avatar';
	import { Carousel } from 'entasis/carousel';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { chapters, founder, storyHeader, storyPhotos, type AboutPhoto } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	// Chapter titles keep the theme sans in every kit (the shell sets only headings in the display face).
	const titleSteps = { base: 'text-base', large: 'text-lg' };

	const sided = new Set(['split', 'sticky']);
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'split' | 'columns' | 'sticky' | 'ruled');
	const media = $derived(params.media as 'none' | 'photo' | 'pair' | 'mosaic' | 'slider');
	const voice = $derived(params.voice as 'none' | 'signature' | 'quote');
	const mediaFirst = $derived(params.mediaSide === 'start');
	const center = $derived(params.align === 'center');
	const story = $derived(chapters.slice(0, Number(params.story)));
	const rule = $derived(tone === 'tint' ? 'border-primary/20' : 'border-neutral-muted');
	const accentInk = $derived(
		tone === 'tint' ? 'text-primary-muted-readable' : 'text-primary-readable'
	);
	const src = (photo: AboutPhoto) => photoOf(photo.subject, photo.index);
	// The slider's chrome follows the section: under a centred story the progress line and arrows
	// gather in the middle, and on a recessed band the line's track takes a hairline tint, since
	// the recessed surface it uses is the band itself.
	const centredChrome = $derived(center && !sided.has(layout));
	const sliderTheme = $derived({
		footer: { base: centredChrome ? 'justify-center' : '' },
		navigation: { base: centredChrome ? 'ms-0' : '' },
		progress: {
			base: `${centredChrome ? 'w-40 flex-none' : ''} ${tone === 'muted' ? 'bg-neutral/15' : ''}`
		}
	});
	const storyColumns: Record<number, string> = {
		2: '@min-[40rem]/section:grid-cols-2',
		3: '@min-[40rem]/section:grid-cols-2 @min-[56rem]/section:grid-cols-3'
	};
</script>

{#snippet image(photo: AboutPhoto, ratio: string, extra = '')}
	<div class="bg-surface-recessed overflow-hidden rounded-lg {ratio} {extra}">
		<img src={src(photo)} alt={photo.alt} loading="lazy" class="size-full object-cover" />
	</div>
{/snippet}

{#snippet pictures(wide: boolean)}
	<!-- The same five pictures, framed as one photo, an editorial pair, a mosaic, or a slider. -->
	{#if media === 'photo'}
		{@render image(
			storyPhotos[0],
			wide ? 'aspect-video @min-[48rem]/section:aspect-[21/9]' : 'aspect-4/5'
		)}
	{:else if media === 'pair'}
		<div class="grid grid-cols-2 items-start gap-(--gen-gutter)">
			{@render image(storyPhotos[1], wide ? 'aspect-4/3' : 'aspect-3/4')}
			{@render image(storyPhotos[4], wide ? 'aspect-4/3' : 'aspect-3/4', 'mt-layout-lg')}
		</div>
	{:else if media === 'mosaic'}
		<div
			class="grid grid-cols-2 gap-(--gen-gutter) {wide ? '@min-[48rem]/section:grid-cols-4' : ''}"
		>
			{@render image(
				storyPhotos[0],
				'h-full',
				`row-span-2 ${wide ? '@min-[48rem]/section:col-span-2' : ''}`
			)}
			{@render image(storyPhotos[1], 'aspect-square')}
			{@render image(storyPhotos[3], 'aspect-square')}
			{#if wide}
				{@render image(storyPhotos[4], 'aspect-square', 'hidden @min-[48rem]/section:block')}
				{@render image(storyPhotos[2], 'aspect-square', 'hidden @min-[48rem]/section:block')}
			{/if}
		</div>
	{:else if media === 'slider'}
		<!-- The carousel sizes a slide as its share of the track less one gap, so a row of slides
		     ends a gap short of the column; a negative peek of gap / slides gives that room back. -->
		<div class="-ms-px ps-px [clip-path:inset(-4rem_0_-4rem_0)]">
			<Carousel
				items={storyPhotos}
				snapAlign="start"
				layout={wide ? { xs: 1, md: 2 } : 1}
				gaps={16}
				partialDelta={wide ? { xs: -16, md: -8 } : -16}
				navigationButton={{ color: 'neutral', size: kit.size }}
				pagination={{ variant: 'line', color: kit.accent === 'neutral' ? 'neutral' : 'primary' }}
				theme={sliderTheme}
			>
				{#snippet children({ item })}
					<div class="whitespace-normal">
						{@render image(item, wide ? 'aspect-video' : 'aspect-4/5')}
					</div>
				{/snippet}
			</Carousel>
		</div>
	{/if}
{/snippet}

{#snippet heading(align: 'start' | 'center')}
	<SectionHeader
		{align}
		headline={params.headline as Headline}
		eyebrow={storyHeader.eyebrow}
		title={storyHeader.title}
		body={storyHeader.body}
	/>
{/snippet}

{#snippet chapter(item: (typeof chapters)[number], index: number, size: 'base' | 'large')}
	<div class="gap-sm flex flex-col">
		<h3 class="gap-md flex items-baseline font-semibold tracking-tight">
			<span class="font-mono text-xs tabular-nums {accentInk}" aria-hidden="true">
				{String(index + 1).padStart(2, '0')}
			</span>
			<span class={titleSteps[size]}>{item.title}</span>
		</h3>
		<p class="text-neutral/70 text-base text-pretty">
			{item.body}
		</p>
	</div>
{/snippet}

{#snippet signoff(align: 'start' | 'center')}
	{#if voice === 'signature'}
		<!-- The founder signs the story: a written name over who they are. -->
		<div class="gap-md flex items-center {align === 'center' ? 'justify-center' : ''}">
			<Avatar
				name={founder.name}
				src={photoOf('portrait', founder.portrait)}
				alt=""
				size={kit.step(1)}
			/>
			<div class="flex flex-col {align === 'center' ? 'text-start' : ''}">
				<span class="font-serif text-2xl leading-tight italic">{founder.name}</span>
				<span class="text-neutral/70 text-sm">{founder.role}</span>
			</div>
		</div>
	{:else if voice === 'quote'}
		<figure
			class="gap-md flex flex-col {align === 'center'
				? 'mx-auto max-w-2xl items-center text-center'
				: 'border-primary ps-lg max-w-2xl border-s-2'}"
		>
			<blockquote class="gen-display text-xl font-medium tracking-tight text-balance">
				<p>“{founder.quote}”</p>
			</blockquote>
			<figcaption class="text-neutral/70 text-sm">
				<span class="text-neutral font-semibold">{founder.name}</span> · {founder.role}
			</figcaption>
		</figure>
	{/if}
{/snippet}

<SectionShell {tone} {density} label="About">
	{#if layout === 'split'}
		{#if media === 'none'}
			<!-- Without media the heading takes the start, the story the other half. -->
			<div class="gen-grid">
				<div class="gen-col" style:--gen-span={5}>{@render heading('start')}</div>
				<div class="gen-col gap-xl flex flex-col" style:--gen-span={6} style:--gen-start={7}>
					{#each story as item, index (item.title)}{@render chapter(item, index, 'base')}{/each}
					{@render signoff('start')}
				</div>
			</div>
		{:else}
			<div class="gen-grid items-center">
				<!-- The heading stands at the section gap from the story, which keeps its own rhythm. -->
				<div
					class="gen-col flex flex-col gap-(--gen-gap)"
					style:--gen-span={6}
					style:--gen-start={mediaFirst ? 7 : 1}
					style:--gen-row={1}
				>
					{@render heading('start')}
					<div class="gap-xl flex flex-col">
						{#each story as item, index (item.title)}{@render chapter(item, index, 'base')}{/each}
						{@render signoff('start')}
					</div>
				</div>
				<div
					class="gen-col"
					style:--gen-span={5}
					style:--gen-start={mediaFirst ? 1 : 8}
					style:--gen-row={1}
				>
					{@render pictures(false)}
				</div>
			</div>
		{/if}
	{:else if layout === 'sticky'}
		<!-- The heading (and its pictures) hold still while the story runs past beside them. -->
		<div class="gen-grid">
			<div
				class="gen-col gap-xl @min-[48rem]/section:top-layout-lg flex flex-col self-start @min-[48rem]/section:sticky"
				style:--gen-span={5}
				style:--gen-start={mediaFirst ? 8 : 1}
				style:--gen-row={1}
			>
				{@render heading('start')}
				{#if media !== 'none'}{@render pictures(false)}{/if}
			</div>
			<div
				class="gen-col gap-layout-md flex flex-col"
				style:--gen-span={6}
				style:--gen-start={mediaFirst ? 1 : 7}
				style:--gen-row={1}
			>
				{#each story as item, index (item.title)}
					<div class="pt-lg border-t {rule}">{@render chapter(item, index, 'large')}</div>
				{/each}
				{@render signoff('start')}
			</div>
		</div>
	{:else if layout === 'ruled'}
		<div class="gen-flow">
			{@render heading(center ? 'center' : 'start')}
			{#if media !== 'none'}{@render pictures(true)}{/if}
			<ol class="flex flex-col border-b {rule}">
				{#each story as item, index (item.title)}
					<li
						class="py-layout-md gap-md grid grid-cols-1 border-t @min-[48rem]/section:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] @min-[48rem]/section:items-baseline @min-[48rem]/section:gap-(--gen-gutter) {rule}"
					>
						<div class="gap-md flex items-baseline">
							<span
								class="gen-display text-4xl leading-none font-semibold tracking-tighter tabular-nums {accentInk}"
								aria-hidden="true"
							>
								{String(index + 1).padStart(2, '0')}
							</span>
							<h3 class="text-xl font-semibold tracking-tight text-balance">{item.title}</h3>
						</div>
						<p class="text-neutral/70 max-w-prose text-base text-pretty">{item.body}</p>
					</li>
				{/each}
			</ol>
			{@render signoff(center ? 'center' : 'start')}
		</div>
	{:else}
		<div class="gen-flow">
			{@render heading(center ? 'center' : 'start')}
			{#if media !== 'none'}{@render pictures(true)}{/if}
			<div
				class="grid grid-cols-1 gap-(--gen-gutter) gap-y-(--gen-gap) {storyColumns[story.length]}"
			>
				{#each story as item, index (item.title)}
					<div class="pt-lg border-t {rule}">{@render chapter(item, index, 'base')}</div>
				{/each}
			</div>
			{@render signoff(center ? 'center' : 'start')}
		</div>
	{/if}
</SectionShell>
