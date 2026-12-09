<script lang="ts">
	import { resolve } from '$app/paths';
	import { Avatar, AvatarGroup } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Chip } from 'entasis/chip';
	import { Kbd } from 'entasis/kbd';
	import { Progress } from 'entasis/progress';
	import { Sparkline } from 'entasis/sparkline';
	import { TextInput } from 'entasis/text-input';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { checkCircleIcon } from 'entasis/icons/checkCircle';
	import { envelopeSimpleIcon } from 'entasis/icons/envelopeSimple';
	import { isOnColor, type Headline, type SectionDensity, type Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import Media from '../Media.svelte';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { heroCopy, photoOf } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { covers, mediaCopy, roadmapRows, velocity } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Layout = 'side' | 'background' | 'contained' | 'screenshot' | 'covers';
	type Position = 'start' | 'center' | 'end' | 'bottom';

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const media = $derived(params.media as 'photo' | 'product' | 'pattern');
	const position = $derived(params.position as Position);
	const headline = $derived(params.headline as Headline);
	const email = $derived(params.buttons === 'email');
	const center = $derived(position === 'center');
	// In the side card the pitch sits on the card's own surface, never on the brand colour.
	const onBrand = $derived(layout !== 'side' && isOnColor(tone));
	const quiet = $derived(onBrand ? 'text-primary-contrast' : 'text-neutral/75');
	const secondary = $derived(
		onBrand ? ({ color: 'neutral', variant: 'soft' } as const) : kit.quiet()
	);
	// Mirrors `derive`: a product mock needs 6 media columns, a photo or pattern 5.
	const textCols = $derived(params.media === 'product' ? 6 : 7);
	const mediaCols = $derived(12 - textCols);
	const mediaFirst = $derived(position === 'end');
	const cardDensity = $derived(density === 'compact' ? 'normal' : 'comfortable');
	const innerPad = {
		compact: '',
		normal: '@min-[48rem]/section:p-md',
		comfortable: '@min-[48rem]/section:p-lg'
	};
	const framePad: Record<SectionDensity, string> = {
		compact: 'p-layout-md @min-[48rem]/section:p-layout-lg',
		normal: 'p-layout-md @min-[48rem]/section:p-layout-xl',
		comfortable: 'p-layout-md @min-[48rem]/section:p-layout-xl'
	};
	// The veil is the section's own surface laid over the photo, so the copy reads on the colour it
	// was written for.
	const veilColour = $derived(
		tone === 'brand'
			? 'var(--color-primary)'
			: tone === 'muted'
				? 'var(--color-surface-recessed)'
				: 'var(--color-surface)'
	);
	const photoIndex = $derived(
		['start', 'center', 'end', 'bottom'].indexOf(position) +
			(params.veil === 'vignette' ? 1 : 0) +
			(layout === 'contained' ? 2 : 0)
	);
	const placement: Record<Position, string> = {
		start: 'justify-center items-start',
		center: 'justify-center items-center text-center',
		end: 'justify-center items-start @min-[48rem]/section:items-end',
		bottom: 'justify-end items-start'
	};
	// Screens and covers step off the section surface they sit on.
	const frameSurface: Record<Tone, string> = {
		plain: 'bg-primary-muted',
		muted: 'bg-surface',
		tint: 'bg-surface',
		inverse: 'bg-surface-recessed',
		brand: 'bg-surface-recessed'
	};
	const statusColour = (status: string) =>
		status === 'At risk'
			? 'warning'
			: status === 'Planned'
				? 'neutral'
				: status === 'In review'
					? 'warning'
					: 'success';
	// Media's photo set includes a house that reads as real estate: the side card keeps to the
	// landscapes.
	const safePhoto = [3, 2, 0];
	let submitted = $state(false);
</script>

{#snippet actions(justify: string)}
	{#if email}
		<form
			class="gap-sm pt-sm flex w-full max-w-md flex-col {center ? 'items-center' : 'items-start'}"
			onsubmit={(event) => {
				event.preventDefault();
				submitted = true;
			}}
		>
			<!-- A narrow field stacks the button under the input instead of cutting the placeholder. -->
			<div class="@container/signup w-full">
				<div class="gap-sm flex flex-col @min-[20rem]/signup:flex-row">
					<TextInput
						type="email"
						placeholder="you@company.com"
						prefix={envelopeSimpleIcon}
						size={kit.step(1)}
						class="min-w-0 flex-1"
						inputAttrs={{ 'aria-label': 'Work email', autocomplete: 'email' }}
					/>
					<Button type="submit" size={kit.step(1)} {...kit.action(onBrand)}>
						{heroCopy.primary}
					</Button>
				</div>
			</div>
			<p role="status" class="text-xs {quiet}">{submitted ? mediaCopy.done : mediaCopy.trial}</p>
		</form>
	{:else}
		<div class="gap-md pt-sm flex flex-wrap {justify}">
			<Button
				href={resolve('/blocks/generative')}
				size={kit.step(1)}
				suffix={arrowRightIcon}
				{...kit.action(onBrand)}
			>
				{heroCopy.primary}
			</Button>
			{#if params.buttons === 2}
				<Button href={resolve('/blocks/generative')} size={kit.step(1)} {...secondary}>
					{heroCopy.secondary}
				</Button>
			{/if}
		</div>
	{/if}
{/snippet}

{#snippet perks()}
	<!-- A row that wraps on a phone leaves one perk alone on the second line: there the perks stack
	     (as one block on the axis when centred) and spread into a row from the section breakpoint. -->
	<ul
		class="gap-x-lg gap-y-xs flex flex-col text-sm @min-[48rem]/section:flex-row @min-[48rem]/section:flex-wrap {quiet} {center
			? 'mx-auto w-fit @min-[48rem]/section:w-auto @min-[48rem]/section:justify-center'
			: ''}"
	>
		{#each mediaCopy.perks as perk (perk)}
			<li class="gap-xs flex items-center">
				<span aria-hidden="true">{@render checkCircleIcon()}</span>{perk}
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet pitch(align: 'start' | 'center', withPerks: boolean)}
	<SectionHeader
		{align}
		{headline}
		eyebrow={mediaCopy.eyebrow}
		title={mediaCopy.title}
		body={mediaCopy.body}
		{onBrand}
	>
		{@render actions(align === 'center' ? 'justify-center' : '')}
		{#if withPerks}{@render perks()}{/if}
	</SectionHeader>
{/snippet}

{#snippet photoLayer()}
	<!-- The veil is the section colour under a photo faded by a mask, which paints the same as the
	     colour laid over the photo. Laid over it, the frame's rounded clip would antialias both
	     layers and leave the photo's edge as a dark hairline arc at the corners. -->
	<div aria-hidden="true" class="absolute inset-0" style:background-color={veilColour}>
		<div
			class="veil absolute inset-0"
			data-veil={params.veil}
			data-position={position}
			style:--photo={`url("${photoOf('landscape', photoIndex)}")`}
			style:--veil-strength={tone === 'brand' ? '92%' : '86%'}
		></div>
	</div>
{/snippet}

{#snippet overlayPitch()}
	<div
		class="relative flex w-full flex-col {placement[position]} {center
			? 'mx-auto max-w-2xl'
			: 'max-w-xl'}"
	>
		{@render pitch(center ? 'center' : 'start', true)}
	</div>
{/snippet}

{#snippet screen()}
	<!-- A product window cropped by the section's bottom edge: the plan, its owners and its pace. -->
	<div
		aria-hidden="true"
		class="p-sm @min-[48rem]/section:p-md rounded-t-lg {frameSurface[
			tone
		]} max-h-[24rem] overflow-hidden @min-[48rem]/section:max-h-[28rem]"
	>
		<div class="bg-surface text-neutral lift-2 overflow-hidden rounded-md">
			<div class="border-neutral-muted gap-md px-md py-sm flex items-center border-b">
				<span class="gap-xs flex">
					{#each [0, 1, 2] as dot (dot)}<span class="bg-neutral/20 size-2.5 rounded-full"
						></span>{/each}
				</span>
				<span class="text-sm font-medium">Q3 roadmap</span>
				<span class="gen-mobile-hidden ml-auto"><Kbd size="small">⌘K</Kbd></span>
			</div>
			<div class="grid @min-[48rem]/section:grid-cols-[12rem_minmax(0,1fr)]">
				<div
					class="border-neutral-muted p-md gen-mobile-hidden gap-xs flex flex-col border-e text-sm"
				>
					{#each ['Roadmap', 'Decisions', 'Reviews', 'Reports', 'Members'] as item, index (item)}
						<span
							class="px-sm py-xs rounded-sm {index === 0
								? 'bg-primary-muted text-primary-muted-readable font-medium'
								: 'text-neutral/70'}"
						>
							{item}
						</span>
					{/each}
				</div>
				<div class="p-md gap-md flex min-w-0 flex-col">
					<div class="gap-md grid grid-cols-2 @min-[48rem]/section:grid-cols-3">
						{#each [{ label: 'Initiatives', value: '24' }, { label: 'On track', value: '83%' }] as stat (stat.label)}
							<div class="bg-surface-recessed p-sm rounded-md">
								<p class="text-neutral/70 text-xs">{stat.label}</p>
								<p class="text-xl font-semibold tabular-nums">{stat.value}</p>
							</div>
						{/each}
						<div class="bg-surface-recessed p-sm gen-mobile-hidden rounded-md">
							<p class="text-neutral/70 text-xs">Velocity</p>
							<Sparkline
								data={velocity}
								variant="area"
								color={kit.accent === 'neutral' ? 'neutral' : 'primary'}
								class="h-7 w-full"
								label="Velocity over ten weeks"
							/>
						</div>
					</div>
					<!-- The rows share one grid, so the bars and the status chips line up whatever the
					     chip's length. -->
					<div
						class="gap-x-md grid grid-cols-[minmax(0,1fr)_auto] @min-[48rem]/section:grid-cols-[minmax(0,1fr)_8rem_auto]"
					>
						{#each roadmapRows as row (row.title)}
							<div
								class="border-neutral-muted gap-md py-sm col-span-full grid grid-cols-subgrid items-center border-t text-sm"
							>
								<span class="gap-sm flex min-w-0 items-center">
									<Avatar name={row.owner} size="small" />
									<span class="truncate">{row.title}</span>
								</span>
								<Progress
									value={row.progress}
									size="small"
									color={kit.accent === 'neutral' ? 'neutral' : 'primary'}
									class="gen-mobile-hidden"
								/>
								<span class="justify-self-end">
									<Chip size="small" variant="soft" color={statusColour(row.status)}>
										{row.status}
									</Chip>
								</span>
							</div>
						{/each}
					</div>
				</div>
			</div>
		</div>
	</div>
{/snippet}

{#snippet cover(index: number)}
	{@const plan = covers[index]}
	<Card variant="solid" elevation={index === 2 ? 3 : 2} density="compact" class="h-full">
		<div class="gap-md flex h-full flex-col">
			{#if media === 'photo'}
				<div class="aspect-4/3 overflow-hidden rounded-md">
					<img
						src={photoOf(index === 1 ? 'workplace' : 'landscape', index)}
						alt=""
						loading="lazy"
						class="size-full object-cover"
					/>
				</div>
			{:else if media === 'pattern'}
				<div
					class="dotted-grid bg-primary-muted text-primary-muted-readable relative aspect-4/3 overflow-hidden rounded-md"
				>
					<span class="top-sm left-sm absolute font-mono text-xs tracking-wide uppercase">
						Plan
					</span>
					<span class="bottom-xs left-sm absolute text-5xl font-semibold tracking-tighter">
						{plan.quarter}
					</span>
				</div>
			{/if}
			<div class="gap-xs flex flex-col">
				<span class="text-neutral/70 font-mono text-xs tracking-wide uppercase">
					{plan.quarter} · 2026
				</span>
				<!-- One line, so every cover of the fan is the same height and the rises below hold. -->
				<span class="truncate text-sm font-semibold">{plan.title}</span>
			</div>
			{#if media === 'product'}
				<div class="gap-sm flex flex-col">
					<Progress
						value={plan.progress}
						size="small"
						color={kit.accent === 'neutral' ? 'neutral' : 'primary'}
					/>
					<AvatarGroup
						size={kit.stack(-1)}
						items={[{ name: 'Maya Chen' }, { name: 'Theo Park' }, { name: 'Nora Ellis' }]}
					/>
				</div>
			{/if}
			<div class="mt-auto flex items-center justify-between">
				<!-- On the raised back product cover the front one hides the status but its rim; the slot
				     keeps its height without the sliver. -->
				<span class={media === 'product' && index === 1 ? 'invisible' : ''}>
					<Chip size="small" variant="soft" color={statusColour(plan.status)}>{plan.status}</Chip>
				</span>
				<span class="text-neutral/70 text-xs tabular-nums">{plan.progress}%</span>
			</div>
		</div>
	</Card>
{/snippet}

{#snippet fan()}
	<!-- Three plans fanned like printed covers; hovering spreads them. -->
	<div
		aria-hidden="true"
		class="fan py-layout-md mx-auto grid w-full max-w-lg place-items-center"
		data-media={media}
	>
		{#each covers as plan, index (plan.quarter)}
			<div class="fan-card w-1/2" data-index={index}>
				{@render cover(index)}
			</div>
		{/each}
	</div>
{/snippet}

<SectionShell
	{tone}
	{density}
	label="Call to action"
	class={layout === 'contained' || layout === 'side' ? '' : 'overflow-hidden'}
>
	{#if layout === 'side'}
		<!-- The card is its own raised surface, so the pitch reads the same on every section tone. -->
		<Card variant="solid" elevation={2} density={cardDensity}>
			<div class={innerPad[density]}>
				{#if center}
					<div class="gen-grid">
						<div class="gen-col" style:--gen-span={8} style:--gen-start={3}>
							{@render pitch('center', false)}
						</div>
						<div class="gen-col" style:--gen-span={8} style:--gen-start={3}>
							<Media kind={media} ratio="wide" tone="plain" variant={safePhoto[photoIndex % 3]} />
						</div>
					</div>
				{:else}
					<div class="gen-grid items-center">
						<div
							class="gen-col"
							style:--gen-span={textCols}
							style:--gen-start={mediaFirst ? mediaCols + 1 : 1}
							style:--gen-row={1}
						>
							{@render pitch('start', false)}
						</div>
						<div
							class="gen-col"
							style:--gen-span={mediaCols}
							style:--gen-start={mediaFirst ? 1 : textCols + 1}
							style:--gen-row={1}
						>
							<Media
								kind={media}
								ratio={mediaCols >= 6 ? 'wide' : 'landscape'}
								tone="plain"
								variant={safePhoto[textCols % 3]}
							/>
						</div>
					</div>
				{/if}
			</div>
		</Card>
	{:else if layout === 'contained'}
		<!-- The photo sits in a rounded frame on the grid; the frame pads the copy itself. -->
		<div
			class="relative isolate flex min-h-[26rem] flex-col overflow-hidden rounded-lg @min-[48rem]/section:min-h-[30rem] {placement[
				position
			]} {framePad[density]}"
		>
			{@render photoLayer()}
			{@render overlayPitch()}
		</div>
	{:else if layout === 'background'}
		<!-- Full bleed: the photo and veil fill the section box; the copy stays on the grid. -->
		{@render photoLayer()}
		<div
			class="relative flex min-h-[22rem] flex-col @min-[48rem]/section:min-h-[28rem] {placement[
				position
			]}"
		>
			{@render overlayPitch()}
		</div>
	{:else if layout === 'screenshot'}
		<div class="gen-flow">
			<div class={center ? 'mx-auto max-w-2xl' : 'max-w-2xl'}>
				{@render pitch(center ? 'center' : 'start', true)}
			</div>
			<div class="screen-bleed">{@render screen()}</div>
		</div>
	{:else}
		{#if center}
			<div class="gen-flow">
				<div class="mx-auto max-w-2xl">{@render pitch('center', false)}</div>
				{@render fan()}
			</div>
		{:else}
			<div class="gen-grid items-center">
				<div
					class="gen-col"
					style:--gen-span={6}
					style:--gen-start={mediaFirst ? 7 : 1}
					style:--gen-row={1}
				>
					{@render pitch('start', true)}
				</div>
				<div
					class="gen-col"
					style:--gen-span={6}
					style:--gen-start={mediaFirst ? 1 : 7}
					style:--gen-row={1}
				>
					{@render fan()}
				</div>
			</div>
		{/if}
	{/if}
</SectionShell>

<style>
	/* Veils: the photo shows through the section colour, least where the copy sits. The mask is the
	   photo's share: an even veil of 86% (92% on brand) leaves it 14% (8%). Narrow containers stack
	   the copy over most of the photo, so the veil is even there; the shaped veils start at the
	   section breakpoint. */
	.veil {
		--photo-even: color-mix(in srgb, black calc(100% - var(--veil-strength)), transparent);
		--photo-mask: linear-gradient(var(--photo-even), var(--photo-even));
		background: var(--photo) center / cover no-repeat;
		mask-image: var(--photo-mask);
	}
	@container section (min-width: 48rem) {
		.veil[data-veil='gradient'][data-position='start'] {
			--photo-mask: linear-gradient(
				to right,
				transparent 30%,
				var(--photo-even) 50%,
				rgb(0 0 0 / 0.9)
			);
		}
		.veil[data-veil='gradient'][data-position='end'] {
			--photo-mask: linear-gradient(
				to left,
				transparent 30%,
				var(--photo-even) 50%,
				rgb(0 0 0 / 0.9)
			);
		}
		.veil[data-veil='gradient'][data-position='bottom'] {
			--photo-mask: linear-gradient(to top, transparent 25%, var(--photo-even) 50%, black);
		}
		/* A vignette: an even wash under the copy that opens up towards the far edges. */
		.veil[data-veil='vignette'] {
			--at: 20% 50%;
			--photo-mask: radial-gradient(
				ellipse 80% 110% at var(--at),
				var(--photo-even) 45%,
				rgb(0 0 0 / 0.55) 100%
			);
		}
		.veil[data-veil='vignette'][data-position='center'] {
			--at: 50% 50%;
		}
		.veil[data-veil='vignette'][data-position='end'] {
			--at: 80% 50%;
		}
		.veil[data-veil='vignette'][data-position='bottom'] {
			--at: 20% 100%;
		}
	}
	/* The screenshot runs into the section's bottom edge. */
	.screen-bleed {
		margin-bottom: calc(var(--gen-pad) * -1);
	}
	/* Every cover shares one grid cell, so the fan is as tall as a cover and never leaves a gap. */
	.fan-card {
		grid-area: 1 / 1;
		transition:
			rotate 400ms var(--ease-out, ease-out),
			translate 400ms var(--ease-out, ease-out);
	}
	.fan-card[data-index='0'] {
		rotate: -8deg;
		translate: -45% -8%;
	}
	.fan-card[data-index='1'] {
		rotate: 7deg;
		translate: 45% -6%;
	}
	.fan-card[data-index='2'] {
		rotate: -1deg;
		translate: 0 6%;
	}
	/* Product covers carry no picture, so they are short: the back covers rise further for their
	   quarter and title to show above the front one. */
	.fan[data-media='product'] .fan-card[data-index='0'] {
		translate: -42% -30%;
	}
	.fan[data-media='product'] .fan-card[data-index='1'] {
		translate: 42% -46%;
	}
	.fan[data-media='product'] .fan-card[data-index='2'] {
		translate: 0 24%;
	}
	/* Raised that far, the back product covers would run into the actions above a centred fan: the
	   fan reserves the rise itself. */
	.fan[data-media='product'] {
		padding-top: calc(var(--layout-space-md) + 5rem);
	}
	@container section (max-width: 47.99rem) {
		/* Narrower covers are taller for their width: the back one rises further to keep its owners
		   clear of the front cover. */
		.fan[data-media='product'] .fan-card[data-index='1'] {
			translate: 42% -54%;
		}
	}
	.fan:hover .fan-card[data-index='0'] {
		rotate: -11deg;
		translate: -52% -10%;
	}
	.fan:hover .fan-card[data-index='1'] {
		rotate: 10deg;
		translate: 52% -8%;
	}
	.fan[data-media='product']:hover .fan-card[data-index='0'] {
		translate: -50% -32%;
	}
	.fan[data-media='product']:hover .fan-card[data-index='1'] {
		translate: 50% -48%;
	}
	@media (prefers-reduced-motion: reduce) {
		.fan-card {
			transition: none;
		}
	}
</style>
