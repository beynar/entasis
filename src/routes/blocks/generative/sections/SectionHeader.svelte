<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Chip } from 'entasis/chip';
	import { Heading } from 'entasis/heading';
	import type { Headline } from '../engine/levers.js';
	import { useSectionKit, useSectionTone } from './sectionKit.js';

	/**
	 * The heading group every section shares: an optional eyebrow, a heading on the theme's type
	 * scale, and supporting copy at a readable measure. The `headline` lever only picks the step.
	 * The heading carries `gen-heading`, which the shell keys the display face and the phone step on;
	 * the copy is balanced, so a short measure never leaves one or two words on its last line.
	 */
	interface Props {
		title: string;
		body?: string;
		eyebrow?: string;
		headline: Headline;
		/** Semantic level; the hero alone renders the page's `h1`. */
		as?: 'h1' | 'h2' | 'h3';
		align?: 'start' | 'center';
		onBrand?: boolean;
		/** Larger supporting copy for heroes. */
		lead?: boolean;
		class?: string;
		children?: Snippet;
	}

	let {
		title,
		body,
		eyebrow,
		headline,
		as = 'h2',
		align = 'start',
		onBrand = false,
		lead = false,
		class: className = '',
		children
	}: Props = $props();
	const kit = useSectionKit();
	const tone = useSectionTone();
	// A soft chip is the same lightness as a tint surface; there it takes an outline instead, and an
	// outline on a tint reads in neutral ink: primary text on primary-muted falls under 4.5:1.
	const chipVariant = $derived(tone() === 'tint' && kit.chip === 'soft' ? 'outline' : kit.chip);
	const chipColor = $derived(
		tone() === 'tint' && chipVariant === 'outline' ? 'neutral' : kit.accent
	);
	// The group opens up with the heading's step: the heading box is trimmed to its cap height and
	// baseline, so a fixed gap reads tighter the larger the type. A hero's lead and its eyebrow
	// (at the kit's own size, not a step under) take the widest step.
	const groupGap = $derived(lead ? 'gap-layout-sm' : headline === 'h3' ? 'gap-lg' : 'gap-xl');
</script>

<div
	class="{groupGap} flex flex-col {align === 'center'
		? 'items-center text-center'
		: 'items-start text-start'} {className}"
>
	{#if eyebrow}
		{#if onBrand}
			<span class="text-primary-contrast text-sm font-medium">{eyebrow}</span>
		{:else}
			<Chip variant={chipVariant} color={chipColor} size={lead ? kit.size : kit.step(-1)}>
				{eyebrow}
			</Chip>
		{/if}
	{/if}
	<Heading
		{as}
		class="gen-heading"
		size={headline}
		weight="bold"
		balanced
		align={align === 'center' ? 'center' : 'left'}
	>
		{title}
	</Heading>
	{#if body}
		<p
			class="max-w-2xl text-balance {lead ? 'text-lg' : 'text-base'} {onBrand
				? 'text-primary-contrast'
				: 'text-neutral/70'}"
		>
			{body}
		</p>
	{/if}
	{@render children?.()}
</div>
