<script lang="ts">
	import { Card } from 'entasis/card';
	import { Progress } from 'entasis/progress';
	import { Tabbar } from 'entasis/tabbar';
	import { checkIcon } from 'entasis/icons/check';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import ShowcaseVignette from '../bento/ShowcaseVignette.svelte';
	import type { ShowcaseTile } from '../bento/copy.js';
	import { useSectionKit } from '../sectionKit.js';
	import { stepPhotos, stepPoints, steps, stickyHeader } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	const uid = $props.id();

	type Step = (typeof steps)[number];
	/** The product picture of each step: tools connecting, the roadmap, a decision, the report. */
	const vignettes: ShowcaseTile[] = ['sync', 'milestones', 'command', 'trend'];

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'sticky' | 'tabs' | 'hover');
	const media = $derived(params.media as 'photo' | 'product' | 'none');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const progress = $derived(params.progress === true);
	const mediaFirst = $derived(params.mediaSide === 'start');
	const items = $derived(steps.slice(0, Number(params.count)));
	const frameClass = $derived(tone === 'tint' ? 'bg-surface' : 'bg-primary-muted');
	// A tint band or a soft card is as light as primary-muted: the ink steps to its readable shade.
	const ink = $derived(
		tone === 'tint' || cards === 'soft' ? 'text-primary-muted-readable' : 'text-primary-readable'
	);
	const accent = $derived(kit.accent === 'neutral' ? 'neutral' : 'primary');

	let active = $state(0);
	const current = $derived(Math.min(active, items.length - 1));
	const numberLabel = (index: number) => String(index + 1).padStart(2, '0');

	// Sticky: the step crossing the middle of the viewport becomes the active one.
	let stepNodes = $state<HTMLElement[]>([]);
	$effect(() => {
		if (layout !== 'sticky' || typeof IntersectionObserver === 'undefined') return;
		const nodes = stepNodes.filter(Boolean);
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) active = nodes.indexOf(entry.target as HTMLElement);
				}
			},
			{ rootMargin: '-45% 0px -45% 0px' }
		);
		for (const node of nodes) observer.observe(node);
		return () => observer.disconnect();
	});
</script>

{#snippet picture(index: number, className = '', compact = false)}
	{#if media === 'photo'}
		<div class="overflow-hidden rounded-lg {frameClass} {className}">
			<img
				src={stepPhotos[index].src}
				alt={stepPhotos[index].alt}
				loading="lazy"
				class="size-full object-cover"
			/>
		</div>
	{:else}
		<div
			class="flex items-center rounded-lg {compact
				? 'p-md'
				: 'p-layout-md'} {frameClass} {className}"
		>
			<div class="flex w-full flex-col">
				<ShowcaseVignette tile={vignettes[index]} frame="bg-surface lift-2" wide={!compact} />
			</div>
		</div>
	{/if}
{/snippet}

{#snippet stepCopy(step: Step, index: number, large = false)}
	<div class="gap-xs flex flex-col">
		<span class="font-mono text-xs font-semibold tracking-widest uppercase {ink}">
			{numberLabel(index)} · {step.when}
		</span>
		<h3 class="font-semibold tracking-tight text-balance {large ? 'text-xl' : 'text-lg'}">
			{step.title}
		</h3>
		<p class="text-neutral/70 text-pretty {large ? 'text-base' : 'text-sm'}">{step.body}</p>
	</div>
{/snippet}

{#snippet header(align: 'start' | 'center' = 'start')}
	<SectionHeader
		{align}
		headline={params.headline as Headline}
		eyebrow={stickyHeader.eyebrow}
		title={stickyHeader.title}
		body={stickyHeader.body}
	/>
{/snippet}

{#snippet progressBar()}
	<Progress
		value={((current + 1) / items.length) * 100}
		size="small"
		color={accent}
		getAriaValueText={() => `Step ${current + 1} of ${items.length}`}
	/>
{/snippet}

<!-- Sticky: the steps scroll past a picture that holds still and follows them. -->
{#snippet stickyLayout()}
	{@const held = media === 'none'}
	<div class="gen-flow">
		{#if !held}{@render header()}{/if}
		<div class="gen-grid">
			<div
				class="gen-col @min-[48rem]/section:top-layout-lg self-start @min-[48rem]/section:sticky"
				style:--gen-span={held ? 5 : 6}
				style:--gen-start={mediaFirst || held ? 1 : 7}
				style:--gen-row={1}
			>
				{#if held}
					<div class="gen-flow">
						{@render header()}
						{#if progress}{@render progressBar()}{/if}
					</div>
				{:else}
					<div class="gen-mobile-hidden relative">
						{#each items as step, index (step.title)}
							<div
								class="transition-opacity duration-500 motion-reduce:transition-none {index === 0
									? 'relative'
									: 'absolute inset-0'} {index === current ? 'opacity-100' : 'opacity-0'}"
								aria-hidden={index !== current}
							>
								{@render picture(index, 'aspect-4/3')}
							</div>
						{/each}
					</div>
				{/if}
			</div>
			<ol
				class="gen-col flex flex-col {cards === 'ghost' ? '' : 'gap-(--gen-gutter)'}"
				style:--gen-span={held ? 6 : 5}
				style:--gen-start={held ? 7 : mediaFirst ? 8 : 1}
				style:--gen-row={1}
			>
				{#each items as step, index (step.title)}
					<li bind:this={stepNodes[index]} class="gap-md flex">
						{#if progress}
							<span class="flex w-1 shrink-0 flex-col" aria-hidden="true">
								<span
									class="w-1 flex-1 rounded-full transition-colors duration-300 {index <= current
										? accent === 'neutral'
											? 'bg-neutral'
											: 'bg-primary'
										: 'bg-neutral/15'}"
								></span>
							</span>
						{/if}
						<div class="min-w-0 flex-1">
							{#if cards === 'ghost'}
								<div
									class="gap-md py-layout-md flex flex-col {index > 0
										? 'border-neutral-muted border-t'
										: 'pt-0'}"
								>
									{@render stepCopy(step, index, true)}
									{#if !held}<div class="gen-desktop-hidden">
											{@render picture(index, 'aspect-video')}
										</div>{/if}
								</div>
							{:else}
								<Card variant={cards} {density}>
									<div class="gap-md flex flex-col">
										{@render stepCopy(step, index, true)}
										{#if !held}<div class="gen-desktop-hidden">
												{@render picture(index, 'aspect-video')}
											</div>{/if}
									</div>
								</Card>
							{/if}
						</div>
					</li>
				{/each}
			</ol>
		</div>
	</div>
{/snippet}

<!-- Tabs: one step at a time, its points beside its picture. -->
{#snippet tabsLayout()}
	{@const step = items[current]}
	<div class="gen-flow">
		{@render header()}
		<div class="gap-md flex flex-col">
			<Tabbar
				id={uid}
				controlsPanels
				label="Steps"
				items={items.map((entry, index) => `${numberLabel(index)} ${entry.title}`)}
				value={`${numberLabel(current)} ${step.title}`}
				onValueChange={({ value }) => {
					const index = items.findIndex(
						(entry, position) => `${numberLabel(position)} ${entry.title}` === value
					);
					if (index >= 0) active = index;
				}}
				variant="underline"
				size={kit.step(0)}
				color={kit.accent}
				scrollFade
			/>
			{#if progress}{@render progressBar()}{/if}
		</div>
		{#snippet panelBody()}
			<div class="gen-grid items-center">
				<div
					class="gen-col"
					style:--gen-span={media === 'none' ? 12 : 5}
					style:--gen-start={media !== 'none' && mediaFirst ? 8 : 1}
					style:--gen-row={1}
				>
					<div class="gap-lg flex flex-col">
						{@render stepCopy(step, current, true)}
						<ul class="gap-sm flex {media === 'none' ? 'gap-x-lg flex-wrap' : 'flex-col'}">
							{#each stepPoints[current] as point (point)}
								<li class="gap-sm flex items-center text-sm">
									<span class={ink} aria-hidden="true">{@render checkIcon()}</span>{point}
								</li>
							{/each}
						</ul>
					</div>
				</div>
				{#if media !== 'none'}
					<div
						class="gen-col"
						style:--gen-span={7}
						style:--gen-start={mediaFirst ? 1 : 6}
						style:--gen-row={1}
					>
						{@render picture(current, media === 'photo' ? 'aspect-16/10' : 'min-h-80')}
					</div>
				{/if}
			</div>
		{/snippet}
		<div role="tabpanel" id="{uid}-panel-{current}" aria-labelledby="{uid}-tab-{current}">
			{#if cards === 'ghost'}
				{@render panelBody()}
			{:else}
				<Card variant={cards} {density}>{@render panelBody()}</Card>
			{/if}
		</div>
	</div>
{/snippet}

<!-- Hover: a row of steps; the one under the pointer or focus opens wide with its picture. -->
{#snippet hoverLayout()}
	<div class="gen-flow">
		{@render header()}
		<ol class="@container/hover flex flex-col gap-(--gen-gutter) @min-[48rem]/section:flex-row">
			{#each items as step, index (step.title)}
				{@const open = index === current}
				<li
					class="flex min-w-0 transition-[flex-grow] duration-500 ease-out motion-reduce:transition-none {open
						? '@min-[48rem]/section:grow-[2.4]'
						: '@min-[48rem]/section:grow'} basis-0"
				>
					<Card
						variant={cards}
						{density}
						class="w-full"
						theme={{ content: { base: 'flex flex-1 flex-col' } }}
					>
						<h3 class="flex flex-col">
							<button
								type="button"
								class="gap-md -m-xs p-xs flex flex-col rounded-md text-start outline-offset-2"
								aria-expanded={open}
								aria-controls="{uid}-step-{index}"
								onpointerenter={(event) => {
									if (event.pointerType !== 'touch') active = index;
								}}
								onfocus={() => (active = index)}
								onclick={() => (active = index)}
							>
								{#if progress}
									<span
										class="block h-1 w-full rounded-full transition-colors duration-300 {index <=
										current
											? accent === 'neutral'
												? 'bg-neutral'
												: 'bg-primary'
											: 'bg-neutral/15'}"
										aria-hidden="true"
									></span>
								{/if}
								<span class="font-mono text-3xl leading-none font-semibold tracking-tighter {ink}">
									{numberLabel(index)}
								</span>
								<!-- Four across, a closed card's title can wrap: each closed title keeps two
							     lines, so the pictures or copy under them start on one line. -->
								<span
									class="text-lg font-semibold tracking-tight text-balance {!open &&
									items.length === 4
										? '@min-[48rem]/section:min-h-[2lh]'
										: ''}"
								>
									{step.title}
								</span>
							</button>
						</h3>
						{#if media === 'none'}
							<p class="text-neutral/70 pt-md text-sm text-pretty">{step.body}</p>
						{/if}
						<div id="{uid}-step-{index}" class="gap-md pt-md flex flex-col" hidden={!open}>
							{#if media === 'none'}
								<ul class="gap-sm flex flex-col">
									{#each stepPoints[index] as point (point)}
										<li class="gap-sm flex items-center text-sm">
											<span class={ink} aria-hidden="true">{@render checkIcon()}</span>{point}
										</li>
									{/each}
								</ul>
							{:else}
								<p class="text-neutral/70 text-sm text-pretty">{step.body}</p>
							{/if}
						</div>
						{#if media !== 'none'}
							<!-- Closed, the picture fills the card down to its foot, so a narrow card
							     reads as a portrait instead of a title over an empty band. -->
							<div class="pt-md flex flex-1 flex-col">
								{@render picture(
									index,
									open
										? media === 'photo'
											? 'mt-auto aspect-4/3'
											: 'mt-auto'
										: 'relative min-h-32 flex-1 [&>img]:absolute [&>img]:inset-0',
									!open
								)}
							</div>
						{/if}
					</Card>
				</li>
			{/each}
		</ol>
	</div>
{/snippet}

<SectionShell {tone} {density} label="Our process">
	{#if layout === 'sticky'}
		{@render stickyLayout()}
	{:else if layout === 'tabs'}
		{@render tabsLayout()}
	{:else}
		{@render hoverLayout()}
	{/if}
</SectionShell>
