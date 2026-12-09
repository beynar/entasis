<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { fly } from 'svelte/transition';
	import { AvatarGroup } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { Chip } from 'entasis/chip';
	import { Marquee } from 'entasis/marquee';
	import { TextInput } from 'entasis/text-input';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { envelopeSimpleIcon } from 'entasis/icons/envelopeSimple';
	import type { SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import {
		heroCopy,
		logoNames,
		photoOf,
		stats,
		testimonials,
		type PhotoSubject
	} from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import ProductBoard from './ProductBoard.svelte';
	import { altOf, announcement, displayLines, facesOf, proofCopy } from './copy.js';

	/**
	 * The headline as the whole statement: a standard heading column, or display type set line by
	 * line (an accent last line, receding lines, three beats, a word that changes, or pictures set
	 * between the words). Media sits under it — a product board, a photograph, a strip of prints, a
	 * moving reel — or a photograph lies behind it, framed or across the whole section.
	 */
	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type DisplayType = 'standard' | 'impact' | 'fade' | 'beats' | 'kinetic' | 'inline';
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'stacked' | 'background' | 'fullscreen');
	const type = $derived(params.type as DisplayType);
	const media = $derived(params.media as 'none' | 'product' | 'photo' | 'strip' | 'reel');
	const center = $derived(params.align === 'center');
	const display = $derived(type !== 'standard');
	const behind = $derived(layout !== 'stacked');
	const href = resolve('/blocks/generative');
	const typeIndex = $derived(
		['standard', 'impact', 'fade', 'beats', 'kinetic', 'inline'].indexOf(type)
	);
	// A framed panel shows people at work; the whole section opens onto a landscape.
	const backdropPhoto = $derived(
		layout === 'fullscreen' ? photoOf('landscape', typeIndex) : photoOf('workplace', typeIndex)
	);
	const accentInk = $derived(
		tone === 'tint' ? 'text-primary-muted-readable' : 'text-primary-readable'
	);
	// The theme's display steps, capped in container units so the longest line always fits.
	const size = $derived(
		type === 'beats'
			? 'clamp(var(--text-4xl), 13cqi, var(--text-9xl))'
			: type === 'inline' || type === 'kinetic'
				? 'clamp(var(--text-4xl), 7.5cqi, var(--text-8xl))'
				: 'clamp(var(--text-4xl), 9cqi, var(--text-8xl))'
	);
	const lines = $derived(type === 'beats' ? displayLines.beats : displayLines.two);
	const lineInk = (index: number) => {
		const last = index === lines.length - 1;
		if ((type === 'impact' || type === 'beats') && last) return accentInk;
		if (type === 'fade' && !last) return 'text-neutral/60';
		return '';
	};
	// Text over a photo reads through a veil of the section's own surface, densest behind the text.
	const veils: Record<'center' | 'start', Record<Tone, string>> = {
		center: {
			plain: 'bg-radial from-surface/92 from-30% to-surface/35',
			muted: 'bg-radial from-surface-recessed/92 from-30% to-surface-recessed/35',
			tint: 'bg-radial from-primary-muted/92 from-30% to-primary-muted/45',
			inverse: 'bg-radial from-surface/88 from-30% to-surface/35',
			brand: 'bg-radial from-primary/92 from-30% to-primary/45'
		},
		start: {
			plain: 'bg-surface/85 bg-linear-to-r from-surface/95 from-25% via-surface/70 to-surface/10',
			muted:
				'bg-surface-recessed/85 bg-linear-to-r from-surface-recessed/95 from-25% via-surface-recessed/70 to-surface-recessed/10',
			tint: 'bg-primary-muted/85 bg-linear-to-r from-primary-muted/95 from-25% via-primary-muted/75 to-primary-muted/20',
			inverse: 'bg-surface/85 bg-linear-to-r from-surface/92 from-25% via-surface/65 to-surface/10',
			brand: 'bg-primary/85 bg-linear-to-r from-primary/95 from-25% via-primary/75 to-primary/20'
		}
	};
	// On a phone the text runs the full width, over the side the start veil leaves clear: there the
	// veil is an even wash, and the gradient opens the picture up from 48rem.
	const veil = $derived(
		center
			? veils.center[tone]
			: `${veils.start[tone]} @max-[48rem]/section:bg-none @min-[48rem]/section:bg-transparent`
	);
	const rule = $derived(tone === 'tint' ? 'border-neutral/15' : 'border-neutral-muted');
	const people = facesOf('Maya Chen', 'Theo Park', 'Nora Ellis', 'Ravi Shah');
	// Prints for the strip: people and places alternating, the strongest first.
	const prints: Array<{ subject: PhotoSubject; index: number }> = [
		{ subject: 'workplace', index: 2 },
		{ subject: 'landscape', index: 1 },
		{ subject: 'workplace', index: 0 },
		{ subject: 'landscape', index: 4 }
	];
	const stripCount = $derived(center ? 3 : 4);
	const reelStats = stats.slice(0, 3);

	// The kinetic line runs through its words once and rests on the last; reduced motion rests at once.
	let word = $state(0);
	onMount(() => {
		if (type !== 'kinetic') return;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			word = displayLines.kineticWords.length - 1;
			return;
		}
		const timer = setInterval(() => {
			word += 1;
			if (word >= displayLines.kineticWords.length - 1) clearInterval(timer);
		}, 1800);
		return () => clearInterval(timer);
	});
	let sent = $state(false);
</script>

{#snippet actions()}
	{#if params.action === 'email'}
		{#if sent}
			<p class="text-success-readable text-sm font-medium" role="status">
				You're on the list. Check your inbox.
			</p>
		{:else}
			<form
				class="gap-sm flex w-full max-w-md flex-wrap {center ? 'justify-center' : ''}"
				onsubmit={(event) => {
					event.preventDefault();
					sent = true;
				}}
			>
				<TextInput
					type="email"
					placeholder="you@company.com"
					prefix={envelopeSimpleIcon}
					size={kit.step(1)}
					class="min-w-0 flex-1"
					required
					inputAttrs={{ 'aria-label': 'Work email' }}
				/>
				<Button type="submit" size={kit.step(1)} {...kit.action()}>{heroCopy.primary}</Button>
			</form>
		{/if}
	{:else}
		<div class="gap-md flex flex-wrap {center ? 'justify-center' : ''}">
			<Button {href} size={kit.step(1)} {...kit.action()} suffix={arrowRightIcon}>
				{heroCopy.primary}
			</Button>
			<Button {href} size={kit.step(1)} {...kit.quiet()}>{heroCopy.secondary}</Button>
		</div>
	{/if}
{/snippet}

{#snippet proof()}
	{#if params.meta === 'stats'}
		<dl class="flex {center ? 'justify-center' : ''}">
			{#each proofCopy.stats as stat, index (stat.label)}
				<div
					class="gap-micro px-lg flex flex-col first:ps-0 last:pe-0 {index > 0
						? `border-s ${rule}`
						: ''}"
				>
					<dt class="text-neutral/70 order-2 text-xs">{stat.label}</dt>
					<dd class="order-1 text-2xl font-semibold tracking-tight tabular-nums">{stat.value}</dd>
				</div>
			{/each}
		</dl>
	{:else if params.meta === 'avatars'}
		<div class="gap-md flex items-center">
			<AvatarGroup size={kit.stack(-1)} items={people} />
			<span class="text-neutral/70 text-sm">Trusted by 9,800 teams</span>
		</div>
	{:else if params.meta === 'logos'}
		<div class="gap-sm flex flex-col {center ? 'items-center' : ''}">
			<span class="text-neutral/70 font-mono text-xs tracking-wide uppercase">
				{proofCopy.logosLabel}
			</span>
			<ul
				class="gap-x-xl gap-y-sm text-neutral/70 flex flex-wrap items-center {center
					? 'justify-center'
					: ''}"
			>
				<!-- Four names hold one line on a phone; the fifth would wrap alone, so it waits for room. -->
				{#each logoNames.slice(0, 5) as name, index (name)}
					<li
						class="text-base font-semibold tracking-tight {index === 4 ? 'gen-mobile-hidden' : ''}"
					>
						{name}
					</li>
				{/each}
			</ul>
		</div>
	{/if}
{/snippet}

{#snippet pill()}
	<a
		{href}
		class="border-neutral-muted bg-surface gap-sm py-micro ps-micro pe-md order-first inline-flex max-w-full items-center rounded-full border text-sm transition-colors"
	>
		<Chip size="small" variant="solid" color={kit.accent} class="rounded-full">
			{announcement.tag}
		</Chip>
		<span class="truncate font-medium">{announcement.text}</span>
		<span class="text-neutral/70 gen-mobile-hidden gap-xs inline-flex items-center">
			{announcement.link}<span aria-hidden="true">{@render arrowRightIcon()}</span>
		</span>
	</a>
{/snippet}

{#snippet inlinePicture(subject: PhotoSubject, index: number)}
	<span
		class="mx-[0.12em] inline-block h-[0.78em] w-[1.6em] translate-y-[0.06em] overflow-hidden rounded-full align-baseline"
		aria-hidden="true"
	>
		<img src={photoOf(subject, index)} alt="" loading="lazy" class="size-full object-cover" />
	</span>
{/snippet}

{#snippet headline()}
	<!-- At 0.95 leading the last line's descenders hang below the box: the padding keeps them off
	     the lead text. -->
	<h1
		class="flex flex-col pb-[0.15em] leading-[0.95] font-bold tracking-tighter text-balance {center
			? 'items-center text-center'
			: ''}"
		style:font-size={size}
	>
		{#if type === 'kinetic'}
			<span class="sr-only">{displayLines.two.join(' ')}</span>
			<span aria-hidden="true" class="block">{displayLines.two[0]}</span>
			<span aria-hidden="true" class="block">
				{displayLines.kineticLead}
				<!-- The clip reaches below the line box so descenders show; the word sits on the
				     line's own baseline. The next word slides up into the clip at full ink, so it
				     never passes through a low-contrast fade. -->
				<span
					class="relative -mb-[0.2em] inline-grid overflow-hidden pb-[0.2em] align-baseline {accentInk}"
				>
					{#key word}
						<span
							class="col-start-1 row-start-1"
							in:fly={{ y: '0.6em', opacity: 1, duration: 420 }}
						>
							{displayLines.kineticWords[word]}
						</span>
					{/key}
				</span>
			</span>
		{:else if type === 'inline'}
			<span class="sr-only">{displayLines.two.join(' ')}</span>
			<span aria-hidden="true" class="block">
				Plan the {@render inlinePicture('workplace', 2)} work.
			</span>
			<span aria-hidden="true" class="block">
				Ship {@render inlinePicture('landscape', 1)} the <span class={accentInk}>plan.</span>
			</span>
		{:else}
			{#each lines as line, index (line)}
				<span class="block {lineInk(index)}">{line}</span>
			{/each}
		{/if}
	</h1>
{/snippet}

{#snippet copy()}
	{#if display}
		<div class="gap-xl flex flex-col {center ? 'items-center text-center' : 'items-start'}">
			<!-- The dot rides inline with the first word, so a wrapped kicker stays one centred block. -->
			<p class="text-neutral/70 font-mono text-xs tracking-wider text-balance uppercase">
				<span
					class="bg-primary me-sm inline-block size-1.5 rounded-full align-middle"
					aria-hidden="true"
				></span>Meridian 3.0 · Planning for teams that ship
			</p>
			{@render headline()}
			<p class="text-neutral/70 max-w-xl text-lg text-pretty">{heroCopy.body}</p>
			{@render actions()}
			{@render proof()}
		</div>
	{:else}
		<div class="gen-grid">
			<div class="gen-col" style:--gen-span={center ? 8 : 7} style:--gen-start={center ? 3 : 1}>
				<SectionHeader
					as="h1"
					lead
					align={center ? 'center' : 'start'}
					headline="h1"
					title={heroCopy.title}
					body={heroCopy.body}
				>
					{@render pill()}
					<div class="gap-xl pt-sm flex flex-col {center ? 'items-center' : 'items-start'}">
						{@render actions()}
						{@render proof()}
					</div>
				</SectionHeader>
			</div>
		</div>
	{/if}
{/snippet}

{#snippet below()}
	{#if media === 'product'}
		<ProductBoard {tone} chrome="window" />
	{:else if media === 'photo'}
		<div
			class="bg-surface-recessed aspect-4/3 overflow-hidden rounded-lg @min-[48rem]/section:aspect-[21/9]"
		>
			<img
				src={photoOf('workplace', typeIndex + 1)}
				alt={altOf('workplace', typeIndex + 1)}
				loading="lazy"
				class="size-full object-cover"
			/>
		</div>
	{:else if media === 'strip'}
		<!-- Prints on the gutter: three with the middle one dropped, or four stepping down. -->
		<div
			class="grid items-start gap-(--gen-gutter) {stripCount === 3
				? 'grid-cols-3'
				: 'grid-cols-2 @min-[48rem]/section:grid-cols-4'}"
		>
			{#each prints.slice(0, stripCount) as print, index (index)}
				<div
					class="bg-surface-recessed aspect-4/5 overflow-hidden rounded-lg {stripCount === 3
						? index === 1
							? 'mt-layout-lg'
							: ''
						: index % 2 === 1
							? '@min-[48rem]/section:mt-layout-lg'
							: ''}"
				>
					<img
						src={photoOf(print.subject, print.index)}
						alt={altOf(print.subject, print.index)}
						loading="lazy"
						class="size-full object-cover"
					/>
				</div>
			{/each}
		</div>
	{:else if media === 'reel'}
		<!-- The reel bleeds to the section edges: photographs between the numbers and a voice. -->
		<div class="relative left-1/2 w-[100cqi] -translate-x-1/2 rtl:translate-x-1/2">
			<Marquee size="large" speed="slow" class="w-full">
				<div class="flex items-stretch gap-(--gap)">
					{#each prints as print, index (index)}
						<div class="h-56 w-80 shrink-0 overflow-hidden rounded-lg">
							<img
								src={photoOf(print.subject, print.index)}
								alt={altOf(print.subject, print.index)}
								loading="lazy"
								class="size-full object-cover"
							/>
						</div>
						{#if index < reelStats.length}
							<div
								class="bg-primary text-primary-contrast p-lg flex h-56 w-56 shrink-0 flex-col justify-between rounded-lg whitespace-normal"
							>
								<span class="text-primary-contrast font-mono text-xs tracking-widest uppercase">
									{reelStats[index].trend}
								</span>
								<span class="gap-xs flex flex-col">
									<span class="text-5xl font-semibold tracking-tight tabular-nums">
										{reelStats[index].value}
									</span>
									<span class="text-primary-contrast text-sm">{reelStats[index].label}</span>
								</span>
							</div>
						{:else}
							<figure
								class="bg-surface-recessed p-lg flex h-56 w-72 shrink-0 flex-col justify-between rounded-lg whitespace-normal"
							>
								<blockquote class="text-base leading-snug font-medium text-balance">
									“{testimonials[2].quote}”
								</blockquote>
								<figcaption class="text-neutral/70 text-xs">
									{testimonials[2].name} · {testimonials[2].role}
								</figcaption>
							</figure>
						{/if}
					{/each}
				</div>
			</Marquee>
		</div>
	{/if}
{/snippet}

<SectionShell {tone} {density} label="Introduction">
	{#if layout === 'fullscreen'}
		<!-- The shell is the positioned ancestor: the photo and its veil cover the whole section. -->
		<img
			src={backdropPhoto}
			alt=""
			aria-hidden="true"
			loading="lazy"
			class="absolute inset-0 size-full object-cover"
		/>
		<div class="absolute inset-0 {veil}" aria-hidden="true"></div>
		<div
			class="py-layout-lg relative flex min-h-[30rem] flex-col justify-center @min-[48rem]/section:min-h-[40rem]"
		>
			{@render copy()}
		</div>
	{:else if behind}
		<!-- A framed panel on the grid: the photo fills it, the veil covers it, the text sits on top. -->
		<div
			class="relative isolate grid min-h-[30rem] overflow-hidden rounded-xl @min-[48rem]/section:min-h-[36rem]"
		>
			<img
				src={backdropPhoto}
				alt=""
				aria-hidden="true"
				loading="lazy"
				class="absolute inset-0 size-full object-cover"
			/>
			<div class="absolute inset-0 {veil}" aria-hidden="true"></div>
			<div class="py-layout-xl px-layout-md @min-[48rem]/section:px-layout-lg relative self-center">
				{@render copy()}
			</div>
		</div>
	{:else}
		<div class="gen-flow">
			{@render copy()}
			{@render below()}
		</div>
	{/if}
</SectionShell>
