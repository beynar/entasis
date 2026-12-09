<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Snippet } from 'svelte';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { arrowUpRightIcon } from 'entasis/icons/arrowUpRight';
	import { chatsCircleIcon } from 'entasis/icons/chatsCircle';
	import { discordLogoIcon } from 'entasis/icons/discordLogo';
	import { githubLogoIcon } from 'entasis/icons/githubLogo';
	import { linkedinLogoIcon } from 'entasis/icons/linkedinLogo';
	import { xLogoIcon } from 'entasis/icons/xLogo';
	import { youtubeLogoIcon } from 'entasis/icons/youtubeLogo';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import { channels, communityHeader, type Channel, type ChannelId } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	// Item titles keep the theme sans in every kit (the shell sets only headings in the display face).
	const itemTitle = 'text-base';

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'grid' | 'list' | 'large');
	const count = $derived(Number(params.count));
	const meta = $derived(params.meta as 'none' | 'followers' | 'status');
	const ring = $derived(params.icon === 'ring');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const bare = $derived(cards === 'ghost');
	const center = $derived(params.align === 'center' && layout !== 'list');
	const items = $derived(channels.slice(0, count));
	const href = resolve('/blocks/generative');
	const icons: Record<ChannelId, Snippet> = {
		discord: discordLogoIcon,
		github: githubLogoIcon,
		forum: chatsCircleIcon,
		youtube: youtubeLogoIcon,
		x: xLogoIcon,
		linkedin: linkedinLogoIcon
	};
	const columns = $derived(
		layout === 'list' ? (count === 3 ? 1 : 2) : count === 4 ? (layout === 'large' ? 2 : 4) : 3
	);
	// A tile steps off what it sits on: the base surface inside a soft card, else primary-muted.
	const tileSurface = $derived(
		cards === 'soft'
			? 'bg-surface text-primary-readable'
			: 'bg-primary-muted text-primary-muted-readable'
	);
	const ringSurface = $derived(
		cards === 'soft' ? 'bg-surface ring-neutral-muted' : 'bg-surface-recessed ring-neutral-muted'
	);
	// Primary ink falls under 4.5:1 on a soft card or a bare tint band; it steps to readable ink there.
	const linkInk = $derived(
		cards === 'soft'
			? 'text-neutral'
			: tone === 'tint' && bare
				? 'text-primary-muted-readable'
				: 'text-primary-readable'
	);
	const rules = $derived(tone !== 'tint');
	const framedAction = $derived(kit.secondary === 'outline' || kit.secondary === 'soft');
	// Two platform cards across carry a larger title and body; three across keep the grid step.
	const wide = $derived(columns === 2);
</script>

{#snippet mark(channel: Channel, size: 'normal' | 'large')}
	<span
		aria-hidden="true"
		class="grid shrink-0 place-items-center {size === 'large'
			? 'size-14 text-2xl'
			: 'size-11 text-xl'} {ring
			? `rounded-full ring-1 ${ringSurface}`
			: `rounded-md ${tileSurface}`}"
	>
		{@render icons[channel.id]()}
	</span>
{/snippet}

{#snippet status(channel: Channel)}
	<span class="gap-sm inline-flex items-center text-xs font-medium">
		<span class="relative flex size-2" aria-hidden="true">
			{#if channel.live}
				<span class="bg-success absolute inset-0 rounded-full opacity-60 motion-safe:animate-ping"
				></span>
			{/if}
			<span class="relative size-2 rounded-full {channel.live ? 'bg-success' : 'bg-neutral/40'}"
			></span>
		</span>
		{channel.status}
	</span>
{/snippet}

{#snippet metaLine(channel: Channel)}
	{#if meta === 'followers'}
		<span class="text-sm">
			<span class="font-semibold tabular-nums">{channel.count}</span>
			<span class="text-neutral/70">{channel.countLabel}</span>
		</span>
	{:else if meta === 'status'}
		{@render status(channel)}
	{/if}
{/snippet}

{#snippet go(channel: Channel)}
	<span class="gap-xs inline-flex items-center text-sm font-medium {linkInk}">
		{channel.action}<span aria-hidden="true">{@render arrowUpRightIcon()}</span>
	</span>
{/snippet}

{#snippet tileBody(channel: Channel)}
	<div class="gap-lg flex h-full flex-col {center ? 'items-center text-center' : 'items-start'}">
		{@render mark(channel, 'normal')}
		<div class="gap-xs flex flex-col {center ? 'items-center' : ''}">
			<h3 class="{itemTitle} font-semibold">{channel.name}</h3>
			<span class="text-neutral/70 text-xs">{channel.handle}</span>
		</div>
		<p class="text-neutral/70 text-sm text-pretty">{channel.description}</p>
		<!-- The detail and the link stack at the foot: side by side they wrap in some tiles of a row
		     and not in others. -->
		<div class="gap-sm mt-auto flex flex-col {center ? 'items-center' : 'items-start'}">
			{@render metaLine(channel)}
			{@render go(channel)}
		</div>
	</div>
{/snippet}

{#snippet largeBody(channel: Channel)}
	<div
		class="gap-xl flex h-full flex-1 flex-col {center ? 'items-center text-center' : 'items-start'}"
	>
		<div class="flex w-full items-start {center ? 'justify-center' : 'justify-between'}">
			{@render mark(channel, 'large')}
			{#if meta === 'status' && !center}{@render status(channel)}{/if}
		</div>
		{#if meta === 'followers'}
			<div class="flex flex-col {center ? 'items-center' : ''}">
				<span class="text-5xl font-semibold tracking-tighter tabular-nums">{channel.count}</span>
				<span class="text-neutral/70 text-sm">{channel.countLabel} on {channel.name}</span>
			</div>
		{/if}
		<div class="gap-sm flex flex-col {center ? 'items-center' : ''}">
			<h3 class="{wide ? 'text-xl' : itemTitle} font-semibold tracking-tight">
				{channel.name}
				<span class="text-neutral/70 font-sans text-sm font-normal tracking-normal">
					· {channel.handle}
				</span>
			</h3>
			<p class="text-neutral/70 {wide ? 'text-base' : 'text-sm'} text-pretty">
				{channel.description}
			</p>
			{#if meta === 'status' && center}<div class="pt-xs">{@render status(channel)}</div>{/if}
		</div>
		<!-- An outlined or filled action spans the card's foot; a ghost or link action has no edge to
		     span with, so it keeps its own width and the text's alignment. On a soft card its hairline
		     or fill matches the card, so it stands on the base surface, as the icon tiles do. -->
		<Button
			{href}
			size={kit.step(0)}
			fullWidth={framedAction}
			class="mt-auto {framedAction && cards === 'soft' ? 'bg-surface' : ''}"
			suffix={arrowRightIcon}
			{...kit.quiet()}
		>
			{channel.action}
		</Button>
	</div>
{/snippet}

{#snippet rowBody(channel: Channel)}
	<div class="gap-lg flex items-center">
		{@render mark(channel, 'normal')}
		<div class="gap-xs flex min-w-0 flex-1 flex-col">
			<div class="gap-x-md gap-y-xs flex flex-wrap items-baseline">
				<h3 class="{itemTitle} font-semibold">{channel.name}</h3>
				{@render metaLine(channel)}
			</div>
			<p class="text-neutral/70 text-sm text-pretty">{channel.description}</p>
		</div>
		<Button {href} size={kit.step(-1)} class="shrink-0" {...kit.quiet()}>
			<span class="hidden @min-[40rem]/section:inline">{channel.action}</span>
			<span class="@min-[40rem]/section:hidden">Open</span>
			<span class="sr-only"> {channel.name}</span>
		</Button>
	</div>
{/snippet}

<SectionShell {tone} {density} label="Community channels">
	<div class="gen-flow">
		<SectionHeader
			align={center ? 'center' : 'start'}
			headline={params.headline as Headline}
			eyebrow={communityHeader.eyebrow}
			title={communityHeader.title}
			body={communityHeader.body}
		/>
		{#if layout === 'list'}
			{#if bare}
				<!-- Ruled rows meet at their rules: the grid's row gap would add a gutter under each row's
				     own padding, leaving more room below a row than above it. -->
				<ul class="gen-items" data-cols={columns} style:row-gap={rules ? '0' : undefined}>
					{#each items as channel (channel.id)}
						<li class="py-lg {rules ? 'border-neutral-muted border-t' : ''}">
							{@render rowBody(channel)}
						</li>
					{/each}
				</ul>
			{:else}
				<ul class="gen-items" data-cols={columns}>
					{#each items as channel (channel.id)}
						<li>
							<Card variant={cards} {density} class="h-full">{@render rowBody(channel)}</Card>
						</li>
					{/each}
				</ul>
			{/if}
		{:else if layout === 'large'}
			<ul class="gen-items" data-cols={columns}>
				{#each items as channel (channel.id)}
					<li>
						{#if bare}
							<div class="h-full">{@render largeBody(channel)}</div>
						{:else}
							<Card
								variant={cards}
								density={density === 'compact' ? 'normal' : 'comfortable'}
								class="h-full"
								theme={{ content: { base: 'flex flex-1 flex-col' } }}
							>
								{@render largeBody(channel)}
							</Card>
						{/if}
					</li>
				{/each}
			</ul>
		{:else}
			<ul class="gen-items" data-cols={columns}>
				{#each items as channel (channel.id)}
					<li>
						{#if bare}
							<a {href} class="group block h-full">{@render tileBody(channel)}</a>
						{:else}
							<Card {href} variant={cards} {density} class="h-full">
								{@render tileBody(channel)}
							</Card>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</SectionShell>
