<script lang="ts">
	import { resolve } from '$app/paths';
	import { Accordion } from 'entasis/accordion';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Chip } from 'entasis/chip';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { checkIcon } from 'entasis/icons/check';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import { headerOf, offersOf, type Offer } from './copy.js';
	import { offerIcons } from './offerIcons.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Layout = 'grid' | 'rows' | 'table' | 'accordion';
	type Detail = 'checks' | 'tags' | 'price' | 'deliverables';
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const detail = $derived(params.detail as Detail);
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const center = $derived(params.align === 'center');
	const offers = $derived(offersOf(params.subject));
	const copy = $derived(headerOf(params.subject));
	const industries = $derived(params.subject === 'industries');
	const href = resolve('/blocks/generative');

	// The icon tile steps off what it sits on: a tint band takes the base surface.
	const tile = $derived(
		tone === 'tint' ? 'bg-surface text-neutral' : 'bg-primary-muted text-primary-muted-readable'
	);
	const tick = $derived(tone === 'tint' ? 'text-neutral' : 'text-primary-readable');
	const figureLabel = $derived(industries ? 'Teams on Meridian' : 'Starting at');
	const rowPad = $derived(
		density === 'compact' ? 'py-lg' : density === 'comfortable' ? 'py-layout-md' : 'py-xl'
	);
	const accordionVariant = $derived(
		cards === 'solid' ? 'card' : cards === 'outline' ? 'outline' : 'classic'
	);
	const accordionItems = $derived(offers.map((offer) => ({ ...offer, id: offer.title })));
</script>

{#snippet icon(offer: Offer, size = 'size-10')}
	{#if params.icon}
		<span
			class="grid shrink-0 place-items-center rounded-md *:size-3/5 {size} {tile}"
			aria-hidden="true"
		>
			{@render offerIcons[offer.icon]()}
		</span>
	{/if}
{/snippet}

{#snippet detailBlock(offer: Offer, centered = false)}
	{#if detail === 'checks'}
		<ul class="gap-sm flex flex-col {centered ? 'mx-auto w-fit text-start' : ''}">
			{#each offer.checks as check (check)}
				<!-- The tick centres on the first line, so a wrapped item keeps it beside its start. -->
				<li class="gap-sm flex items-start text-sm">
					<span class="flex h-lh shrink-0 items-center {tick}" aria-hidden="true">
						{@render checkIcon()}
					</span><span class="self-baseline">{check}</span>
				</li>
			{/each}
		</ul>
	{:else if detail === 'tags'}
		<span class="gap-xs flex flex-wrap {centered ? 'justify-center' : ''}">
			{#each offer.tags as tag (tag)}
				<Chip size={kit.step(-1)} variant="outline" color="neutral">{tag}</Chip>
			{/each}
		</span>
	{:else if detail === 'price'}
		<span
			class="gap-md pt-md border-neutral-muted flex items-end justify-between border-t {centered
				? 'flex-col items-center'
				: ''}"
		>
			<span class="flex flex-col {centered ? 'items-center' : ''}">
				<span class="text-neutral/70 text-xs">{figureLabel}</span>
				<span class="text-lg font-semibold tracking-tight tabular-nums">{offer.price}</span>
			</span>
			<span class="text-neutral/70 text-sm">{offer.duration}</span>
		</span>
	{:else}
		<div class="gap-sm flex flex-col {centered ? 'items-center' : ''}">
			<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase">
				{industries ? 'Built in' : 'You leave with'}
			</span>
			<ol class="gap-xs flex flex-col {centered ? 'w-fit text-start' : ''}">
				{#each offer.deliverables as item, index (item)}
					<li class="gap-sm flex items-baseline text-sm">
						<span class="text-neutral/70 font-mono text-xs tabular-nums" aria-hidden="true">
							{String(index + 1).padStart(2, '0')}
						</span>{item}
					</li>
				{/each}
			</ol>
		</div>
	{/if}
{/snippet}

{#snippet gridOffer(offer: Offer)}
	<div class="gap-lg flex flex-1 flex-col {center ? 'items-center text-center' : ''}">
		{@render icon(offer)}
		<div class="gap-xs flex flex-col">
			<h3 class="text-base font-semibold tracking-tight text-balance">{offer.title}</h3>
			<p class="text-neutral/70 text-sm text-pretty">{offer.body}</p>
		</div>
		<div class="mt-auto w-full">{@render detailBlock(offer, center)}</div>
	</div>
{/snippet}

{#snippet header()}
	<SectionHeader
		align={center ? 'center' : 'start'}
		headline={params.headline as Headline}
		eyebrow={copy.eyebrow}
		title={copy.title}
		body={copy.body}
	/>
{/snippet}

{#snippet headerRow()}
	{#if center}
		<!-- Centred: the link closes the heading group on the same axis. -->
		<div class="gap-lg flex flex-col items-center">
			{@render header()}
			<Button {href} size={kit.step(0)} {...kit.quiet()} suffix={arrowRightIcon}>
				{copy.link}
			</Button>
		</div>
	{:else}
		<!-- On a phone the link closes the heading group at the group's own gap. -->
		<div class="gen-grid items-end" style:row-gap="var(--space-lg)">
			<div class="gen-col" style:--gen-span={8}>{@render header()}</div>
			<div
				class="gen-col flex @min-[48rem]/section:justify-end"
				style:--gen-span={4}
				style:--gen-start={9}
			>
				<Button {href} size={kit.step(0)} {...kit.quiet()} suffix={arrowRightIcon}>
					{copy.link}
				</Button>
			</div>
		</div>
	{/if}
{/snippet}

<SectionShell {tone} {density} label={industries ? 'Industries' : 'Services'}>
	<div class="gen-flow">
		{#if layout !== 'accordion'}{@render headerRow()}{/if}

		{#if layout === 'grid'}
			<ul class="gen-items" data-cols="3">
				{#each offers as offer (offer.title)}
					<li class="flex">
						{#if cards === 'ghost'}
							<!-- Bare offers share the heading's start edge: no card inset. -->
							<div class="flex w-full flex-col">{@render gridOffer(offer)}</div>
						{:else}
							<Card
								variant={cards}
								{density}
								class="w-full"
								theme={{ content: { base: 'flex flex-1 flex-col' } }}
							>
								{@render gridOffer(offer)}
							</Card>
						{/if}
					</li>
				{/each}
			</ul>
		{:else if layout === 'rows'}
			<ul class="border-neutral-muted border-t">
				{#each offers as offer, index (offer.title)}
					<!-- Baselines: the number and the title share one, and the story's first line sits on it;
					     the title box is at least the icon's height so the icon centres on its first line. -->
					<li
						class="gen-grid border-neutral-muted items-baseline border-b {rowPad}"
						style:row-gap="var(--space-lg)"
					>
						<div class="gen-col gap-lg flex items-center" style:--gen-span={5}>
							<span
								class="text-neutral/70 w-8 shrink-0 self-baseline font-mono text-xs tabular-nums"
							>
								{String(index + 1).padStart(2, '0')}
							</span>
							{@render icon(offer)}
							<h3
								class="flex items-center self-baseline text-xl font-semibold tracking-tight text-balance {params.icon
									? 'min-h-10'
									: ''}"
							>
								{offer.title}
							</h3>
						</div>
						<div class="gen-col gap-lg flex flex-col" style:--gen-span={6} style:--gen-start={7}>
							<p class="text-neutral/70 text-base text-pretty">{offer.body}</p>
							{@render detailBlock(offer)}
						</div>
					</li>
				{/each}
			</ul>
		{:else if layout === 'table'}
			<div class="overflow-x-auto">
				<table class="w-full border-collapse text-start">
					<thead>
						<tr
							class="border-neutral-muted text-neutral/70 border-b text-start font-mono text-xs tracking-widest uppercase"
						>
							<th scope="col" class="pb-sm pe-lg text-start font-normal">
								{industries ? 'Industry' : 'Service'}
							</th>
							<th
								scope="col"
								class="pb-sm pe-lg text-start font-normal @max-[48rem]/section:hidden"
							>
								{industries ? 'How teams plan' : 'What it is'}
							</th>
							<th scope="col" class="pb-sm text-start font-normal">
								{detail === 'price'
									? figureLabel
									: detail === 'tags'
										? 'Focus'
										: detail === 'checks'
											? 'Includes'
											: 'Deliverables'}
							</th>
						</tr>
					</thead>
					<tbody>
						{#each offers as offer (offer.title)}
							<tr class="border-neutral-muted border-b align-baseline">
								<th scope="row" class="{rowPad} pe-lg text-start font-normal">
									<!-- A wrapped title keeps its icon beside the first line. -->
									<span class="gap-md flex items-start">
										{@render icon(offer, 'size-8')}
										<span
											class="flex items-center self-baseline text-base font-semibold tracking-tight {params.icon
												? 'min-h-8'
												: ''}"
										>
											{offer.title}
										</span>
									</span>
								</th>
								<td
									class="{rowPad} pe-lg text-neutral/70 max-w-md text-sm text-pretty @max-[48rem]/section:hidden"
								>
									{offer.body}
								</td>
								<td class="{rowPad} text-sm">
									{#if detail === 'price'}
										<span class="flex flex-col">
											<span class="font-semibold tabular-nums">{offer.price}</span>
											<span class="text-neutral/70">{offer.duration}</span>
										</span>
									{:else if detail === 'tags'}
										<span class="gap-xs flex flex-wrap">
											{#each offer.tags as tag (tag)}
												<Chip size={kit.step(-1)} variant="outline" color="neutral">{tag}</Chip>
											{/each}
										</span>
									{:else}
										<ul class="gap-xs flex flex-col">
											{#each (detail === 'checks' ? offer.checks : offer.deliverables).slice(0, 2) as line (line)}
												<li class="gap-sm flex items-start">
													<span class="flex h-lh shrink-0 items-center {tick}" aria-hidden="true">
														{@render checkIcon()}
													</span><span class="self-baseline">{line}</span>
												</li>
											{/each}
										</ul>
									{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{:else}
			<!-- The heading holds the start columns; the offers open one at a time beside it. -->
			<div class="gen-grid">
				<div class="gen-col gap-lg flex flex-col items-start" style:--gen-span={5}>
					{@render header()}
					<Button
						{href}
						size={kit.step(0)}
						class={kit.flush(kit.step(0))}
						{...kit.quiet()}
						suffix={arrowRightIcon}
					>
						{copy.link}
					</Button>
				</div>
				<div class="gen-col" style:--gen-span={7} style:--gen-start={6}>
					<Accordion
						items={accordionItems}
						variant={accordionVariant}
						splitted={cards !== 'ghost'}
						size={kit.step(0)}
						{density}
						headingLevel={3}
						defaultValue={[accordionItems[0].id]}
						theme={{ trigger: { base: 'items-center' }, iconWrapper: { base: 'translate-y-0' } }}
					>
						{#snippet title({ item: offer })}
							<span class="gap-md flex items-center">
								{@render icon(offer, 'size-8')}
								<span class="text-base font-semibold tracking-tight">{offer.title}</span>
							</span>
						{/snippet}
						{#snippet content({ item: offer })}
							<div class="gap-lg pb-sm flex flex-col">
								<p class="text-neutral/70 text-sm text-pretty">{offer.body}</p>
								{@render detailBlock(offer)}
							</div>
						{/snippet}
					</Accordion>
				</div>
			</div>
		{/if}
	</div>
</SectionShell>
