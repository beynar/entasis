<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Snippet } from 'svelte';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Chip } from 'entasis/chip';
	import { Tabbar } from 'entasis/tabbar';
	import { TextInput } from 'entasis/text-input';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { bookOpenTextIcon } from 'entasis/icons/bookOpenText';
	import { envelopeSimpleIcon } from 'entasis/icons/envelopeSimple';
	import { filePdfIcon } from 'entasis/icons/filePdf';
	import { graduationCapIcon } from 'entasis/icons/graduationCap';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import {
		resourceKinds,
		resources,
		resourcesHeader,
		type Resource,
		type ResourceKind
	} from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	const uid = $props.id();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'grid' | 'featured' | 'list');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const bare = $derived(cards === 'ghost');
	const header = $derived(params.header as 'plain' | 'tabs' | 'email');
	const photo = $derived(params.cover === 'photo');
	const center = $derived(params.align === 'center');
	const href = resolve('/blocks/generative');
	// The lead resource takes the house lead step, two under the section heading, so a phone, where
	// it runs the full column, still reads the heading first.
	const leadTitle = $derived(params.headline === 'h3' ? 'text-lg' : 'text-xl');

	let chosen = $state<ResourceKind | null>(null);
	const kind = $derived(header === 'tabs' && chosen ? chosen : (params.kind as ResourceKind));
	const kindIndex = $derived(resourceKinds.findIndex((entry) => entry.id === kind));
	const shelf = $derived(resources[kind]);
	const action = $derived(resourceKinds[kindIndex].action);
	const icons: Record<ResourceKind, Snippet> = {
		guides: bookOpenTextIcon,
		courses: graduationCapIcon,
		reports: filePdfIcon
	};
	const tabs = resourceKinds.map((entry) => ({ value: entry.id, label: entry.label }));
	// Primary ink falls under 4.5:1 on a soft card or a bare tint band; it steps to readable ink there.
	const linkInk = $derived(
		cards === 'soft'
			? 'text-neutral'
			: tone === 'tint' && bare
				? 'text-primary-muted-readable'
				: 'text-primary-readable'
	);
	// Soft chips vanish on a tint band seen through a bare tile; they take a neutral outline there.
	const chipVariant = $derived(
		tone === 'tint' && bare && kit.chip === 'soft' ? 'outline' : kit.chip
	);
	const chipColor = $derived(
		tone === 'tint' && bare && chipVariant === 'outline' ? 'neutral' : kit.accent
	);
	// A tile steps off what it sits on: the base surface on a tint or soft card, else primary-muted.
	const tileSurface = $derived(
		cards === 'soft' || (tone === 'tint' && bare)
			? 'bg-surface text-primary-readable'
			: 'bg-primary-muted text-primary-muted-readable'
	);
	const rules = $derived(tone !== 'tint');
	let submitted = $state(false);
	const zoom =
		'transition-transform duration-500 ease-out group-hover:scale-[1.03] group-hover/card:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100 motion-reduce:group-hover/card:scale-100';
</script>

{#snippet art(item: Resource, ratio: string)}
	{#if photo}
		<div class="bg-surface-recessed relative overflow-hidden {bare ? 'rounded-lg' : ''} {ratio}">
			<img
				src={photoOf(item.cover.subject, item.cover.index)}
				alt=""
				aria-hidden="true"
				loading="lazy"
				class="absolute inset-0 size-full object-cover {zoom}"
			/>
		</div>
	{:else}
		<!-- A token cover: the shelf's icon on a dotted panel, so a library reads without photos. -->
		<div
			aria-hidden="true"
			class="cover-dots relative grid place-items-center overflow-hidden {bare
				? 'rounded-lg'
				: ''} {ratio} {tone === 'tint' ? 'bg-surface-recessed' : 'bg-primary-muted'}"
		>
			<span class="absolute inset-0 grid place-items-center">
				<span
					class="bg-surface text-primary-readable grid size-14 place-items-center rounded-lg text-3xl shadow-md"
				>
					{@render icons[kind]()}
				</span>
			</span>
		</div>
	{/if}
{/snippet}

{#snippet tile(size: 'normal' | 'large')}
	<span
		aria-hidden="true"
		class="grid shrink-0 place-items-center rounded-md {tileSurface} {size === 'large'
			? 'size-12 text-2xl'
			: 'size-10 text-xl'}"
	>
		{@render icons[kind]()}
	</span>
{/snippet}

{#snippet facts(item: Resource)}
	<span class="text-neutral/70 text-xs">{item.facts.join(' · ')}</span>
{/snippet}

{#snippet body(item: Resource, lead: boolean)}
	<div class="gap-md flex flex-1 flex-col">
		<div class="gap-sm flex flex-wrap items-center">
			<span class="text-neutral/70 text-xs font-medium tracking-wide uppercase">{item.topic}</span>
			<Chip size={kit.step(-1)} variant={chipVariant} color={chipColor}>{item.badge}</Chip>
		</div>
		<h3 class="font-semibold tracking-tight text-balance {lead ? leadTitle : 'text-base'}">
			{item.title}
		</h3>
		<p class="text-neutral/70 text-pretty {lead ? 'text-base' : 'text-sm'}">{item.summary}</p>
		<div class="gap-md pt-xs mt-auto flex flex-wrap items-center justify-between">
			{@render facts(item)}
			<span class="gap-xs inline-flex items-center text-sm font-medium {linkInk}">
				{action}<span aria-hidden="true">{@render arrowRightIcon()}</span>
			</span>
		</div>
	</div>
{/snippet}

{#snippet card(item: Resource, lead: boolean)}
	{@const ratio = lead ? 'aspect-video' : 'aspect-[16/9]'}
	{#if bare}
		<a {href} class="group gap-lg flex h-full flex-col">
			{@render art(item, ratio)}
			{@render body(item, lead)}
		</a>
	{:else}
		<Card
			{href}
			variant={cards}
			{density}
			class="h-full overflow-hidden"
			theme={{ content: { base: 'flex flex-1 flex-col' } }}
		>
			{#snippet cover()}{@render art(item, ratio)}{/snippet}
			{@render body(item, lead)}
		</Card>
	{/if}
{/snippet}

{#snippet row(item: Resource, compact: boolean)}
	<!-- On a phone the text wraps to several lines: the picture holds the top of the row there. -->
	<div class="gap-lg flex items-start @min-[40rem]/section:items-center">
		{#if photo}
			<div
				class="bg-surface-recessed relative shrink-0 overflow-hidden rounded-md {compact
					? 'size-16'
					: 'size-20'}"
			>
				<img
					src={photoOf(item.cover.subject, item.cover.index)}
					alt=""
					aria-hidden="true"
					loading="lazy"
					class="absolute inset-0 size-full object-cover {zoom}"
				/>
			</div>
		{:else}
			{@render tile(compact ? 'normal' : 'large')}
		{/if}
		<div class="gap-xs flex min-w-0 flex-1 flex-col">
			<span class="text-neutral/70 text-xs font-medium tracking-wide uppercase">
				{item.topic} · {item.badge}
			</span>
			<!-- A full-width row is a one-column list: its title reads a step up from a grid tile's. -->
			<h3 class="font-semibold tracking-tight text-balance {compact ? 'text-base' : 'text-lg'}">
				{item.title}
			</h3>
			{#if !compact}
				<p class="text-neutral/70 max-w-2xl text-sm text-pretty">{item.summary}</p>
			{/if}
			{#if compact}
				{@render facts(item)}
			{:else}
				<!-- The end column folds away on a phone: its facts follow the summary instead. -->
				<span class="pt-xs @min-[40rem]/section:hidden">{@render facts(item)}</span>
			{/if}
		</div>
		{#if !compact}
			<div class="gap-xs hidden shrink-0 flex-col items-end @min-[40rem]/section:flex">
				{@render facts(item)}
				<span class="gap-xs inline-flex items-center text-sm font-medium {linkInk}">
					{action}<span aria-hidden="true">{@render arrowRightIcon()}</span>
				</span>
			</div>
		{/if}
	</div>
{/snippet}

{#snippet rows(items: Resource[], compact: boolean)}
	{#if bare}
		<!-- Beside a lead resource the rows share its height, as carded rows do. -->
		<div
			class="flex flex-col {compact ? 'h-full' : ''} {rules
				? 'divide-neutral-muted divide-y'
				: 'gap-lg'}"
		>
			{#each items as item (item.title)}
				<a
					{href}
					class="group hover:bg-surface-recessed/60 -mx-md px-md rounded-md transition-colors {compact
						? 'flex flex-1 flex-col justify-center'
						: ''} {rules ? 'py-lg' : 'py-md'}"
				>
					{@render row(item, compact)}
				</a>
			{/each}
		</div>
	{:else}
		<div class="flex h-full flex-col gap-(--gen-gutter)">
			{#each items as item (item.title)}
				<Card
					{href}
					variant={cards}
					density={compact ? 'compact' : density}
					class="flex-1 justify-center"
				>
					{@render row(item, compact)}
				</Card>
			{/each}
		</div>
	{/if}
{/snippet}

{#snippet capture()}
	<form
		class="gap-sm flex w-full max-w-md flex-col"
		onsubmit={(event) => {
			event.preventDefault();
			submitted = true;
		}}
	>
		<div class="gap-sm flex">
			<TextInput
				type="email"
				placeholder="you@company.com"
				prefix={envelopeSimpleIcon}
				size={kit.step(0)}
				class="min-w-0 flex-1"
				inputAttrs={{ 'aria-label': 'Email address', autocomplete: 'email' }}
			/>
			<Button type="submit" size={kit.step(0)} {...kit.action()}>Subscribe</Button>
		</div>
		<p role="status" class="text-neutral/70 text-xs {center ? 'text-center' : ''}">
			{submitted ? resourcesHeader.captured : resourcesHeader.capture}
		</p>
	</form>
{/snippet}

{#snippet shelfView()}
	{#if layout === 'featured'}
		<div class="gen-grid">
			<div class="gen-col" style:--gen-span={7}>{@render card(shelf[0], true)}</div>
			<div class="gen-col" style:--gen-span={5} style:--gen-start={8}>
				{@render rows(shelf.slice(1), true)}
			</div>
		</div>
	{:else if layout === 'list'}
		{@render rows(shelf, false)}
	{:else}
		<div class="gen-items" data-cols="3">
			{#each shelf.slice(0, 3) as item (item.title)}
				{@render card(item, false)}
			{/each}
		</div>
	{/if}
{/snippet}

<SectionShell {tone} {density} label="Resources">
	<div class="gen-flow">
		<div
			class="gap-lg flex flex-col {center
				? 'items-center'
				: header === 'email'
					? '@min-[48rem]/section:flex-row @min-[48rem]/section:items-end @min-[48rem]/section:justify-between'
					: ''}"
		>
			<SectionHeader
				class="max-w-3xl"
				align={center ? 'center' : 'start'}
				headline={params.headline as Headline}
				eyebrow={resourcesHeader.eyebrow}
				title={resourcesHeader.title}
				body={resourcesHeader.body}
			/>
			{#if header === 'email'}{@render capture()}{/if}
		</div>
		{#if header === 'tabs'}
			<!-- The shelf tabs sit with the shelf they switch, a step closer than the heading. -->
			<div class="gap-xl flex flex-col">
				<div class="flex min-w-0 {center ? 'justify-center' : ''}">
					<Tabbar
						id={uid}
						controlsPanels
						label="Resource types"
						items={tabs}
						value={kind}
						onValueChange={({ value }) => (chosen = value as ResourceKind)}
						variant={center ? 'pill' : 'underline'}
						size={kit.size}
						color={kit.accent}
					/>
				</div>
				<div role="tabpanel" id="{uid}-panel-{kindIndex}" aria-labelledby="{uid}-tab-{kindIndex}">
					{@render shelfView()}
				</div>
			</div>
		{:else}
			{@render shelfView()}
		{/if}
	</div>
</SectionShell>

<style>
	.cover-dots {
		background-image: radial-gradient(
			circle,
			color-mix(in oklab, var(--color-primary) 22%, transparent) 1px,
			transparent 1.5px
		);
		background-size: 1rem 1rem;
	}
</style>
