<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Chip } from 'entasis/chip';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import ReleaseVignette from './ReleaseVignette.svelte';
	import { changeKinds, changelogHeader, releases, type ChangeKind, type Release } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'grid' | 'list' | 'featured');
	const columns = $derived(Number(params.columns));
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const dots = $derived(params.category === 'dots');
	const shot = $derived(params.media === 'shot');
	const byDate = $derived(params.stamp === 'date');
	const center = $derived(params.align === 'center');
	const href = resolve('/blocks/generative');
	// Beside a lead with no picture, two more releases match its height; three would stretch it
	// and leave a band of empty card above its footer.
	const items = $derived(
		releases.slice(
			0,
			layout === 'grid' ? (columns === 2 ? 4 : 3) : layout === 'list' ? 3 : shot ? 4 : 3
		)
	);
	const dotInk: Record<string, string> = {
		success: 'bg-success',
		info: 'bg-info',
		warning: 'bg-warning'
	};
	// A lead card takes a feature's title; three cards across take the house step for a row of three.
	const titleSize = (lead: boolean) =>
		lead ? 'text-xl' : layout === 'grid' && columns === 3 ? 'text-base' : 'text-lg';
	const kindsOf = (release: Release) =>
		[...new Set(release.changes.map((change) => change.kind))] as ChangeKind[];
	const month = (release: Release) => release.dateLabel.split(' ')[0];
	const day = (release: Release) => release.dateLabel.split(' ')[1].replace(',', '');
	// The date tile steps off the card it sits on.
	const tileSurface = $derived(
		cards === 'soft' ? 'bg-surface' : 'bg-primary-muted text-primary-muted-readable'
	);
	// Primary ink falls under 4.5:1 on a soft card or a bare tint band; it steps to readable ink there.
	const linkInk = $derived(
		cards === 'soft'
			? 'text-neutral'
			: tone === 'tint' && cards === 'ghost'
				? 'text-primary-muted-readable'
				: 'text-primary-readable'
	);
</script>

{#snippet stamp(release: Release)}
	{#if byDate}
		<div class="gap-md flex items-center">
			<span
				class="grid size-12 shrink-0 place-content-center rounded-md text-center leading-none {tileSurface}"
			>
				<span class="text-[0.625rem] font-semibold tracking-wide uppercase">{month(release)}</span>
				<span class="text-lg font-semibold tabular-nums">{day(release)}</span>
			</span>
			<span class="text-neutral/70 font-mono text-xs">Version {release.version}</span>
		</div>
	{:else}
		<div class="gap-md flex flex-wrap items-center">
			<Chip size={kit.step(-1)} variant={kit.chip} color={kit.accent}>v{release.version}</Chip>
			<time
				datetime={release.date}
				class="text-neutral/70 font-mono text-xs tracking-wide uppercase"
			>
				{release.dateLabel}
			</time>
		</div>
	{/if}
{/snippet}

{#snippet kinds(release: Release)}
	<ul class="gap-x-md gap-y-xs flex flex-wrap items-center" aria-label="Kinds of change">
		{#each kindsOf(release) as kind (kind)}
			{@const entry = changeKinds[kind]}
			<li class="flex">
				{#if dots}
					<span class="gap-xs inline-flex items-center text-xs font-medium">
						<span class="size-2 rounded-full {dotInk[entry.color]}" aria-hidden="true"></span>
						{entry.label}
					</span>
				{:else}
					<Chip size="small" variant="soft" color={entry.color}>{entry.label}</Chip>
				{/if}
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet more()}
	<span class="gap-xs inline-flex items-center text-sm font-medium {linkInk}">
		Read the notes <span aria-hidden="true">{@render arrowRightIcon()}</span>
	</span>
{/snippet}

{#snippet body(release: Release, lead: boolean)}
	<div class="gap-lg flex flex-1 flex-col">
		<!-- The stamp heads its title a step closer than the footer sits to the copy. -->
		<div class="gap-md flex flex-col">
			{@render stamp(release)}
			<div class="gap-sm flex flex-col">
				<h3 class="font-semibold tracking-tight text-balance {titleSize(lead)}">
					{release.title}
				</h3>
				<p class="text-neutral/70 text-sm text-pretty {lead ? '' : 'line-clamp-3'}">
					{release.summary}
				</p>
			</div>
		</div>
		{#if lead}
			<ul class="gap-xs flex flex-col text-sm">
				{#each release.changes.slice(0, 3) as change (change.text)}
					<li class="gap-sm flex items-start">
						<span
							class="mt-1.5 size-1.5 shrink-0 rounded-full {dotInk[changeKinds[change.kind].color]}"
							aria-hidden="true"
						></span>
						<span class="text-pretty">{change.text}</span>
					</li>
				{/each}
			</ul>
		{/if}
		<div class="gap-md pt-xs mt-auto flex flex-wrap items-center justify-between">
			{@render kinds(release)}
			{@render more()}
		</div>
	</div>
{/snippet}

{#snippet card(release: Release, lead: boolean)}
	<Card
		{href}
		variant={cards}
		{density}
		class="text-neutral h-full overflow-hidden"
		theme={{ content: { base: 'flex flex-1 flex-col' } }}
	>
		<div class="gap-lg flex flex-1 flex-col">
			{#if shot}
				<ReleaseVignette kind={release.vignette} {tone} compact={!lead} />
			{/if}
			{@render body(release, lead)}
		</div>
	</Card>
{/snippet}

{#snippet compact(release: Release)}
	<div class="gap-md flex flex-col">
		{@render stamp(release)}
		<h3 class="text-base font-semibold tracking-tight text-balance">{release.title}</h3>
		{@render kinds(release)}
	</div>
{/snippet}

{#snippet row(release: Release)}
	<!-- A version chip, the title and the link share a baseline across the row; a date tile hangs
	     from the row's top beside them. -->
	<div
		class="gap-lg grid grid-cols-1 {byDate
			? 'items-start'
			: 'items-baseline'} @min-[48rem]/section:grid-cols-[12rem_minmax(0,1fr)_auto] @min-[48rem]/section:gap-(--gen-gutter)"
	>
		{@render stamp(release)}
		<div class="gap-sm flex min-w-0 flex-col">
			<h3 class="text-lg font-semibold tracking-tight text-balance">{release.title}</h3>
			<p class="text-neutral/70 max-w-2xl text-sm text-pretty">{release.summary}</p>
			<div class="pt-xs">{@render kinds(release)}</div>
		</div>
		{@render more()}
	</div>
{/snippet}

<SectionShell {tone} {density} label="Changelog">
	<div class="gen-flow">
		<div
			class="gap-lg flex flex-col {center
				? 'items-center'
				: 'items-start @min-[48rem]/section:flex-row @min-[48rem]/section:items-end @min-[48rem]/section:justify-between'}"
		>
			<SectionHeader
				class="max-w-2xl"
				align={center ? 'center' : 'start'}
				headline={params.headline as Headline}
				eyebrow={changelogHeader.eyebrow}
				title={changelogHeader.title}
				body={changelogHeader.body}
			/>
			<Button {href} size={kit.step(0)} suffix={arrowRightIcon} {...kit.quiet()}>
				{changelogHeader.more}
			</Button>
		</div>
		{#if layout === 'featured'}
			<div class="gen-grid">
				<div class="gen-col" style:--gen-span={7}>{@render card(items[0], true)}</div>
				<div
					class="gen-col flex flex-col gap-(--gen-gutter)"
					style:--gen-span={5}
					style:--gen-start={8}
				>
					{#each items.slice(1) as release (release.version)}
						<Card
							{href}
							variant={cards}
							density="compact"
							class="text-neutral flex-1 justify-center"
						>
							{@render compact(release)}
						</Card>
					{/each}
				</div>
			</div>
		{:else if layout === 'list'}
			{#if cards === 'ghost'}
				<div class="border-neutral-muted flex flex-col border-b">
					{#each items as release (release.version)}
						<a {href} class="border-neutral-muted py-layout-md block border-t">
							{@render row(release)}
						</a>
					{/each}
				</div>
			{:else}
				<div class="gen-items" data-cols="1">
					{#each items as release (release.version)}
						<Card {href} variant={cards} {density} class="text-neutral">
							{@render row(release)}
						</Card>
					{/each}
				</div>
			{/if}
		{:else}
			<div class="gen-items" data-cols={columns}>
				{#each items as release (release.version)}
					{@render card(release, false)}
				{/each}
			</div>
		{/if}
	</div>
</SectionShell>
