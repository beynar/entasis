<script lang="ts">
	import { resolve } from '$app/paths';
	import { AvatarGroup } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Chip } from 'entasis/chip';
	import { Rating } from 'entasis/rating';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { heroCopy, logoNames, photoOf, type PhotoSubject } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import CollageBoard from './CollageBoard.svelte';
	import DataViz from './DataViz.svelte';
	import IntegrationHub from './IntegrationHub.svelte';
	import PhoneMock from './PhoneMock.svelte';
	import ProductBoard from './ProductBoard.svelte';
	import SignupCard from './SignupCard.svelte';
	import { altOf, announcement, facesOf, proofCopy, signupCopy } from './copy.js';
	import { splitSpans } from './spans.js';

	/**
	 * The copy beside its media: side by side, in a raised panel over a picture, above wide media,
	 * or both inside one inset panel. Media runs from product moments (a board, a browser window, a
	 * dashboard, a phone) to photographs, a collage of loose cards, the integration hub, or the
	 * sign-up form itself.
	 */
	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type MediaKind =
		| 'product'
		| 'window'
		| 'photo'
		| 'scenery'
		| 'abstract'
		| 'collage'
		| 'phone'
		| 'data-viz'
		| 'form'
		| 'integrations';
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'split' | 'overlap' | 'stacked' | 'inset');
	const headline = $derived(params.headline as Headline);
	const media = $derived(params.media as MediaKind);
	const spans = $derived(splitSpans(params));
	const mediaFirst = $derived(params.mediaSide === 'start');
	const href = resolve('/blocks/generative');
	const frameClass = $derived(
		tone === 'tint' || tone === 'brand' ? 'bg-surface-recessed' : 'bg-primary-muted'
	);
	// The inset panel steps one rung off the section surface.
	const panelClass = $derived(
		tone === 'muted' || tone === 'tint' ? 'bg-surface' : 'bg-surface-recessed'
	);
	// Each layout and side shows a different picture of the subject, so neighbours never repeat.
	const pick = $derived(
		['split', 'overlap', 'stacked', 'inset'].indexOf(layout) * 2 + (mediaFirst ? 1 : 0)
	);
	const picture = $derived.by((): { subject: PhotoSubject; index: number } => {
		if (media === 'scenery') return { subject: 'landscape', index: pick };
		// The grain study (abstract 3) is too quiet to frame a product; the others are colour fields.
		if (media === 'abstract') return { subject: 'abstract', index: [0, 1, 2, 4][pick % 4] };
		return { subject: pick % 3 === 2 ? 'desk' : 'workplace', index: pick };
	});
	const photoRatio = $derived(
		layout === 'stacked'
			? 'aspect-4/3 @min-[48rem]/section:aspect-[21/9]'
			: layout === 'overlap'
				? 'aspect-4/3'
				: 'aspect-4/5'
	);
	const people = facesOf('Maya Chen', 'Theo Park', 'Nora Ellis', 'Ravi Shah');
</script>

{#snippet proof()}
	{#if params.proof === 'social'}
		<div class="gap-md pt-sm flex flex-wrap items-center">
			<AvatarGroup size={kit.stack(-1)} items={people} />
			<div class="gap-micro flex flex-col">
				<Rating value={4.9} size={kit.step(-1)} color="warning" />
				<span class="text-neutral/70 text-sm">{proofCopy.social}</span>
			</div>
		</div>
	{:else if params.proof === 'logos'}
		<div class="gap-sm pt-sm flex flex-col">
			<span class="text-neutral/70 font-mono text-xs tracking-wide uppercase">
				{proofCopy.logosLabel}
			</span>
			<ul class="gap-x-xl gap-y-sm text-neutral/70 flex flex-wrap items-center">
				{#each logoNames.slice(0, 4) as name (name)}
					<li class="text-base font-semibold tracking-tight">{name}</li>
				{/each}
			</ul>
		</div>
	{/if}
{/snippet}

{#snippet actions()}
	{#if media === 'form'}
		<a
			{href}
			class="gap-xs text-neutral hover:text-primary-readable inline-flex items-center text-sm font-medium"
		>
			{signupCopy.alt}<span aria-hidden="true">{@render arrowRightIcon()}</span>
		</a>
	{:else}
		<div class="gap-md pt-sm flex flex-wrap">
			<Button {href} size={kit.step(1)} {...kit.action()} suffix={arrowRightIcon}>
				{heroCopy.primary}
			</Button>
			<Button {href} size={kit.step(1)} {...kit.quiet()}>{heroCopy.secondary}</Button>
		</div>
	{/if}
	{@render proof()}
{/snippet}

{#snippet pill()}
	<a
		{href}
		class="border-neutral-muted bg-surface gap-sm py-micro ps-micro pe-md hover:border-neutral/30 order-first inline-flex max-w-full items-center rounded-full border text-sm transition-colors"
	>
		<Chip size="small" variant="solid" color={kit.accent} class="rounded-full">
			{announcement.tag}
		</Chip>
		<span class="truncate font-medium">{announcement.text}</span>
		<span class="text-neutral/70 gen-mobile-hidden" aria-hidden="true">·</span>
		<span class="text-neutral/70 gen-mobile-hidden gap-xs inline-flex items-center">
			{announcement.link}<span aria-hidden="true">{@render arrowRightIcon()}</span>
		</span>
	</a>
{/snippet}

{#snippet header(withBody = true)}
	<SectionHeader
		as="h1"
		lead
		{headline}
		eyebrow={params.eyebrow === 'chip' ? heroCopy.eyebrow : undefined}
		title={heroCopy.title}
		body={withBody ? heroCopy.body : undefined}
	>
		{#if params.eyebrow === 'link'}{@render pill()}{/if}
		{#if withBody}{@render actions()}{/if}
	</SectionHeader>
{/snippet}

{#snippet photo(extra: string)}
	<img
		src={photoOf(picture.subject, picture.index)}
		alt={altOf(picture.subject, picture.index)}
		aria-hidden={picture.subject === 'abstract' ? 'true' : undefined}
		loading="lazy"
		class="size-full object-cover {extra}"
	/>
{/snippet}

{#snippet pictureOverlay()}
	{#if media === 'photo'}
		<!-- A live moment from the product rides on the photograph, on a veil of the surface. -->
		<div
			class="bg-surface/90 gap-md p-sm raised-md absolute start-[4%] bottom-[5%] flex max-w-[calc(100%-8%)] items-center rounded-lg backdrop-blur-sm"
			aria-hidden="true"
		>
			<AvatarGroup size={kit.stack(-1)} items={people.slice(0, 3)} />
			<span class="gap-micro pe-sm flex min-w-0 flex-col">
				<span class="truncate text-sm font-medium">Q3 planning</span>
				<span class="text-neutral/70 truncate text-xs">12 people editing now</span>
			</span>
		</div>
	{:else if media === 'scenery'}
		<span
			class="bg-surface/90 text-neutral px-sm py-xs absolute start-[4%] bottom-[5%] rounded-md text-xs font-medium backdrop-blur-sm"
			aria-hidden="true"
		>
			Offsite · Lumen
		</span>
	{/if}
{/snippet}

{#snippet mediaBlock()}
	{#if media === 'product' || media === 'window'}
		<ProductBoard {tone} chrome={media === 'window' ? 'window' : 'panel'} />
	{:else if media === 'photo' || media === 'scenery'}
		<div class="relative overflow-hidden rounded-lg {photoRatio} {frameClass}">
			{@render photo('')}
			{@render pictureOverlay()}
		</div>
	{:else if media === 'abstract'}
		<!-- The product on a field of colour: the artwork is the frame, the card is the subject. -->
		<div
			class="relative grid place-items-center overflow-hidden rounded-lg {photoRatio} {frameClass}"
		>
			{@render photo('absolute inset-0')}
			<div class="p-layout-md relative w-full">
				<ProductBoard {tone} frame={false} />
			</div>
		</div>
	{:else if media === 'collage'}
		<CollageBoard arrangement={layout === 'stacked' ? 'fan' : 'stack'} />
	{:else if media === 'phone'}
		<div class="pt-layout-lg px-layout-md h-[32rem] overflow-hidden rounded-lg {frameClass}">
			<PhoneMock />
		</div>
	{:else if media === 'data-viz'}
		<div class="p-sm @min-[48rem]/section:p-layout-md rounded-xl {frameClass}">
			<DataViz />
		</div>
	{:else if media === 'form'}
		<SignupCard />
	{:else}
		<IntegrationHub {tone} />
	{/if}
{/snippet}

<SectionShell {tone} {density} label="Introduction">
	{#if layout === 'stacked'}
		<!-- The headline takes its own columns; body and actions sit beside it, over wide media. On a
		     phone the columns stack, so the body keeps the heading group's own gap, and the media
		     still sits a section gap below. -->
		<div class="gen-grid @max-[48rem]/section:gap-y-lg! items-end">
			<div class="gen-col" style:--gen-span={spans.textCols}>
				{@render header(false)}
			</div>
			<div
				class="gen-col gap-lg flex flex-col items-start"
				style:--gen-span={12 - spans.textCols}
				style:--gen-start={spans.textCols + 1}
			>
				<p class="text-neutral/70 max-w-2xl text-lg text-pretty">{heroCopy.body}</p>
				{@render actions()}
			</div>
			<div
				class="gen-col @min-[48rem]/section:pt-layout-sm pt-[calc(var(--gen-gap)-var(--space-lg))]"
			>
				{@render mediaBlock()}
			</div>
		</div>
	{:else if layout === 'overlap'}
		<!-- The panel and the media share a grid row; the panel paints above the 2 shared columns. -->
		<div class="gen-grid items-center">
			<div
				class="gen-col relative z-10"
				style:--gen-span={spans.textCols}
				style:--gen-start={mediaFirst ? 13 - spans.textCols : 1}
				style:--gen-row={1}
			>
				<Card elevation={3} {density}>
					{@render header()}
				</Card>
			</div>
			<div
				class="gen-col"
				style:--gen-span={spans.mediaCols}
				style:--gen-start={mediaFirst ? 1 : spans.textCols - 1}
				style:--gen-row={1}
			>
				{@render mediaBlock()}
			</div>
		</div>
	{:else if layout === 'inset'}
		<!-- Copy and media share one panel; pictures fill their half, product media bleeds off the
		     panel's foot. -->
		<div
			class="grid grid-cols-1 items-center overflow-hidden rounded-xl @min-[48rem]/section:grid-cols-2 {panelClass}"
		>
			<div class="p-layout-md @min-[48rem]/section:p-layout-lg">
				{@render header()}
			</div>
			{#if media === 'photo' || media === 'scenery' || media === 'abstract'}
				<div
					class="relative min-h-80 self-stretch @min-[48rem]/section:min-h-[34rem] {mediaFirst
						? '@min-[48rem]/section:order-first'
						: ''}"
				>
					{#if media === 'abstract'}
						{@render photo('absolute inset-0')}
						<div class="p-layout-md relative grid h-full place-items-center">
							<ProductBoard {tone} frame={false} />
						</div>
					{:else}
						{@render photo('absolute inset-0')}
						{@render pictureOverlay()}
					{/if}
				</div>
			{:else}
				<div
					class="px-layout-md pt-layout-md @min-[48rem]/section:pt-layout-lg self-stretch {media ===
						'form' ||
					media === 'integrations' ||
					media === 'collage'
						? 'pb-layout-md self-center'
						: 'bleed'} {mediaFirst ? '@min-[48rem]/section:order-first' : ''}"
				>
					{#if media === 'phone'}
						<PhoneMock />
					{:else if media === 'product' || media === 'window'}
						<ProductBoard {tone} chrome={media === 'window' ? 'window' : 'panel'} frame={false} />
					{:else if media === 'data-viz'}
						<DataViz />
					{:else if media === 'collage'}
						<CollageBoard arrangement="stack" />
					{:else if media === 'form'}
						<SignupCard />
					{:else}
						<IntegrationHub {tone} />
					{/if}
				</div>
			{/if}
		</div>
	{:else}
		<div class="gen-grid items-center">
			<div
				class="gen-col"
				style:--gen-span={spans.textCols}
				style:--gen-start={mediaFirst ? spans.mediaCols + 1 : 1}
				style:--gen-row={1}
			>
				{@render header()}
			</div>
			<div
				class="gen-col"
				style:--gen-span={spans.mediaCols}
				style:--gen-start={mediaFirst ? 1 : spans.textCols + 1}
				style:--gen-row={1}
			>
				{@render mediaBlock()}
			</div>
		</div>
	{/if}
</SectionShell>

<style>
	/* Product media in the inset panel runs past the panel's foot and is cut by it. */
	.bleed {
		margin-bottom: calc(var(--layout-space-xl) * -1);
	}
</style>
