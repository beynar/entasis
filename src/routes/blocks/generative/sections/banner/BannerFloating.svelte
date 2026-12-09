<script lang="ts">
	import { resolve } from '$app/paths';
	import { AvatarGroup } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { Progress } from 'entasis/progress';
	import { useTheme } from 'entasis/theme';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { xIcon } from 'entasis/icons/x';
	import type { SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { useSectionScope } from '../sectionScope.js';
	import { bannerPeople, floatingCopy, type FloatingContent } from './copy.js';

	/**
	 * A notice that floats over the top of the page instead of spanning it: a card with a picture,
	 * an icon, faces or a progress bar, or a slim pill, centred or held to one edge. Its own fill is
	 * the raised surface, the opposite scheme, or the brand colour, whatever the band beneath it.
	 */
	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	const theme = useTheme();
	const scope = useSectionScope();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const content = $derived(params.content as FloatingContent);
	const copy = $derived(floatingCopy[content]);
	const pill = $derived(params.shape === 'pill');
	const media = $derived(params.media as 'none' | 'icon' | 'avatars' | 'progress' | 'image');
	const fill = $derived(params.fill as 'raised' | 'contrast' | 'brand');
	const position = $derived(params.position as 'center' | 'start' | 'end');
	const onBrand = $derived(fill === 'brand');
	const href = resolve('/blocks/generative');
	// The contrast fill flips the colour scheme for the card: every component inside re-reads it.
	const flipped = $derived(
		fill === 'contrast' ? (theme.resolvedTheme === 'dark' ? 'light' : 'dark') : undefined
	);
	const fillClass = $derived(
		fill === 'brand'
			? 'bg-primary text-primary-contrast raised-md'
			: fill === 'contrast'
				? 'bg-surface text-neutral raised-lg'
				: 'bg-surface-raised text-neutral border-neutral-muted raised-md border'
	);
	const softInk = $derived(onBrand ? 'text-primary-contrast' : 'text-neutral/70');
	// A card held to an edge stacks; a centred card lies in one row.
	const wide = $derived(position === 'center' && !pill);
	// A card pads by the density lever: a compact notice hugs its content, a normal one breathes.
	const cardPad = $derived(density === 'compact' ? 'p-md' : 'p-lg');
	// A free-standing close button sits on the card's padding, its top on the first row's top.
	const closeInset = $derived(
		density === 'compact'
			? 'end-(--space-md) top-(--space-md)'
			: 'end-(--space-lg) top-(--space-lg)'
	);
	// The close button over a picture sits a step inside the picture's corner.
	const overImageInset = $derived(
		density === 'compact'
			? 'end-(--space-lg) top-(--space-lg)'
			: 'end-(--space-xl) top-(--space-xl)'
	);
	// A card's button shares the 14px of its title and link; only the slim pill keeps the small step.
	const buttonSize = $derived(pill || kit.step(-1) !== 'small' ? kit.step(-1) : 'normal');
	let dismissed = $state(false);
</script>

{#snippet lead()}
	{#if media === 'icon'}
		<span
			class="grid shrink-0 place-items-center rounded-full {pill
				? 'size-7'
				: 'size-10 text-lg'} {onBrand
				? 'bg-primary-contrast/15 text-primary-contrast'
				: 'bg-primary-muted text-primary-muted-readable'}"
			aria-hidden="true"
		>
			{@render copy.icon()}
		</span>
	{:else if media === 'avatars'}
		<span class="shrink-0 {pill ? 'gen-mobile-hidden' : ''}">
			<AvatarGroup size={kit.stack(-1)} items={bannerPeople} />
		</span>
		{#if pill}
			<!-- On a phone the pill's faces give way to the content's icon, so the title keeps its room. -->
			<span
				class="gen-desktop-hidden grid size-7 shrink-0 place-items-center rounded-full {onBrand
					? 'bg-primary-contrast/15 text-primary-contrast'
					: 'bg-primary-muted text-primary-muted-readable'}"
				aria-hidden="true"
			>
				{@render copy.icon()}
			</span>
		{/if}
	{:else if media === 'image'}
		<img
			src={photoOf(content === 'webinar' ? 'workplace' : 'desk', content === 'app' ? 1 : 0)}
			alt=""
			aria-hidden="true"
			loading="lazy"
			class="shrink-0 rounded-md object-cover {wide ? 'h-16 w-24' : 'h-28 w-full'}"
		/>
	{/if}
{/snippet}

{#snippet dismissButton(extra: string, overImage = false)}
	{#if params.dismiss}
		<button
			type="button"
			onclick={() => (dismissed = true)}
			class="grid size-7 shrink-0 place-items-center rounded-full transition-colors {overImage
				? 'bg-surface/90 text-neutral backdrop-blur-sm'
				: onBrand
					? 'text-primary-contrast hover:bg-primary-contrast/15'
					: 'text-neutral/70 hover:bg-surface-recessed hover:text-neutral'} {extra}"
		>
			<span aria-hidden="true">{@render xIcon()}</span>
			<span class="sr-only">Dismiss</span>
		</button>
	{/if}
{/snippet}

{#snippet actions()}
	<div class="gap-md flex shrink-0 flex-wrap items-center">
		{#if params.action !== 'link'}
			<Button {href} size={buttonSize} {...kit.action(onBrand)} class={pill ? 'rounded-full' : ''}>
				{copy.button}
			</Button>
		{/if}
		{#if params.action !== 'button'}
			<a
				{href}
				class="gap-xs inline-flex items-center text-sm font-medium underline-offset-4 hover:underline {onBrand
					? 'text-primary-contrast'
					: 'text-primary-readable'}"
			>
				{params.action === 'link' ? copy.button : copy.link}<span aria-hidden="true">
					{@render arrowRightIcon()}
				</span>
			</a>
		{/if}
	</div>
{/snippet}

{#if !dismissed}
	<SectionShell {tone} {density} as="aside" label="Announcement" bar>
		<div
			class="flex {position === 'center'
				? 'justify-center'
				: position === 'start'
					? 'justify-start'
					: 'justify-end'}"
		>
			<div
				class="{fillClass} {flipped ?? ''} {pill
					? 'gap-md ps-sm pe-sm py-xs max-w-full rounded-full'
					: wide
						? `gap-md @min-[40rem]/section:gap-lg ${cardPad} w-full max-w-3xl rounded-lg`
						: `gap-md ${cardPad} w-full max-w-sm rounded-lg`} relative flex {pill
					? 'items-center'
					: wide
						? 'flex-col items-start @min-[40rem]/section:flex-row @min-[40rem]/section:items-center'
						: 'flex-col items-start'}"
				style={flipped ? scope.inverseStyle?.() : undefined}
				style:color-scheme={flipped}
			>
				{#if pill}
					{@render lead()}
					<span class="min-w-0 truncate text-sm font-medium {media === 'none' ? 'ps-sm' : ''}">
						<span class="gen-mobile-hidden">{copy.title}</span><span class="gen-desktop-hidden">
							{copy.short}
						</span>
					</span>
					{@render actions()}
					{@render dismissButton('')}
				{:else if wide}
					{@render lead()}
					<div class="gap-micro pe-lg flex min-w-0 flex-1 flex-col @min-[40rem]/section:pe-0">
						<p class="text-sm font-semibold">{copy.title}</p>
						<p class="text-sm text-balance {softInk}">{copy.body}</p>
						{#if media === 'progress'}
							<div class="gap-sm pt-xs flex items-center">
								<Progress
									value={60}
									size="small"
									color={kit.accent === 'neutral' ? 'neutral' : 'primary'}
									class="max-w-48 flex-1"
								/>
								<span class="text-xs tabular-nums {softInk}">3 of 5 invites</span>
							</div>
						{/if}
					</div>
					{@render actions()}
					{@render dismissButton(`absolute ${closeInset} @min-[40rem]/section:static`)}
				{:else}
					{@render lead()}
					<div class="gap-micro pe-lg flex flex-col">
						<p class="text-sm font-semibold">{copy.title}</p>
						<p class="text-sm text-balance {softInk}">{copy.body}</p>
					</div>
					{#if media === 'progress'}
						<div class="gap-xs flex w-full flex-col">
							<Progress
								value={60}
								size="small"
								color={kit.accent === 'neutral' ? 'neutral' : 'primary'}
							/>
							<span class="text-xs tabular-nums {softInk}">3 of 5 invites sent</span>
						</div>
					{/if}
					{@render actions()}
					{@render dismissButton(
						`absolute ${media === 'image' ? overImageInset : closeInset}`,
						media === 'image'
					)}
				{/if}
			</div>
		</div>
	</SectionShell>
{/if}
