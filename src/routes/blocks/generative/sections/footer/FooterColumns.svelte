<script lang="ts">
	import { resolve } from '$app/paths';
	import { Accordion } from 'entasis/accordion';
	import { Button } from 'entasis/button';
	import { Select } from 'entasis/select';
	import { TextInput } from 'entasis/text-input';
	import { appleLogoIcon } from 'entasis/icons/appleLogo';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { envelopeSimpleIcon } from 'entasis/icons/envelopeSimple';
	import { githubLogoIcon } from 'entasis/icons/githubLogo';
	import { googlePlayLogoIcon } from 'entasis/icons/googlePlayLogo';
	import { linkedinLogoIcon } from 'entasis/icons/linkedinLogo';
	import { xLogoIcon } from 'entasis/icons/xLogo';
	import { youtubeLogoIcon } from 'entasis/icons/youtubeLogo';
	import { isOnColor, type SectionDensity, type Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionShell from '../SectionShell.svelte';
	import Wordmark from '../Wordmark.svelte';
	import { brand, heroCopy, navLinks } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import {
		appBadges,
		bandCopy,
		columnSets,
		contact,
		languages,
		legalLinks,
		studio
	} from './copy.js';
	import { linkSpans } from './definitions.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const onBrand = $derived(isOnColor(tone));
	const layout = $derived(params.layout as 'split' | 'stacked' | 'centered');
	const action = $derived(params.action as 'none' | 'field' | 'newsletter' | 'cta');
	const extras = $derived(params.extras as 'socials' | 'status' | 'apps');
	const accordion = $derived(params.mobile === 'accordion');
	const columns = $derived(Number(params.columns));
	const groups = $derived(columnSets[columns] ?? columnSets[3]);
	// The same spans the type derives: the brand column, the gap after it, and the link columns.
	const spans = $derived(linkSpans(params));
	const brandCols = $derived(spans.brandCols);
	const gapCols = $derived(spans.gapCols);
	const linkCols = $derived(spans.linkCols);
	const hasLegalColumn = $derived(groups.some((group) => group.title === 'Legal'));
	const showLegal = $derived(params.bottom !== 'simple' && !hasLegalColumn);

	const quiet = $derived(onBrand ? 'text-primary-contrast' : 'text-neutral/70');
	const rule = $derived(onBrand ? 'border-primary-contrast/25' : 'border-neutral-muted');
	const linkClass = $derived(
		`text-sm underline-offset-4 hover:underline ${
			onBrand
				? 'text-primary-contrast hover:text-primary-contrast'
				: 'text-neutral/70 hover:text-neutral'
		}`
	);
	const secondary = $derived(
		onBrand ? ({ color: 'neutral', variant: 'soft' } as const) : kit.quiet()
	);
	// The link grid repeats the section gutter, so its tracks land on the 12-column grid.
	const trackClasses: Record<number, string> = {
		2: '@min-[48rem]/section:grid-cols-2',
		3: '@min-[48rem]/section:grid-cols-3',
		4: '@min-[48rem]/section:grid-cols-4',
		5: '@min-[48rem]/section:grid-cols-5'
	};
	// On phones the groups sit two-up, or three-up when an odd count would leave the last one alone
	// on its row.
	const phoneTracks = $derived(columns % 2 === 1 ? 'grid-cols-3' : 'grid-cols-2');
	const socialLinks = [
		{ label: 'GitHub', icon: githubLogoIcon },
		{ label: 'X', icon: xLogoIcon },
		{ label: 'LinkedIn', icon: linkedinLogoIcon },
		{ label: 'YouTube', icon: youtubeLogoIcon }
	];
	const badgeIcons = [appleLogoIcon, googlePlayLogoIcon];
	const accordionItems = $derived(
		groups.map((group) => ({ id: group.title, title: group.title, links: group.links }))
	);
	const year = new Date().getFullYear();
	let subscribed = $state(false);
</script>

{#snippet socials()}
	<!-- The ghost buttons' padding is pulled back on both sides, so the icons line up with the
	     content edge they sit against, at the start or at the end of a row. -->
	<div class="gap-xs -mx-xs flex">
		{#each socialLinks as social (social.label)}
			<Button
				href={resolve('/blocks/generative')}
				prefix={social.icon}
				label={social.label}
				variant="ghost"
				color="neutral"
				size={kit.step(-1)}
				squared
				class={onBrand ? 'text-primary-contrast' : ''}
			/>
		{/each}
	</div>
{/snippet}

{#snippet status()}
	<a
		href={resolve('/blocks/generative')}
		class="gap-sm px-md py-xs inline-flex items-center rounded-full border text-xs font-medium whitespace-nowrap {rule} {onBrand
			? 'hover:bg-primary-contrast/10'
			: 'hover:bg-surface-recessed'}"
	>
		<span class="relative flex size-2" aria-hidden="true">
			<span
				class="bg-success absolute inline-flex size-full animate-ping rounded-full opacity-60 motion-reduce:hidden"
			></span>
			<span class="bg-success relative inline-flex size-2 rounded-full"></span>
		</span>
		{studio.status}
	</a>
{/snippet}

{#snippet apps(center: boolean)}
	<ul class="gap-sm flex flex-wrap {center ? 'justify-center' : ''}">
		{#each appBadges as badge, index (badge.store)}
			<li>
				<a
					href={resolve('/blocks/generative')}
					class="gap-sm px-md py-xs flex items-center rounded-md border transition-colors motion-reduce:transition-none {onBrand
						? 'border-primary-contrast/40 hover:bg-primary-contrast/10'
						: 'border-neutral-muted bg-surface hover:bg-surface-recessed text-neutral'}"
				>
					<span class="text-xl" aria-hidden="true">{@render badgeIcons[index]()}</span>
					<span class="flex flex-col text-start leading-tight">
						<span class="text-[0.625rem] tracking-wide uppercase">{badge.kicker}</span>
						<span class="text-sm font-semibold">{badge.store}</span>
					</span>
				</a>
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet extrasBlock(center: boolean)}
	{#if extras === 'apps'}
		{@render apps(center)}
	{:else}
		<div class="gap-md flex flex-wrap items-center {center ? 'justify-center' : ''}">
			{#if extras === 'status'}{@render status()}{/if}
			{@render socials()}
		</div>
	{/if}
{/snippet}

{#snippet field(center: boolean)}
	<form
		class="gap-sm flex w-full max-w-sm flex-col {center ? 'items-center' : ''}"
		onsubmit={(event) => {
			event.preventDefault();
			subscribed = true;
		}}
	>
		<p class="text-sm font-medium" role="status">
			{subscribed ? 'Thanks, you’re subscribed.' : bandCopy.field}
		</p>
		<!-- A narrow field stacks the button under the input instead of cutting the placeholder. -->
		<div class="@container/signup w-full">
			<div class="gap-sm flex flex-col @min-[20rem]/signup:flex-row">
				<TextInput
					type="email"
					size={kit.step(-1)}
					placeholder="you@company.com"
					class="min-w-0 flex-1"
					inputAttrs={{ 'aria-label': 'Email for product notes', autocomplete: 'email' }}
				/>
				<Button type="submit" size={kit.step(-1)} {...kit.action()}>Subscribe</Button>
			</div>
		</div>
	</form>
{/snippet}

{#snippet brandBlock(center: boolean)}
	<div class="gap-lg flex flex-col {center ? 'items-center text-center' : 'items-start'}">
		<Wordmark {onBrand} />
		<p class="max-w-xs text-sm text-balance {quiet}">{brand.short}</p>
	</div>
{/snippet}

{#snippet linkList(links: string[])}
	<ul class="gap-sm flex flex-col">
		{#each links as link (link)}
			<li><a href={resolve('/blocks/generative')} class={linkClass}>{link}</a></li>
		{/each}
	</ul>
{/snippet}

{#snippet accordionLinks({ item }: { item: { links: string[] } })}
	<div class="pb-sm">{@render linkList(item.links)}</div>
{/snippet}

{#snippet linkGroups()}
	<!-- Columns on wide containers. On phones they stay a two-up list, or fold into an accordion. -->
	<div
		class="gap-y-layout-md gap-x-gutter grid {phoneTracks} {trackClasses[columns]} {accordion
			? 'gen-mobile-hidden'
			: ''}"
	>
		{#each groups as group (group.title)}
			<nav aria-label={group.title} class="gap-md flex flex-col items-start">
				<p class="font-mono text-xs tracking-wide uppercase {quiet}">{group.title}</p>
				{@render linkList(group.links)}
			</nav>
		{/each}
	</div>
	{#if accordion}
		<div class="gen-desktop-hidden">
			<Accordion
				items={accordionItems}
				content={accordionLinks}
				variant="classic"
				size={kit.step(0)}
				density="compact"
				headingLevel={2}
				oneAtATime={false}
			/>
		</div>
	{/if}
{/snippet}

{#snippet band()}
	<div class="gen-grid items-end">
		<div class="gen-col" style:--gen-span={7} style:--gen-row={1}>
			<div class="gap-sm flex flex-col">
				<p class="gen-display text-2xl font-semibold tracking-tight text-balance">
					{action === 'cta' ? bandCopy.cta : bandCopy.newsletter}
				</p>
				<p class="text-sm {quiet}">
					{contact.label}:
					<a
						href="mailto:{contact.email}"
						class="font-medium underline underline-offset-4 {onBrand
							? 'text-primary-contrast'
							: 'text-neutral'}"
					>
						{contact.email}
					</a>
				</p>
			</div>
		</div>
		<div class="gen-col" style:--gen-span={5} style:--gen-start={8} style:--gen-row={1}>
			{#if action === 'cta'}
				<div class="gap-md flex flex-wrap @min-[48rem]/section:justify-end">
					<Button
						href={resolve('/blocks/generative')}
						size={kit.step(0)}
						suffix={arrowRightIcon}
						{...kit.action(onBrand)}
					>
						{heroCopy.primary}
					</Button>
					<Button href={resolve('/blocks/generative')} size={kit.step(0)} {...secondary}>
						{heroCopy.secondary}
					</Button>
				</div>
			{:else}
				<form
					class="gap-sm flex w-full flex-col"
					onsubmit={(event) => {
						event.preventDefault();
						subscribed = true;
					}}
				>
					<!-- A narrow field stacks the button under the input instead of cutting the placeholder. -->
					<div class="@container/signup w-full">
						<div class="gap-sm flex flex-col @min-[20rem]/signup:flex-row">
							<TextInput
								type="email"
								placeholder="you@company.com"
								prefix={envelopeSimpleIcon}
								size={kit.step(0)}
								class="min-w-0 flex-1"
								inputAttrs={{ 'aria-label': 'Email for product notes', autocomplete: 'email' }}
							/>
							<Button type="submit" size={kit.step(0)} {...kit.action(onBrand)}>Subscribe</Button>
						</div>
					</div>
					{#if subscribed}
						<p role="status" class="text-xs font-medium">
							Thanks — the next note lands next month.
						</p>
					{/if}
				</form>
			{/if}
		</div>
	</div>
{/snippet}

{#snippet bottomBar(center: boolean)}
	<div
		class="gap-x-layout-md gap-y-md pt-lg flex flex-wrap items-center border-t {rule} {center
			? 'flex-col justify-center'
			: 'justify-between'}"
	>
		<div
			class="gap-x-lg gap-y-sm flex flex-wrap items-center {center
				? 'flex-col justify-center'
				: ''}"
		>
			<p class="text-xs {quiet}">© {year} Meridian Labs, Inc. All rights reserved.</p>
			{#if showLegal}
				<nav aria-label="Legal">
					<ul class="gap-x-lg gap-y-xs flex flex-wrap text-xs {center ? 'justify-center' : ''}">
						{#each legalLinks as link (link)}
							<li>
								<a
									href={resolve('/blocks/generative')}
									class="text-xs underline-offset-4 hover:underline {quiet}"
								>
									{link}
								</a>
							</li>
						{/each}
					</ul>
				</nav>
			{/if}
		</div>
		{#if params.bottom === 'locale'}
			<div class="w-40">
				<Select
					size={kit.step(-1)}
					items={languages}
					defaultValue="en"
					triggerAttrs={{ 'aria-label': 'Language' }}
				/>
			</div>
		{/if}
	</div>
{/snippet}

<SectionShell {tone} {density} as="footer" label="Site footer">
	<div class="gen-flow">
		{#if action === 'cta' || action === 'newsletter'}
			<div class="pb-layout-md border-b {rule}">{@render band()}</div>
		{/if}
		{#if layout === 'centered'}
			<!-- Centred: the brand, one row of links, then the field and extras on the axis. -->
			<div class="gap-layout-sm flex flex-col items-center">
				{@render brandBlock(true)}
				<!-- Inline items, so a row that wraps on a phone balances its lines instead of leaving
				     one link alone on the second. -->
				<nav aria-label="Footer">
					<ul class="-mx-sm @min-[48rem]/section:-mx-md text-center leading-loose text-balance">
						{#each navLinks as link (link)}
							<li class="px-sm @min-[48rem]/section:px-md inline-block">
								<a href={resolve('/blocks/generative')} class="{linkClass} font-medium">{link}</a>
							</li>
						{/each}
					</ul>
				</nav>
				{#if action === 'field'}{@render field(true)}{/if}
				{@render extrasBlock(true)}
			</div>
			{@render bottomBar(true)}
		{:else if layout === 'stacked'}
			<!-- Stacked: a brand row across the top, the link columns sharing all 12 below it. -->
			<div class="gap-x-layout-md gap-y-lg flex flex-wrap items-end justify-between">
				<div class="gap-lg flex flex-col items-start">
					{@render brandBlock(false)}
					{#if action === 'field'}{@render extrasBlock(false)}{/if}
				</div>
				{#if action === 'field'}
					{@render field(false)}
				{:else}
					{@render extrasBlock(false)}
				{/if}
			</div>
			<div class="pt-layout-sm border-t {rule}">{@render linkGroups()}</div>
			{@render bottomBar(false)}
		{:else}
			<div class="gen-grid">
				<div class="gen-col" style:--gen-span={brandCols} style:--gen-row={1}>
					<div class="gap-lg flex flex-col items-start">
						{@render brandBlock(false)}
						{#if action === 'field'}{@render field(false)}{/if}
						{@render extrasBlock(false)}
					</div>
				</div>
				<div
					class="gen-col"
					style:--gen-span={linkCols}
					style:--gen-start={brandCols + gapCols + 1}
					style:--gen-row={1}
				>
					{@render linkGroups()}
				</div>
			</div>
			{@render bottomBar(false)}
		{/if}
	</div>
</SectionShell>

<style>
	.gap-x-gutter {
		column-gap: var(--gen-gutter);
	}
</style>
