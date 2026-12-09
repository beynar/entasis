<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Switch } from 'entasis/switch';
	import { Tabbar } from 'entasis/tabbar';
	import { TextInput } from 'entasis/text-input';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { checkIcon } from 'entasis/icons/check';
	import { magnifyingGlassIcon } from 'entasis/icons/magnifyingGlass';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import LogoTile from './LogoTile.svelte';
	import {
		catalogHeader,
		connectedByDefault,
		integrationCategories,
		integrations,
		type Integration
	} from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	const uid = $props.id();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'grid' | 'list' | 'pills' | 'columns');
	const filter = $derived(params.filter as 'none' | 'tabs' | 'search' | 'sidebar');
	const card = $derived(params.card as 'logo' | 'detail' | 'connect' | 'toggle');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const center = $derived(params.align === 'center' && filter !== 'sidebar');
	const sidebar = $derived(filter === 'sidebar');
	// How many tools the catalogue shows before filtering: a full wall of marks, a 3 × 3 grid of
	// described cards, or rows that fill two columns (one beside a sidebar).
	const count = $derived(
		layout === 'pills' || layout === 'columns'
			? 12
			: layout === 'grid'
				? card === 'logo'
					? 12
					: 9
				: sidebar
					? 6
					: 8
	);
	const gridCols = $derived(layout === 'grid' ? 3 : 2);
	// Item cards pad one density step tighter than the section: they are small tiles.
	const tileDensity = $derived(density === 'comfortable' ? 'normal' : 'compact');
	const tileOn = $derived(cards === 'solid' ? 'raised' : 'band');
	const rowPad = $derived(
		density === 'compact' ? 'py-sm' : density === 'comfortable' ? 'py-lg' : 'py-md'
	);
	// Rows are ruled by hairlines only when they sit bare; a card per row carries its own edge.
	const ruled = $derived(cards === 'ghost');

	let chosen = $state('all');
	let query = $state('');
	let connected = $state<string[]>([...connectedByDefault]);
	const tabs = $derived([
		{ value: 'all', label: 'All' },
		...integrationCategories.map((category) => ({ value: category.id, label: category.name }))
	]);
	const tabIndex = $derived(
		Math.max(
			0,
			tabs.findIndex((tab) => tab.value === chosen)
		)
	);
	const matches = (item: Integration) =>
		!query.trim() || item.name.toLowerCase().includes(query.trim().toLowerCase());
	const shown = $derived(
		(chosen === 'all' || filter === 'none' || filter === 'search'
			? integrations
			: integrations.filter((item) => item.category === chosen)
		)
			.filter(matches)
			.slice(0, count)
	);
	const groups = $derived(
		integrationCategories.map((category) => ({
			...category,
			items: integrations.filter((item) => item.category === category.id && matches(item))
		}))
	);
	// The tab panel, or the plain results region when nothing switches it: what search controls.
	const resultsId = $derived(
		filter === 'tabs' || sidebar ? `${uid}-panel-${tabIndex}` : `${uid}-results`
	);
	const isOn = (id: string) => connected.includes(id);
	const setOn = (id: string, on: boolean) => {
		connected = on ? [...connected.filter((x) => x !== id), id] : connected.filter((x) => x !== id);
	};
</script>

{#snippet action(item: Integration)}
	{#if card === 'connect'}
		{@const on = isOn(item.id)}
		<Button
			size={kit.step(-1)}
			{...on ? kit.quiet() : kit.action()}
			prefix={on ? checkIcon : undefined}
			pressed={on}
			onclick={() => setOn(item.id, !on)}
		>
			{on ? 'Connected' : 'Connect'}<span class="sr-only"> {item.name}</span>
		</Button>
	{:else if card === 'toggle'}
		<Switch
			size={kit.step(-1)}
			value={isOn(item.id)}
			onValueChange={(value) => setOn(item.id, Boolean(value))}
			inputAttrs={{ 'aria-label': `Sync ${item.name}` }}
		/>
	{/if}
{/snippet}

{#snippet categoryLabel(item: Integration)}
	<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase">
		{integrationCategories.find((category) => category.id === item.category)?.name}
	</span>
{/snippet}

{#snippet gridItem(item: Integration)}
	{#if card === 'logo'}
		<Card variant={cards} density={tileDensity} class="w-full">
			<div class="gap-md py-xs flex flex-col items-center text-center">
				<LogoTile icon={item.icon} size="large" on={tileOn} />
				<span class="text-xs font-semibold @min-[36rem]/section:text-sm">{item.name}</span>
			</div>
		</Card>
	{:else}
		<Card
			variant={cards}
			density={tileDensity}
			class="w-full"
			theme={{ content: { base: 'flex flex-1 flex-col' } }}
		>
			<div class="gap-lg flex flex-1 flex-col">
				<!-- The switch or the category label sits on the mark's centre line. -->
				<div class="gap-md flex items-center justify-between">
					<LogoTile icon={item.icon} size="normal" on={tileOn} />
					{#if card === 'toggle'}
						{@render action(item)}
					{:else if card === 'detail'}
						{@render categoryLabel(item)}
					{/if}
				</div>
				<div class="gap-xs flex flex-col">
					<h3 class="text-base font-semibold tracking-tight">{item.name}</h3>
					<p class="text-neutral/70 text-sm text-pretty">{item.body}</p>
				</div>
				{#if card === 'connect'}
					<div class="gap-md mt-auto flex flex-wrap items-center justify-between">
						{@render categoryLabel(item)}
						{@render action(item)}
					</div>
				{/if}
			</div>
		</Card>
	{/if}
{/snippet}

<!-- A row: mark, name, and a second line. On a shelf the category is already its heading, so a
     mark-only row is the name alone, and a quarter-width row sets its line a step smaller, whole,
     rather than cutting it off. -->
{#snippet rowBody(item: Integration, small: boolean)}
	<LogoTile icon={item.icon} size={small ? 'small' : 'normal'} on={tileOn} />
	<div class="flex min-w-0 flex-1 flex-col {small ? 'gap-xs' : ''}">
		<span class="truncate text-sm font-semibold">{item.name}</span>
		{#if card === 'logo'}
			{#if !small}
				<span class="text-neutral/70 truncate text-xs">
					{integrationCategories.find((category) => category.id === item.category)?.name}
				</span>
			{/if}
		{:else if small}
			<span class="text-neutral/70 text-xs text-pretty">{item.body}</span>
		{:else}
			<span class="text-neutral/70 line-clamp-2 text-sm text-pretty">{item.body}</span>
		{/if}
	</div>
	{@render action(item)}
{/snippet}

{#snippet listItems()}
	{#if ruled}
		<ul
			class="grid gap-x-(--gen-gutter) {gridCols === 2 ? '@min-[48rem]/section:grid-cols-2' : ''}"
		>
			{#each shown as item (item.id)}
				<li class="gap-md border-neutral-muted flex items-center border-b {rowPad}">
					{@render rowBody(item, false)}
				</li>
			{/each}
		</ul>
	{:else}
		<ul
			class="gap-md grid gap-x-(--gen-gutter) {gridCols === 2
				? '@min-[48rem]/section:grid-cols-2'
				: ''}"
		>
			{#each shown as item (item.id)}
				<li class="flex">
					<Card variant={cards} density="compact" class="w-full">
						<div class="gap-md flex items-center">{@render rowBody(item, false)}</div>
					</Card>
				</li>
			{/each}
		</ul>
	{/if}
{/snippet}

{#snippet pills()}
	<ul
		class="gap-sm flex flex-wrap {center ? 'justify-center' : 'justify-start'} {density ===
		'comfortable'
			? 'gap-md'
			: ''}"
	>
		{#each shown as item (item.id)}
			<li
				class="gap-sm bg-surface ring-neutral-muted ps-xs pe-lg py-xs inline-flex items-center rounded-full shadow-xs ring-1 {density ===
				'comfortable'
					? 'text-base'
					: 'text-sm'}"
			>
				<span
					class="bg-surface-recessed grid size-8 place-items-center rounded-full text-base"
					aria-hidden="true"
				>
					{@render item.icon()}
				</span>
				<span class="font-medium">{item.name}</span>
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet columnList(items: Integration[])}
	<ul class="flex flex-col">
		{#each items as item, index (item.id)}
			<li
				class="gap-md py-sm flex {card === 'logo' ? 'items-center' : 'items-start'} {ruled &&
				index < items.length - 1
					? 'border-neutral-muted border-b'
					: ''}"
			>
				{@render rowBody(item, true)}
			</li>
		{:else}
			<li class="text-neutral/70 py-sm text-sm">No match on this shelf.</li>
		{/each}
	</ul>
{/snippet}

{#snippet columns()}
	<div class="gen-items" data-cols="4">
		{#each groups as group (group.id)}
			{#if cards === 'ghost'}
				<div class="gap-sm flex flex-col">
					<h3 class="text-neutral/70 font-mono text-xs tracking-widest uppercase">{group.name}</h3>
					{@render columnList(group.items)}
				</div>
			{:else}
				<Card variant={cards} density={tileDensity} class="w-full">
					<div class="gap-sm flex flex-col">
						<h3 class="text-neutral/70 font-mono text-xs tracking-widest uppercase">
							{group.name}
						</h3>
						{@render columnList(group.items)}
					</div>
				</Card>
			{/if}
		{/each}
	</div>
{/snippet}

{#snippet results()}
	{#if layout === 'columns'}
		{@render columns()}
	{:else if shown.length === 0}
		<p class="text-neutral/70 py-layout-md text-sm {center ? 'text-center' : ''}">
			No integration matches “{query.trim()}”.
			<a
				class="text-neutral font-medium underline underline-offset-4"
				href={resolve('/blocks/generative')}
			>
				Request it
			</a>
		</p>
	{:else if layout === 'grid' && card === 'logo'}
		<!-- Marks stay three across on a phone: one mark per row would read as a list. -->
		<ul
			class="gap-sm grid grid-cols-3 @min-[36rem]/section:grid-cols-4 {sidebar
				? ''
				: '@min-[56rem]/section:grid-cols-6'}"
		>
			{#each shown as item (item.id)}
				<li class="flex">{@render gridItem(item)}</li>
			{/each}
		</ul>
	{:else if layout === 'grid'}
		<ul class="gen-items" data-cols={gridCols}>
			{#each shown as item (item.id)}
				<li class="flex">{@render gridItem(item)}</li>
			{/each}
		</ul>
	{:else if layout === 'list'}
		{@render listItems()}
	{:else}
		{@render pills()}
	{/if}
{/snippet}

{#snippet search(label: string)}
	<div role="search" class="w-full">
		<TextInput
			type="text"
			placeholder="Search integrations"
			prefix={magnifyingGlassIcon}
			size={kit.size}
			value={query}
			onValueChange={(value) => (query = String(value ?? ''))}
			class="w-full"
			inputAttrs={{
				'aria-label': label,
				enterkeyhint: 'search',
				'aria-controls': resultsId
			}}
		/>
	</div>
{/snippet}

{#snippet tabbar(vertical: boolean)}
	<Tabbar
		id={vertical ? uid : `${uid}m`}
		controlsPanels={(index) => (index === tabIndex ? `${uid}-panel-${index}` : undefined)}
		label="Integration categories"
		items={tabs}
		value={tabs[tabIndex].value}
		onValueChange={({ value }) => (chosen = value)}
		orientation={vertical ? 'vertical' : 'horizontal'}
		position={vertical ? 'left' : 'top'}
		variant="pill"
		size={kit.size}
		color={kit.accent}
		fullWidth={vertical}
		scrollFade={!vertical}
		theme={vertical ? { tab: { base: 'justify-start' } } : undefined}
	/>
{/snippet}

{#snippet header()}
	<SectionHeader
		align={center ? 'center' : 'start'}
		headline={params.headline as Headline}
		eyebrow={catalogHeader.eyebrow}
		title={catalogHeader.title}
		body={catalogHeader.body}
	/>
{/snippet}

{#snippet more()}
	<div class="flex {center ? 'justify-center' : 'justify-start'}">
		<Button
			href={resolve('/blocks/generative')}
			size={kit.size}
			{...kit.quiet()}
			suffix={arrowRightIcon}
		>
			Browse all 60+ integrations
		</Button>
	</div>
{/snippet}

<SectionShell {tone} {density} label="Integrations">
	<div class="gen-flow">
		{#if filter === 'search' && !center}
			<div class="gen-grid items-end">
				<div class="gen-col" style:--gen-span={7}>{@render header()}</div>
				<div class="gen-col" style:--gen-span={4} style:--gen-start={9}>
					{@render search('Search integrations')}
				</div>
			</div>
		{:else}
			{@render header()}
			{#if filter === 'search'}
				<div class="mx-auto w-full max-w-md">{@render search('Search integrations')}</div>
			{/if}
		{/if}

		{#if sidebar}
			<div class="gen-grid">
				<div class="gen-col gap-md flex flex-col" style:--gen-span={3}>
					{@render search('Search integrations')}
					<div class="gen-mobile-hidden">{@render tabbar(true)}</div>
					<div class="gen-desktop-hidden">{@render tabbar(false)}</div>
				</div>
				<div
					class="gen-col"
					style:--gen-span={9}
					style:--gen-start={4}
					id={resultsId}
					role="tabpanel"
					aria-labelledby="{uid}-tab-{tabIndex}"
				>
					{@render results()}
				</div>
			</div>
		{:else if filter === 'tabs'}
			<div class="flex {center ? 'justify-center' : ''}">{@render tabbar(false)}</div>
			<div id={resultsId} role="tabpanel" aria-labelledby="{uid}m-tab-{tabIndex}">
				{@render results()}
			</div>
		{:else}
			<div id={resultsId}>{@render results()}</div>
		{/if}
		{@render more()}
	</div>
</SectionShell>
