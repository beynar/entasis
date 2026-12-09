<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Avatar } from 'entasis/avatar';
	import { Card } from 'entasis/card';
	import { mapTrifoldIcon } from 'entasis/icons/mapTrifold';
	import { penNibIcon } from 'entasis/icons/penNib';
	import { plugsConnectedIcon } from 'entasis/icons/plugsConnected';
	import { trophyIcon } from 'entasis/icons/trophy';
	import { usersThreeIcon } from 'entasis/icons/usersThree';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { logoMarks } from '../logos/marks.js';
	import { useSectionKit } from '../sectionKit.js';
	import { profiles, type AboutPhoto, type ProfileSubject } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	// Item titles keep the theme sans in every kit (the shell sets only headings in the display face).
	const itemTitle = 'text-base';

	const icons: Snippet[] = [mapTrifoldIcon, penNibIcon, plugsConnectedIcon, usersThreeIcon];
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const subject = $derived(params.subject as ProfileSubject);
	const layout = $derived(params.layout as 'stats' | 'services' | 'clients' | 'awards');
	const photos = $derived(params.photos as 'none' | 'row' | 'staggered' | 'tilted');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const count = $derived(Number(params.items));
	const center = $derived(params.align === 'center');
	const profile = $derived(profiles[subject]);
	// Under a centred introduction, numbers and services centre in their cells too.
	const itemAlign = $derived(center ? 'items-center text-center' : '');
	const rule = $derived(tone === 'tint' ? 'border-primary/20' : 'border-neutral-muted');
	const accentInk = $derived(
		tone === 'tint' ? 'text-primary-muted-readable' : 'text-primary-readable'
	);
	const tile = $derived(
		tone === 'tint' || cards === 'soft'
			? 'bg-surface text-primary-readable'
			: 'bg-primary-muted text-primary-muted-readable'
	);
	// Clients: two rows of marks, as many per row as the item count.
	const clients = $derived(logoMarks.slice(0, count * 2));
	const tilts = ['-rotate-3', 'rotate-2', '-rotate-1', 'rotate-3'];
	const src = (photo: AboutPhoto) => photoOf(photo.subject, photo.index);
	const columns: Record<number, string> = {
		3: '@min-[48rem]/section:grid-cols-3',
		4: '@min-[36rem]/section:grid-cols-2 @min-[56rem]/section:grid-cols-4'
	};
</script>

{#snippet framed(body: Snippet, extra = '')}
	{#if cards === 'ghost'}
		<div class="pt-lg h-full border-t {rule} {extra}">{@render body()}</div>
	{:else}
		<Card
			variant={cards}
			{density}
			class="h-full {extra}"
			theme={{ content: { base: 'flex flex-1 flex-col' } }}
		>
			{@render body()}
		</Card>
	{/if}
{/snippet}

{#snippet strip()}
	{#if photos === 'tilted'}
		<!-- Prints on a table: overlapping, each at its own small angle. -->
		<div class="py-lg flex justify-center">
			{#each profile.photos as photo, index (photo.alt)}
				<div
					class="lift-2 bg-surface p-xs -mx-sm w-1/3 max-w-56 rounded-lg @min-[36rem]/section:w-1/4 {tilts[
						index
					]} {index === 3 ? 'hidden @min-[36rem]/section:block' : ''}"
				>
					<div class="bg-surface-recessed aspect-3/4 overflow-hidden rounded-md">
						<img src={src(photo)} alt={photo.alt} loading="lazy" class="size-full object-cover" />
					</div>
				</div>
			{/each}
		</div>
	{:else}
		<div class="grid grid-cols-2 items-start gap-(--gen-gutter) @min-[48rem]/section:grid-cols-4">
			{#each profile.photos as photo, index (photo.alt)}
				<div
					class="bg-surface-recessed aspect-3/4 overflow-hidden rounded-lg {photos ===
						'staggered' && index % 2 === 1
						? 'mt-layout-lg'
						: ''}"
				>
					<img src={src(photo)} alt={photo.alt} loading="lazy" class="size-full object-cover" />
				</div>
			{/each}
		</div>
	{/if}
{/snippet}

{#snippet block()}
	{#if layout === 'stats'}
		<ul class="grid grid-cols-1 gap-(--gen-gutter) {columns[count]}">
			{#each profile.stats.slice(0, count) as stat (stat.label)}
				<li class="min-w-0">
					{#snippet body()}
						<div class="gap-sm flex flex-col {itemAlign}">
							<span class="text-4xl leading-none font-semibold tracking-tighter tabular-nums">
								{stat.value}
							</span>
							<span class="text-base font-medium">{stat.label}</span>
							<span class="text-neutral/70 text-sm text-pretty">{stat.note}</span>
						</div>
					{/snippet}
					{@render framed(body)}
				</li>
			{/each}
		</ul>
	{:else if layout === 'services'}
		<ul class="grid grid-cols-1 gap-(--gen-gutter) {columns[count]}">
			{#each profile.services.slice(0, count) as service, index (service.title)}
				<li class="min-w-0">
					{#snippet body()}
						<div class="gap-md flex flex-col {itemAlign}">
							<span
								class="grid size-10 place-items-center rounded-md text-lg {tile}"
								aria-hidden="true"
							>
								{@render icons[index]()}
							</span>
							<h4 class="{itemTitle} font-semibold text-balance">{service.title}</h4>
							<p class="text-neutral/70 text-sm text-pretty">{service.body}</p>
						</div>
					{/snippet}
					{@render framed(body)}
				</li>
			{/each}
		</ul>
	{:else if layout === 'clients'}
		<!-- Bare marks are ruled cells: rows meet at their rules and each mark sits midway between
		     the rule above and the one below, which closes the list. -->
		<ul
			class="grid grid-cols-2 gap-x-(--gen-gutter) {cards === 'ghost'
				? `border-b ${rule}`
				: 'gap-y-(--gen-gutter)'} {count === 3
				? '@min-[48rem]/section:grid-cols-3'
				: '@min-[48rem]/section:grid-cols-4'}"
		>
			{#each clients as mark (mark.name)}
				<li class="min-w-0">
					{#snippet body()}
						<span
							class="gap-sm py-md text-neutral/80 flex items-center justify-center text-lg {mark.type}"
						>
							<span class="leading-none" aria-hidden="true">{@render mark.icon()}</span>
							{mark.name}
						</span>
					{/snippet}
					{#if cards === 'ghost'}
						<div class="py-md border-t {rule}">{@render body()}</div>
					{:else}
						{@render framed(body)}
					{/if}
				</li>
			{/each}
		</ul>
	{:else}
		{#snippet list()}
			<ol class="flex flex-col">
				{#each profile.awards.slice(0, count) as award, index (award.title)}
					<li
						class="gap-md py-md grid grid-cols-[auto_minmax(0,1fr)_auto] items-center {index > 0
							? `border-t ${rule}`
							: ''}"
					>
						<span class="grid size-9 place-items-center rounded-md {tile}" aria-hidden="true">
							{@render trophyIcon()}
						</span>
						<div class="flex min-w-0 flex-col">
							<span class="font-semibold">{award.title}</span>
							<span class="text-neutral/70 text-sm">{award.by}</span>
						</div>
						<span class="text-neutral/70 font-mono text-sm tabular-nums">{award.year}</span>
					</li>
				{/each}
			</ol>
		{/snippet}
		<div class="w-full max-w-3xl {center ? 'mx-auto' : ''}">
			{#if cards === 'ghost'}
				<div class="border-t border-b {rule}">{@render list()}</div>
			{:else}
				<Card variant={cards} {density}>{@render list()}</Card>
			{/if}
		</div>
	{/if}
{/snippet}

<SectionShell {tone} {density} label="About">
	<div class="gen-flow">
		<div class="gap-xl flex flex-col {center ? 'items-center' : 'items-start'}">
			{#if profile.person}
				<div class="gap-md flex items-center">
					<Avatar
						name={profile.person.name}
						src={photoOf('portrait', profile.person.portrait)}
						alt=""
						size={kit.step(2)}
					/>
					<div class="flex flex-col text-start">
						<span class="font-semibold">{profile.person.name}</span>
						<span class="text-neutral/70 text-sm">{profile.person.role}</span>
					</div>
				</div>
			{/if}
			<SectionHeader
				align={center ? 'center' : 'start'}
				headline={params.headline as Headline}
				eyebrow={profile.eyebrow}
				title={profile.title}
				body={profile.body}
			/>
		</div>
		{#if photos !== 'none'}{@render strip()}{/if}
		<div class="gap-xl flex flex-col">
			<h3 class={center ? 'text-center' : ''}>
				<span class="font-mono text-xs font-medium tracking-widest uppercase {accentInk}">
					{profile.blockTitle[layout]}
				</span>
			</h3>
			{@render block()}
		</div>
	</div>
</SectionShell>
