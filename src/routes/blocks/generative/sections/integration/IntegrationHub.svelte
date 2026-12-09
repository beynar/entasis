<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Marquee } from 'entasis/marquee';
	import { TextInput } from 'entasis/text-input';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { arrowsLeftRightIcon } from 'entasis/icons/arrowsLeftRight';
	import { checkCircleIcon } from 'entasis/icons/checkCircle';
	import { checkIcon } from 'entasis/icons/check';
	import { compassIcon } from 'entasis/icons/compass';
	import { plugsConnectedIcon } from 'entasis/icons/plugsConnected';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import LogoTile from './LogoTile.svelte';
	import {
		hubHeader,
		hubPoints,
		hubStats,
		integrationCategories,
		integrations,
		requestCopy,
		type Integration
	} from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'orbit' | 'hub' | 'marquee' | 'pairing' | 'split');
	const cards = $derived(params.cards as 'outline' | 'soft' | 'solid');
	const center = $derived(params.align === 'center');
	const count = $derived(Number(params.count));
	const items = $derived(integrations.slice(0, count));
	const mediaFirst = $derived(params.side === 'start');
	const tileOn = $derived(cards === 'solid' ? 'raised' : 'band');
	// A node on the diagrams steps off the band like a card of the same variant would.
	const nodeClasses = {
		outline: 'bg-surface ring-1 ring-neutral-muted shadow-xs',
		soft: 'bg-surface-recessed',
		solid: 'bg-surface-raised shadow-md ring-1 ring-neutral-muted'
	};
	const node = $derived(nodeClasses[cards]);
	// Hairlines between the stats vanish on a tint band; the stats stand apart by spacing there.
	const ruled = $derived(tone !== 'tint');

	// The orbit: three marks close in, the rest on the outer ring, evenly spaced from the top.
	const inner = $derived(items.slice(0, 3));
	const outer = $derived(items.slice(3));
	const place = (index: number, total: number, radius: number, offset = 0) => {
		const angle = ((index / total) * 360 - 90 + offset) * (Math.PI / 180);
		return { left: `${50 + radius * Math.cos(angle)}%`, top: `${50 + radius * Math.sin(angle)}%` };
	};

	// The hub: half the marks on each side, every row wired to the centre.
	const half = $derived(Math.ceil(items.length / 2));
	const sides = $derived([items.slice(0, half), items.slice(half)]);
	const rowY = (index: number) => ((index + 0.5) / half) * 100;

	const rows = $derived([
		items,
		[...integrations.slice(count), ...items].slice(0, count).reverse()
	]);

	let requested = $state('');
	let sent = $state(false);
	const categoryName = (item: Integration) =>
		integrationCategories.find((category) => category.id === item.category)?.name ?? '';
</script>

{#snippet mark(size: 'normal' | 'large')}
	<span
		class="bg-primary text-primary-contrast ring-primary/20 grid place-items-center rounded-lg shadow-lg ring-8 {size ===
		'large'
			? 'size-20 text-4xl'
			: 'size-12 text-2xl'}"
		aria-hidden="true"
	>
		{@render compassIcon()}
	</span>
{/snippet}

{#snippet names()}
	<ul class="sr-only">
		{#each items as item (item.id)}<li>{item.name}</li>{/each}
	</ul>
{/snippet}

{#snippet stats()}
	<!-- Three figures read as one group: they keep a measure of their own instead of spreading
	     across the full width, centred or flush start with the heading. -->
	<dl
		class="gap-y-lg grid w-full max-w-2xl grid-cols-3 {center && layout !== 'split'
			? 'mx-auto text-center'
			: ''}"
	>
		{#each hubStats as stat, index (stat.label)}
			<div
				class="px-md flex flex-col-reverse justify-end {index === 0 &&
				!(center && layout !== 'split')
					? 'ps-0'
					: ''} {ruled && index > 0 ? 'border-neutral-muted border-s' : ''} {center &&
				layout !== 'split'
					? 'items-center'
					: ''}"
			>
				<dt class="text-neutral/70 text-xs text-pretty">{stat.label}</dt>
				<!-- Figures hold one line and one top edge; a label that wraps hangs below them. -->
				<dd
					class="text-xl font-bold tracking-tight whitespace-nowrap tabular-nums @min-[36rem]/section:text-2xl"
				>
					{stat.value}
				</dd>
			</div>
		{/each}
	</dl>
{/snippet}

{#snippet request()}
	<div
		class="gap-md flex w-full flex-col {center && layout !== 'split'
			? 'mx-auto max-w-xl items-center text-center'
			: 'max-w-xl'}"
	>
		<div class="gap-xs flex flex-col">
			<h3 class="text-base font-semibold">{requestCopy.title}</h3>
			<p class="text-neutral/70 text-sm text-pretty">{requestCopy.body}</p>
		</div>
		{#if sent}
			<p class="gap-sm text-success-readable flex items-center text-sm font-medium" role="status">
				<span class="flex" aria-hidden="true">{@render checkCircleIcon()}</span>{requestCopy.thanks}
			</p>
		{:else}
			<form
				class="gap-sm flex w-full flex-wrap"
				onsubmit={(event) => {
					event.preventDefault();
					if (requested.trim()) sent = true;
				}}
			>
				<TextInput
					type="text"
					placeholder={requestCopy.placeholder}
					prefix={plugsConnectedIcon}
					size={kit.size}
					value={requested}
					onValueChange={(value) => (requested = String(value ?? ''))}
					class="min-w-48 flex-1"
					inputAttrs={{ 'aria-label': 'Tool to connect' }}
				/>
				<Button type="submit" size={kit.size} {...kit.action()}>{requestCopy.action}</Button>
			</form>
		{/if}
	</div>
{/snippet}

{#snippet header(align: 'start' | 'center')}
	<SectionHeader
		{align}
		headline={params.headline as Headline}
		eyebrow={hubHeader.eyebrow}
		title={hubHeader.title}
		body={hubHeader.body}
	/>
{/snippet}

{#snippet orbit()}
	<!-- The spinning layers are squares: turned, their corners reach past the column and would
	     scroll a phone page sideways. The clip sits a step outside the column, clear of the marks. -->
	<div class="-mx-md px-md overflow-x-clip">
		<div class="orbit relative mx-auto aspect-square w-full max-w-lg" aria-hidden="true">
			<span class="border-neutral/20 absolute inset-[6%] rounded-full border border-dashed"></span>
			<span class="border-neutral/15 absolute inset-[27%] rounded-full border"></span>
			<span class="bg-primary/10 absolute inset-[40%] rounded-full blur-xl"></span>
			<div class="absolute inset-0 grid place-items-center">{@render mark('large')}</div>
			<div class="orbit-spin absolute inset-0" style:--orbit-time="90s">
				{#each outer as item, index (item.id)}
					{@const at = place(index, outer.length, 44, 30)}
					<span class="absolute -translate-1/2" style:left={at.left} style:top={at.top}>
						<span
							class="orbit-counter grid size-11 place-items-center rounded-lg text-xl @min-[36rem]/section:size-14 @min-[36rem]/section:text-2xl {node}"
						>
							{@render item.icon()}
						</span>
					</span>
				{/each}
			</div>
			<div class="orbit-spin orbit-reverse absolute inset-0" style:--orbit-time="70s">
				{#each inner as item, index (item.id)}
					{@const at = place(index, inner.length, 23)}
					<span class="absolute -translate-1/2" style:left={at.left} style:top={at.top}>
						<span
							class="orbit-counter grid size-10 place-items-center rounded-lg text-lg @min-[36rem]/section:size-12 @min-[36rem]/section:text-xl {node}"
						>
							{@render item.icon()}
						</span>
					</span>
				{/each}
			</div>
		</div>
	</div>
	{@render names()}
{/snippet}

{#snippet hubTile(item: Integration, end: boolean)}
	<Card variant={cards} density="compact" class="w-full">
		<div
			class="gap-md flex items-center {end
				? '@min-[48rem]/section:flex-row-reverse @min-[48rem]/section:text-end'
				: ''}"
		>
			<LogoTile icon={item.icon} size="normal" on={tileOn} />
			<div class="flex min-w-0 flex-col">
				<span class="truncate text-sm font-semibold">{item.name}</span>
				<span class="text-neutral/70 truncate text-xs">{categoryName(item)}</span>
			</div>
		</div>
	</Card>
{/snippet}

{#snippet hub()}
	<div
		class="gap-md relative grid @min-[48rem]/section:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,2fr)] @min-[48rem]/section:gap-0"
	>
		<svg
			class="hub-lines text-primary/40 pointer-events-none absolute inset-0 hidden size-full @min-[48rem]/section:block"
			viewBox="0 0 100 100"
			preserveAspectRatio="none"
			aria-hidden="true"
		>
			{#each sides[0] as item, index (item.id)}
				<path
					d="M 40 {rowY(index)} C 46 {rowY(index)}, 44 50, 50 50"
					fill="none"
					stroke="currentColor"
					stroke-width="1.5"
					vector-effect="non-scaling-stroke"
				/>
			{/each}
			{#each sides[1] as item, index (item.id)}
				<path
					d="M 60 {rowY(index)} C 54 {rowY(index)}, 56 50, 50 50"
					fill="none"
					stroke="currentColor"
					stroke-width="1.5"
					vector-effect="non-scaling-stroke"
				/>
			{/each}
		</svg>
		{#each sides as side, sideIndex (sideIndex)}
			<ul
				class="gap-sm grid grid-cols-2 @min-[48rem]/section:auto-rows-fr @min-[48rem]/section:grid-cols-1 @min-[48rem]/section:gap-0 {sideIndex ===
				1
					? '@min-[48rem]/section:col-start-3'
					: ''}"
			>
				<!-- On a phone a side pairs its tiles; an odd one out takes the whole row. -->
				{#each side as item (item.id)}
					<li
						class="@min-[48rem]/section:py-sm relative flex items-center @max-[48rem]/section:odd:last:col-span-2"
					>
						{@render hubTile(item, sideIndex === 0)}
					</li>
				{/each}
			</ul>
		{/each}
		<div
			class="py-lg relative order-first flex items-center justify-center @min-[48rem]/section:order-none @min-[48rem]/section:col-start-2 @min-[48rem]/section:row-start-1"
		>
			{@render mark('large')}
		</div>
	</div>
{/snippet}

{#snippet marqueeTile(item: Integration)}
	<li class="w-60 shrink-0">
		<Card variant={cards} density="compact" class="w-full">
			<div class="gap-md flex items-center">
				<LogoTile icon={item.icon} size="normal" on={tileOn} />
				<div class="flex min-w-0 flex-col">
					<span class="truncate text-sm font-semibold">{item.name}</span>
					<span class="text-neutral/70 truncate text-xs">{categoryName(item)}</span>
				</div>
			</div>
		</Card>
	</li>
{/snippet}

{#snippet marquee()}
	<div class="gap-md flex flex-col overflow-hidden">
		{#each rows as row, rowIndex (rowIndex)}
			<Marquee speed="slow" reverse={rowIndex === 1} fade class="w-full">
				<ul
					class="py-xs flex gap-(--gap)"
					aria-label={rowIndex === 0 ? 'Integrations' : undefined}
					aria-hidden={rowIndex === 1 || undefined}
				>
					{#each row as item (item.id)}
						{@render marqueeTile(item)}
					{/each}
				</ul>
			</Marquee>
		{/each}
	</div>
{/snippet}

{#snippet pairing()}
	<ul class="gen-items" data-cols={count === 8 ? 4 : 3}>
		{#each items as item (item.id)}
			<li class="flex">
				<Card
					variant={cards}
					density={density === 'comfortable' ? 'normal' : 'compact'}
					class="w-full"
					theme={{ content: { base: 'flex flex-1 flex-col' } }}
				>
					<div class="gap-lg flex flex-1 flex-col">
						<div class="gap-sm flex items-center" aria-hidden="true">
							<span
								class="bg-primary text-primary-contrast grid size-10 place-items-center rounded-md text-xl"
							>
								{@render compassIcon()}
							</span>
							<span class="text-neutral/70 flex text-base">{@render arrowsLeftRightIcon()}</span>
							<LogoTile icon={item.icon} size="normal" on={tileOn} />
						</div>
						<div class="gap-xs flex flex-col">
							<h3 class="text-base font-semibold tracking-tight">Meridian + {item.name}</h3>
							<p class="text-neutral/70 text-sm text-pretty">{item.pairing}</p>
						</div>
						<div class="mt-auto">
							<Button
								href={resolve('/blocks/generative')}
								size={kit.step(-1)}
								{...kit.quiet()}
								suffix={arrowRightIcon}
							>
								Set up<span class="sr-only"> {item.name}</span>
							</Button>
						</div>
					</div>
				</Card>
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet wall()}
	<!-- Eight tiles are two rows of four at every width; six, two rows of three. -->
	<ul class="gap-sm grid {count === 8 ? 'grid-cols-4' : 'grid-cols-3'}">
		{#each items.slice(0, count - 1) as item (item.id)}
			<li
				class="gap-sm p-md flex aspect-square flex-col items-center justify-center rounded-lg text-center {node}"
			>
				<span class="text-3xl @min-[36rem]/section:text-4xl" aria-hidden="true">
					{@render item.icon()}
				</span>
				<span class="text-xs font-medium @max-[36rem]/section:sr-only">{item.name}</span>
			</li>
		{/each}
		<li
			class="gap-xs p-md bg-primary text-primary-contrast flex aspect-square flex-col items-center justify-center rounded-lg text-center"
		>
			<span class="text-2xl font-bold tabular-nums">+52</span>
			<span class="text-xs font-medium">more tools</span>
		</li>
	</ul>
{/snippet}

<SectionShell {tone} {density} label="Integrations">
	{#if layout === 'split'}
		<div class="gen-grid items-center">
			<div
				class="gen-col gap-layout-md flex flex-col"
				style:--gen-span={5}
				style:--gen-start={mediaFirst ? 8 : 1}
				style:--gen-row={1}
			>
				{@render header('start')}
				<ul class="gap-sm flex flex-col">
					{#each hubPoints as point (point)}
						<li class="gap-sm flex items-start text-sm">
							<span class="text-primary-readable mt-0.5 flex" aria-hidden="true">
								{@render checkIcon()}
							</span>{point}
						</li>
					{/each}
				</ul>
				{#if params.stats}{@render stats()}{/if}
				{#if params.request === 'form'}
					{@render request()}
				{:else}
					<div>
						<Button
							href={resolve('/blocks/generative')}
							size={kit.step(1)}
							{...kit.action()}
							suffix={arrowRightIcon}
						>
							See every integration
						</Button>
					</div>
				{/if}
			</div>
			<div
				class="gen-col"
				style:--gen-span={6}
				style:--gen-start={mediaFirst ? 1 : 7}
				style:--gen-row={1}
			>
				{@render wall()}
			</div>
		</div>
	{:else}
		<div class="gen-flow">
			{@render header(center ? 'center' : 'start')}
			{#if params.stats && layout !== 'orbit'}{@render stats()}{/if}
			{#if layout === 'orbit'}
				{@render orbit()}
				{#if params.stats}{@render stats()}{/if}
			{:else if layout === 'hub'}
				{@render hub()}
				{@render names()}
			{:else if layout === 'marquee'}
				{@render marquee()}
			{:else}
				{@render pairing()}
			{/if}
			{#if params.request === 'form'}{@render request()}{/if}
		</div>
	{/if}
</SectionShell>

<style>
	.orbit-spin {
		animation: orbit-spin var(--orbit-time) linear infinite;
	}
	.orbit-reverse {
		animation-direction: reverse;
	}
	.orbit-spin .orbit-counter {
		animation: orbit-spin var(--orbit-time) linear infinite reverse;
	}
	.orbit-reverse .orbit-counter {
		animation-direction: normal;
	}
	.hub-lines path {
		stroke-dasharray: 4 6;
		animation: hub-flow 1.6s linear infinite;
	}
	@keyframes orbit-spin {
		to {
			rotate: 360deg;
		}
	}
	@keyframes hub-flow {
		to {
			stroke-dashoffset: -20;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.orbit-spin,
		.orbit-spin .orbit-counter,
		.hub-lines path {
			animation: none;
		}
	}
</style>
