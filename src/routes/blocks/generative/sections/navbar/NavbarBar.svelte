<script lang="ts">
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import { Avatar } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { Chip } from 'entasis/chip';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { bellIcon } from 'entasis/icons/bell';
	import { listIcon } from 'entasis/icons/list';
	import { magnifyingGlassIcon } from 'entasis/icons/magnifyingGlass';
	import { xIcon } from 'entasis/icons/x';
	import { Kbd } from 'entasis/kbd';
	import {
		NavigationMenu,
		type NavigationMenuItem,
		type NavigationMenuPanelApi
	} from 'entasis/navigation-menu';
	import { Sparkline } from 'entasis/sparkline';
	import { TextInput } from 'entasis/text-input';
	import type { SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionShell from '../SectionShell.svelte';
	import Wordmark from '../Wordmark.svelte';
	import { navLinks, photoOf } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { docsTabs, menuGroups, utilityLinks, utilityNote, type MenuEntry } from './copy.js';

	/**
	 * The full-width site header. Its levers cover the simple bar, the utility row, links on a row
	 * of their own, menus that open a list or a mega panel, a docs-style search, a signed-in
	 * account, and a row of section tabs on the bottom edge.
	 */
	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'spread' | 'centered' | 'split');
	const arrangement = $derived(params.arrangement as 'single' | 'utility' | 'stacked');
	const menu = $derived((params.menu as 'links' | 'dropdown' | 'mega') ?? 'links');
	const panel = $derived((params.panel as 'grid' | 'featured' | 'preview') ?? 'grid');
	const search = $derived((params.search as 'none' | 'field' | 'compact') ?? 'none');
	const account = $derived(params.actions === 'account');
	// Links below the bar take a row of their own; otherwise they share the wordmark's row.
	const inlineLinks = $derived(arrangement !== 'stacked');
	const links = $derived(navLinks.slice(0, Number(params.links)));
	const onBrand = $derived(tone === 'brand');
	const href = resolve('/blocks/generative');
	const ruleInk = $derived(onBrand ? 'border-primary-contrast/30' : 'border-neutral-muted');
	const linkInk = $derived(
		onBrand ? 'text-primary-contrast' : 'text-neutral/75 hover:text-neutral transition-colors'
	);
	// A centred search field takes the middle of the bar; the links then sit beside the mark.
	const fieldCentred = $derived(layout === 'centered' && search === 'field');
	const centreSlot = $derived(
		layout === 'split' || (layout === 'centered' && (fieldCentred || inlineLinks))
	);
	const groupOf = (label: string) => menuGroups.find((group) => group.label === label);
	const panels = $derived(menu === 'links' ? [] : links.filter((label) => groupOf(label)));
	const plainLinks = $derived(links.filter((label) => !panels.includes(label)));
	// Controls share the links' 14px text: the small step's 12px labels would sit a size below.
	const control = $derived(kit.step(-1) === 'small' ? 'normal' : kit.step(-1));

	let open = $state(false);
	let searching = $state(false);
	let query = $state<string | null>('');
	let current = $state(0);
	let previewed = $state<Record<string, number>>({});
	const uid = $props.id();
	const trend = [12, 18, 15, 22, 27, 25, 31, 36, 34, 41];

	const items = $derived<NavigationMenuItem[]>(
		links.map((label): NavigationMenuItem => {
			const group = groupOf(label);
			if (!group || menu === 'links') return { type: 'link', label, href };
			if (menu === 'dropdown')
				return {
					type: 'panel',
					value: group.value,
					label,
					content: group.entries.slice(0, 4).map((entry) => ({
						label: entry.title,
						description: entry.body,
						prefix: entry.icon,
						href
					}))
				};
			return {
				type: 'panel',
				value: group.value,
				label,
				content: group.value === 'product' ? productPanel : solutionsPanel
			};
		})
	);
	const panelWidth = $derived(
		panel === 'featured' ? 'w-[44rem]' : panel === 'preview' ? 'w-[40rem]' : 'w-[38rem]'
	);

	async function expandSearch() {
		searching = true;
		await tick();
		document.getElementById(`${uid}-search`)?.focus();
	}
</script>

{#snippet tile(entry: MenuEntry, small = false)}
	<span
		aria-hidden="true"
		class="bg-primary-muted text-primary-muted-readable grid shrink-0 place-items-center rounded-md {small
			? 'size-7 text-sm'
			: 'size-9'}"
	>
		{@render entry.icon()}
	</span>
{/snippet}

{#snippet panelBody(value: string, entries: MenuEntry[], api: NavigationMenuPanelApi)}
	<div class="{panelWidth} max-w-full">
		{#if panel === 'grid'}
			<ul class="gap-xs grid grid-cols-2">
				{#each entries as entry (entry.title)}
					<li>
						<a
							{href}
							onclick={() => api.close()}
							class="gap-md p-sm hover:bg-surface-recessed focus-visible:bg-surface-recessed flex items-start rounded-md transition-colors"
						>
							{@render tile(entry)}
							<span class="gap-micro flex min-w-0 flex-col">
								<span class="text-sm font-medium">{entry.title}</span>
								<span class="text-neutral/70 text-xs text-pretty">{entry.body}</span>
							</span>
						</a>
					</li>
				{/each}
			</ul>
			<div
				class="border-neutral-muted mt-sm pt-sm px-sm gap-md flex items-center justify-between border-t text-sm"
			>
				<a
					{href}
					onclick={() => api.close()}
					class="gap-sm text-neutral/75 hover:text-neutral inline-flex min-w-0 items-center"
				>
					<Chip size="small" variant={kit.chip} color={kit.accent}>New</Chip>
					<span class="truncate">{utilityNote}</span>
				</a>
				<a
					{href}
					onclick={() => api.close()}
					class="gap-xs text-neutral hover:text-primary-readable inline-flex shrink-0 items-center font-medium"
				>
					See everything<span aria-hidden="true">{@render arrowRightIcon()}</span>
				</a>
			</div>
		{:else if panel === 'featured'}
			<!-- Two labelled columns of plain links beside a featured release card. -->
			<div class="gap-lg grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_14rem]">
				{#each [entries.slice(0, 3), entries.slice(3, 6)] as column, index (index)}
					<div class="gap-xs flex flex-col">
						<p class="text-neutral/70 px-sm pb-xs font-mono text-xs tracking-wide uppercase">
							{index === 0 ? 'Plan' : 'Deliver'}
						</p>
						{#each column as entry (entry.title)}
							<a
								{href}
								onclick={() => api.close()}
								class="gap-micro p-sm hover:bg-surface-recessed focus-visible:bg-surface-recessed flex flex-col rounded-md transition-colors"
							>
								<span class="text-sm font-medium">{entry.title}</span>
								<span class="text-neutral/70 text-xs text-pretty">{entry.body}</span>
							</a>
						{/each}
					</div>
				{/each}
				<a
					{href}
					onclick={() => api.close()}
					class="bg-surface-recessed group flex flex-col overflow-hidden rounded-lg"
				>
					<span class="aspect-4/3 overflow-hidden">
						<img
							src={photoOf('workplace', value === 'product' ? 0 : 1)}
							alt=""
							loading="lazy"
							class="duration-slow size-full object-cover transition-transform group-hover:scale-105 motion-reduce:transition-none"
						/>
					</span>
					<span class="gap-xs p-md flex flex-col">
						<span class="text-sm font-semibold">Meridian 3.0 is here</span>
						<span class="text-neutral/70 text-xs text-pretty">
							Plans that span every team, with a decision log built in.
						</span>
						<span
							class="gap-xs text-primary-readable pt-xs inline-flex items-center text-xs font-medium"
						>
							See what's new<span aria-hidden="true">{@render arrowRightIcon()}</span>
						</span>
					</span>
				</a>
			</div>
		{:else}
			{@const shown = entries[previewed[value] ?? 0]}
			<!-- A list on the start side; the pane previews the entry under the pointer or focus. -->
			<div class="gap-md grid grid-cols-[15rem_minmax(0,1fr)]">
				<ul class="gap-micro flex flex-col">
					{#each entries as entry, index (entry.title)}
						<li>
							<a
								{href}
								onclick={() => api.close()}
								onpointerenter={() => (previewed = { ...previewed, [value]: index })}
								onfocus={() => (previewed = { ...previewed, [value]: index })}
								data-current={shown === entry || undefined}
								class="gap-md p-xs data-current:bg-surface-recessed flex items-center rounded-md text-sm font-medium transition-colors"
							>
								{@render tile(entry, true)}
								{entry.title}
							</a>
						</li>
					{/each}
				</ul>
				<div
					class="bg-surface-recessed gap-lg p-lg flex flex-col justify-between rounded-lg"
					aria-live="polite"
				>
					<div class="gap-md flex flex-col">
						{@render tile(shown)}
						<div class="gap-xs flex flex-col">
							<p class="text-base font-semibold">{shown.title}</p>
							<p class="text-neutral/70 text-sm text-pretty">{shown.body}</p>
						</div>
					</div>
					<div class="bg-surface gap-sm p-md flex flex-col rounded-md">
						<div class="flex items-center justify-between text-xs">
							<span class="text-neutral/70">Teams adopting this week</span>
							<Chip size="small" variant="soft" color="success">+18%</Chip>
						</div>
						<Sparkline
							data={trend}
							variant="area"
							color={kit.accent === 'neutral' ? 'neutral' : 'primary'}
							class="h-10 w-full"
							label="Adoption over ten weeks"
						/>
					</div>
				</div>
			</div>
		{/if}
	</div>
{/snippet}

{#snippet productPanel(api: NavigationMenuPanelApi)}
	{@render panelBody('product', menuGroups[0].entries, api)}
{/snippet}

{#snippet solutionsPanel(api: NavigationMenuPanelApi)}
	{@render panelBody('solutions', menuGroups[1].entries, api)}
{/snippet}

{#snippet navigation()}
	{#if menu === 'links'}
		<nav aria-label="Primary navigation" class="gap-xl flex items-center">
			{#each links as link (link)}
				<a {href} class="text-sm font-medium underline-offset-4 hover:underline {linkInk}">
					{link}
				</a>
			{/each}
		</nav>
	{:else}
		<NavigationMenu {items} label="Primary navigation" size={control} {density} />
	{/if}
{/snippet}

{#snippet shortcut()}
	<Kbd keys={['⌘', 'K']} size="small" />
{/snippet}

{#snippet field(extra = '', id: string | undefined = undefined)}
	<TextInput
		{id}
		type="text"
		placeholder="Search Meridian…"
		prefix={magnifyingGlassIcon}
		suffix={shortcut}
		size={control}
		class="w-full {extra}"
		bind:value={query}
		inputAttrs={{
			'aria-label': 'Search Meridian',
			enterkeyhint: 'search',
			onblur: () => {
				if (!query) searching = false;
			}
		}}
	/>
{/snippet}

{#snippet actions()}
	<div class="gap-sm flex shrink-0 items-center justify-end">
		{#if search === 'compact'}
			<span class="hidden @min-[56rem]/section:inline-flex">
				{#if searching}
					{@render field('w-56', `${uid}-search`)}
				{:else}
					<Button
						variant="outline"
						color="neutral"
						size={control}
						prefix={magnifyingGlassIcon}
						onclick={expandSearch}
					>
						<span class="gap-lg flex items-center">Search {@render shortcut()}</span>
					</Button>
				{/if}
			</span>
		{/if}
		{#if account}
			<Button
				{href}
				prefix={bellIcon}
				label="Notifications"
				variant="ghost"
				color="neutral"
				size={control}
				squared
			/>
			<a {href} class="focus-visible:outline-primary rounded-full">
				<span class="sr-only">Your account, Maya Chen</span>
				<span aria-hidden="true">
					<Avatar name="Maya Chen" src={photoOf('portrait', 0)} size={kit.step(-1)} />
				</span>
			</a>
		{:else}
			{#if params.actions === 2}
				<Button
					{href}
					variant="ghost"
					color="neutral"
					size={control}
					class="hidden @min-[56rem]/section:inline-flex"
				>
					Sign in
				</Button>
			{/if}
			<Button {href} size={control} {...kit.action(onBrand)}>Start free</Button>
		{/if}
		<span class="@min-[56rem]/section:hidden">
			<Button
				prefix={open ? xIcon : listIcon}
				label="Toggle navigation"
				variant="ghost"
				color="neutral"
				size={control}
				squared
				class={onBrand ? 'text-primary-contrast' : ''}
				expanded={open}
				onclick={() => (open = !open)}
			/>
		</span>
	</div>
{/snippet}

{#snippet mark()}
	<div class="gap-md flex shrink-0 items-center">
		<Wordmark {onBrand} />
		{#if params.badge}<span class="hidden @min-[56rem]/section:inline-flex">
				<Chip size={kit.step(-1)} variant={kit.chip} color={kit.accent}>New · 3.0</Chip>
			</span>{/if}
	</div>
{/snippet}

<!-- The header paints above the next section: an open panel hangs over it. -->
<SectionShell
	{tone}
	{density}
	as="header"
	label="Site header"
	bar
	class="z-20 {params.border ? `border-b ${ruleInk}` : ''}"
>
	{#if arrangement === 'utility'}
		<div
			class="gap-lg pb-sm mb-md flex items-center justify-between border-b text-xs {ruleInk} {onBrand
				? 'text-primary-contrast'
				: 'text-neutral/75'}"
		>
			<a
				{href}
				class="gap-xs inline-flex min-w-0 items-center font-medium underline-offset-4 hover:underline"
			>
				<span class="truncate">{utilityNote}</span>
				<span aria-hidden="true">{@render arrowRightIcon()}</span>
			</a>
			<nav aria-label="Secondary navigation" class="gen-mobile-hidden gap-lg flex items-center">
				{#each utilityLinks as link (link)}
					<a {href} class="underline-offset-4 hover:underline">{link}</a>
				{/each}
			</nav>
		</div>
	{/if}
	<div
		class="gap-xl flex items-center justify-between {centreSlot
			? '@min-[56rem]/section:grid @min-[56rem]/section:grid-cols-[1fr_auto_1fr]'
			: ''}"
	>
		{#if layout === 'split'}
			{#if inlineLinks}
				<div class="hidden @min-[56rem]/section:block">{@render navigation()}</div>
			{:else}
				<span class="hidden @min-[56rem]/section:block"></span>
			{/if}
			<Wordmark {onBrand} class="justify-self-center" />
			{@render actions()}
		{:else if layout === 'centered'}
			<div class="gap-layout-md flex min-w-0 items-center">
				{@render mark()}
				{#if fieldCentred && inlineLinks}
					<div class="hidden @min-[56rem]/section:block">{@render navigation()}</div>
				{/if}
			</div>
			{#if fieldCentred}
				<div class="hidden w-full min-w-80 @min-[56rem]/section:block">{@render field()}</div>
			{:else if inlineLinks}
				<div class="hidden @min-[56rem]/section:block">{@render navigation()}</div>
			{/if}
			{@render actions()}
		{:else}
			<div class="gap-layout-md flex min-w-0 items-center">
				{@render mark()}
				{#if inlineLinks}
					<div class="hidden @min-[56rem]/section:block">{@render navigation()}</div>
				{/if}
			</div>
			<div class="gap-md flex items-center">
				{#if search === 'field'}
					<div class="hidden w-52 @min-[64rem]/section:block @min-[72rem]/section:w-64">
						{@render field()}
					</div>
				{/if}
				{@render actions()}
			</div>
		{/if}
	</div>
	{#if !inlineLinks}
		<!-- Links below: a second row under a hairline, flush with the wordmark or centred under it. -->
		<div
			class="mt-md pt-md hidden border-t @min-[56rem]/section:flex {ruleInk} {layout === 'spread'
				? 'justify-start'
				: 'justify-center'}"
		>
			{@render navigation()}
		</div>
	{/if}
	{#if params.tabs}
		<!-- Section tabs sit on the header's bottom edge: the current one's underline meets the
		     divider, the way a docs site marks where you are. -->
		<nav
			aria-label="Sections"
			class="mt-md gap-xl -mb-(--gen-pad) flex [scrollbar-width:none] overflow-x-auto"
		>
			{#each docsTabs as tab, index (tab)}
				<a
					{href}
					aria-current={index === current ? 'page' : undefined}
					onclick={(event) => {
						event.preventDefault();
						current = index;
					}}
					class="py-sm shrink-0 border-b-2 text-sm whitespace-nowrap transition-colors {index ===
					current
						? 'border-neutral text-neutral font-medium'
						: 'text-neutral/70 hover:text-neutral border-transparent'}"
				>
					{tab}
				</a>
			{/each}
		</nav>
	{/if}
	{#if open}
		<!-- Below the menu breakpoint the bar unfolds: search, the menus as labelled groups, then
		     the plain links. -->
		<nav
			aria-label="Mobile navigation"
			class="mt-lg pt-lg gap-xl flex flex-col border-t @min-[56rem]/section:hidden {ruleInk}"
		>
			{#if search !== 'none'}
				{@render field()}
			{/if}
			{#each panels as label (label)}
				{@const group = groupOf(label)}
				{#if group}
					<div class="gap-sm flex flex-col">
						<p
							class="font-mono text-xs tracking-wide uppercase {onBrand
								? 'text-primary-contrast'
								: 'text-neutral/70'}"
						>
							{group.label}
						</p>
						<ul class="gap-xs grid grid-cols-1 @min-[30rem]/section:grid-cols-2">
							{#each group.entries.slice(0, menu === 'dropdown' ? 4 : 6) as entry (entry.title)}
								<li>
									<a {href} class="gap-md py-xs flex items-center text-sm font-medium">
										{@render tile(entry, true)}
										{entry.title}
									</a>
								</li>
							{/each}
						</ul>
					</div>
				{/if}
			{/each}
			<ul class="gap-xs flex flex-col">
				{#each plainLinks as link (link)}
					<li><a {href} class="py-xs block text-sm font-medium {linkInk}">{link}</a></li>
				{/each}
			</ul>
		</nav>
	{/if}
</SectionShell>
