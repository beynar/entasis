<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from 'entasis/button';
	import { arrowUpIcon } from 'entasis/icons/arrowUp';
	import { clockIcon } from 'entasis/icons/clock';
	import { githubLogoIcon } from 'entasis/icons/githubLogo';
	import { linkedinLogoIcon } from 'entasis/icons/linkedinLogo';
	import { mapPinIcon } from 'entasis/icons/mapPin';
	import { xLogoIcon } from 'entasis/icons/xLogo';
	import { isOnColor, type SectionDensity, type Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionShell from '../SectionShell.svelte';
	import Wordmark from '../Wordmark.svelte';
	import { brand, footerColumns, navLinks } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { studio } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	const tone = $derived(params.tone as Tone);
	const onBrand = $derived(isOnColor(tone));
	const layout = $derived(params.layout as 'stacked' | 'closing' | 'beside' | 'row');
	const center = $derived(params.align === 'center');
	const statement = $derived(params.statement as 'wordmark' | 'giant' | 'sentence' | 'none');
	// The statement itself names the brand when it is the wordmark; otherwise the logo leads the links.
	const namesBrand = $derived(statement === 'wordmark' || statement === 'giant');
	const columns = $derived(params.links === 'columns');
	const meta = $derived(params.meta as 'none' | 'status' | 'clock' | 'address');
	const trail = $derived(params.trail as 'none' | 'socials' | 'top' | 'both');
	const quiet = $derived(onBrand ? 'text-primary-contrast' : 'text-neutral/70');
	const rule = $derived(onBrand ? 'border-primary-contrast/25' : 'border-neutral-muted');
	const linkClass = $derived(
		`text-sm font-medium underline-offset-4 hover:underline ${
			onBrand
				? 'text-primary-contrast hover:text-primary-contrast'
				: 'text-neutral/75 hover:text-neutral'
		}`
	);
	// Display sizes are steps of the theme type scale, stepped up with the section's own width so
	// the one-word wordmark never outgrows a narrow container.
	const statementSize = $derived(
		statement === 'sentence'
			? layout === 'beside'
				? 'text-3xl @min-[36rem]/section:text-4xl @min-[48rem]/section:text-5xl'
				: 'text-3xl @min-[36rem]/section:text-4xl @min-[48rem]/section:text-6xl'
			: statement === 'giant'
				? 'text-5xl @min-[36rem]/section:text-7xl @min-[48rem]/section:text-9xl'
				: 'text-5xl @min-[36rem]/section:text-6xl @min-[48rem]/section:text-8xl'
	);
	const groups = footerColumns.slice(0, 3);
	const links = navLinks.slice(0, 4);
	const socialLinks = [
		{ label: 'GitHub', icon: githubLogoIcon },
		{ label: 'X', icon: xLogoIcon },
		{ label: 'LinkedIn', icon: linkedinLogoIcon }
	];
	const quietAction = $derived(
		onBrand ? ({ color: 'neutral', variant: 'soft' } as const) : kit.quiet()
	);
	const year = new Date().getFullYear();

	// The studio clock renders a fixed placeholder on the server and starts ticking once mounted,
	// so the server markup never depends on the time it was rendered.
	let now = $state<Date | null>(null);
	const timeFormat = new Intl.DateTimeFormat('en-GB', {
		hour: '2-digit',
		minute: '2-digit',
		timeZone: studio.timeZone
	});
	$effect(() => {
		if (meta !== 'clock') return;
		now = new Date();
		const timer = setInterval(() => (now = new Date()), 15_000);
		return () => clearInterval(timer);
	});

	function backToTop() {
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
	}
</script>

{#snippet statementText()}
	{#if namesBrand}
		<!-- The theme's display step, capped by the section's own width (container units) so the
		     one-word wordmark can never run off the page, whatever the type scale. -->
		<!-- Editorial display (gen-display): an editorial kit sets it in the display serif.
		     Start-aligned, the sans M's wide side bearing is pulled back so its stem lines up with
		     the links under it; the serif cuts have almost none. -->
		<p
			class="gen-display leading-none font-bold tracking-tighter {statementSize} {center
				? 'text-center'
				: kit.display === 'sans'
					? '-ms-[0.07em]'
					: ''}"
			style:font-size={layout === 'beside'
				? 'min(var(--text-7xl), 13cqi)'
				: statement === 'giant'
					? 'min(var(--text-9xl), 19cqi)'
					: 'min(var(--text-8xl), 14cqi)'}
		>
			{brand.name}
		</p>
	{:else}
		<p
			class="gen-display max-w-4xl leading-tight font-semibold tracking-tight text-balance {statementSize} {center
				? 'mx-auto text-center'
				: ''}"
		>
			{brand.tagline}
		</p>
	{/if}
{/snippet}

{#snippet navRow(stacked: boolean)}
	<nav aria-label="Footer">
		<ul
			class="gap-x-xl gap-y-sm flex flex-wrap {stacked
				? '@min-[48rem]/section:gap-y-md @min-[48rem]/section:flex-col'
				: center
					? 'justify-center'
					: ''}"
		>
			{#each links as link (link)}
				<li><a href={resolve('/blocks/generative')} class={linkClass}>{link}</a></li>
			{/each}
		</ul>
	</nav>
{/snippet}

{#snippet groupGrid()}
	<!-- Three groups three-up from a phone on, so the last one never sits alone on a row. -->
	<div class="gap-y-layout-md gap-x-lg @min-[36rem]/section:gap-x-layout-md grid grid-cols-3">
		{#each groups as group (group.title)}
			<nav aria-label={group.title} class="gap-md flex flex-col items-start">
				<p class="font-mono text-xs tracking-wide uppercase {quiet}">{group.title}</p>
				<ul class="gap-sm flex flex-col">
					{#each group.links as link (link)}
						<li><a href={resolve('/blocks/generative')} class={linkClass}>{link}</a></li>
					{/each}
				</ul>
			</nav>
		{/each}
	</div>
{/snippet}

{#snippet metaItem()}
	{#if meta === 'status'}
		<a
			href={resolve('/blocks/generative')}
			class="gap-sm inline-flex items-center text-xs underline-offset-4 hover:underline {quiet}"
		>
			<span class="relative flex size-2" aria-hidden="true">
				<span
					class="bg-success absolute inline-flex size-full animate-ping rounded-full opacity-60 motion-reduce:hidden"
				></span>
				<span class="bg-success relative inline-flex size-2 rounded-full"></span>
			</span>
			{studio.status}
		</a>
	{:else if meta === 'clock'}
		<p class="gap-sm inline-flex items-center text-xs tabular-nums {quiet}">
			<span aria-hidden="true">{@render clockIcon()}</span>
			<span>
				{studio.city}
				<time datetime={now?.toISOString()}>{now ? timeFormat.format(now) : '--:--'}</time>
			</span>
		</p>
	{:else if meta === 'address'}
		<address class="gap-sm inline-flex items-center text-xs not-italic {quiet}">
			<span aria-hidden="true">{@render mapPinIcon()}</span>{studio.address}
		</address>
	{/if}
{/snippet}

{#snippet trailItems()}
	{#if trail !== 'none'}
		<div class="gap-md flex items-center">
			{#if trail === 'socials' || trail === 'both'}
				<!-- The ghost buttons' padding is pulled back, so the first icon lines up with the fine
				     print when the trail wraps under it, and the last one with the end edge. -->
				<div class="gap-xs flex {center ? '' : `-ms-xs ${trail === 'socials' ? '-me-xs' : ''}`}">
					{#each socialLinks as social (social.label)}
						<Button
							href={resolve('/blocks/generative')}
							prefix={social.icon}
							label={social.label}
							variant="ghost"
							color="neutral"
							size={kit.step(-1)}
							squared
							class={onBrand ? 'text-primary-contrast' : ''}
						/>
					{/each}
				</div>
			{/if}
			{#if trail === 'top' || trail === 'both'}
				<Button size={kit.step(-1)} {...quietAction} prefix={arrowUpIcon} onclick={backToTop}>
					Back to top
				</Button>
			{/if}
		</div>
	{/if}
{/snippet}

{#snippet copyright()}
	<p class="text-xs {quiet}">© {year} Meridian Labs, Inc.</p>
{/snippet}

{#snippet finePrint()}
	<div
		class="gap-x-layout-md gap-y-md pt-lg flex flex-wrap items-center border-t {rule} {center
			? 'flex-col justify-center'
			: 'justify-between'}"
	>
		<div
			class="gap-x-lg gap-y-sm flex flex-wrap items-center {center
				? 'flex-col justify-center'
				: ''}"
		>
			{@render copyright()}
			{@render metaItem()}
		</div>
		{@render trailItems()}
	</div>
{/snippet}

{#snippet upper()}
	{#if columns}
		<div class="gen-grid">
			<div class="gen-col" style:--gen-span={5} style:--gen-row={1}>
				<div class="gap-md flex flex-col items-start">
					{#if !namesBrand}<Wordmark {onBrand} />{/if}
					<p class="max-w-xs text-sm text-balance {quiet}">{brand.short}</p>
				</div>
			</div>
			<div class="gen-col" style:--gen-span={6} style:--gen-start={7} style:--gen-row={1}>
				{@render groupGrid()}
			</div>
		</div>
	{:else}
		<div
			class="gap-x-layout-md flex flex-wrap items-center {center
				? 'gap-y-xl flex-col justify-center'
				: 'gap-y-lg justify-between'}"
		>
			{#if !namesBrand}<Wordmark {onBrand} />{/if}
			{@render navRow(false)}
		</div>
	{/if}
{/snippet}

<SectionShell
	{tone}
	density={params.density as SectionDensity}
	as="footer"
	label="Site footer"
	bar={layout === 'row'}
	class={layout === 'row' && (tone === 'plain' || tone === 'muted') ? `border-t ${rule}` : ''}
>
	{#if layout === 'row'}
		<!-- One bar: wordmark and fine print, the links, then socials or back to top; it wraps on
		     narrow containers. -->
		<!-- A bar pads by control spacing; wrapped onto three lines on a phone it takes a little more. -->
		<div
			class="gap-x-layout-md gap-y-lg py-sm flex flex-wrap items-center justify-between @min-[48rem]/section:py-0"
		>
			<div class="gap-x-lg gap-y-xs flex flex-wrap items-center">
				<Wordmark {onBrand} />
				<span class="gen-mobile-hidden h-4 border-l {rule}" aria-hidden="true"></span>
				{@render copyright()}
				{@render metaItem()}
			</div>
			{@render navRow(false)}
			{@render trailItems()}
		</div>
	{:else if layout === 'beside'}
		<!-- Beside: the statement holds 7 columns, the links the end of the row, over the fine print. -->
		<div class="gen-flow">
			<div class="gen-grid">
				<div class="gen-col" style:--gen-span={7} style:--gen-row={1}>
					<div class="gap-lg flex flex-col items-start">
						{#if !namesBrand}<Wordmark {onBrand} />{/if}
						{@render statementText()}
						{#if namesBrand}<p class="max-w-xs text-sm text-balance {quiet}">{brand.short}</p>{/if}
					</div>
				</div>
				<div
					class="gen-col"
					style:--gen-span={columns ? 5 : 3}
					style:--gen-start={columns ? 8 : 10}
					style:--gen-row={1}
				>
					{#if columns}{@render groupGrid()}{:else}{@render navRow(true)}{/if}
				</div>
			</div>
			{@render finePrint()}
		</div>
	{:else}
		<div class="gen-flow">
			{#if statement !== 'none' && layout === 'stacked'}
				<div class="pb-layout-sm border-b {rule}">{@render statementText()}</div>
			{/if}
			{@render upper()}
			{@render finePrint()}
			{#if statement !== 'none' && layout === 'closing'}
				{@render statementText()}
			{/if}
		</div>
	{/if}
</SectionShell>
