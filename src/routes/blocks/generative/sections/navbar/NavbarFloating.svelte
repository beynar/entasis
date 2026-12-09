<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { Button } from 'entasis/button';
	import { compassIcon } from 'entasis/icons/compass';
	import { listIcon } from 'entasis/icons/list';
	import { xIcon } from 'entasis/icons/x';
	import { NavigationMenu, type NavigationMenuItem } from 'entasis/navigation-menu';
	import { Tooltip } from 'entasis/tooltip';
	import type { SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionShell from '../SectionShell.svelte';
	import Wordmark from '../Wordmark.svelte';
	import { brand, navLinks } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { dockIcons, menuGroups, metaCopy } from './copy.js';

	/**
	 * A bar that floats over the page surface: whole, in two pieces, with only the links afloat, or
	 * as a centred dock of icons. A pill can slide under the link you point at, and a live line (a
	 * studio clock or the service status) can ride along.
	 */
	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const links = $derived(navLinks.slice(0, Number(params.links)));
	const layout = $derived(params.layout as 'joined' | 'split' | 'islands' | 'dock');
	const pill = $derived(params.shape === 'pill');
	const slide = $derived(params.indicator === 'slide');
	const meta = $derived((params.meta as 'none' | 'clock' | 'status') ?? 'none');
	const menu = $derived(params.menu === 'dropdown' ? 'dropdown' : 'links');
	const href = resolve('/blocks/generative');
	// Every floating piece shares one surface, shape and edge, whether it is the whole bar or a part.
	const edges = {
		outline: 'bg-surface-raised border-neutral-muted border',
		raised: 'bg-surface-raised raised-md',
		glass: 'bg-surface-raised/70 border-neutral-muted raised-sm border backdrop-blur-md'
	};
	const edge = $derived(edges[(params.elevation as keyof typeof edges) ?? 'outline']);
	const round = $derived(pill ? 'rounded-full' : 'rounded-lg');
	const surface = $derived(`${edge} ${round} py-sm ${pill ? 'px-lg' : 'px-md'}`);
	const chipRound = $derived(pill ? 'rounded-full' : 'rounded-md');
	// Controls share the links' 14px text: the small step's 12px labels would sit a size below.
	const control = $derived(kit.step(-1) === 'small' ? 'normal' : kit.step(-1));

	const items = $derived<NavigationMenuItem[]>(
		links.map((label): NavigationMenuItem => {
			const group = menuGroups.find((entry) => entry.label === label);
			if (menu === 'links' || !group) return { type: 'link', label, href };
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
		})
	);

	let open = $state(false);
	// The sliding pill rests under the current link and follows the pointer or focus.
	let current = $state(0);
	let hovered = $state<number | null>(null);
	let linkEls = $state<HTMLElement[]>([]);
	let indicator = $state<{ left: number; width: number } | null>(null);
	$effect(() => {
		if (!slide) return;
		const target = linkEls[hovered ?? current];
		if (!target) return;
		const measure = () => {
			indicator = { left: target.offsetLeft, width: target.offsetWidth };
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(target);
		return () => observer.disconnect();
	});

	// The clock only runs in the browser; the server renders the city alone.
	let time = $state('');
	onMount(() => {
		if (meta !== 'clock') return;
		const format = new Intl.DateTimeFormat(undefined, {
			hour: '2-digit',
			minute: '2-digit',
			timeZone: metaCopy.timeZone
		});
		const update = () => (time = format.format(new Date()));
		update();
		const timer = setInterval(update, 15_000);
		return () => clearInterval(timer);
	});

	const select = (index: number) => (event: MouseEvent) => {
		event.preventDefault();
		current = index;
	};
</script>

{#snippet pillLayer()}
	{#if slide && indicator}
		<span
			aria-hidden="true"
			class="bg-surface-recessed duration-normal ease-standard pointer-events-none absolute inset-y-0 transition-[left,width] motion-reduce:transition-none {chipRound}"
			style:left="{indicator.left}px"
			style:width="{indicator.width}px"
		></span>
	{/if}
{/snippet}

{#snippet linkList()}
	{#if menu === 'dropdown'}
		<NavigationMenu {items} label="Primary navigation" size={control} {density} />
	{:else}
		<nav
			aria-label="Primary navigation"
			class="relative flex items-center {slide ? 'gap-micro' : 'gap-xl'}"
			onpointerleave={() => (hovered = null)}
		>
			{@render pillLayer()}
			{#each links as link, index (link)}
				<a
					{href}
					bind:this={linkEls[index]}
					aria-current={slide && index === current ? 'page' : undefined}
					onclick={slide ? select(index) : undefined}
					onpointerenter={() => (hovered = index)}
					onfocus={() => (hovered = index)}
					onblur={() => (hovered = null)}
					class="relative text-sm font-medium transition-colors {slide
						? `px-md py-xs ${chipRound} ${index === current ? 'text-neutral' : 'text-neutral/75 hover:text-neutral'}`
						: 'text-neutral/75 hover:text-neutral underline-offset-4 hover:underline'}"
				>
					{link}
				</a>
			{/each}
		</nav>
	{/if}
{/snippet}

{#snippet metaLine(extra = '')}
	{#if meta === 'clock'}
		<span class="gap-xs text-neutral/75 inline-flex items-center text-xs tabular-nums {extra}">
			<span class="font-medium">{metaCopy.city}</span>
			<time>{time}</time>
		</span>
	{:else if meta === 'status'}
		<a
			{href}
			class="gap-xs text-neutral/75 hover:text-neutral inline-flex items-center text-xs {extra}"
		>
			<span class="relative flex size-2" aria-hidden="true">
				<span
					class="bg-success absolute inline-flex size-full animate-ping rounded-full opacity-60 motion-reduce:animate-none"
				></span>
				<span class="bg-success relative inline-flex size-2 rounded-full"></span>
			</span>
			{metaCopy.status}
		</a>
	{/if}
{/snippet}

{#snippet toggle()}
	<span class="gen-desktop-hidden">
		<Button
			prefix={open ? xIcon : listIcon}
			label="Toggle navigation"
			variant="ghost"
			color="neutral"
			size={control}
			squared
			expanded={open}
			onclick={() => (open = !open)}
		/>
	</span>
{/snippet}

{#snippet actions(withMeta = true)}
	<div class="gap-md flex items-center">
		{#if withMeta && meta !== 'none'}
			{@render metaLine('gen-mobile-hidden')}
		{/if}
		<div class="gap-sm flex items-center">
			{#if params.actions === 2}
				<Button {href} variant="ghost" color="neutral" size={control} class="gen-mobile-hidden">
					Sign in
				</Button>
			{/if}
			<Button {href} size={control} {...kit.action()}>Start free</Button>
			{@render toggle()}
		</div>
	</div>
{/snippet}

{#snippet mobileLinks(ink: string)}
	<nav aria-label="Mobile navigation" class="gen-desktop-hidden gap-md flex flex-col {ink}">
		{#each links as link (link)}
			<a {href} class="text-neutral/80 text-sm font-medium">{link}</a>
		{/each}
		{#if meta !== 'none'}
			{@render metaLine('pt-xs')}
		{/if}
	</nav>
{/snippet}

{#snippet dockLink(link: string, index: number)}
	{#snippet trigger(attach: Attachment<HTMLElement>)}
		<a
			{href}
			{@attach attach}
			bind:this={linkEls[index]}
			aria-current={slide && index === current ? 'page' : undefined}
			onclick={slide ? select(index) : undefined}
			onpointerenter={() => (hovered = index)}
			onfocus={() => (hovered = index)}
			onblur={() => (hovered = null)}
			class="dock-link text-neutral/75 hover:text-neutral aria-[current=page]:text-neutral relative grid size-10 place-items-center text-xl leading-none {chipRound} {slide
				? ''
				: 'hover:bg-surface-recessed'}"
		>
			<span aria-hidden="true">{@render dockIcons[link]()}</span>
			<span class="sr-only">{link}</span>
		</a>
	{/snippet}
	<Tooltip content={link} position="bottom" size="small" {trigger} />
{/snippet}

<SectionShell
	{tone}
	{density}
	as="header"
	label="Site header"
	width={params.width === 'narrow' ? 'narrow' : 'content'}
	class="z-20"
>
	{#if layout === 'dock'}
		<!-- A dock: the mark, the links as icons with their names on hover, then the action. -->
		<div class="flex justify-center">
			<div class="{edge} {round} p-xs gap-xs flex max-w-full items-center">
				<a {href} class="grid size-10 shrink-0 place-items-center">
					<span
						class="bg-primary text-primary-contrast grid size-7 place-items-center rounded-md"
						aria-hidden="true"
					>
						{@render compassIcon()}
					</span>
					<span class="sr-only">{brand.name}</span>
				</a>
				<span class="bg-neutral-muted mx-xs h-6 w-px shrink-0" aria-hidden="true"></span>
				<nav
					aria-label="Primary navigation"
					class="gap-micro relative flex items-center"
					onpointerleave={() => (hovered = null)}
				>
					{@render pillLayer()}
					{#each links as link, index (link)}
						{@render dockLink(link, index)}
					{/each}
				</nav>
				<span class="bg-neutral-muted mx-xs h-6 w-px shrink-0" aria-hidden="true"></span>
				{#if meta !== 'none'}
					{@render metaLine('gen-mobile-hidden px-sm')}
				{/if}
				<Button {href} size={control} {...kit.action()} class={pill ? 'rounded-full' : ''}>
					Start free
				</Button>
			</div>
		</div>
	{:else if layout === 'joined'}
		<div class={surface}>
			<!-- Equal side columns hold the links on the bar's centre, whatever the mark and the
			     actions (with a live line) weigh. -->
			<div
				class="gap-xl flex items-center justify-between @min-[48rem]/section:grid @min-[48rem]/section:grid-cols-[1fr_auto_1fr]"
			>
				<Wordmark />
				<div class="gen-mobile-hidden">{@render linkList()}</div>
				<div class="flex justify-end">{@render actions()}</div>
			</div>
			{#if open}
				{@render mobileLinks('border-neutral-muted mt-md pt-md pb-sm border-t')}
			{/if}
		</div>
	{:else}
		<!-- Pieces float apart: the wordmark and links, then the actions (split), or the links alone
		     between a bare wordmark and bare actions (islands). -->
		<div
			class="gap-md flex justify-between {layout === 'islands'
				? 'items-center @min-[48rem]/section:grid @min-[48rem]/section:grid-cols-[1fr_auto_1fr]'
				: 'items-stretch'}"
		>
			{#if layout === 'split'}
				<div class="{surface} gap-xl flex items-center">
					<Wordmark />
					<div class="gen-mobile-hidden">{@render linkList()}</div>
				</div>
				<div class="{surface} flex items-center">{@render actions()}</div>
			{:else}
				<div class="gap-md flex items-center">
					<Wordmark />
					{#if meta !== 'none'}
						<span class="bg-neutral-muted gen-mobile-hidden h-4 w-px" aria-hidden="true"></span>
						{@render metaLine('gen-mobile-hidden')}
					{/if}
				</div>
				<div class="gen-mobile-hidden {surface} {slide ? 'px-xs py-xs' : ''}">
					{@render linkList()}
				</div>
				<div class="flex justify-end">{@render actions(false)}</div>
			{/if}
		</div>
		{#if open}
			<div
				class="gen-desktop-hidden mt-sm p-md bg-surface-raised {round === 'rounded-full'
					? 'rounded-lg'
					: round} {edge}"
			>
				{@render mobileLinks('')}
			</div>
		{/if}
	{/if}
</SectionShell>

<style>
	/* The dock magnifies the icon under the pointer, the way a desktop dock does. */
	@media (prefers-reduced-motion: no-preference) {
		.dock-link {
			transition:
				scale var(--duration-fast, 150ms) ease-out,
				color var(--duration-fast, 150ms) ease-out;
		}
		.dock-link:hover {
			scale: 1.12;
		}
	}
</style>
