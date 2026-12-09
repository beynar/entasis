<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from 'entasis/button';
	import { Heading } from 'entasis/heading';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import type { SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import MastheadWordmark from './MastheadWordmark.svelte';
	import { coverLines, coverPhotos, issue, lead, mastheads, type MastheadName } from './copy.js';

	/**
	 * A magazine opening: the journal's name set across the measure, the issue line under it, and a
	 * lead photograph with the cover story and its cover lines. As a cover the photograph runs wide
	 * under the masthead; split, the masthead stacks in a column beside a tall picture; framed, the
	 * whole cover sits in one frame with the type on veils over the picture.
	 */
	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Layout = 'cover' | 'split' | 'split-start' | 'framed';
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const name = $derived(params.masthead as MastheadName);
	const fill = $derived(params.headline === 'h1');
	const center = $derived(params.align === 'center');
	const meta = $derived(params.meta === true);
	const lines = $derived(coverLines.slice(0, Number(params.lines)));
	const subject = $derived(params.subject as keyof typeof coverPhotos);
	const onBrand = $derived(tone === 'brand');
	const split = $derived(layout === 'split' || layout === 'split-start');
	// Each layout shows a different photograph of the subject, so neighbours never repeat.
	const photo = $derived(
		coverPhotos[subject][(['cover', 'split', 'split-start', 'framed'].indexOf(layout) + 3) % 3]
	);
	const href = resolve('/blocks/generative');
	const quiet = $derived(onBrand ? 'text-primary-contrast' : 'text-neutral/70');
	const rule = $derived(onBrand ? 'border-primary-contrast/30' : 'border-neutral-muted');
	const label = 'font-mono text-xs tracking-wide uppercase';
	const frame = $derived(onBrand ? 'bg-primary-contrast/10' : 'bg-surface-recessed');
	// Type over the framed cover reads through a veil of the section's own surface.
	const veilInk: Record<Tone, string> = {
		plain: 'from-surface',
		muted: 'from-surface-recessed',
		tint: 'from-primary-muted',
		inverse: 'from-surface',
		brand: 'from-primary'
	};
</script>

{#snippet issueRule()}
	<div
		class="gap-x-xl gap-y-xs py-sm flex flex-wrap border-y {rule} {quiet} {label} {center
			? 'justify-center'
			: 'justify-between'}"
	>
		<span>{issue.number} · {issue.season}</span>
		<span>{issue.theme}</span>
		<!-- On a phone the rule keeps one line: the price and page count give way. -->
		<span class="gen-mobile-hidden">{issue.print}</span>
	</div>
{/snippet}

{#snippet ears(stacked: boolean)}
	<div
		class="gap-xs flex {stacked
			? 'flex-col'
			: 'gap-x-xl flex-wrap justify-between'} {quiet} {label}"
	>
		<span>{issue.number} · {issue.season}</span>
		<span>{issue.theme}</span>
		<span class={stacked ? '' : 'gen-mobile-hidden'}>{issue.print}</span>
	</div>
{/snippet}

{#snippet actions()}
	<div class="gap-sm flex flex-wrap {center && !split ? 'justify-center' : ''}">
		<Button {href} size={kit.step(0)} {...kit.action(onBrand)} suffix={arrowRightIcon}>
			{lead.primary}
		</Button>
		<Button
			{href}
			size={kit.step(0)}
			{...onBrand ? ({ color: 'neutral', variant: 'soft' } as const) : kit.quiet()}
		>
			{lead.secondary}
		</Button>
	</div>
{/snippet}

{#snippet story(size: 'h2' | 'h3', centered: boolean)}
	<div class="gap-md flex flex-col {centered ? 'items-center text-center' : 'items-start'}">
		<span class="{label} {quiet}">{lead.kicker}</span>
		<Heading as="h2" {size} weight="bold" balanced align={centered ? 'center' : 'left'}>
			{lead.title}
		</Heading>
		<p class="max-w-2xl text-lg text-pretty {quiet}">{lead.standfirst}</p>
	</div>
{/snippet}

{#snippet lineList()}
	<div class="gap-sm flex flex-col">
		<span class="{label} {quiet}">In this issue</span>
		<ol class="flex flex-col">
			{#each lines as line (line.title)}
				<li class="gap-md py-md grid grid-cols-[3rem_minmax(0,1fr)] border-t {rule}">
					<span class="{label} whitespace-nowrap tabular-nums {quiet}">p. {line.page}</span>
					<span class="gap-micro flex flex-col">
						<span class="{label} {quiet}">{line.kicker}</span>
						<span class="gen-display text-lg leading-snug font-medium text-balance">
							{line.title}
						</span>
					</span>
				</li>
			{/each}
		</ol>
	</div>
{/snippet}

{#snippet lineRow(centered: boolean)}
	<ol class="gen-items" data-cols={lines.length}>
		{#each lines as line (line.title)}
			<li
				class="gap-xs pt-md flex flex-col border-t {rule} {centered
					? 'items-center text-center'
					: ''}"
			>
				<span class="{label} {quiet}">p. {line.page} · {line.kicker}</span>
				<span class="gen-display text-lg leading-snug font-medium text-balance">{line.title}</span>
			</li>
		{/each}
	</ol>
{/snippet}

{#snippet credit()}
	<!-- Rendered only as the last child of a figure. -->
	<!-- svelte-ignore a11y_figcaption_parent -->
	<figcaption class="gap-x-md flex flex-wrap justify-between {label} {quiet}">
		<span>{photo.place}</span>
		<span>{photo.credit}</span>
	</figcaption>
{/snippet}

<SectionShell {tone} {density} label="{mastheads[name].name}, {issue.number}">
	{#if layout === 'cover'}
		<div class="gen-flow">
			{#if fill}
				<div class="gap-md flex flex-col">
					<MastheadWordmark {name} {center} stack="narrow" />
					{#if meta}{@render issueRule()}{/if}
				</div>
			{:else if center}
				<!-- The issue rule hangs under the centred name as it does under a full-measure one. -->
				<div class="gap-md flex flex-col">
					<div class="gen-grid">
						<div class="gen-col" style:--gen-span={8} style:--gen-start={3}>
							<MastheadWordmark {name} center stack="narrow" />
						</div>
					</div>
					{#if meta}{@render issueRule()}{/if}
				</div>
			{:else}
				<!-- On a phone the ears stack under the name at the heading group's own gap. -->
				<div class="gen-grid @max-[48rem]/section:gap-y-md! items-end">
					<div class="gen-col" style:--gen-span={8}>
						<MastheadWordmark {name} stack="narrow" />
					</div>
					{#if meta}
						<div class="gen-col @min-[48rem]/section:text-end" style:--gen-span={4}>
							<div class="flex flex-col @min-[48rem]/section:items-end">
								{@render ears(true)}
							</div>
						</div>
					{/if}
				</div>
			{/if}
			<figure class="gap-sm m-0 flex flex-col">
				<div
					class="aspect-4/3 overflow-hidden rounded-lg @min-[48rem]/section:aspect-[21/9] {frame}"
				>
					<img src={photo.src} alt={photo.alt} loading="lazy" class="size-full object-cover" />
				</div>
				{@render credit()}
			</figure>
			{#if center}
				<div class="gap-layout-md flex flex-col items-center">
					{@render story('h2', true)}
					{@render actions()}
					{#if lines.length}<div class="w-full">{@render lineRow(true)}</div>{/if}
				</div>
			{:else}
				<div class="gen-grid">
					<div
						class="gen-col gap-lg flex flex-col items-start"
						style:--gen-span={lines.length ? 7 : 8}
					>
						{@render story('h2', false)}
						{@render actions()}
					</div>
					{#if lines.length}
						<div class="gen-col" style:--gen-span={4} style:--gen-start={9}>
							{@render lineList()}
						</div>
					{/if}
				</div>
			{/if}
		</div>
	{:else if split}
		{@const photoStart = layout === 'split-start'}
		<!-- On a phone the side column opens up around the photograph, so the name still comes
		     first, then the picture, then the story, as on the wide cover. -->
		<div class="gen-grid">
			<figure
				class="gen-col gap-sm m-0 flex flex-col @max-[48rem]/section:order-2"
				style:--gen-span={7}
				style:--gen-start={photoStart ? 1 : 6}
				style:--gen-row={1}
			>
				<div class="relative min-h-[24rem] flex-1 overflow-hidden rounded-lg {frame}">
					<img
						src={photo.src}
						alt={photo.alt}
						loading="lazy"
						class="absolute inset-0 size-full object-cover"
					/>
				</div>
				{@render credit()}
			</figure>
			<div
				class="gen-col gap-layout-md flex flex-col justify-between @max-[48rem]/section:contents"
				style:--gen-span={5}
				style:--gen-start={photoStart ? 8 : 1}
				style:--gen-row={1}
			>
				<div class="gap-md flex flex-col @max-[48rem]/section:order-1">
					{#if meta}
						<div class="pb-sm border-b {rule}">{@render ears(false)}</div>
					{/if}
					<MastheadWordmark {name} share={fill ? 1 : 0.72} stack="always" />
					<p class="{label} {quiet}">{mastheads[name].tagline}</p>
				</div>
				<div class="gap-lg flex flex-col items-start @max-[48rem]/section:order-3">
					{@render story('h3', false)}
					{#if lines.length}<div class="w-full">{@render lineList()}</div>{/if}
					{@render actions()}
				</div>
			</div>
		</div>
	{:else}
		<div class="gap-md flex flex-col">
			<figure class="m-0">
				<div
					class="relative flex min-h-[38rem] flex-col justify-between overflow-hidden rounded-lg @min-[48rem]/section:aspect-[16/10] @min-[48rem]/section:min-h-0 {frame} {onBrand
						? 'text-primary-contrast'
						: 'text-neutral'}"
				>
					<img
						src={photo.src}
						alt={photo.alt}
						loading="lazy"
						class="absolute inset-0 size-full object-cover"
					/>
					<div
						class="absolute inset-x-0 top-0 h-3/5 bg-linear-to-b {veilInk[
							tone
						]} from-25% to-transparent"
						aria-hidden="true"
					></div>
					<div
						class="absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t {veilInk[
							tone
						]} from-35% to-transparent"
						aria-hidden="true"
					></div>
					<div class="p-md @min-[48rem]/section:p-layout-md gap-sm relative flex flex-col">
						{#if meta}{@render ears(false)}{/if}
						<MastheadWordmark {name} {center} share={fill ? 1 : 0.7} stack="narrow" />
					</div>
					<div
						class="p-md @min-[48rem]/section:p-layout-md gap-lg relative flex flex-col {center
							? 'items-center text-center'
							: ''}"
					>
						<div class="gap-xs flex max-w-2xl flex-col {center ? 'items-center' : ''}">
							<span class="{label} {quiet}">{lead.kicker}</span>
							<Heading as="h2" size="h3" weight="bold" balanced align={center ? 'center' : 'left'}>
								{lead.title}
							</Heading>
						</div>
						<div class="w-full">{@render lineRow(center)}</div>
					</div>
				</div>
			</figure>
			<div
				class="gap-md flex flex-wrap items-center {center
					? 'flex-col justify-center'
					: 'justify-between'}"
			>
				<p class="{label} {quiet}">{photo.place} · {photo.credit}</p>
				{@render actions()}
			</div>
		</div>
	{/if}
</SectionShell>
