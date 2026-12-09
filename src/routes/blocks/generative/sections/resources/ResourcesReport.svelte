<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { TextInput } from 'entasis/text-input';
	import { checkCircleIcon } from 'entasis/icons/checkCircle';
	import { downloadSimpleIcon } from 'entasis/icons/downloadSimple';
	import { envelopeSimpleIcon } from 'entasis/icons/envelopeSimple';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { libraryHeader, report, reportStats, resources, type Resource } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'cover' | 'library' | 'stats');
	const style = $derived(params.cover as 'pattern' | 'photo' | 'type');
	const gated = $derived(params.gated === 'form');
	const pages = $derived(Boolean(params.pages));
	const start = $derived(params.side === 'start');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const href = resolve('/blocks/generative');
	const shelf = resources.reports;
	// Key numbers stay one step under the section heading, so the heading still leads.
	const statSize = $derived(params.headline === 'h3' ? 'text-xl' : 'text-2xl');
	let sent = $state(false);

	const lead: Resource = shelf[0];
	// Each pattern cover takes its own arrangement of token shapes, so a shelf never repeats.
	const shapes = [
		[
			'col-span-4 row-span-2 rounded-full bg-primary',
			'col-span-2 row-span-2 rounded-md bg-primary/40',
			'col-span-3 row-span-2 rounded-md bg-primary/20',
			'col-span-3 row-span-2 rounded-full bg-primary/70'
		],
		[
			'col-span-2 row-span-4 rounded-md bg-primary/70',
			'col-span-4 row-span-2 rounded-full bg-primary/25',
			'col-span-4 row-span-2 rounded-md bg-primary'
		],
		[
			'col-span-6 row-span-1 rounded-full bg-primary/30',
			'col-span-3 row-span-3 rounded-full bg-primary',
			'col-span-3 row-span-3 rounded-md bg-primary/50'
		],
		[
			'col-span-3 row-span-2 rounded-md bg-primary/40',
			'col-span-3 row-span-2 rounded-md bg-primary',
			'col-span-6 row-span-2 rounded-full bg-primary/20'
		]
	];
	const titleLines = (item: Resource, index: number) =>
		index === 0 ? report.coverTitle : [item.title];
</script>

{#snippet sheets(large: boolean)}
	{#if pages}
		<!-- Printed pages fanned behind the cover. -->
		<div
			aria-hidden="true"
			class="bg-surface border-neutral-muted absolute inset-0 rounded-md border shadow-sm {large
				? 'translate-x-5 translate-y-3 rotate-6'
				: 'translate-x-3 translate-y-2 rotate-3'}"
		></div>
		<div
			aria-hidden="true"
			class="bg-surface border-neutral-muted absolute inset-0 rounded-md border shadow-sm {large
				? 'translate-x-2.5 translate-y-1.5 rotate-3'
				: 'translate-x-1.5 translate-y-1 rotate-[1.5deg]'}"
		></div>
	{/if}
{/snippet}

{#snippet book(item: Resource, index: number, large: boolean)}
	<!-- Stacked under the copy on a phone, the lead cover stays a book in the hand rather than a
	     second, larger heading across the whole column. -->
	<div class="relative aspect-3/4 w-full {large ? 'max-w-60 @min-[48rem]/section:max-w-xs' : ''}">
		{@render sheets(large)}
		<div
			class="relative flex size-full flex-col overflow-hidden rounded-md shadow-xl {style === 'type'
				? 'bg-primary text-primary-contrast'
				: 'bg-surface text-neutral ring-neutral-muted ring-1'} {large ? 'p-xl' : 'p-lg'}"
		>
			{#if style === 'photo'}
				<img
					src={photoOf(item.cover.subject, item.cover.index)}
					alt=""
					aria-hidden="true"
					loading="lazy"
					class="absolute inset-0 size-full object-cover"
				/>
				<div
					aria-hidden="true"
					class="from-surface via-surface/95 absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t to-transparent"
				></div>
			{:else if style === 'pattern'}
				<div aria-hidden="true" class="gap-sm mb-lg grid flex-1 grid-cols-6 grid-rows-4">
					{#each shapes[index % shapes.length] as shape, shapeIndex (shapeIndex)}
						<div class={shape}></div>
					{/each}
				</div>
			{/if}
			<!-- The spine: a fold of light down the binding edge. -->
			<div
				aria-hidden="true"
				class="from-neutral/15 absolute inset-y-0 start-0 w-2 bg-linear-to-r to-transparent"
			></div>
			<div class="relative flex flex-1 flex-col {style === 'pattern' ? 'flex-none' : ''}">
				<span
					class="text-[0.625rem] font-semibold tracking-widest uppercase {style === 'type'
						? 'text-primary-contrast'
						: 'text-neutral/70'} {style === 'photo' ? 'mt-auto' : ''}"
				>
					{report.coverKicker}
				</span>
				{#if style === 'type'}
					<span
						aria-hidden="true"
						class="font-bold tracking-tighter tabular-nums {large
							? 'mt-lg text-6xl @min-[48rem]/section:text-7xl'
							: 'mt-md text-4xl'}"
					>
						{index === 0 ? report.coverYear : item.facts[1].slice(-4)}
					</span>
				{/if}
				<!-- The printed title is display type: in an editorial kit it takes the display face. -->
				<span
					class="gen-display font-semibold tracking-tight text-balance {style === 'type'
						? 'mt-auto'
						: 'mt-sm'} {large
						? 'text-2xl leading-tight @min-[48rem]/section:text-3xl'
						: 'text-lg leading-snug'}"
				>
					{#each titleLines(item, index) as line (line)}<span class="block">{line}</span>{/each}
				</span>
			</div>
		</div>
	</div>
{/snippet}

{#snippet stageView()}
	<!-- The cover stands in the section's card, or bare on the surface when cards are off. -->
	{#if cards === 'ghost'}
		<div class="p-layout-md relative flex h-full items-center justify-center">
			{@render book(lead, 0, true)}
		</div>
	{:else}
		<Card
			variant={cards}
			{density}
			class="h-full"
			theme={{ content: { base: 'flex flex-1 min-h-80 items-center justify-center p-layout-md' } }}
		>
			{@render book(lead, 0, true)}
		</Card>
	{/if}
{/snippet}

{#snippet shelfItem(item: Resource, index: number)}
	<!-- On a phone the shelf is a list: each cover shrinks to a thumbnail beside its text, drawn at a
	     fixed size and scaled down so the printed type keeps its proportions, instead of four covers
	     the height of the screen. From 36rem the covers stand above their text. -->
	<div
		class="gap-lg flex h-full items-start @min-[36rem]/section:flex-col @min-[36rem]/section:items-stretch"
	>
		<div
			class="@min-[36rem]/section:px-lg @min-[36rem]/section:pt-md relative aspect-3/4 w-24 shrink-0 transition-transform duration-300 group-hover:-translate-y-1 group-hover/card:-translate-y-1 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 motion-reduce:group-hover/card:translate-y-0 @min-[36rem]/section:aspect-auto @min-[36rem]/section:w-auto"
		>
			<div
				class="absolute start-0 top-0 w-48 origin-top-left scale-50 @min-[36rem]/section:static @min-[36rem]/section:grid @min-[36rem]/section:w-auto @min-[36rem]/section:scale-100 @min-[36rem]/section:place-items-center rtl:origin-top-right"
			>
				{@render book(item, index, false)}
			</div>
		</div>
		<!-- The file line sits on the card's floor, level across the shelf. -->
		<div class="gap-xs flex min-w-0 flex-1 flex-col self-stretch">
			<h3 class="text-base font-semibold tracking-tight text-balance">{item.title}</h3>
			<p class="text-neutral/70 text-sm text-pretty">{item.summary}</p>
			<span class="text-neutral/70 gap-xs pt-xs mt-auto inline-flex items-center text-xs">
				<span class="flex" aria-hidden="true">{@render downloadSimpleIcon()}</span>{item.badge} · {item
					.facts[0]}
			</span>
		</div>
	</div>
{/snippet}

{#snippet download()}
	{#if gated}
		{#if cards === 'ghost'}
			{@render sendForm()}
		{:else}
			<Card variant={cards} {density}>{@render sendForm()}</Card>
		{/if}
	{:else}
		<div class="gap-md flex flex-wrap items-center">
			<Button {href} size={kit.step(1)} prefix={downloadSimpleIcon} {...kit.action()}>
				{report.action}
			</Button>
			<Button {href} size={kit.step(1)} {...kit.quiet()}>Read the summary</Button>
		</div>
		<p class="text-neutral/70 text-xs">{report.file} · {report.updated}</p>
	{/if}
{/snippet}

{#snippet sendForm()}
	<form
		class="gap-sm flex flex-col"
		onsubmit={(event) => {
			event.preventDefault();
			sent = true;
		}}
	>
		<span class="text-sm font-medium">Where should we send it?</span>
		<div class="gap-sm flex flex-col @min-[30rem]/section:flex-row">
			<TextInput
				type="email"
				placeholder="you@company.com"
				prefix={envelopeSimpleIcon}
				size={kit.step(1)}
				class="min-w-0 flex-1"
				inputAttrs={{ 'aria-label': 'Work email', autocomplete: 'email' }}
			/>
			<Button type="submit" size={kit.step(1)} {...kit.action()}>{report.gated}</Button>
		</div>
		<p role="status" class="text-neutral/70 text-xs">
			{sent ? report.sent : `${report.file}. We send one follow-up, never more.`}
		</p>
	</form>
{/snippet}

{#snippet inside()}
	<ul class="gap-md flex flex-col">
		{#each report.inside as line (line)}
			<li class="gap-md flex items-start text-base">
				<span class="text-primary-readable mt-0.5 flex text-lg" aria-hidden="true">
					{@render checkCircleIcon()}
				</span>
				<span class="text-pretty">{line}</span>
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet stat(entry: { value: string; label: string })}
	<p class="gap-xs flex flex-col">
		<span class="font-semibold tracking-tight tabular-nums {statSize}">{entry.value}</span>
		<span class="text-neutral/70 text-sm text-pretty">{entry.label}</span>
	</p>
{/snippet}

{#snippet stats()}
	<!-- Four short numbers hold two across even on a phone, rather than a tower of four cards. -->
	<div class="grid grid-cols-2 gap-(--gen-gutter)">
		{#each reportStats as entry (entry.value)}
			{#if cards === 'ghost'}
				<div class="border-neutral-muted pt-lg border-t">{@render stat(entry)}</div>
			{:else}
				<Card variant={cards} density="compact">{@render stat(entry)}</Card>
			{/if}
		{/each}
	</div>
{/snippet}

<SectionShell {tone} {density} label="Report">
	{#if layout === 'library'}
		<div class="gen-flow">
			<div
				class="gap-lg flex flex-col items-start @min-[48rem]/section:flex-row @min-[48rem]/section:items-end @min-[48rem]/section:justify-between"
			>
				<SectionHeader
					class="max-w-2xl"
					headline={params.headline as Headline}
					eyebrow={libraryHeader.eyebrow}
					title={libraryHeader.title}
					body={libraryHeader.body}
				/>
				<Button {href} size={kit.step(0)} {...kit.quiet()}>Browse the library</Button>
			</div>
			<ul class="gen-items" data-cols="4">
				{#each shelf as item, index (item.title)}
					<li>
						{#if cards === 'ghost'}
							<a {href} class="group block h-full">{@render shelfItem(item, index)}</a>
						{:else}
							<Card
								{href}
								variant={cards}
								{density}
								class="h-full"
								theme={{ content: { base: 'flex flex-1 flex-col' } }}
							>
								{@render shelfItem(item, index)}
							</Card>
						{/if}
					</li>
				{/each}
			</ul>
		</div>
	{:else}
		<div class="gen-grid items-stretch">
			<div
				class="gen-col gap-xl flex flex-col justify-center"
				style:--gen-span={layout === 'stats' ? 7 : 6}
				style:--gen-start={start ? (layout === 'stats' ? 6 : 7) : 1}
				style:--gen-row={1}
			>
				<SectionHeader
					headline={params.headline as Headline}
					eyebrow={report.eyebrow}
					title={report.title}
					body={report.body}
				/>
				{#if layout === 'stats'}{@render stats()}{:else}{@render inside()}{/if}
				<div class="gap-md flex flex-col">{@render download()}</div>
			</div>
			<div
				class="gen-col"
				style:--gen-span={5}
				style:--gen-start={start ? 1 : 8}
				style:--gen-row={1}
			>
				{@render stageView()}
			</div>
		</div>
	{/if}
</SectionShell>
