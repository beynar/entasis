<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from 'entasis/button';
	import { Heading } from 'entasis/heading';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import Cover, { type CoverData, type CoverFill, type CoverStyle } from './Cover.svelte';
	import CoverFan from './CoverFan.svelte';
	import { contents, coversCopy, issues, journal, type Issue } from './copy.js';

	type Arrangement = 'fanned' | 'row' | 'shelf' | 'single';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const headline = $derived(params.headline as Headline);
	const arrangement = $derived(params.arrangement as Arrangement);
	const count = $derived(Number(params.count));
	const style = $derived(params.cover as CoverStyle);
	const mixed = $derived(params.palette === 'mixed');
	const cta = $derived(params.cta as 'none' | 'link' | 'button');
	const center = $derived(params.align === 'center');

	const quiet = 'text-neutral/70';
	const micro = 'font-mono text-xs tracking-wider uppercase text-neutral/70';
	const rule = 'border-neutral-muted';
	const href = resolve('/blocks/generative');

	const order: CoverFill[] = ['primary', 'ink', 'muted'];
	const fillFor = (index: number): CoverFill => (mixed ? order[index % 3] : 'primary');
	const coverOf = (issue: Issue): CoverData => ({
		masthead: journal.name,
		number: `No. ${issue.number}`,
		season: issue.season,
		coverLine: issue.coverLine,
		subline: issue.subline,
		photo: issue.photo
	});
	const shown = $derived(issues.slice(0, count));
	// The fan stacks back to front, so the newest issue lands on top.
	const fanned = $derived(
		shown
			.map((issue, index) => ({ cover: coverOf(issue), fill: fillFor(index), art: index }))
			.reverse()
	);
	const lead = $derived(issues[0]);
	const backIssues = $derived(issues.slice(1, count));
</script>

{#snippet actions()}
	{#if cta === 'button'}
		<div class="gap-sm flex flex-wrap {center ? 'justify-center' : ''}">
			<Button {href} size={kit.step(0)} {...kit.action()} suffix={arrowRightIcon}>
				{coversCopy.primary}
			</Button>
			<Button {href} size={kit.step(0)} {...kit.quiet()}>{coversCopy.secondary}</Button>
		</div>
	{:else if cta === 'link'}
		<Button {href} size={kit.step(-1)} {...kit.quiet()} suffix={arrowRightIcon}>
			{coversCopy.secondary}
		</Button>
	{/if}
{/snippet}

{#snippet header(withActions: boolean)}
	<div
		class="{headline === 'h3' ? 'gap-lg' : 'gap-xl'} flex flex-col {center
			? 'items-center text-center'
			: 'items-start'}"
	>
		<span class={micro}>{coversCopy.label}</span>
		<Heading
			as="h2"
			class="gen-heading"
			size={headline}
			weight="bold"
			balanced
			align={center ? 'center' : 'left'}
		>
			{coversCopy.title}
		</Heading>
		<p class="max-w-2xl text-base text-balance {quiet}">{coversCopy.body}</p>
		{#if withActions && cta !== 'none'}
			<div class="pt-sm">{@render actions()}</div>
		{/if}
	</div>
{/snippet}

{#snippet caption(issue: Issue, middle = false)}
	<!-- Under a centred heading, a row's captions centre under their covers too. -->
	<div class="gap-xs flex flex-col {middle ? 'items-center text-center' : ''}">
		<a
			{href}
			class="font-medium text-balance decoration-1 underline-offset-4 outline-none hover:underline focus-visible:underline"
		>
			{issue.coverLine}
		</a>
		<span class={micro}>No. {issue.number} · {issue.season}</span>
	</div>
{/snippet}

<SectionShell {tone} {density} label="Issues">
	{#if arrangement === 'fanned'}
		<div class="gen-grid items-center">
			<div class="gen-col" style:--gen-span={5}>{@render header(true)}</div>
			<div class="gen-col" style:--gen-span={7} style:--gen-start={6}>
				<CoverFan covers={fanned} {style} />
			</div>
		</div>
	{:else if arrangement === 'row'}
		<div class="gen-flow">
			{@render header(true)}
			<ol
				class="issues-row gap-y-lg gap-x-[var(--gen-gutter)] {center
					? 'mx-auto'
					: ''} pb-sm flex w-full snap-x snap-mandatory overflow-x-auto @min-[48rem]/section:grid @min-[48rem]/section:snap-none @min-[48rem]/section:overflow-visible @min-[48rem]/section:pb-0"
				data-center={center || undefined}
				data-count={count}
				style:--count={count}
			>
				{#each shown as issue, index (issue.number)}
					<li
						class="gap-md flex w-[62%] shrink-0 snap-start flex-col @min-[48rem]/section:w-auto {count %
							2 ===
							1 && index === (count - 1) / 2
							? '@min-[48rem]/section:mb-layout-lg'
							: ''}"
					>
						<Cover cover={coverOf(issue)} {style} fill={fillFor(index)} art={index} />
						{@render caption(issue, center)}
					</li>
				{/each}
			</ol>
		</div>
	{:else if arrangement === 'shelf'}
		<div class="gen-flow">
			<div
				class="gap-lg flex flex-col {center
					? 'items-center'
					: '@min-[48rem]/section:flex-row @min-[48rem]/section:items-end @min-[48rem]/section:justify-between'}"
			>
				{@render header(false)}
				{#if cta !== 'none'}<div class="shrink-0">{@render actions()}</div>{/if}
			</div>
			<div class="pb-sm overflow-x-auto">
				<ol class="issues-shelf min-w-[34rem]" style:--rest={count - 1}>
					{#each shown as issue, index (issue.number)}
						<li class="issues-slot">
							<div class="issues-ledge">
								<Cover cover={coverOf(issue)} {style} fill={fillFor(index)} art={index} />
							</div>
							{@render caption(issue, center)}
						</li>
					{/each}
				</ol>
			</div>
		</div>
	{:else}
		<div class="gen-flow">
			<div class="gen-grid items-start">
				<div class="gen-col" style:--gen-span={5}>
					<Cover cover={coverOf(lead)} {style} fill={fillFor(0)} art={0} lifted />
				</div>
				<!-- Three groups: the heading, the contents with their action, the back issues. They sit a
				     layout step apart, wider than the steps inside them, so the contents never read as
				     part of the heading. -->
				<div class="gen-col gap-layout-md flex flex-col" style:--gen-span={6} style:--gen-start={7}>
					<div class="gap-lg flex flex-col items-start">
						<span class={micro}>{coversCopy.label}</span>
						<Heading
							as="h2"
							class="gen-heading"
							size={headline}
							weight="bold"
							balanced
							align="left"
						>
							{lead.coverLine}
						</Heading>
						<p class="text-base text-pretty {quiet}">
							No. {lead.number}, {lead.season}. {coversCopy.body}
						</p>
					</div>
					<div class="gap-lg flex flex-col items-start">
						<div class="gap-sm flex w-full flex-col">
							<p class={micro}>{coversCopy.inside}</p>
							<ol class="border-t border-b {rule}">
								{#each contents as entry (entry.page)}
									<li
										class="gap-lg py-md flex items-baseline justify-between border-t first:border-t-0 {rule}"
									>
										<span class="text-base font-medium text-pretty">{entry.title}</span>
										<span class="shrink-0 font-mono text-sm whitespace-nowrap tabular-nums {quiet}">
											p. {entry.page}
										</span>
									</li>
								{/each}
							</ol>
						</div>
						{#if cta !== 'none'}{@render actions()}{/if}
					</div>
					<div class="gap-md pt-lg flex flex-col border-t {rule}">
						<p class={micro}>{coversCopy.backIssues}</p>
						<ol class="issues-back">
							{#each backIssues as issue, index (issue.number)}
								<li class="gap-sm flex flex-col">
									<Cover cover={coverOf(issue)} {style} fill={fillFor(index + 1)} art={index + 1} />
									<a
										{href}
										class="font-mono text-xs tracking-wider uppercase decoration-1 underline-offset-4 outline-none hover:underline focus-visible:underline {quiet}"
									>
										No. {issue.number}
									</a>
								</li>
							{/each}
						</ol>
					</div>
				</div>
			</div>
		</div>
	{/if}
</SectionShell>

<style>
	@container section (min-width: 48rem) {
		.issues-row {
			grid-template-columns: repeat(var(--count), minmax(0, 1fr));
			align-items: end;
		}
		/* A centred row keeps a narrower measure under its heading; a row from the start takes the
		   full measure, so no empty band opens beside it. */
		.issues-row[data-center][data-count='3'] {
			max-width: 48rem;
		}
		.issues-row[data-center][data-count='4'] {
			max-width: 60rem;
		}
	}
	/* The shelf: the newest issue stands a little taller, and every cover rests on one rule. Each
	   slot's ledge reaches across the gutter after it, so the rule runs unbroken while every slot
	   keeps its full column (the back issues stand at one width); captions share the second row
	   through a subgrid. */
	.issues-shelf {
		display: grid;
		grid-template-columns: minmax(0, 1.35fr) repeat(var(--rest), minmax(0, 1fr));
		grid-template-rows: auto auto;
		column-gap: var(--gen-gutter);
		row-gap: var(--space-lg);
	}
	.issues-slot {
		display: grid;
		grid-row: 1 / span 2;
		grid-template-rows: subgrid;
	}
	.issues-ledge {
		align-self: end;
		margin-inline-end: calc(-1 * var(--gen-gutter));
		padding-inline-end: var(--gen-gutter);
		padding-bottom: var(--space-xs);
		border-bottom: 3px solid currentColor;
	}
	.issues-slot:last-child .issues-ledge {
		margin-inline-end: 0;
		padding-inline-end: 0;
	}
	.issues-back {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: var(--space-lg);
	}
</style>
