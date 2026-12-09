<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { checkCircleIcon } from 'entasis/icons/checkCircle';
	import { fileLockIcon } from 'entasis/icons/fileLock';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import Seal from './Seal.svelte';
	import { complianceCopy, frameworks, statusLabels, type Framework } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Layout = 'grid' | 'row' | 'lattice';
	type Badge = 'seal' | 'logo' | 'pill';
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const count = $derived(Number(params.count));
	const badge = $derived(params.badge as Badge);
	const docs = $derived(params.docs === 'button');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const center = $derived(layout !== 'lattice' && params.align === 'center');
	const onBrand = $derived(tone === 'brand');
	const shown = $derived(frameworks.slice(0, count));

	const bare = $derived(cards === 'ghost' || layout === 'lattice');
	const brandInk = $derived(onBrand && bare);
	const quiet = $derived(brandInk ? 'text-primary-contrast' : 'text-neutral/70');
	const rule = $derived(onBrand ? 'border-primary-contrast/25' : 'border-neutral-muted');
	const tile = $derived(
		brandInk
			? 'bg-primary-contrast/15 text-primary-contrast'
			: tone === 'tint' && bare
				? 'bg-surface text-primary-muted-readable'
				: 'bg-primary-muted text-primary-muted-readable'
	);
	const pill = $derived(
		brandInk
			? 'border border-primary-contrast/40'
			: tone === 'tint' && bare
				? 'bg-surface'
				: 'border border-neutral-muted'
	);
	// A cross marks a joint inside the lattice: the bottom-end corner of every cell that is neither
	// in the last column nor in the last row. Six cells run two across, then three.
	const joint = (index: number) =>
		count === 4
			? index === 0
				? ''
				: 'hidden'
			: index === 0
				? ''
				: index === 1
					? 'hidden @min-[36rem]/section:block'
					: index === 2
						? '@min-[36rem]/section:hidden'
						: 'hidden';
	const lattice: Record<number, string> = {
		4: 'grid-cols-2',
		6: 'grid-cols-2 @min-[36rem]/section:grid-cols-3'
	};
	const across = $derived(count === 4 ? 4 : 3);
	// Row cells for carded badges: wide framework lockups take a column each on a phone.
	const rowCells = $derived(
		count === 6
			? 'grid-cols-2 @min-[36rem]/section:grid-cols-3 @min-[56rem]/section:grid-cols-6'
			: badge === 'logo'
				? 'grid-cols-1 @min-[36rem]/section:grid-cols-2 @min-[48rem]/section:grid-cols-4'
				: 'grid-cols-2 @min-[48rem]/section:grid-cols-4'
	);
	const micro = 'font-mono text-xs tracking-wide uppercase';
</script>

{#snippet mark(framework: Framework, large = false, stacked = false)}
	{#if badge === 'seal'}
		<Seal {framework} onBrand={brandInk} size={large ? 'large' : 'normal'} />
	{:else if badge === 'logo'}
		<!-- A lattice cell is narrow: there the lockup stacks its tile over the name. -->
		<span class="flex items-center {stacked ? 'gap-sm flex-col' : 'gap-md'}">
			<span
				class="grid size-12 shrink-0 place-items-center rounded-lg text-2xl {tile}"
				aria-hidden="true"
			>
				{@render framework.icon()}
			</span>
			<span
				class="flex flex-col leading-tight {stacked
					? 'items-center text-center'
					: 'items-start text-start'}"
			>
				<span class="text-base font-bold tracking-tight">{framework.code} {framework.sub}</span>
				<span class="{micro} {quiet}">{framework.body}</span>
			</span>
		</span>
	{:else}
		<span
			class="gap-sm px-lg flex h-10 items-center rounded-full text-sm font-semibold whitespace-nowrap {pill}"
		>
			<span class="leading-none {brandInk ? '' : 'text-primary-readable'}" aria-hidden="true">
				{@render checkCircleIcon()}
			</span>
			{framework.name}
		</span>
	{/if}
{/snippet}

{#snippet detail(framework: Framework)}
	<!-- The status closes the item at its foot, so the lines of a row share one baseline. -->
	<div class="gap-xs flex flex-1 flex-col {center ? 'items-center' : ''}">
		{#if badge === 'seal'}
			<span class="text-base font-semibold">{framework.name}</span>
		{/if}
		<p class="text-sm text-pretty {quiet}">{framework.description}</p>
		<!-- The status and its detail take a line each: run together they wrap in some cells of a row
		     and not in others. -->
		<span class="pt-sm mt-auto flex flex-col text-sm {center ? 'items-center' : 'items-start'}">
			<span class="gap-xs inline-flex items-center font-medium">
				<span
					class="flex leading-none {brandInk ? '' : 'text-primary-readable'}"
					aria-hidden="true"
				>
					{@render checkCircleIcon()}
				</span>{statusLabels[framework.status]}
			</span>
			<span class={quiet}>{framework.detail}</span>
		</span>
	</div>
{/snippet}

{#snippet docsAction()}
	{#if docs}
		<div class="gap-md flex flex-wrap items-center {center ? 'justify-center' : ''}">
			<Button
				href={resolve('/blocks/generative')}
				size={kit.step(0)}
				prefix={fileLockIcon}
				{...kit.action(onBrand)}
			>
				{complianceCopy.docs}
			</Button>
			<a
				href={resolve('/blocks/generative')}
				class="gap-xs inline-flex items-center text-sm font-medium underline-offset-4 hover:underline {quiet}"
			>
				{complianceCopy.trustCenter}<span aria-hidden="true">{@render arrowRightIcon()}</span>
			</a>
		</div>
	{/if}
{/snippet}

{#snippet header(align: 'start' | 'center')}
	<SectionHeader
		{align}
		headline={params.headline as Headline}
		eyebrow={complianceCopy.eyebrow}
		title={complianceCopy.title}
		body={complianceCopy.body}
		{onBrand}
	/>
{/snippet}

<SectionShell {tone} {density} label="Compliance">
	{#if layout === 'lattice'}
		<div class="gen-grid items-center">
			<div class="gen-col gap-layout-md flex flex-col items-start" style:--gen-span={5}>
				{@render header('start')}
				{@render docsAction()}
			</div>
			<div class="gen-col" style:--gen-span={6} style:--gen-start={7}>
				<!-- A hairline lattice: each cell rules its end and bottom edge, the frame clips the outer
				     ones, and a cross marks every inner joint. -->
				<div class="relative overflow-hidden border-y {rule}">
					<ul aria-label="Certifications" class="-me-px -mb-px grid {lattice[count]}">
						{#each shown as framework, index (framework.id)}
							<li
								class="gap-md py-layout-md px-lg relative flex flex-col items-center border-e border-b text-center {rule}"
							>
								{@render mark(framework, count === 4, true)}
								{#if badge === 'seal'}
									<span class="text-sm font-semibold">{framework.name}</span>
								{/if}
								<span class="text-sm {quiet}">{framework.detail}</span>
								<!-- Nine pixels across, centred on the 1px rules the cell draws at its end and foot. -->
								<span
									class="absolute -end-[4px] -bottom-[4px] z-10 size-[9px] {joint(index)} {quiet}"
									aria-hidden="true"
								>
									<span class="absolute inset-x-0 top-[4px] h-px bg-current"></span>
									<span class="absolute inset-y-0 start-[4px] w-px bg-current"></span>
								</span>
							</li>
						{/each}
					</ul>
				</div>
			</div>
		</div>
	{:else if layout === 'row'}
		<div class="gen-flow {center ? 'items-center' : ''}">
			{@render header(center ? 'center' : 'start')}
			<!-- Carded badges share the row in equal cells, so the cards line up with the content
			     edges; bare badges pack from the start edge or gather in the middle. -->
			<ul
				aria-label="Certifications"
				class="w-full {bare
					? `gap-x-layout-md gap-y-lg flex flex-wrap items-center ${center ? 'justify-center' : ''}`
					: `grid gap-(--gen-gutter) ${rowCells}`}"
			>
				{#each shown as framework (framework.id)}
					<li class="flex flex-col items-center">
						{#if bare}
							<span class="gap-sm flex flex-col items-center">
								{@render mark(framework)}
								{#if badge === 'seal'}<span class="text-sm font-medium">{framework.name}</span>{/if}
							</span>
						{:else}
							<Card variant={cards} density="compact" class="w-full">
								<span class="gap-sm flex flex-col items-center">
									{@render mark(framework)}
									{#if badge === 'seal'}<span class="text-sm font-medium">
											{framework.name}
										</span>{/if}
								</span>
							</Card>
						{/if}
					</li>
				{/each}
			</ul>
			{@render docsAction()}
		</div>
	{:else}
		<div class="gen-flow">
			{@render header(center ? 'center' : 'start')}
			<ul aria-label="Certifications" class="gen-items" data-cols={across}>
				{#each shown as framework (framework.id)}
					<li class="min-w-0">
						{#if bare}
							<div
								class="gap-lg flex h-full flex-col {center
									? 'items-center text-center'
									: 'items-start'}"
							>
								{@render mark(framework)}
								{@render detail(framework)}
							</div>
						{:else}
							<Card
								variant={cards}
								{density}
								class="h-full"
								theme={{ content: { base: 'flex flex-1 flex-col' } }}
							>
								<div
									class="gap-lg flex h-full flex-col {center
										? 'items-center text-center'
										: 'items-start'}"
								>
									{@render mark(framework)}
									{@render detail(framework)}
								</div>
							</Card>
						{/if}
					</li>
				{/each}
			</ul>
			{@render docsAction()}
		</div>
	{/if}
</SectionShell>
