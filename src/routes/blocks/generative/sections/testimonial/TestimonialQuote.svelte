<script lang="ts">
	import { resolve } from '$app/paths';
	import { Avatar } from 'entasis/avatar';
	import { Card } from 'entasis/card';
	import { Carousel, type CarouselState } from 'entasis/carousel';
	import { Rating } from 'entasis/rating';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { quotesIconFill } from 'entasis/icons/quotes';
	import type { SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { markForRole } from '../logos/marks.js';
	import { useSectionKit } from '../sectionKit.js';
	import { portraitVoices, voices, type Voice } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	const uid = $props.id();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'solo' | 'portrait' | 'carousel' | 'accordion');
	const navigation = $derived(params.navigation as 'arrows' | 'dots' | 'people');
	const attribution = $derived(params.attribution as 'avatar' | 'inline' | 'card');
	const ornament = $derived(params.ornament as 'mark' | 'rating' | 'logo' | 'none');
	const large = $derived(params.headline === 'h2');
	const onBrand = $derived(tone === 'brand');
	const photoFirst = $derived(params.mediaSide === 'start');
	const center = $derived(
		(layout === 'solo' || layout === 'carousel') && params.align === 'center'
	);
	// The quote span follows its size (see `derive`): a larger quote gets the wider measure.
	const width = $derived(layout === 'portrait' ? (large ? 8 : 7) : large ? 10 : 8);
	const offset = $derived(center ? (12 - width) / 2 : 0);
	const photoCols = $derived(12 - width);
	const softInk = $derived(onBrand ? 'text-primary-contrast' : 'text-neutral/70');
	const markInk = $derived(
		onBrand
			? 'text-primary-contrast/60'
			: tone === 'tint'
				? 'text-primary-muted-readable'
				: 'text-primary-readable'
	);
	const featured = voices[0];
	const slides = voices.slice(0, 6);
	const speakers = portraitVoices.slice(0, 4);
	const portraitOf = (voice: Voice) =>
		voice.portrait === undefined ? undefined : photoOf('portrait', voice.portrait);
	const roleOf = (voice: Voice) =>
		ornament === 'logo' && markForRole(voice.role) ? voice.role.split(', ')[0] : voice.role;

	// The accordion rotates on its own until someone picks a speaker; hovering or focusing it
	// pauses the timer, and reduced motion never starts it (the bar's animation never runs).
	let active = $state(0);
	let manual = $state(false);
	const pick = (index: number) => {
		active = index;
		manual = true;
	};
	const advance = () => {
		if (!manual) active = (active + 1) % speakers.length;
	};
</script>

{#snippet head(voice: Voice, size: 'large' | 'small')}
	{#if ornament === 'mark'}
		<span
			class="leading-none {size === 'large' ? 'text-5xl' : 'text-4xl'} {markInk}"
			aria-hidden="true">{@render quotesIconFill()}</span
		>
	{:else if ornament === 'rating'}
		<Rating value={5} size={kit.step(0)} color="warning" />
	{:else if ornament === 'logo'}
		{@const company = markForRole(voice.role)}
		{#if company}
			<span
				class="gap-sm inline-flex items-center text-xl whitespace-nowrap {company.type} {onBrand
					? 'text-primary-contrast'
					: 'text-neutral/80'}"
			>
				<span class="leading-none" aria-hidden="true">{@render company.icon()}</span>
				{company.name}
			</span>
		{/if}
	{/if}
{/snippet}

{#snippet person(voice: Voice, ink: string)}
	{#if attribution === 'inline'}
		<p class="text-base">
			<span class="font-semibold">{voice.name}</span>
			<span class={ink}>· {roleOf(voice)}</span>
		</p>
	{:else}
		<div class="gap-md flex items-center text-start">
			<Avatar name={voice.name} src={portraitOf(voice)} alt="" size={kit.step(1)} />
			<div class="flex flex-col">
				<span class="font-semibold">{voice.name}</span>
				<span class="text-sm {ink}">{roleOf(voice)}</span>
			</div>
		</div>
	{/if}
{/snippet}

{#snippet caption(voice: Voice)}
	{#if attribution === 'card'}
		<Card
			href={resolve('/blocks/generative')}
			variant="outline"
			density="compact"
			class="max-w-full"
		>
			<!-- Side by side behind a divider where the row fits; a phone stacks the link under the
			     speaker, where a divider would hang off its leading edge. -->
			<div
				class="gap-md @min-[30rem]/section:gap-lg flex flex-col items-start @min-[30rem]/section:flex-row @min-[30rem]/section:items-center"
			>
				<div class="gap-md flex items-center text-start">
					<Avatar name={voice.name} src={portraitOf(voice)} alt="" size={kit.step(1)} />
					<div class="flex flex-col">
						<span class="font-semibold">{voice.name}</span>
						<span class="text-neutral/70 text-sm">{roleOf(voice)}</span>
					</div>
				</div>
				<span
					class="text-neutral/70 border-neutral-muted gap-xs @min-[30rem]/section:ps-lg flex items-center text-sm @min-[30rem]/section:border-s"
					>Read the story <span aria-hidden="true">{@render arrowRightIcon()}</span></span
				>
			</div>
		</Card>
	{:else}
		{@render person(voice, softInk)}
	{/if}
{/snippet}

{#snippet quoteText(voice: Voice, sizes: string)}
	<!-- The quote is the section's display line: an editorial kit sets it in the heading face. -->
	<blockquote
		class="gen-display font-medium tracking-tight {sizes} {center ? 'text-balance' : 'text-pretty'}"
	>
		<p>“{voice.quote}”</p>
	</blockquote>
{/snippet}

{#snippet people(state: CarouselState)}
	<div class="gap-sm flex flex-wrap items-center">
		{#each state.dots as dot, index (index)}
			<button
				type="button"
				{...dot.attributes}
				aria-label={undefined}
				class="rounded-full p-0.5 ring-2 transition-[opacity,box-shadow] duration-200 motion-reduce:transition-none {dot.active
					? onBrand
						? 'ring-primary-contrast'
						: 'ring-primary'
					: 'opacity-80 ring-transparent hover:opacity-100'}"
			>
				<!-- Named from its content: the person, never the face or initials picturing them. -->
				<span class="sr-only">Quote from {slides[index].name}</span>
				<span aria-hidden="true" class="contents"
					><Avatar
						name={slides[index].name}
						src={portraitOf(slides[index])}
						alt=""
						size={kit.step(0)}
					/></span
				>
			</button>
		{/each}
	</div>
{/snippet}

<SectionShell {tone} {density} label="Customer story">
	{#if layout === 'portrait'}
		<!-- The speaker's portrait: a photo column captioned with who said it, beside the quote. -->
		<figure class="gen-grid items-center">
			<div
				class="gen-col gap-xl flex flex-col items-start"
				style:--gen-span={width}
				style:--gen-start={photoFirst ? photoCols + 1 : 1}
				style:--gen-row={1}
			>
				{@render head(featured, large ? 'large' : 'small')}
				{@render quoteText(
					featured,
					large ? 'text-2xl @min-[40rem]/section:text-3xl' : 'text-xl @min-[40rem]/section:text-2xl'
				)}
			</div>
			<figcaption
				class="gen-col relative"
				style:--gen-span={photoCols}
				style:--gen-start={photoFirst ? 1 : width + 1}
				style:--gen-row={1}
			>
				<div
					class="bg-surface-recessed aspect-4/3 overflow-hidden rounded-lg @min-[48rem]/section:aspect-4/5"
				>
					<img
						src={portraitOf(featured)}
						alt="Portrait of {featured.name}"
						loading="lazy"
						class="size-full object-cover object-[center_25%]"
					/>
				</div>
				<div class="right-lg bottom-lg left-lg absolute">
					<Card variant="solid" density="compact" elevation={2}>
						{@render person(featured, 'text-neutral/70')}
					</Card>
				</div>
			</figcaption>
		</figure>
	{:else if layout === 'carousel'}
		<!-- The slider bleeds past its box for shadow room, and the next slide starts right at the
		     edge: a clip just inside the trailing edge keeps it out of view, so one quote reads at a
		     time. The 1px lead-in keeps the current slide's focus ring. A one-up slide is the track
		     less one gap, flush start: centred, the gap moves inside the slide as even padding so the
		     quote sits on the container's centre line, and the dots stop filling the footer so they
		     centre with it. Centred faces are the whole pager: arrows beside them would pull the row
		     off that line. Flush start, the controls follow the quote's edge instead of parking at
		     the end of a measure narrower than the column. Arrows alone there pull back by the ghost
		     button's padding and the caret's side bearing, so the caret, not its invisible box, sits on
		     the quote's edge; the clip opens a gap's width on that side to keep the button's hover
		     and focus ring, which stays short of the previous slide. -->
		<div class="{large ? 'max-w-5xl' : 'max-w-3xl'} {center ? 'mx-auto w-full' : ''}">
			<div
				class="-ms-px ps-px {center
					? '[clip-path:inset(-4rem_2px_-4rem_0)]'
					: '[clip-path:inset(-4rem_2px_-4rem_-1rem)]'}"
			>
				<Carousel
					items={slides}
					snapAlign="start"
					gaps={center ? 0 : 24}
					theme={{
						footer: { base: center ? 'justify-center gap-xl' : 'justify-start gap-xl' },
						navigation: { base: !center && navigation === 'arrows' ? '-ms-3' : 'ms-0' },
						dots: { base: 'flex-none' }
					}}
					navigationButton={navigation === 'dots' || (center && navigation === 'people')
						? false
						: { color: 'neutral', size: kit.size }}
					pagination={navigation === 'dots'
						? { variant: 'dots', color: onBrand ? 'neutral' : kit.accent, size: kit.size }
						: navigation === 'people'
							? people
							: false}
				>
					{#snippet children({ item })}
						<figure
							class="gap-xl pb-xs flex h-full flex-col justify-center whitespace-normal {center
								? 'px-lg items-center text-center'
								: 'items-start'}"
						>
							{@render head(item, large ? 'large' : 'small')}
							{@render quoteText(
								item,
								large
									? 'text-2xl @min-[42rem]/carousel:text-4xl'
									: 'text-xl @min-[42rem]/carousel:text-3xl'
							)}
							<figcaption>{@render caption(item)}</figcaption>
						</figure>
					{/snippet}
				</Carousel>
			</div>
		</div>
	{:else if layout === 'accordion'}
		<!-- A list of speakers beside the active one's portrait. The list rotates on its own: each
		     open item draws a timer bar, and the next speaker opens when it fills. -->
		<div class="gen-grid items-center">
			<div
				class="gen-col group/rotate"
				style:--gen-span={6}
				style:--gen-start={photoFirst ? 7 : 1}
				style:--gen-row={1}
			>
				<p class="{softInk} pb-lg font-mono text-xs font-medium tracking-widest uppercase">
					Customer voices
				</p>
				<ul
					class="flex flex-col border-b {onBrand
						? 'border-primary-contrast/25'
						: tone === 'tint'
							? 'border-transparent'
							: 'border-neutral-muted'}"
				>
					{#each speakers as voice, index (voice.name)}
						{@const open = index === active}
						<li
							class="relative border-t {onBrand
								? 'border-primary-contrast/25'
								: tone === 'tint'
									? 'border-primary/20'
									: 'border-neutral-muted'}"
						>
							{#if open && !manual}
								<span
									class="rotate-bar absolute -top-px left-0 h-0.5 w-full origin-left rtl:origin-right {onBrand
										? 'bg-primary-contrast'
										: 'bg-primary'}"
									aria-hidden="true"
									onanimationend={advance}
								></span>
							{/if}
							<!-- A heading for the disclosure pattern, read as a speaker label: an editorial kit's
							     display face stays off it, as it does off other labels. -->
							<h3>
								<button
									type="button"
									id="{uid}-speaker-{index}"
									aria-expanded={open}
									aria-controls="{uid}-quote-{index}"
									onclick={() => pick(index)}
									class="py-lg gap-md flex w-full items-center text-start font-sans tracking-normal"
								>
									<span aria-hidden="true" class="contents"
										><Avatar
											name={voice.name}
											src={portraitOf(voice)}
											alt=""
											size={kit.step(0)}
										/></span
									>
									<span class="flex min-w-0 flex-col">
										<span class="font-semibold">{voice.name}</span>
										<span class="text-sm {softInk}">{roleOf(voice)}</span>
									</span>
								</button>
							</h3>
							{#if open}
								<div
									id="{uid}-quote-{index}"
									role="region"
									aria-labelledby="{uid}-speaker-{index}"
									class="gap-md pb-xl flex flex-col items-start"
								>
									{@render head(voice, 'small')}
									<blockquote class="gen-display text-xl font-medium tracking-tight text-pretty">
										<p>“{voice.quote}”</p>
									</blockquote>
								</div>
							{/if}
						</li>
					{/each}
				</ul>
			</div>
			<div
				class="gen-col"
				style:--gen-span={5}
				style:--gen-start={photoFirst ? 1 : 8}
				style:--gen-row={1}
			>
				<div
					class="bg-surface-recessed relative aspect-4/3 overflow-hidden rounded-lg @min-[48rem]/section:aspect-4/5"
				>
					{#each speakers as voice, index (voice.name)}
						<img
							src={portraitOf(voice)}
							alt={index === active ? `Portrait of ${voice.name}` : ''}
							aria-hidden={index === active ? undefined : 'true'}
							loading="lazy"
							class="absolute inset-0 size-full object-cover object-[center_25%] transition-opacity duration-500 motion-reduce:transition-none {index ===
							active
								? 'opacity-100'
								: 'opacity-0'}"
						/>
					{/each}
				</div>
			</div>
		</div>
	{:else}
		<div class="gen-grid">
			<figure
				class="gen-col gap-xl flex flex-col {center ? 'items-center text-center' : 'items-start'}"
				style:--gen-span={width}
				style:--gen-start={offset + 1}
			>
				{@render head(featured, large ? 'large' : 'small')}
				{@render quoteText(
					featured,
					large
						? 'text-2xl @min-[40rem]/section:text-3xl @min-[56rem]/section:text-4xl'
						: 'text-xl @min-[40rem]/section:text-2xl'
				)}
				<figcaption>{@render caption(featured)}</figcaption>
			</figure>
		</div>
	{/if}
</SectionShell>

<style>
	/* The rotation timer: a bar that fills along the open item, then hands over to the next one.
	   It pauses while the list is hovered or focused, and never runs under reduced motion. */
	.rotate-bar {
		animation: rotate-fill 7s linear forwards;
	}
	:global(.group\/rotate:is(:hover, :focus-within)) .rotate-bar {
		animation-play-state: paused;
	}
	@keyframes rotate-fill {
		from {
			transform: scaleX(0);
		}
		to {
			transform: scaleX(1);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.rotate-bar {
			animation: none;
			transform: scaleX(1);
		}
	}
	:global(html[data-entasis-reduce-motion]) .rotate-bar {
		animation: none;
		transform: scaleX(1);
	}
</style>
