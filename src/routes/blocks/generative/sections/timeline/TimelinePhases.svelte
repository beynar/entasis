<script lang="ts">
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Chip } from 'entasis/chip';
	import { Meter } from 'entasis/meter';
	import { Tabbar } from 'entasis/tabbar';
	import { arrowLeftIcon } from 'entasis/icons/arrowLeft';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { checkIcon } from 'entasis/icons/check';
	import { checkCircleIcon } from 'entasis/icons/checkCircle';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { phases, phasesHeader } from './copy.js';

	type Phase = (typeof phases)[number];
	type Status = 'done' | 'active' | 'next' | 'plain';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	const uid = $props.id();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'horizontal' | 'tabs' | 'stepper' | 'cards');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const center = $derived(params.align === 'center');
	const withPhoto = $derived(params.media === 'photo');
	const items = $derived(phases.slice(0, Number(params.phases)));
	// The phase in progress, 1-based; none draws a plan with no progress on it.
	const current = $derived(params.current === 'none' ? 0 : Number(params.current));
	const statusOf = (index: number): Status =>
		current === 0
			? 'plain'
			: index + 1 < current
				? 'done'
				: index + 1 === current
					? 'active'
					: 'next';
	// Overall progress: finished phases count whole, the current one half.
	const percent = $derived(current === 0 ? 0 : Math.round(((current - 0.5) / items.length) * 100));
	const accentInk = $derived(
		tone === 'tint' ? 'text-primary-muted-readable' : 'text-primary-readable'
	);
	const rule = $derived(tone === 'tint' ? 'border-primary/20' : 'border-neutral-muted');
	// The deliverables well steps off whatever the open phase sits on.
	const well = $derived(
		cards === 'solid' || (cards !== 'soft' && (tone === 'plain' || tone === 'inverse'))
			? 'bg-surface-recessed'
			: 'bg-surface'
	);
	const statusLabel: Record<Status, string> = {
		done: 'Done',
		active: 'In progress',
		next: 'Up next',
		plain: ''
	};
	const statusColor = (status: Status) =>
		status === 'done' ? 'success' : status === 'active' ? kit.accent : 'neutral';

	// Tabs and stepper: the chosen phase, starting on the one in progress.
	let chosen = $state<number | null>(null);
	const selected = $derived(Math.min(chosen ?? Math.max(0, current - 1), items.length - 1));
	const columns: Record<number, string> = {
		3: '@min-[48rem]/section:grid-cols-3',
		4: '@min-[40rem]/section:grid-cols-2 @min-[64rem]/section:grid-cols-4',
		5: '@min-[40rem]/section:grid-cols-2 @min-[64rem]/section:grid-cols-5'
	};
	const railColumns: Record<number, string> = {
		3: '@min-[48rem]/section:grid-cols-3',
		4: '@min-[48rem]/section:grid-cols-4',
		5: '@min-[56rem]/section:grid-cols-5'
	};
	const railAcross: Record<number, string> = {
		3: '@min-[48rem]/section:flex-row @min-[48rem]/section:items-center',
		4: '@min-[48rem]/section:flex-row @min-[48rem]/section:items-center',
		5: '@min-[56rem]/section:flex-row @min-[56rem]/section:items-center'
	};
</script>

{#snippet marker(index: number, size: 'small' | 'large')}
	{@const status = statusOf(index)}
	<span
		class="grid shrink-0 place-items-center rounded-full font-mono font-semibold tabular-nums {size ===
		'large'
			? 'size-10 text-sm'
			: 'size-8 text-xs'} {status === 'done'
			? 'bg-primary text-primary-contrast'
			: status === 'active'
				? 'bg-primary text-primary-contrast ring-primary/25 ring-4'
				: tone === 'tint'
					? 'bg-surface text-neutral'
					: 'bg-primary-muted text-primary-muted-readable'}"
		aria-hidden="true"
	>
		{#if status === 'done'}{@render checkIcon()}{:else}{String(index + 1).padStart(2, '0')}{/if}
	</span>
{/snippet}

{#snippet status(index: number)}
	{@const value = statusOf(index)}
	{#if value !== 'plain'}
		<Chip
			size="small"
			variant={value === 'active' ? kit.chip : 'outline'}
			color={tone === 'tint' && value !== 'done' ? 'neutral' : statusColor(value)}
		>
			{statusLabel[value]}
		</Chip>
	{/if}
{/snippet}

{#snippet label(phase: Phase, index: number)}
	<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase">
		Phase {index + 1} · {phase.when}
	</span>
{/snippet}

{#snippet deliverables(phase: Phase)}
	<ul class="gap-sm flex flex-col">
		{#each phase.deliverables as item (item)}
			<li class="gap-sm flex items-center text-sm">
				<span class={accentInk} aria-hidden="true">{@render checkCircleIcon()}</span>
				{item}
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet photo(phase: Phase, ratio: string)}
	<div class="bg-surface-recessed overflow-hidden rounded-md {ratio}">
		<img
			src={photoOf(phase.photo.subject, phase.photo.index)}
			alt={phase.photo.alt}
			loading="lazy"
			class="size-full object-cover"
		/>
	</div>
{/snippet}

{#snippet overall()}
	{#if current > 0}
		<div class="w-full max-w-md {center ? 'mx-auto' : ''}">
			<Meter
				value={percent}
				label="Phase {current} of {items.length} · {items[current - 1].title}"
				color={kit.accent === 'neutral' ? 'neutral' : 'primary'}
				showIndicatorAs="percentage"
			/>
		</div>
	{/if}
{/snippet}

{#snippet detail(phase: Phase, index: number)}
	<!-- One phase in full: what it covers beside a picture, or beside what it delivers. -->
	<div class="grid grid-cols-1 items-center gap-(--gen-gutter) @min-[48rem]/section:grid-cols-2">
		<div class="gap-lg flex flex-col items-start">
			<div class="gap-md flex flex-wrap items-center">
				{@render label(phase, index)}
				{@render status(index)}
			</div>
			<h3 class="text-xl font-semibold tracking-tight text-balance">{phase.title}</h3>
			<p class="text-neutral/70 max-w-xl text-base text-pretty">{phase.body}</p>
			{#if withPhoto}{@render deliverables(phase)}{/if}
		</div>
		{#if withPhoto}
			{@render photo(phase, 'aspect-4/3')}
		{:else}
			<div class="p-lg gap-md flex flex-col rounded-md {well}">
				<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase">
					Deliverables
				</span>
				{@render deliverables(phase)}
			</div>
		{/if}
	</div>
{/snippet}

{#snippet panel(index: number)}
	<div
		role="tabpanel"
		id="{uid}-panel-{index}"
		aria-labelledby="{uid}-tab-{index}"
		tabindex="0"
		class="rounded-lg"
	>
		{#if cards === 'ghost'}
			{@render detail(items[index], index)}
		{:else}
			<Card
				variant={cards}
				{density}
				elevation={cards === 'solid' ? 2 : undefined}
				class="text-neutral"
			>
				{@render detail(items[index], index)}
			</Card>
		{/if}
	</div>
{/snippet}

<SectionShell {tone} {density} label="Rollout phases">
	<div class="gen-flow">
		<SectionHeader
			align={center ? 'center' : 'start'}
			headline={params.headline as Headline}
			eyebrow={phasesHeader.eyebrow}
			title={phasesHeader.title}
			body={phasesHeader.body}
		/>
		{#if layout === 'horizontal'}
			<!-- A rail: each marker draws the line to its neighbour, filled up to the current phase. -->
			<div class="gap-layout-md flex flex-col">
				{@render overall()}
				<ol
					class="grid grid-cols-1 gap-x-(--gen-gutter) gap-y-(--gen-gap) {railColumns[
						items.length
					]}"
				>
					{#each items as phase, index (phase.title)}
						<li class="gap-lg flex flex-col">
							<div class="gap-md flex items-center">
								{@render marker(index, 'large')}
								{#if index < items.length - 1}
									<span
										class="h-0.5 flex-1 rounded-full {current > 0 && index + 1 < current
											? 'bg-primary'
											: 'bg-primary/20'}"
										aria-hidden="true"
									></span>
								{/if}
							</div>
							{#if cards === 'ghost'}
								<div class="gap-sm flex flex-col items-start">
									{@render label(phase, index)}
									<h3 class="text-lg font-semibold tracking-tight">{phase.title}</h3>
									<p class="text-neutral/70 text-sm text-pretty">{phase.body}</p>
									{@render status(index)}
								</div>
							{:else}
								<Card
									variant={cards}
									density="compact"
									class="text-neutral h-full {statusOf(index) === 'active'
										? 'ring-primary ring-2'
										: ''}"
								>
									<div class="gap-sm flex flex-col items-start">
										{@render label(phase, index)}
										<h3 class="text-lg font-semibold tracking-tight">{phase.title}</h3>
										<p class="text-neutral/70 text-sm text-pretty">{phase.body}</p>
										{@render status(index)}
									</div>
								</Card>
							{/if}
						</li>
					{/each}
				</ol>
			</div>
		{:else if layout === 'tabs'}
			<div class="gap-layout-md flex flex-col">
				<div class="flex {center ? 'justify-center' : ''}">
					<Tabbar
						id={uid}
						controlsPanels
						label="Rollout phases"
						items={items.map(
							(phase, index) => `${String(index + 1).padStart(2, '0')} ${phase.title}`
						)}
						value={`${String(selected + 1).padStart(2, '0')} ${items[selected].title}`}
						onValueChange={({ value }) =>
							(chosen = items.findIndex(
								(phase, index) => `${String(index + 1).padStart(2, '0')} ${phase.title}` === value
							))}
						variant="pill"
						size={kit.size}
						color={kit.accent}
						scrollFade
					/>
				</div>
				{@render panel(selected)}
			</div>
		{:else if layout === 'stepper'}
			<!-- A stepper: numbered steps on one line, the chosen one in full below, paged by buttons. -->
			<div class="gap-layout-md flex flex-col">
				{@render overall()}
				<ol class="gap-md flex flex-col {railAcross[items.length]}">
					{#each items as phase, index (phase.title)}
						<!-- Every step but the last grows with the line after it, so the last step closes
						     the row at the far edge and the stepper spans the column evenly. -->
						<li class="gap-md flex items-center {index < items.length - 1 ? 'flex-1' : ''}">
							<button
								type="button"
								aria-current={index === selected ? 'step' : undefined}
								onclick={() => (chosen = index)}
								class="gap-md p-xs hover:bg-neutral/5 flex items-center rounded-md text-start"
							>
								{@render marker(index, 'small')}
								<span class="flex flex-col">
									<span class="text-sm font-semibold {index === selected ? accentInk : ''}">
										{phase.title}
									</span>
									<span class="text-neutral/70 text-xs">{phase.when}</span>
								</span>
							</button>
							{#if index < items.length - 1}
								<span
									class="hidden h-px min-w-6 flex-1 {current > 0 && index + 1 < current
										? 'bg-primary'
										: 'bg-primary/25'} {items.length === 5
										? '@min-[56rem]/section:block'
										: '@min-[48rem]/section:block'}"
									aria-hidden="true"
								></span>
							{/if}
						</li>
					{/each}
				</ol>
				<div class="gap-lg flex flex-col" aria-live="polite">
					{#if cards === 'ghost'}
						<div class="border-t pt-(--gen-gap) {rule}">
							{@render detail(items[selected], selected)}
						</div>
					{:else}
						<Card
							variant={cards}
							{density}
							elevation={cards === 'solid' ? 2 : undefined}
							class="text-neutral"
						>
							{@render detail(items[selected], selected)}
						</Card>
					{/if}
					<div class="gap-md flex items-center {center ? 'justify-center' : 'justify-between'}">
						<span class="text-neutral/70 text-sm tabular-nums">
							Phase {selected + 1} of {items.length}
						</span>
						<div class="gap-sm flex">
							<Button
								size={kit.step(-1)}
								{...kit.quiet()}
								disabled={selected === 0}
								onclick={() => (chosen = selected - 1)}
							>
								{#snippet prefix()}<span aria-hidden="true">
										{@render arrowLeftIcon()}
									</span>{/snippet}
								Previous
							</Button>
							<Button
								size={kit.step(-1)}
								{...kit.action()}
								disabled={selected === items.length - 1}
								onclick={() => (chosen = selected + 1)}
							>
								Next phase
								{#snippet suffix()}<span aria-hidden="true">
										{@render arrowRightIcon()}
									</span>{/snippet}
							</Button>
						</div>
					</div>
				</div>
			</div>
		{:else}
			<div class="gap-layout-md flex flex-col">
				{@render overall()}
				<ol class="grid grid-cols-1 gap-(--gen-gutter) {columns[items.length]}">
					{#each items as phase, index (phase.title)}
						{@const state = statusOf(index)}
						<li class="min-w-0">
							<Card
								variant={cards}
								{density}
								elevation={state === 'active' ? 3 : undefined}
								class="text-neutral h-full overflow-hidden {state === 'active'
									? 'ring-primary ring-2'
									: ''}"
								theme={{ content: { base: 'flex flex-1 flex-col' } }}
							>
								<div class="gap-lg flex flex-1 flex-col">
									{#if withPhoto}{@render photo(phase, 'aspect-video')}{/if}
									<div class="gap-md flex items-center justify-between">
										{@render marker(index, 'small')}
										{@render status(index)}
									</div>
									<div class="gap-xs flex flex-col">
										<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase">
											{phase.when}
										</span>
										<h3 class="text-lg font-semibold tracking-tight">{phase.title}</h3>
									</div>
									<p class="text-neutral/70 text-sm text-pretty">{phase.body}</p>
									<div class="pt-md mt-auto border-t {rule}">{@render deliverables(phase)}</div>
								</div>
							</Card>
						</li>
					{/each}
				</ol>
			</div>
		{/if}
	</div>
</SectionShell>
