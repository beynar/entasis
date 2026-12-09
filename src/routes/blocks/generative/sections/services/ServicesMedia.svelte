<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { arrowUpRightIcon } from 'entasis/icons/arrowUpRight';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import { headerOf, offersOf, type Offer } from './copy.js';
	import { offerIcons } from './offerIcons.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Layout = 'split' | 'cards' | 'sticky' | 'expand';
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const photo = $derived(params.media === 'photo');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const mediaStart = $derived(params.mediaSide === 'start');
	const industries = $derived(params.subject === 'industries');
	const offers = $derived(offersOf(params.subject).slice(0, Number(params.count)));
	const copy = $derived(headerOf(params.subject));
	const href = resolve('/blocks/generative');

	let active = $state(0);
	const current = $derived(offers[Math.min(active, offers.length - 1)]);
	const frame = $derived(tone === 'tint' ? 'bg-surface' : 'bg-primary-muted');
	const pad = (value: number) => String(value + 1).padStart(2, '0');
	const cols = $derived(Number(params.count) === 4 ? 4 : 3);
</script>

{#snippet media(offer: Offer, ratio: string, index: number, large = false)}
	{#if photo}
		<span class="bg-surface-recessed block overflow-hidden rounded-lg {ratio}">
			<img src={offer.photo} alt={offer.alt} loading="lazy" class="size-full object-cover" />
		</span>
	{:else}
		<!-- A token pattern: dotted ground under a raised vignette of the offer. Large frames
		     list what it includes, so a held image never reads as an empty panel. -->
		<span
			class="pattern relative block overflow-hidden rounded-lg {ratio} {frame}"
			aria-hidden="true"
		>
			<span class="bg-primary/30 absolute start-1/2 top-0 h-full w-px"></span>
			<span
				class="absolute inset-0 grid place-items-center {large
					? 'p-md @min-[48rem]/section:p-layout-md'
					: 'p-lg'}"
			>
				<span
					class="bg-surface text-neutral lift-2 flex flex-col rounded-lg {large
						? 'gap-md p-lg @min-[48rem]/section:gap-lg @min-[48rem]/section:p-xl w-full max-w-sm'
						: 'gap-sm p-md items-center'}"
				>
					<span class="gap-md flex items-center">
						<span
							class="bg-primary-muted text-primary-muted-readable grid shrink-0 place-items-center rounded-full *:size-1/2 {large
								? 'size-12'
								: 'size-10'}"
						>
							{@render offerIcons[offer.icon]()}
						</span>
						{#if large}
							<span class="flex flex-col">
								<span class="text-neutral/70 font-mono text-xs">{pad(index)}</span>
								<span class="text-lg font-semibold tracking-tight">{offer.title}</span>
							</span>
						{/if}
					</span>
					{#if large}
						<span class="border-neutral-muted gap-sm pt-md flex flex-col border-t">
							{#each offer.checks as check (check)}
								<span class="gap-sm flex items-center text-sm">
									<span class="bg-primary size-1.5 shrink-0 rounded-full"></span>{check}
								</span>
							{/each}
						</span>
					{/if}
				</span>
			</span>
			{#if !large}
				<span
					class="top-md text-neutral absolute start-(--space-md) font-mono text-xs tracking-widest"
				>
					{pad(index)}
				</span>
			{/if}
		</span>
	{/if}
{/snippet}

{#snippet header(align: 'start' | 'center' = 'start')}
	<SectionHeader
		{align}
		headline={params.headline as Headline}
		eyebrow={copy.eyebrow}
		title={copy.title}
		body={copy.body}
	/>
{/snippet}

{#snippet more(label = 'Learn more')}
	<Button {href} size={kit.step(-1)} {...kit.quiet()} suffix={arrowRightIcon}>{label}</Button>
{/snippet}

<SectionShell {tone} {density} label={industries ? 'Industries' : 'Services'}>
	{#if layout === 'split'}
		<div class="gen-grid items-center">
			<!-- The copy leads in the source, so a phone reads the heading before the picture. -->
			<div
				class="gen-col gap-layout-md flex flex-col"
				style:--gen-span={5}
				style:--gen-start={mediaStart ? 8 : 1}
				style:--gen-row={1}
			>
				{@render header()}
				<ol class="border-neutral-muted border-t">
					{#each offers as offer, index (offer.title)}
						<li class="gap-lg py-md border-neutral-muted flex items-baseline border-b">
							<span class="text-primary-readable w-6 shrink-0 font-mono text-xs tabular-nums">
								{pad(index)}
							</span>
							<span class="gap-xs flex flex-col">
								<h3 class="text-base font-semibold tracking-tight">{offer.title}</h3>
								<span class="text-neutral/70 text-sm text-pretty">{offer.body}</span>
							</span>
						</li>
					{/each}
				</ol>
			</div>
			<div
				class="gen-col"
				style:--gen-span={6}
				style:--gen-start={mediaStart ? 1 : 7}
				style:--gen-row={1}
			>
				{#if photo}
					{@render media(offers[0], 'aspect-4/3 @min-[48rem]/section:aspect-4/5', 0)}
				{:else}
					<!-- A mosaic of every offer: the first leads in the primary role, the rest follow. -->
					<div class="p-lg gap-md grid grid-cols-2 rounded-lg {frame}" aria-hidden="true">
						{#each offers as offer, index (offer.title)}
							{@const wide =
								index === 0 || (index === offers.length - 1 && offers.length % 2 === 0)}
							<div
								class="p-lg gap-layout-md flex flex-col justify-between rounded-md {wide
									? 'col-span-2'
									: ''} {index === 0
									? 'bg-primary text-primary-contrast'
									: 'bg-surface text-neutral'}"
							>
								<span class="flex items-start justify-between">
									<span
										class="grid size-10 place-items-center rounded-full *:size-1/2 {index === 0
											? 'bg-primary-contrast text-primary'
											: 'bg-primary-muted text-primary-muted-readable'}"
									>
										{@render offerIcons[offer.icon]()}
									</span>
									<span class="font-mono text-xs">{pad(index)}</span>
								</span>
								<span class="text-sm font-semibold">{offer.title}</span>
							</div>
						{/each}
					</div>
				{/if}
			</div>
		</div>
	{:else if layout === 'cards'}
		<div class="gen-flow">
			<!-- On a phone the link closes the heading group at the group's own gap. -->
			<div class="gen-grid items-end" style:row-gap="var(--space-lg)">
				<div class="gen-col" style:--gen-span={7}>{@render header()}</div>
				<div
					class="gen-col flex @min-[48rem]/section:justify-end"
					style:--gen-span={5}
					style:--gen-start={8}
				>
					<Button {href} size={kit.step(0)} {...kit.quiet()} suffix={arrowRightIcon}>
						{copy.link}
					</Button>
				</div>
			</div>
			<ul class="gen-items" data-cols={cols}>
				{#each offers as offer, index (offer.title)}
					<li class="flex">
						{#if cards === 'ghost'}
							<a
								{href}
								class="group gap-md focus-visible:outline-primary flex w-full flex-col rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4"
							>
								{@render media(offer, 'aspect-4/3', index)}
								<!-- The arrow rides the title line; the story takes the card's full measure. -->
								<span class="gap-xs flex flex-col">
									<span class="gap-md flex items-center justify-between">
										<h3 class="text-base font-semibold tracking-tight">{offer.title}</h3>
										<span
											class="text-neutral/70 group-hover:text-primary-readable flex shrink-0"
											aria-hidden="true"
										>
											{@render arrowUpRightIcon()}
										</span>
									</span>
									<span class="text-neutral/70 text-sm text-pretty">{offer.body}</span>
								</span>
							</a>
						{:else}
							<Card
								variant={cards}
								{density}
								{href}
								class="group w-full"
								elevation={cards === 'solid' ? 2 : 1}
								theme={{ content: { base: 'flex flex-1 flex-col' } }}
							>
								<!-- The link closes every card on one line, whatever the story's length. -->
								<span class="gap-lg flex flex-1 flex-col">
									{@render media(offer, 'aspect-4/3', index)}
									<span class="gap-xs flex flex-col">
										<h3 class="text-base font-semibold tracking-tight">{offer.title}</h3>
										<span class="text-neutral/70 text-sm text-pretty">{offer.body}</span>
									</span>
									<span
										class="gap-xs mt-auto flex items-center text-sm font-medium {cards === 'soft'
											? 'text-neutral'
											: 'text-primary-readable'}"
									>
										Learn more <span aria-hidden="true">{@render arrowRightIcon()}</span>
									</span>
								</span>
							</Card>
						{/if}
					</li>
				{/each}
			</ul>
		</div>
	{:else if layout === 'sticky'}
		<!-- The list picks; the picture beside it holds still and follows the choice. -->
		<div class="gen-grid">
			<div
				class="gen-col gap-layout-md flex flex-col"
				style:--gen-span={6}
				style:--gen-start={mediaStart ? 7 : 1}
				style:--gen-row={1}
			>
				{@render header()}
				<!-- The rows hang their padding into the gutter, so each number shares the heading's edge. -->
				<ul class="gap-xs -mx-md flex flex-col" aria-label={industries ? 'Industries' : 'Services'}>
					{#each offers as offer, index (offer.title)}
						{@const on = index === active}
						<li>
							<button
								type="button"
								class="gap-lg p-md focus-visible:outline-primary flex w-full items-baseline rounded-lg text-start transition-colors focus-visible:outline-2 motion-reduce:transition-none {on
									? cards === 'solid'
										? 'bg-surface-raised lift-1'
										: cards === 'outline'
											? 'ring-neutral-muted ring-1 ring-inset'
											: cards === 'soft'
												? 'bg-surface-recessed'
												: ''
									: ''}"
								aria-pressed={on}
								onclick={() => (active = index)}
								onpointerenter={(event) => {
									if (event.pointerType === 'mouse') active = index;
								}}
								onfocus={() => (active = index)}
							>
								<span
									class="w-6 shrink-0 font-mono text-xs tabular-nums {on
										? 'text-primary-readable'
										: 'text-neutral/70'}"
								>
									{pad(index)}
								</span>
								<span class="gap-xs flex min-w-0 flex-col">
									<span class="text-lg font-semibold tracking-tight {on ? '' : 'text-neutral/70'}">
										{offer.title}
									</span>
									{#if on}
										<span class="text-neutral/70 text-sm text-pretty">{offer.body}</span>
									{/if}
								</span>
							</button>
						</li>
					{/each}
				</ul>
			</div>
			<div
				class="gen-col @min-[48rem]/section:top-layout-lg self-start @min-[48rem]/section:sticky"
				style:--gen-span={6}
				style:--gen-start={mediaStart ? 1 : 7}
				style:--gen-row={1}
			>
				{#key active}
					<div class="swap">
						{@render media(current, 'aspect-4/3 @min-[48rem]/section:aspect-square', active, true)}
					</div>
				{/key}
			</div>
		</div>
	{:else}
		<!-- Expanding panels: the open one widens and carries its story on a panel of the surface. -->
		<div class="gen-flow">
			{@render header()}
			<div
				class="gap-sm flex h-[36rem] flex-col @min-[48rem]/section:h-[30rem] @min-[48rem]/section:flex-row"
			>
				{#each offers as offer, index (offer.title)}
					{@const on = index === active}
					<div
						class="panel bg-surface-recessed relative min-h-0 min-w-0 overflow-hidden rounded-lg"
						style:flex-grow={on ? 4 : 1}
					>
						<img
							src={offer.photo}
							alt={offer.alt}
							loading="lazy"
							class="absolute inset-0 size-full object-cover"
						/>
						<button
							type="button"
							class="focus-visible:outline-primary absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-4 {on
								? 'pointer-events-none'
								: ''}"
							aria-expanded={on}
							aria-label={offer.title}
							onclick={() => (active = index)}
							onpointerenter={(event) => {
								if (event.pointerType === 'mouse') active = index;
							}}
							onfocus={() => (active = index)}
						></button>
						{#if on}
							<div
								class="bg-surface text-neutral p-lg bottom-sm gap-sm absolute start-(--space-sm) end-(--space-sm) flex flex-col rounded-md"
							>
								<span class="gap-md flex items-center">
									<span class="text-primary-readable font-mono text-xs">{pad(index)}</span>
									<h3 class="text-lg font-semibold tracking-tight">{offer.title}</h3>
								</span>
								<p class="text-neutral/70 text-sm text-pretty @max-[48rem]/section:hidden">
									{offer.body}
								</p>
								<div>{@render more(industries ? 'Explore' : 'Learn more')}</div>
							</div>
						{:else}
							<span
								class="bg-surface text-neutral px-sm py-xs top-sm pointer-events-none absolute start-(--space-sm) rounded-sm text-xs font-medium"
								aria-hidden="true"
							>
								{offer.title}
							</span>
						{/if}
					</div>
				{/each}
			</div>
		</div>
	{/if}
</SectionShell>

<style>
	.pattern {
		background-image: radial-gradient(
			circle,
			color-mix(in oklab, var(--color-primary) 30%, transparent) 1px,
			transparent 1.5px
		);
		background-size: 1rem 1rem;
	}
	.panel {
		flex-basis: 0;
		transition: flex-grow 500ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.swap {
		animation: swap 400ms ease-out;
	}
	@keyframes swap {
		from {
			opacity: 0.2;
			scale: 0.98;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.panel {
			transition: none;
		}
		.swap {
			animation: none;
		}
	}
</style>
