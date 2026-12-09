<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from 'entasis/button';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import type { SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import { inlineStatement, issue, profile, statement } from './copy.js';
	import { fitWidth, opticalEdge } from './fit.js';

	/**
	 * A statement opening set like a magazine standfirst: a sentence with small photographs set
	 * between its words, giant initials split across the measure above a wide photograph, a name
	 * set huge under a portrait, or the statement on a veil over a photograph. Footnotes, the
	 * issue line and the actions are furniture the levers add or take away.
	 */
	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Layout = 'inline' | 'initials' | 'portrait' | 'over';
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const shape = $derived(params.shape as 'pill' | 'circle' | 'square');
	const center = $derived(params.align === 'center');
	const large = $derived(params.headline === 'h1');
	const meta = $derived(params.meta === true);
	const notes = $derived(params.notes === true);
	const action = $derived(params.actions as 'none' | 'link' | 'button');
	const onBrand = $derived(tone === 'brand');
	const href = resolve('/blocks/generative');
	const quiet = $derived(onBrand ? 'text-primary-contrast' : 'text-neutral/70');
	const rule = $derived(onBrand ? 'border-primary-contrast/30' : 'border-neutral-muted');
	const label = 'font-mono text-xs tracking-wide uppercase';
	const frame = $derived(onBrand ? 'bg-primary-contrast/10' : 'bg-surface-recessed');
	// The theme's display steps, capped by the section's width so the longest line always fits.
	const statementSize = $derived(
		layout === 'inline'
			? large
				? 'clamp(var(--text-4xl), 6.4cqi, var(--text-8xl))'
				: 'clamp(var(--text-3xl), 4.8cqi, var(--text-6xl))'
			: large
				? 'clamp(var(--text-3xl), 5cqi, var(--text-7xl))'
				: 'clamp(var(--text-2xl), 3.6cqi, var(--text-5xl))'
	);
	const photos = inlineStatement.flatMap((part) => (part.photo ? [part.photo] : []));
	const inlineShape = $derived(
		shape === 'pill'
			? 'h-[0.78em] w-[1.9em] rounded-full'
			: shape === 'circle'
				? 'size-[0.82em] rounded-full'
				: 'h-[0.82em] w-[1.15em] rounded-sm'
	);
	const portraitShape = $derived(
		shape === 'pill'
			? 'aspect-3/4 rounded-t-full'
			: shape === 'circle'
				? 'aspect-square rounded-full'
				: 'aspect-4/5 rounded-lg'
	);
	// On a phone the statement covers the whole picture, so a wash of the surface sits under the
	// veil and the photograph stays a texture behind the words.
	const washes: Record<Tone, string> = {
		plain: 'bg-surface/75',
		muted: 'bg-surface-recessed/75',
		tint: 'bg-primary-muted/75',
		inverse: 'bg-surface/75',
		brand: 'bg-primary/80'
	};
	// Over a photograph the statement reads through a veil of the section's own surface.
	const veils: Record<'start' | 'center', Record<Tone, string>> = {
		start: {
			plain: 'bg-linear-to-r from-surface from-30% via-surface/80 to-surface/10',
			muted:
				'bg-linear-to-r from-surface-recessed from-30% via-surface-recessed/80 to-surface-recessed/10',
			tint: 'bg-linear-to-r from-primary-muted from-30% via-primary-muted/80 to-primary-muted/10',
			inverse: 'bg-linear-to-r from-surface from-30% via-surface/80 to-surface/10',
			brand: 'bg-linear-to-r from-primary from-30% via-primary/85 to-primary/20'
		},
		center: {
			plain: 'bg-radial from-surface from-35% to-surface/40',
			muted: 'bg-radial from-surface-recessed from-35% to-surface-recessed/40',
			tint: 'bg-radial from-primary-muted from-35% to-primary-muted/40',
			inverse: 'bg-radial from-surface from-35% to-surface/40',
			brand: 'bg-radial from-primary from-35% to-primary/45'
		}
	};
</script>

{#snippet issueLine()}
	<div
		class="gap-x-xl gap-y-xs py-sm flex flex-wrap border-y {rule} {quiet} {label} {center
			? 'justify-center'
			: 'justify-between'}"
	>
		<span>{issue.number} · {issue.season}</span>
		<span>{issue.theme}</span>
	</div>
{/snippet}

{#snippet actionRow(centered: boolean)}
	{#if action === 'link'}
		<a
			{href}
			class="gap-xs inline-flex items-center text-base font-medium underline decoration-current/30 underline-offset-4 transition-colors hover:decoration-current"
		>
			{statement.link}<span aria-hidden="true">{@render arrowRightIcon()}</span>
		</a>
	{:else if action === 'button'}
		<div class="gap-sm flex flex-wrap {centered ? 'justify-center' : ''}">
			<Button {href} size={kit.step(0)} {...kit.action(onBrand)} suffix={arrowRightIcon}>
				{statement.primary}
			</Button>
			<Button
				{href}
				size={kit.step(0)}
				{...onBrand ? ({ color: 'neutral', variant: 'soft' } as const) : kit.quiet()}
			>
				{statement.secondary}
			</Button>
		</div>
	{/if}
{/snippet}

{#snippet display(text: string, centered: boolean, narrow = false)}
	<h1
		class="leading-[1.04] font-semibold tracking-tight text-balance {narrow
			? 'max-w-3xl'
			: 'max-w-5xl'} {centered ? 'mx-auto text-center' : ''}"
		style:font-size={statementSize}
	>
		{text}
	</h1>
{/snippet}

<SectionShell {tone} {density} label="Introduction">
	{#if layout === 'inline'}
		<div class="gap-layout-md flex flex-col">
			{#if meta}{@render issueLine()}{/if}
			<!-- Balance stops at six lines, more than a phone sets: there pretty keeps the last word
			     company. -->
			<h1
				class="leading-[1.12] font-semibold tracking-tight text-pretty @min-[48rem]/section:text-balance {center
					? 'text-center'
					: ''}"
				style:font-size={statementSize}
			>
				{#each inlineStatement as part, index (part.words)}
					{index > 0 ? ' ' : ''}{part.words + (part.photo ? ' ' : '')}{#if part.photo}<span
							class="inline-flex items-start align-middle"
						>
							<span
								class="inline-block overflow-hidden align-middle {inlineShape} {frame}"
								aria-hidden="true"
							>
								<img src={part.photo.src} alt="" loading="lazy" class="size-full object-cover" />
							</span>{#if notes}<sup
									class="ms-micro font-mono text-[0.22em] font-normal tracking-normal {quiet}"
									aria-hidden="true"
								>
									{index + 1}
								</sup>{/if}
						</span>{/if}
				{/each}
			</h1>
			{#if notes || action !== 'none'}
				<div class="gap-lg flex flex-col {center ? 'items-center' : 'items-start'}">
					{#if notes}
						<ol
							class="gap-x-xl gap-y-xs pt-sm grid w-full grid-cols-1 border-t @min-[36rem]/section:grid-cols-2 @min-[56rem]/section:grid-cols-4 {rule}"
						>
							{#each photos as photo, index (photo.note)}
								<li class="gap-sm flex font-mono text-xs {quiet} {center ? 'justify-center' : ''}">
									<span class="text-current tabular-nums">{index + 1}</span>
									<span>{photo.note}</span>
								</li>
							{/each}
						</ol>
					{/if}
					{@render actionRow(center)}
				</div>
			{/if}
		</div>
	{:else if layout === 'initials'}
		<div class="gap-layout-md flex flex-col">
			{#if meta}{@render issueLine()}{/if}
			<figure class="m-0 flex flex-col">
				<!-- The line box reaches the descent, so a tail (Q, g) clears the photograph; the
				     initials hang out by their side bearings to meet its edges. -->
				<p
					class="gen-display flex justify-between pb-[0.22em] leading-[0.8] font-bold tracking-tighter"
					style:font-size="clamp(var(--text-6xl), 21cqi, 18rem)"
					aria-hidden="true"
				>
					<span {@attach opticalEdge('start')}>{statement.initials[0]}</span><span
						{@attach opticalEdge('end')}
					>
						{statement.initials[1]}
					</span>
				</p>
				<div
					class="aspect-4/3 overflow-hidden rounded-lg @min-[48rem]/section:aspect-[21/8] {frame}"
				>
					<img
						src={statement.photo.src}
						alt={statement.photo.alt}
						loading="lazy"
						class="size-full object-cover"
					/>
				</div>
				{#if notes}
					<figcaption class="pt-sm gap-x-md flex flex-wrap justify-between {label} {quiet}">
						<span>{statement.photo.place}</span>
						<span>{statement.photo.credit}</span>
					</figcaption>
				{/if}
			</figure>
			{#if center}
				<div class="gap-lg flex flex-col items-center">
					<span class="{label} {quiet}">{statement.kicker}</span>
					{@render display(statement.text, true)}
					{#if action !== 'none'}<div class="pt-sm">{@render actionRow(true)}</div>{/if}
				</div>
			{:else}
				<div class="gen-grid items-end">
					<div class="gen-col gap-md flex flex-col" style:--gen-span={8}>
						<span class="{label} {quiet}">{statement.kicker}</span>
						{@render display(statement.text, false)}
					</div>
					{#if action !== 'none'}
						<div
							class="gen-col flex @min-[48rem]/section:justify-end"
							style:--gen-span={4}
							style:--gen-start={9}
						>
							{@render actionRow(false)}
						</div>
					{/if}
				</div>
			{/if}
		</div>
	{:else if layout === 'portrait'}
		<div class="gap-layout-md flex flex-col">
			{#if meta}{@render issueLine()}{/if}
			<div class="gen-grid items-end">
				{#if notes && center}
					<p
						class="gen-col max-w-xs text-sm text-pretty {quiet} gen-mobile-hidden"
						style:--gen-span={3}
						style:--gen-row={1}
					>
						{profile.intro}
					</p>
				{/if}
				<div
					class="gen-col"
					style:--gen-span={center ? 4 : 5}
					style:--gen-start={center ? 5 : 1}
					style:--gen-row={1}
				>
					<div
						class="mx-auto w-full max-w-sm overflow-hidden @min-[48rem]/section:max-w-none {portraitShape} {frame}"
					>
						<img
							src={profile.photo.src}
							alt={profile.photo.alt}
							loading="lazy"
							class="size-full object-cover"
						/>
					</div>
				</div>
				{#if notes}
					<div
						class="gen-col gap-xs flex flex-col {center
							? 'items-center text-center @min-[48rem]/section:items-end @min-[48rem]/section:text-end'
							: ''}"
						style:--gen-span={center ? 3 : 4}
						style:--gen-start={center ? 10 : 9}
						style:--gen-row={1}
					>
						{#if !center}
							<p class="mb-md max-w-xs text-sm text-pretty {quiet}">{profile.intro}</p>
						{:else}
							<p class="mb-md max-w-xs text-sm text-pretty {quiet} gen-desktop-hidden">
								{profile.intro}
							</p>
						{/if}
						<span class="{label} {quiet}">{profile.where}</span>
						<span class="{label} {quiet}">{profile.since}</span>
					</div>
				{/if}
			</div>
			<div class="gap-md flex flex-col {center ? 'items-center text-center' : ''}">
				<div class="w-full {center ? 'text-center' : 'text-start'}">
					<h1
						class="m-0 flex {center ? 'justify-center' : 'justify-start'}"
						style:font-size={large ? '16cqi' : '11cqi'}
					>
						<span
							class="gen-display inline-block shrink-0 leading-[0.9] font-bold tracking-tighter whitespace-nowrap"
							{@attach fitWidth(large ? 1 : 0.7)}
						>
							{profile.name}
						</span>
					</h1>
				</div>
				<div
					class="gap-x-xl gap-y-md flex w-full flex-wrap items-center {center
						? 'flex-col justify-center'
						: 'justify-between'}"
				>
					<span class="{label} {quiet}">{profile.role}</span>
					{@render actionRow(center)}
				</div>
			</div>
		</div>
	{:else}
		<div
			class="relative flex min-h-[34rem] flex-col justify-between overflow-hidden rounded-lg @min-[48rem]/section:min-h-[38rem] {frame}"
		>
			<img
				src={statement.overPhoto.src}
				alt={statement.overPhoto.alt}
				loading="lazy"
				class="absolute inset-0 size-full object-cover"
			/>
			<div
				class="absolute inset-0 @min-[48rem]/section:hidden {washes[tone]}"
				aria-hidden="true"
			></div>
			<div
				class="absolute inset-0 {veils[center ? 'center' : 'start'][tone]}"
				aria-hidden="true"
			></div>
			<!-- From the start the veil thins toward the far edge, so the issue line keeps to the
			     statement's measure instead of running onto the bare photograph. -->
			<div class="p-md @min-[48rem]/section:p-layout-md relative">
				{#if meta}<div class={center ? '' : 'max-w-3xl'}>{@render issueLine()}</div>{/if}
			</div>
			<div
				class="p-md @min-[48rem]/section:p-layout-md gap-lg relative flex flex-col {center
					? 'items-center text-center'
					: 'items-start'}"
			>
				<span class="{label} {quiet}">{statement.kicker}</span>
				{@render display(statement.text, center, !center)}
				{#if action !== 'none'}<div class="pt-sm">{@render actionRow(center)}</div>{/if}
			</div>
			<div class="p-md @min-[48rem]/section:p-layout-md relative">
				{#if notes}
					<p class="{label} {quiet} {center ? 'text-center' : ''}">
						{statement.overPhoto.place} · {statement.overPhoto.credit}
					</p>
				{/if}
			</div>
		</div>
	{/if}
</SectionShell>
