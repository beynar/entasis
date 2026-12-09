<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { archiveIcon } from 'entasis/icons/archive';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { caretRightIcon } from 'entasis/icons/caretRight';
	import { clockCountdownIcon } from 'entasis/icons/clockCountdown';
	import { downloadSimpleIcon } from 'entasis/icons/downloadSimple';
	import { lifebuoyIcon } from 'entasis/icons/lifebuoy';
	import { shieldCheckIcon } from 'entasis/icons/shieldCheck';
	import { userPlusIcon } from 'entasis/icons/userPlus';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { faqs } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';

	let { params }: { params: Params } = $props();
	const uid = $props.id();
	const kit = useSectionKit();

	type Faq = (typeof faqs)[number];
	/** One topic icon per question, keyed by the question id in the copy deck. */
	const icons: Record<string, Snippet> = {
		trial: clockCountdownIcon,
		import: downloadSimpleIcon,
		guests: userPlusIcon,
		security: shieldCheckIcon,
		cancel: archiveIcon,
		support: lifebuoyIcon
	};
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'grid' | 'icons' | 'list' | 'panel');
	const numbered = $derived(Boolean(params.numbered));
	const divider = $derived(Boolean(params.divider));
	// Each line of a list pads by the density lever, on the spacing scale.
	const linePad = $derived(
		density === 'compact' ? 'py-md' : density === 'comfortable' ? 'py-xl' : 'py-lg'
	);
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const questions = $derived(faqs.slice(0, Number(params.count)));
	// The tile steps off the surface it sits on: a soft card, or a tint showing through a
	// transparent answer, already paints the muted rung, so the tile lifts to the base surface.
	const tileClass = $derived(
		cards === 'soft' || (tone === 'tint' && cards !== 'solid')
			? 'bg-surface text-primary-readable'
			: 'bg-primary-muted text-primary-muted-readable'
	);
	const index = (position: number) => String(position + 1).padStart(2, '0');

	// The panel: one question chosen at a time, its answer read in the card beside the list.
	let chosen = $state(0);
	const current = $derived(questions[Math.min(chosen, questions.length - 1)]);
	// The two questions after the chosen one, wrapping, offered as next reads.
	const related = $derived(
		[1, 2].map((step) => questions[(questions.indexOf(current) + step) % questions.length])
	);
	// A neutral hairline or fill vanishes on a soft panel's muted fill, and primary ink falls under
	// 4.5:1 there: on a soft panel the related questions lift to outlined chips on the base surface.
	const quiet = $derived(
		cards === 'soft' ? { variant: 'outline' as const, color: 'neutral' as const } : kit.quiet()
	);
	const tabs: HTMLButtonElement[] = [];
	function onKeydown(event: KeyboardEvent, position: number) {
		const last = questions.length - 1;
		const next =
			event.key === 'ArrowDown' || event.key === 'ArrowRight'
				? position === last
					? 0
					: position + 1
				: event.key === 'ArrowUp' || event.key === 'ArrowLeft'
					? position === 0
						? last
						: position - 1
					: event.key === 'Home'
						? 0
						: event.key === 'End'
							? last
							: -1;
		if (next < 0) return;
		event.preventDefault();
		chosen = next;
		tabs[next]?.focus();
	}
	// The chosen question's row: a soft wash on the list's own surface, never the panel's rung.
	const selectedClass = $derived(
		tone === 'tint'
			? 'bg-surface text-neutral'
			: tone === 'muted'
				? 'bg-surface text-neutral'
				: 'bg-surface-recessed text-neutral'
	);
</script>

{#snippet number(position: number)}
	<span class="text-neutral/70 font-mono text-xs tracking-widest tabular-nums">
		{index(position)}
	</span>
{/snippet}

{#snippet tile(faq: Faq)}
	<span class="grid size-10 shrink-0 place-items-center rounded-md {tileClass}" aria-hidden="true">
		{@render icons[faq.id]()}
	</span>
{/snippet}

{#snippet cell(faq: Faq, position: number)}
	<div
		class="gap-md flex h-full flex-col items-start {divider
			? 'border-neutral-muted pt-lg border-t'
			: ''}"
	>
		{#if layout === 'icons'}
			<!-- The index centres on the tile beside it, as it does in the answer panel. -->
			<div class="flex w-full items-center justify-between">
				{@render tile(faq)}
				{#if numbered}{@render number(position)}{/if}
			</div>
		{:else if numbered}
			{@render number(position)}
		{/if}
		<div class="gap-xs flex flex-col">
			<!-- Two columns give a question the room of a feature title and its answer prose, which also
			     keeps that wider line under 75 characters; three keep the grid step. -->
			<h3
				class="{Number(params.columns) === 2
					? 'text-lg'
					: 'text-base'} leading-snug font-semibold text-pretty"
			>
				{faq.title}
			</h3>
			<p
				class="text-neutral/70 {Number(params.columns) === 2 ? 'text-base' : 'text-sm'} text-pretty"
			>
				{faq.content}
			</p>
		</div>
	</div>
{/snippet}

{#snippet lines(onCard: boolean)}
	<!-- One answer per line: the question on the start side, its answer beside it. On a card, the
	     card's own edge and padding open and close the list. -->
	<div class="flex flex-col">
		{#each questions as faq, position (faq.id)}
			<div
				class="gap-x-layout-lg gap-y-sm grid {linePad} @min-[48rem]/section:grid-cols-12 @min-[48rem]/section:items-baseline {divider
					? 'border-neutral-muted border-t'
					: ''} {onCard ? 'first:border-t-0 first:pt-0 last:pb-0' : ''}"
			>
				<div class="gap-md flex items-baseline @min-[48rem]/section:col-span-5">
					{#if numbered}{@render number(position)}{/if}
					<h3 class="text-lg leading-snug font-semibold text-pretty">{faq.title}</h3>
				</div>
				<p class="text-neutral/70 text-base text-pretty @min-[48rem]/section:col-span-7">
					{faq.content}
				</p>
			</div>
		{/each}
	</div>
{/snippet}

{#snippet panel()}
	<div class="gen-grid items-stretch">
		<div class="gen-col" style:--gen-span={5} style:--gen-row={1}>
			<!-- Question text keeps the header's start edge: a washed row reaches into the gutter for its
			     padding, a ruled row needs none. -->
			<div
				role="tablist"
				aria-orientation="vertical"
				aria-label="Questions"
				class="flex flex-col {divider ? '' : 'gap-xs -mx-md'}"
			>
				{#each questions as faq, position (faq.id)}
					{@const selected = faq.id === current.id}
					<button
						bind:this={tabs[position]}
						type="button"
						role="tab"
						id="{uid}-tab-{position}"
						aria-selected={selected}
						aria-controls="{uid}-panel"
						tabindex={selected ? 0 : -1}
						onclick={() => (chosen = position)}
						onkeydown={(event) => onKeydown(event, position)}
						class="group gap-md py-md flex w-full {divider
							? ''
							: 'px-md'} items-baseline text-start transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current motion-reduce:transition-none {divider
							? 'border-neutral-muted border-t first:border-t-0'
							: 'rounded-md'} {selected
							? `${divider ? '' : selectedClass} font-semibold`
							: 'text-neutral/70 hover:text-neutral'}"
					>
						{#if numbered}{@render number(position)}{/if}
						<span class="min-w-0 flex-1 text-base text-pretty">{faq.title}</span>
						<span
							class="flex shrink-0 self-center transition-[opacity,translate] motion-reduce:transition-none {selected
								? 'text-primary-readable opacity-100'
								: 'text-neutral/70 opacity-0 group-hover:opacity-100'}"
							aria-hidden="true"
						>
							{@render caretRightIcon()}
						</span>
					</button>
				{/each}
			</div>
		</div>
		<div class="gen-col" style:--gen-span={7} style:--gen-start={6} style:--gen-row={1}>
			<Card variant={cards} elevation={2} {density} class="text-neutral h-full">
				<div
					role="tabpanel"
					id="{uid}-panel"
					aria-labelledby="{uid}-tab-{questions.indexOf(current)}"
					class="gap-xl flex h-full flex-col justify-between"
				>
					<div class="gap-lg flex flex-col items-start">
						<div class="gap-md flex w-full items-center justify-between">
							{@render tile(current)}
							<span class="text-neutral/70 font-mono text-xs tracking-widest tabular-nums">
								{index(questions.indexOf(current))} / {index(questions.length - 1)}
							</span>
						</div>
						<div class="gap-md flex flex-col">
							<h3 class="text-2xl font-semibold tracking-tight text-balance">{current.title}</h3>
							<p class="text-neutral/70 text-base text-pretty">{current.content}</p>
						</div>
					</div>
					<!-- Related questions switch the panel in place; the guide link leaves the page. -->
					<div class="gap-md border-neutral-muted pt-lg flex flex-col items-start border-t">
						<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase">Related</span>
						<div class="gap-sm flex flex-wrap">
							{#each related as entry (entry.id)}
								<Button
									size={kit.step(-1)}
									{...quiet}
									class={cards === 'soft' ? 'bg-surface' : undefined}
									onclick={() => (chosen = questions.indexOf(entry))}
								>
									{entry.title}
								</Button>
							{/each}
						</div>
						<a
							href={resolve('/blocks/generative')}
							class="{cards === 'soft'
								? 'text-neutral underline underline-offset-4'
								: 'text-primary-readable hover:underline'} gap-xs inline-flex items-center text-sm font-medium"
						>
							Read the full guide {@render arrowRightIcon()}
						</a>
					</div>
				</div>
			</Card>
		</div>
	</div>
{/snippet}

<SectionShell {tone} {density} label="Frequently asked questions">
	<div class="gen-flow">
		<SectionHeader
			align={params.align === 'center' ? 'center' : 'start'}
			headline={params.headline as Headline}
			title="Good questions, short answers."
			body={layout === 'panel'
				? 'The things teams ask most before they switch. Pick one to read its answer.'
				: 'The things teams ask most before they switch. Every answer is already open.'}
		/>
		{#if layout === 'panel'}
			{@render panel()}
		{:else if layout === 'list'}
			{#if cards === 'ghost'}
				{@render lines(false)}
			{:else}
				<Card variant={cards} {density} class="text-neutral">
					{@render lines(true)}
				</Card>
			{/if}
		{:else}
			<div class="gen-items" data-cols={params.columns}>
				{#each questions as faq, position (faq.id)}
					{#if cards === 'ghost'}
						{@render cell(faq, position)}
					{:else}
						<Card variant={cards} {density} class="text-neutral h-full">
							{@render cell(faq, position)}
						</Card>
					{/if}
				{/each}
			</div>
		{/if}
	</div>
</SectionShell>
