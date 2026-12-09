<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Chip } from 'entasis/chip';
	import { SegmentedControl } from 'entasis/segmented-control';
	import { checkIcon } from 'entasis/icons/check';
	import { minusIcon } from 'entasis/icons/minus';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import { compareGroups, comparePlans, threePlans } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const corner = $derived(params.layout === 'corner');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'solid');
	const planIndices = $derived(Number(params.plans) === 4 ? [0, 1, 2, 3] : threePlans);
	const plans = $derived(planIndices.map((index) => comparePlans[index]));
	// The recommended plan is Team, the second column, whatever the count.
	const featuredIndex = $derived(params.featured ? 1 : -1);
	const iconsOnly = $derived(params.cells === 'icons');
	const notes = $derived(params.cells === 'notes');
	// A long matrix keeps its plan row in view while the rows scroll under it.
	const sticky = $derived(Number(params.groups) >= 3);
	// Checks only keeps the rows every shown plan answers with yes or no; a group left empty drops.
	const groups = $derived(
		compareGroups
			.slice(0, Number(params.groups))
			.map((group) => ({
				title: group.title,
				rows: group.rows
					.map((row) => ({ ...row, values: planIndices.map((index) => row.values[index]) }))
					.filter((row) => !iconsOnly || row.values.every((value) => typeof value === 'boolean'))
			}))
			.filter((group) => group.rows.length > 0)
	);

	// On a phone the matrix shows one plan beside the features; the switcher picks which.
	let chosen = $state<string | null>(null);
	const active = $derived(
		chosen && plans.some((plan) => plan.name === chosen)
			? chosen
			: plans[Math.max(featuredIndex, 0)].name
	);

	// A sticky header paints the surface it sits on, so rows scrolling under it stay hidden.
	const toneSurface: Record<Tone, string> = {
		plain: 'bg-surface',
		muted: 'bg-surface-recessed',
		tint: 'bg-primary-muted',
		inverse: 'bg-surface',
		brand: 'bg-primary'
	};
	// On a raised card it also takes the card's dark-mode tonal tint, drawn as the same inset shadow.
	const headSurface = $derived(
		cards === 'solid'
			? 'bg-surface-raised shadow-[inset_0_0_0_9999px_var(--elevation-tint-2)]'
			: toneSurface[tone]
	);
	const cellPad = $derived(
		density === 'compact' ? 'py-sm' : density === 'comfortable' ? 'py-lg' : 'py-md'
	);
	const wash = 'bg-primary-muted/45';

	/** Cells of plans other than the chosen one fold away below the section breakpoint. */
	const fold = (index: number) =>
		plans[index].name === active ? '' : '@max-[48rem]/section:hidden';
	const colWash = (index: number) => (index === featuredIndex ? wash : '');
</script>

{#snippet value(cell: string | boolean, featured: boolean)}
	<!-- Every answer sits in a check's 24px line box, so text, check and dash rows share one height
	     and a dash centres on the checks above it. -->
	{#if typeof cell === 'string'}
		<span class="flex min-h-6 items-center text-sm font-medium">{cell}</span>
	{:else if cell}
		<span
			class="grid size-6 place-items-center rounded-full text-sm {featured
				? 'bg-primary text-primary-contrast'
				: 'bg-primary-muted text-primary-muted-readable'}"
			role="img"
			aria-label="Included"
		>
			{@render checkIcon()}
		</span>
	{:else}
		<span
			class="text-neutral/35 grid size-6 place-items-center text-sm"
			role="img"
			aria-label="Not included"
		>
			{@render minusIcon()}
		</span>
	{/if}
{/snippet}

{#snippet header(align: 'start' | 'center', headline: Headline)}
	<SectionHeader
		{align}
		{headline}
		title="Compare every plan, line by line."
		body="Start free, then add what your team grows into. Every paid plan starts with two weeks free."
	/>
{/snippet}

{#snippet matrix()}
	<!-- Fixed layout: every plan column takes the same width whatever its price or badge. -->
	<table class="w-full table-fixed border-separate border-spacing-0 text-start">
		<caption class="sr-only">Plans compared feature by feature</caption>
		<thead>
			<tr>
				<th
					scope="col"
					class="pe-lg pt-lg pb-lg text-start align-bottom font-normal {sticky
						? `sticky top-0 z-10 ${headSurface}`
						: ''} w-[55%] @min-[48rem]/section:w-[30%]"
				>
					{#if corner}
						<div class="@max-[48rem]/section:hidden">
							{@render header('start', 'h3')}
						</div>
						<span class="sr-only @min-[48rem]/section:hidden">Feature</span>
					{:else}
						<span class="text-neutral/70 text-xs">Prices in USD, before tax</span>
					{/if}
				</th>
				{#each plans as plan, index (plan.name)}
					{@const featured = index === featuredIndex}
					<!-- A 1px cell height lets the inner block fill the whole cell, so the highlighted wash
					     starts at the row top beside a taller corner heading, and every plan name lines up
					     with that heading. -->
					<th
						scope="col"
						class="h-px p-0 text-start align-top font-normal {fold(index)} {sticky
							? `sticky top-0 z-10 ${headSurface}`
							: ''}"
					>
						<div
							class="gap-md px-md pb-lg pt-lg flex h-full flex-col rounded-t-lg {featured
								? wash
								: ''}"
						>
							<div class="gap-xs flex min-h-6 flex-wrap items-center justify-between">
								<span class="text-base font-semibold">{plan.name}</span>
								{#if featured}
									<Chip
										size="small"
										variant="solid"
										color={kit.accent === 'neutral' ? 'neutral' : 'primary'}
									>
										Popular
									</Chip>
								{/if}
							</div>
							<div class="flex flex-col">
								<span class="text-3xl font-bold tracking-tight tabular-nums">{plan.price}</span>
								<span class="text-neutral/70 text-xs">{plan.cadence}</span>
							</div>
							<Button
								href={resolve('/blocks/generative')}
								size={kit.step(-1)}
								fullWidth
								{...featured ? kit.action() : kit.quiet()}
							>
								{plan.cta}
							</Button>
						</div>
					</th>
				{/each}
			</tr>
		</thead>
		{#each groups as group (group.title)}
			<tbody>
				<tr>
					<th
						scope="colgroup"
						class="pt-xl pb-sm border-neutral-muted border-b text-start font-normal"
					>
						<span class="text-neutral/70 font-mono text-xs font-medium tracking-widest uppercase">
							{group.title}
						</span>
					</th>
					{#each plans as plan, index (plan.name)}
						<td class="border-neutral-muted border-b {fold(index)} {colWash(index)}"></td>
					{/each}
				</tr>
				{#each group.rows as row (row.feature)}
					<tr>
						<th
							scope="row"
							class="border-neutral-muted pe-lg border-b text-start font-normal {cellPad}"
						>
							<span class="block text-sm font-medium">{row.feature}</span>
							{#if notes && row.hint}
								<span class="text-neutral/70 block text-xs text-pretty">{row.hint}</span>
							{/if}
						</th>
						{#each row.values as cell, index (index)}
							<td
								class="border-neutral-muted px-md border-b align-middle {cellPad} {fold(
									index
								)} {colWash(index)}"
							>
								{@render value(cell, index === featuredIndex)}
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		{/each}
		{#if featuredIndex >= 0}
			<!-- The highlighted column closes with the rounded foot of its wash. -->
			<tbody aria-hidden="true">
				<tr>
					<td class="h-[var(--space-md)] p-0"></td>
					{#each plans as plan, index (plan.name)}
						<td
							class="h-[var(--space-md)] p-0 {fold(index)} {index === featuredIndex
								? `${wash} rounded-b-lg`
								: ''}"
						></td>
					{/each}
				</tr>
			</tbody>
		{/if}
	</table>
{/snippet}

<SectionShell {tone} {density} label="Compare plans">
	<div class="gen-flow">
		{#if corner}
			<div class="@min-[48rem]/section:hidden">
				{@render header('start', 'h3')}
			</div>
		{:else}
			{@render header(params.align === 'center' ? 'center' : 'start', params.headline as Headline)}
		{/if}
		<!-- The switcher's recessed track would vanish on a muted band: it lifts to the base surface. -->
		<div
			class="@min-[48rem]/section:hidden"
			style:--segmented-fill={tone === 'muted' ? 'var(--color-surface)' : undefined}
		>
			<SegmentedControl
				label="Plan shown"
				size={kit.size}
				class="w-full [&>button]:flex-1"
				items={plans.map((plan) => ({ value: plan.name, label: plan.name }))}
				value={active}
				onValueChange={(value) => (chosen = value)}
			/>
		</div>
		{#if cards === 'ghost'}
			{@render matrix()}
		{:else}
			<Card variant={cards} elevation={2} {density} class="text-neutral">
				{@render matrix()}
			</Card>
		{/if}
	</div>
</SectionShell>
