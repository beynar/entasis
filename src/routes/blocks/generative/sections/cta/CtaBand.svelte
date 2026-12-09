<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { AvatarGroup } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Chip } from 'entasis/chip';
	import { Rating } from 'entasis/rating';
	import { useTheme } from 'entasis/theme';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { arrowUpRightIcon } from 'entasis/icons/arrowUpRight';
	import { bookOpenTextIcon } from 'entasis/icons/bookOpenText';
	import { checkCircleIcon } from 'entasis/icons/checkCircle';
	import { headsetIcon } from 'entasis/icons/headset';
	import { rocketLaunchIcon } from 'entasis/icons/rocketLaunch';
	import { isOnColor, type Headline, type SectionDensity, type Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { heroCopy } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { useSectionScope } from '../sectionScope.js';
	import { bandCopy, checklist, crowd, paths as allPaths, pathsCopy, quickLinks } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	const theme = useTheme();
	const scope = useSectionScope();

	type Layout = 'inline' | 'stacked' | 'centered' | 'split';
	type Container =
		'bleed' | 'rule' | 'stripe' | 'tint' | 'brand' | 'inverse' | 'bordered' | 'dashed';
	type Aside = 'none' | 'links' | 'checklist' | 'avatars' | 'pair' | 'trio';

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const container = $derived(params.container as Container);
	const aside = $derived(params.aside as Aside);
	const headline = $derived(params.headline as Headline);
	const panel = $derived(
		container === 'tint' || container === 'brand' || container === 'inverse' ? container : null
	);
	const framed = $derived(container === 'bordered' || container === 'dashed');
	// The copy reads the panel when there is one, the section otherwise.
	const surface = $derived<Tone>(panel ?? tone);
	const onBrand = $derived(isOnColor(surface));
	const center = $derived(layout === 'centered');
	const hasPaths = $derived(aside === 'pair' || aside === 'trio');
	const paths = $derived(allPaths.slice(0, aside === 'trio' ? 3 : 2));
	const pathIcons: Snippet[] = [rocketLaunchIcon, headsetIcon, bookOpenTextIcon];
	// Cards step off the surface they sit on: solid on a muted or coloured rung or over a backdrop
	// (an outline would let the pattern show through), outline elsewhere.
	const cardVariant = $derived(
		(surface === 'plain' || surface === 'inverse') && (params.backdrop ?? 'none') === 'none'
			? 'outline'
			: 'solid'
	);
	const cardDensity = $derived(density === 'compact' ? 'normal' : 'comfortable');
	const quiet = $derived(onBrand ? 'text-primary-contrast' : 'text-neutral/70');
	const rule = $derived(onBrand ? 'border-primary-contrast/30' : 'border-neutral-muted');
	// The quiet action lifts off a brand surface as a soft neutral; elsewhere it follows the kit.
	const secondary = $derived(
		onBrand ? ({ color: 'neutral', variant: 'soft' } as const) : kit.quiet()
	);
	// A soft chip is the lightness of a tint: there it takes a neutral outline.
	const chipVariant = $derived(surface === 'tint' && kit.chip === 'soft' ? 'outline' : kit.chip);
	const chipColor = $derived(
		surface === 'tint' && chipVariant === 'outline' ? 'neutral' : kit.accent
	);
	// An inverse panel flips the scheme for its subtree, as an inverse section does. Panels only
	// sit on quiet sections, so the global scheme is the one to flip.
	const flipped = $derived(
		panel === 'inverse' ? (theme.resolvedTheme === 'dark' ? 'light' : 'dark') : undefined
	);
	const panelSurface = {
		tint: 'bg-primary-muted text-neutral',
		brand: 'bg-primary text-primary-contrast',
		inverse: 'bg-surface text-neutral'
	};
	const framePad: Record<SectionDensity, string> = {
		compact: 'p-layout-md @min-[48rem]/section:p-layout-xl',
		normal: 'p-layout-md @min-[48rem]/section:p-layout-xl',
		comfortable: 'p-layout-md @min-[48rem]/section:p-layout-xl'
	};
	const title = $derived(
		hasPaths ? pathsCopy[aside === 'trio' ? 'three' : 'two'].title : bandCopy.title
	);
	const body = $derived(
		hasPaths ? pathsCopy[aside === 'trio' ? 'three' : 'two'].body : bandCopy.body
	);
	const lead = (index: number) => aside === 'trio' && index === 0;
	// Item titles: the grid step, or one larger for two cards.
	const itemTitle = (roomy: boolean) => (roomy ? 'text-lg' : 'text-base');
</script>

{#snippet actions(justify: string, block = false)}
	<div class="gap-md flex flex-wrap {justify} {block ? 'flex-col' : ''}">
		<Button
			href={resolve('/blocks/generative')}
			size={kit.step(1)}
			suffix={arrowRightIcon}
			class={block ? 'w-full' : ''}
			{...kit.action(block ? false : onBrand)}
		>
			{heroCopy.primary}
		</Button>
		{#if params.buttons === 2}
			<Button
				href={resolve('/blocks/generative')}
				size={kit.step(1)}
				class={block ? 'w-full' : ''}
				{...block ? kit.quiet() : secondary}
			>
				{heroCopy.secondary}
			</Button>
		{/if}
	</div>
	{#if params.buttons === 1}
		<p class="text-xs {block ? 'text-neutral/70 text-center' : quiet}">{bandCopy.note}</p>
	{/if}
{/snippet}

{#snippet header(align: 'start' | 'center', children?: Snippet)}
	<SectionHeader {align} {headline} {title} {body} {onBrand}>
		{@render children?.()}
	</SectionHeader>
{/snippet}

{#snippet checks(row: boolean)}
	<!-- Centred, a row that wraps on a phone would leave each line on its own left edge: there the
	     points stack as one block centred under the copy, and spread into a row from the section
	     breakpoint. -->
	<ul
		class="text-sm {row
			? center
				? 'gap-sm @min-[48rem]/section:gap-x-lg mx-auto flex w-fit flex-col @min-[48rem]/section:w-auto @min-[48rem]/section:flex-row @min-[48rem]/section:flex-wrap @min-[48rem]/section:justify-center'
				: 'gap-x-lg gap-y-sm flex flex-wrap'
			: 'gap-sm flex flex-col'}"
	>
		{#each checklist as point (point)}
			<li class="gap-sm flex items-start">
				<span
					class={onBrand && row
						? 'text-primary-contrast'
						: surface === 'tint' && row
							? 'text-primary-muted-readable'
							: 'text-primary-readable'}
					aria-hidden="true"
				>
					{@render checkCircleIcon()}
				</span>
				{point}
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet proof(stacked: boolean)}
	<div
		class="gap-x-lg gap-y-lg flex flex-wrap items-center {stacked
			? 'flex-col items-start'
			: ''} {center ? 'justify-center' : ''}"
	>
		<div class="gap-md flex items-center">
			<AvatarGroup size={kit.stack(0)} items={crowd.names.map((name) => ({ name }))} />
			<p class="flex flex-col text-sm leading-tight">
				<span class="font-semibold">{crowd.count}</span>
				<span class={stacked ? 'text-neutral/70' : quiet}>{crowd.label}</span>
			</p>
		</div>
		<div class="gap-sm flex items-center">
			<Rating value={4.9} size={kit.step(-1)} color="warning" />
			<span class="text-sm {stacked ? 'text-neutral/70' : quiet}">4.9 from 1,200 reviews</span>
		</div>
	</div>
{/snippet}

{#snippet linkRow()}
	<!-- Secondary ways in, as a quiet row of links under a hairline. -->
	<nav
		aria-label="More ways to start"
		class="pt-lg border-t {surface === 'tint' ? 'border-transparent' : rule}"
	>
		<ul class="gap-x-xl gap-y-sm flex flex-wrap {center ? 'justify-center' : ''}">
			{#each quickLinks as link (link.title)}
				<li>
					<a
						href={resolve('/blocks/generative')}
						class="group gap-sm flex items-baseline text-sm font-medium underline-offset-4 hover:underline"
					>
						<!-- The smaller meta sits on the title's baseline; the arrow centres on the line. -->
						{link.title}
						<span class="{quiet} text-xs font-normal">{link.meta}</span>
						<span
							class="self-center transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
							aria-hidden="true"
						>
							{@render arrowUpRightIcon()}
						</span>
					</a>
				</li>
			{/each}
		</ul>
	</nav>
{/snippet}

{#snippet linkList()}
	<!-- Beside the copy: a ruled index of the secondary ways in. -->
	<nav aria-label="More ways to start">
		<ul class="flex flex-col border-b {rule}">
			{#each quickLinks as link, index (link.title)}
				<li class="border-t {rule}">
					<a
						href={resolve('/blocks/generative')}
						class="group gap-lg py-lg grid grid-cols-[auto_minmax(0,1fr)_auto] items-center"
					>
						<span class="font-mono text-xs tabular-nums {quiet}">0{index + 1}</span>
						<span class="flex flex-col">
							<span class="text-base font-semibold underline-offset-4 group-hover:underline">
								{link.title}
							</span>
							<span class="text-sm {quiet}">{link.meta}</span>
						</span>
						<span
							class="grid size-9 place-items-center rounded-full border transition-[translate] group-hover:translate-x-1 motion-reduce:transition-none {rule}"
							aria-hidden="true"
						>
							{@render arrowRightIcon()}
						</span>
					</a>
				</li>
			{/each}
		</ul>
	</nav>
{/snippet}

{#snippet glyph(index: number)}
	<span
		class="grid size-11 shrink-0 place-items-center rounded-md text-xl {lead(index)
			? 'bg-primary text-primary-contrast'
			: 'bg-primary-muted text-primary-muted-readable'}"
		aria-hidden="true"
	>
		{@render pathIcons[index]()}
	</span>
{/snippet}

{#snippet pathCard(index: number, wide: boolean)}
	{@const path = paths[index]}
	<Card
		variant={lead(index) ? 'solid' : cardVariant}
		elevation={lead(index) ? 3 : 1}
		density={density === 'compact' ? 'normal' : density}
		class="relative h-full {lead(index) ? 'ring-primary ring-2' : ''}"
		theme={{ content: { base: 'flex flex-1 flex-col' } }}
	>
		{#if wide}
			<div class="gap-lg flex flex-wrap items-center">
				{@render glyph(index)}
				<div class="gap-xs flex min-w-48 flex-1 flex-col">
					<div class="gap-sm flex flex-wrap items-center">
						<h3 class="{itemTitle(false)} font-semibold">{path.title}</h3>
						{#if lead(index)}
							<Chip size="small" variant={chipVariant} color={chipColor}>
								Most teams start here
							</Chip>
						{/if}
					</div>
					<p class="text-neutral/70 text-sm text-pretty">{path.body}</p>
				</div>
				<Button
					href={resolve('/blocks/generative')}
					size={kit.step(0)}
					suffix={arrowRightIcon}
					{...index === 0 ? kit.action() : kit.quiet()}
				>
					{path.action}
				</Button>
			</div>
		{:else}
			<div class="gap-lg flex flex-1 flex-col {center ? 'items-center text-center' : ''}">
				<div
					class="gap-sm flex w-full flex-wrap items-start {center
						? 'justify-center'
						: 'justify-between'}"
				>
					{@render glyph(index)}
					{#if lead(index) && !center}
						<Chip size="small" variant={chipVariant} color={chipColor}>Most teams start here</Chip>
					{/if}
				</div>
				<div class="gap-xs flex flex-1 flex-col">
					<!-- Three cards in a row take the grid item step; two take the larger one. -->
					<h3 class="{itemTitle(paths.length < 3)} font-semibold">{path.title}</h3>
					<!-- Centred, the lines are balanced so a wide card never ends on a two-word line. -->
					<p class="text-neutral/70 text-sm {center ? 'text-balance' : 'text-pretty'}">
						{path.body}
					</p>
				</div>
				<div class="gap-sm flex w-full flex-col {center ? 'items-center' : ''}">
					<Button
						href={resolve('/blocks/generative')}
						size={kit.step(0)}
						suffix={arrowRightIcon}
						class="w-full"
						{...index === 0 ? kit.action() : kit.quiet()}
					>
						{path.action}
					</Button>
					<span class="text-neutral/70 text-xs">{path.meta}</span>
				</div>
			</div>
		{/if}
	</Card>
{/snippet}

{#snippet below()}
	{#if aside === 'links'}
		{@render linkRow()}
	{:else if aside === 'checklist'}
		{@render checks(true)}
	{:else if aside === 'avatars'}
		{@render proof(false)}
	{:else if hasPaths}
		<div class="gen-items" data-cols={paths.length}>
			{#each paths as path, index (path.title)}{@render pathCard(index, false)}{/each}
		</div>
	{/if}
{/snippet}

{#snippet sideCard()}
	<Card variant="solid" elevation={2} density={cardDensity}>
		{#if aside === 'checklist'}
			<!-- The actions boxed with what the trial includes. -->
			<div class="gap-lg flex flex-col">
				<p class="text-neutral/70 font-mono text-xs tracking-wide uppercase">What you get</p>
				{@render checks(false)}
				<div class="gap-sm flex flex-col">{@render actions('', true)}</div>
			</div>
		{:else}
			<figure class="gap-lg flex flex-col">
				{@render proof(true)}
				<blockquote class="border-neutral-muted pt-lg border-t text-base text-pretty">
					“{crowd.quote}”
				</blockquote>
				<figcaption class="text-neutral/70 text-sm">{crowd.author}</figcaption>
			</figure>
		{/if}
	</Card>
{/snippet}

{#snippet band()}
	{#if container === 'rule'}
		<div class="mb-layout-md gap-md flex items-center justify-between">
			<span class="text-neutral/70 font-mono text-xs tracking-wide uppercase">
				{bandCopy.label}
			</span>
			<span class="text-neutral/70 font-mono text-xs tracking-wide uppercase">
				{bandCopy.stamp}
			</span>
		</div>
	{/if}
	{#if layout === 'split'}
		{@const wideAside = hasPaths}
		<div class="gen-grid items-center">
			<div class="gen-col" style:--gen-span={wideAside ? 5 : 6} style:--gen-row={1}>
				{#snippet sideActions()}
					{#if !hasPaths && aside !== 'checklist'}
						<div class="gap-md pt-sm flex flex-col items-start">{@render actions('')}</div>
					{/if}
				{/snippet}
				{@render header('start', sideActions)}
			</div>
			<div
				class="gen-col"
				style:--gen-span={wideAside ? 7 : 5}
				style:--gen-start={wideAside ? 6 : 8}
				style:--gen-row={1}
			>
				{#if hasPaths}
					<div class="gap-gutter flex flex-col">
						{#each paths as path, index (path.title)}{@render pathCard(index, true)}{/each}
					</div>
				{:else if aside === 'links'}
					{@render linkList()}
				{:else}
					{@render sideCard()}
				{/if}
			</div>
		</div>
	{:else if layout === 'inline'}
		<div class="gen-flow">
			<div class="gen-grid items-center">
				<div class="gen-col" style:--gen-span={7} style:--gen-row={1}>
					{@render header('start')}
				</div>
				<div class="gen-col" style:--gen-span={5} style:--gen-start={8} style:--gen-row={1}>
					<div class="gap-md flex flex-col items-start @min-[48rem]/section:items-end">
						{@render actions('@min-[48rem]/section:justify-end')}
					</div>
				</div>
			</div>
			{#if aside !== 'none'}{@render below()}{/if}
		</div>
	{:else}
		<div class="gen-flow">
			{#snippet stackActions()}
				{#if !hasPaths}
					<div class="gap-md pt-sm flex flex-col {center ? 'items-center' : 'items-start'}">
						{@render actions(center ? 'justify-center' : '')}
					</div>
				{/if}
			{/snippet}
			{@render header(center ? 'center' : 'start', stackActions)}
			{#if aside !== 'none'}{@render below()}{/if}
		</div>
	{/if}
{/snippet}

<SectionShell {tone} {density} label="Call to action">
	{#if panel}
		<div
			data-panel={panel}
			class="rounded-lg {flipped ?? ''} {panelSurface[panel]} {framePad[density]}"
			style={flipped ? scope.inverseStyle?.() : undefined}
			style:color-scheme={flipped}
		>
			{@render band()}
		</div>
	{:else if framed}
		<div
			class="relative rounded-lg border {container === 'dashed'
				? 'border-neutral/30 border-dashed'
				: 'border-neutral-muted'} {framePad[density]}"
		>
			{#if container === 'dashed'}
				<!-- Corner ticks pin the dashed frame to the grid, like a cut mark. -->
				{#each ['-top-1.5 -left-1.5', '-top-1.5 -right-1.5', '-bottom-1.5 -left-1.5', '-bottom-1.5 -right-1.5'] as corner (corner)}
					<span
						aria-hidden="true"
						class="bg-surface border-neutral/40 absolute size-3 rounded-xs border {corner}"
					></span>
				{/each}
			{/if}
			{@render band()}
		</div>
	{:else if container === 'stripe'}
		<div class="gap-layout-md flex flex-col">
			<div aria-hidden="true" class="stripe border-neutral-muted h-4 border-y"></div>
			{@render band()}
			<div aria-hidden="true" class="stripe border-neutral-muted h-4 border-y"></div>
		</div>
	{:else if container === 'rule'}
		<div class="border-neutral-muted pt-lg border-t">{@render band()}</div>
	{:else}
		{@render band()}
	{/if}
</SectionShell>

<style>
	.gap-gutter {
		gap: var(--gen-gutter);
	}
	/* A hatched band: token hairlines at 45°, the house divider of the striped container. */
	.stripe {
		background-image: repeating-linear-gradient(
			-45deg,
			color-mix(in oklab, var(--color-neutral) 22%, transparent) 0 1px,
			transparent 1px 8px
		);
	}
</style>
