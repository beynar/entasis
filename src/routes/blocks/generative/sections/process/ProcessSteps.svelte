<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Card } from 'entasis/card';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { arrowsClockwiseIcon } from 'entasis/icons/arrowsClockwise';
	import { chatCircleTextIcon } from 'entasis/icons/chatCircleText';
	import { mapTrifoldIcon } from 'entasis/icons/mapTrifold';
	import { plugsConnectedIcon } from 'entasis/icons/plugsConnected';
	import { rocketLaunchIcon } from 'entasis/icons/rocketLaunch';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import StepVisual from './StepVisual.svelte';
	import { steps, stepsHeader } from './copy.js';

	let { params }: { params: Params } = $props();

	type Layout =
		| 'rail'
		| 'rail-dashed'
		| 'rail-open'
		| 'timeline'
		| 'timeline-dashed'
		| 'cards'
		| 'cards-linked'
		| 'bands';
	type Step = (typeof steps)[number];

	const icons: Snippet[] = [
		plugsConnectedIcon,
		mapTrifoldIcon,
		chatCircleTextIcon,
		rocketLaunchIcon,
		arrowsClockwiseIcon
	];
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const family = $derived(layout.split('-')[0] as 'rail' | 'timeline' | 'cards' | 'bands');
	const dashed = $derived(layout.endsWith('dashed'));
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const center = $derived(params.align === 'center');
	const items = $derived(steps.slice(0, Number(params.count)));
	const visual = $derived(params.visual === true);
	const numbered = $derived(
		params.marker === 'icon' && (items.length < 5 || family === 'timeline')
	);
	// The vignette frame steps off what it sits on: a solid card or a plain band takes the recessed
	// rung; a soft card, a muted or a tinted band takes the base surface.
	const frame = $derived(
		cards === 'solid' || (cards !== 'soft' && (tone === 'plain' || tone === 'inverse'))
			? 'bg-surface-recessed'
			: 'bg-surface'
	);
	// Connectors take the primary role at low strength, which reads on every tone a step allows.
	const markerTile = $derived(
		tone === 'tint'
			? 'bg-surface text-primary-readable'
			: 'bg-primary-muted text-primary-muted-readable'
	);
	const ink = $derived(tone === 'tint' ? 'text-primary-muted-readable' : 'text-primary-readable');
	// Steps share the band's columns: three, four or five across once there is room.
	const columns: Record<number, string> = {
		3: '@min-[36rem]/steps:grid-cols-3',
		4: '@min-[36rem]/steps:grid-cols-2 @min-[56rem]/steps:grid-cols-4',
		5: '@min-[36rem]/steps:grid-cols-2 @min-[56rem]/steps:grid-cols-5'
	};
	// Colour bands deepen step by step: the plan gathers weight as it moves.
	const bandFill = [
		'bg-primary/5',
		'bg-primary/10',
		'bg-primary/15',
		'bg-primary/20',
		'bg-primary/25'
	];
	const numberLabel = (index: number) => String(index + 1).padStart(2, '0');
	// Five cards across leave a comfortable card too narrow for a three-word title: it wraps and
	// its copy starts a line below its neighbours'. Five across pad one step tighter instead.
	const cardDensity = $derived(
		items.length === 5 && density === 'comfortable' ? 'normal' : density
	);
</script>

{#snippet marker(index: number)}
	{#if params.marker === 'icon'}
		<span
			class="grid size-10 shrink-0 place-items-center rounded-md text-lg {markerTile}"
			aria-hidden="true"
		>
			{@render icons[index]()}
		</span>
	{:else}
		<span
			class="bg-primary text-primary-contrast grid size-10 shrink-0 place-items-center rounded-full font-mono text-sm font-semibold tabular-nums"
			aria-hidden="true"
		>
			{index + 1}
		</span>
	{/if}
{/snippet}

<!-- An icon marker carries no numeral, so the label numbers the step; five across leave each label
     too narrow for both, and the icons' order reads on its own there. -->
{#snippet label(step: Step, index: number)}
	<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase">
		{numbered ? `Step ${numberLabel(index)} · ` : ''}{step.when}
	</span>
{/snippet}

{#snippet copy(step: Step, index: number)}
	<div class="gap-xs flex flex-col {center ? 'items-center text-center' : ''}">
		{@render label(step, index)}
		<!-- Three to five steps across take the grid's item step; a timeline's single column, more. -->
		<h3
			class="font-semibold tracking-tight text-balance {family === 'timeline'
				? 'text-lg'
				: 'text-base'}"
		>
			{step.title}
		</h3>
		<p class="text-neutral/70 text-sm text-pretty">{step.body}</p>
	</div>
{/snippet}

{#snippet header()}
	<SectionHeader
		align={center ? 'center' : 'start'}
		headline={params.headline as Headline}
		eyebrow={stepsHeader.eyebrow}
		title={stepsHeader.title}
		body={stepsHeader.body}
	/>
{/snippet}

<!-- A rail: each marker draws the rule to its neighbour, across the gutter, stopping the marker's
     own gap short of the next one. Centred, each marker draws half the rule on either side and the
     halves meet in the gutter; the ends stay open. Flush start, the last one fades out. -->
{#snippet railRule(index: number, side: 'before' | 'after')}
	{@const last = index === items.length - 1}
	{@const open = center && ((side === 'before' && index === 0) || (side === 'after' && last))}
	{@const fade = !center && last}
	{@const reach = center
		? side === 'before'
			? 'ms-[calc(var(--gen-gutter)*-0.5)]'
			: 'me-[calc(var(--gen-gutter)*-0.5)]'
		: last
			? ''
			: 'me-[calc(var(--space-md)_-_var(--gen-gutter))]'}
	<span
		class="flex-1 {reach} {open ? 'invisible' : ''} {layout === 'rail'
			? `h-px ${fade ? 'from-primary/30 bg-linear-to-r to-transparent rtl:bg-linear-to-l' : 'bg-primary/30'}`
			: `border-primary/40 border-t-2 border-dashed ${fade ? 'opacity-40' : ''}`}"
		aria-hidden="true"
	></span>
{/snippet}

{#snippet railStep(step: Step, index: number)}
	<div class="gap-lg flex w-full flex-col {center ? 'items-center' : ''}">
		<div class="gap-md flex w-full items-center {center ? 'justify-center' : ''}">
			{#if layout !== 'rail-open' && center}{@render railRule(index, 'before')}{/if}
			{@render marker(index)}
			{#if layout !== 'rail-open'}{@render railRule(index, 'after')}{/if}
		</div>
		{@render copy(step, index)}
		{#if visual}<div class="w-full"><StepVisual {index} {frame} /></div>{/if}
	</div>
{/snippet}

{#snippet cardStep(step: Step, index: number)}
	<Card
		variant={cards}
		density={cardDensity}
		class="w-full"
		theme={{ content: { base: 'flex flex-1 flex-col' } }}
	>
		<div class="gap-lg flex flex-1 flex-col {center ? 'items-center' : ''}">
			{#if params.marker === 'icon'}
				{@render marker(index)}
			{:else}
				<span
					class="font-mono text-4xl leading-none font-semibold tracking-tighter tabular-nums {ink}"
					aria-hidden="true"
				>
					{numberLabel(index)}
				</span>
			{/if}
			{@render copy(step, index)}
			{#if visual}
				<div class="mt-auto w-full"><StepVisual {index} {frame} /></div>
			{/if}
		</div>
	</Card>
{/snippet}

{#snippet bandStep(step: Step, index: number)}
	{@const surface =
		cards === 'soft'
			? bandFill[index]
			: cards === 'solid'
				? 'bg-surface lift-1'
				: cards === 'outline'
					? 'ring-1 ring-neutral-muted'
					: 'border-t border-neutral-muted rounded-none'}
	<li
		class="gap-lg p-lg @min-[48rem]/steps:p-layout-md grid grid-cols-1 items-center rounded-lg @min-[48rem]/steps:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] {surface} {visual
			? '@min-[64rem]/steps:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_16rem]'
			: ''} {cards === 'ghost' ? 'px-0 @min-[48rem]/steps:px-0' : ''}"
	>
		<span
			class="font-mono text-5xl leading-none font-semibold tracking-tighter tabular-nums {ink}"
			aria-hidden="true"
		>
			{numberLabel(index)}
		</span>
		<div class="gap-xs flex flex-col">
			{@render label(step, index)}
			<h3 class="text-xl font-semibold tracking-tight text-balance">{step.title}</h3>
		</div>
		<p class="text-neutral/70 text-base text-pretty">{step.body}</p>
		{#if visual}
			<div class="@max-[64rem]/steps:hidden"><StepVisual {index} {frame} /></div>
		{/if}
	</li>
{/snippet}

<SectionShell {tone} {density} label="How it works">
	{#if family === 'timeline'}
		<!-- The heading holds still while the steps run down a line beside it. -->
		<div class="gen-grid">
			<div
				class="gen-col @min-[48rem]/section:top-layout-lg self-start @min-[48rem]/section:sticky"
				style:--gen-span={5}
			>
				{@render header()}
			</div>
			<ol class="gen-col flex flex-col" style:--gen-span={6} style:--gen-start={7}>
				{#each items as step, index (step.title)}
					<li class="gap-x-lg grid grid-cols-[auto_minmax(0,1fr)]">
						<div class="flex flex-col items-center">
							{@render marker(index)}
							{#if index < items.length - 1}
								<span
									class="my-sm flex-1 {dashed
										? 'border-primary/40 border-s-2 border-dashed'
										: 'bg-primary/30 w-px'}"
									aria-hidden="true"
								></span>
							{/if}
						</div>
						<div
							class="gap-md pt-xs flex flex-col {index < items.length - 1 ? 'pb-layout-md' : ''}"
						>
							{#if cards === 'ghost'}
								{@render copy(step, index)}
								{#if visual}<StepVisual {index} {frame} />{/if}
							{:else}
								<Card variant={cards} density="compact">
									<div class="gap-md flex flex-col">
										{@render copy(step, index)}
										{#if visual}<StepVisual {index} {frame} />{/if}
									</div>
								</Card>
							{/if}
						</div>
					</li>
				{/each}
			</ol>
		</div>
	{:else}
		<div class="gen-flow">
			{@render header()}
			<div class="@container/steps">
				{#if family === 'bands'}
					<ol
						class="flex flex-col {cards === 'ghost'
							? 'border-neutral-muted border-b'
							: 'gap-(--gen-gutter)'}"
					>
						{#each items as step, index (step.title)}
							{@render bandStep(step, index)}
						{/each}
					</ol>
				{:else}
					<!-- Rail rules reach into the gutter; the clip trims them where a row wraps. -->
					<ol
						class="grid grid-cols-1 gap-(--gen-gutter) {columns[items.length]} {family === 'rail'
							? 'overflow-x-clip'
							: ''}"
					>
						{#each items as step, index (step.title)}
							<li class="relative flex">
								{#if family === 'rail'}
									{@render railStep(step, index)}
								{:else}
									{@render cardStep(step, index)}
									{#if layout === 'cards-linked' && index < items.length - 1}
										<!-- A chevron in the gutter links each card to the next, once they share a row. -->
										<span
											class="bg-surface ring-neutral-muted text-neutral/70 absolute end-[calc(var(--gen-gutter)/-2)] top-1/2 z-10 hidden size-8 translate-x-1/2 -translate-y-1/2 place-items-center rounded-full shadow-sm ring-1 @min-[56rem]/steps:grid rtl:-translate-x-1/2"
											aria-hidden="true"
										>
											<span class="rtl:-scale-x-100">{@render arrowRightIcon()}</span>
										</span>
									{/if}
								{/if}
							</li>
						{/each}
					</ol>
				{/if}
			</div>
		</div>
	{/if}
</SectionShell>
