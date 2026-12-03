<script lang="ts">
	import type { Snippet } from 'svelte';
	import { useTheme } from 'entasis/theme';
	import type { SectionDensity, Tone } from '../engine/levers.js';
	import { provideSectionTone, useSectionKit, useSectionParams } from './sectionKit.js';
	import { useSectionScope } from './sectionScope.js';

	/**
	 * The boundaries every generative section shares, enforced in one place: a 12-column grid with
	 * a fixed gutter, safe inline space, a maximum content width, block padding from the density
	 * lever, and the tone's surface. Everything resolves to theme tokens, so the global theme moves
	 * every section at once.
	 */
	interface Props {
		tone: Tone;
		density: SectionDensity;
		as?: 'section' | 'header' | 'footer' | 'nav' | 'aside';
		label?: string;
		/** A bar (navigation) pads by control spacing instead of section spacing. */
		bar?: boolean;
		width?: 'content' | 'narrow';
		class?: string;
		children: Snippet;
	}

	let {
		tone,
		density,
		as = 'section',
		label,
		bar = false,
		width = 'content',
		class: className = '',
		children
	}: Props = $props();

	const theme = useTheme();
	provideSectionTone(() => tone);
	// The shared backdrop levers come from the section's own params, so every type that declares
	// them gets the same pattern without passing it down.
	const sectionParams = useSectionParams();
	// The kit's display face: an editorial page sets every section heading in the display serif.
	const kit = useSectionKit();
	const backdrop = $derived((sectionParams().backdrop as string | undefined) ?? 'none');
	const fade = $derived((sectionParams().fade as string | undefined) ?? 'center');
	const scope = useSectionScope();
	// Inverse flips the colour scheme for the subtree: every component inside re-reads the palette.
	const flipped = $derived(
		tone === 'inverse' ? (theme.resolvedTheme === 'dark' ? 'light' : 'dark') : undefined
	);
	const toneClasses: Record<Tone, string> = {
		plain: 'bg-surface text-neutral',
		muted: 'bg-surface-recessed text-neutral',
		tint: 'bg-primary-muted text-neutral',
		inverse: 'bg-surface text-neutral',
		brand: 'bg-primary text-primary-contrast'
	};
</script>

<svelte:element
	this={as}
	aria-label={label}
	data-tone={tone}
	data-density={density}
	data-bar={bar || undefined}
	data-display={kit.display}
	class="gen-section @container/section {flipped ?? ''} {toneClasses[tone]} {className}"
	style={flipped ? scope.inverseStyle?.() : undefined}
	style:color-scheme={flipped}
>
	{#if backdrop !== 'none'}
		<div class="gen-backdrop" data-backdrop={backdrop} data-fade={fade} aria-hidden="true"></div>
	{/if}
	<div class="gen-inner">
		<div class="gen-content" data-width={width}>
			{@render children()}
		</div>
	</div>
</svelte:element>

<style>
	.gen-section {
		position: relative;
		width: 100%;
	}
	/* Editorial display: section headings (SectionHeader's `gen-heading`, a page's h1 and h2) and
	   deliberate display text (`gen-display`) take the display serif, light and slightly tightened,
	   as magazine headlines are. Item titles (h3, h4) keep the theme sans and their own weight:
	   Instrument Serif has one regular weight, and at item sizes either serif reads a step smaller
	   and lighter than the semibold sans around it. A heading that carries a control (an Accordion
	   trigger) and a mono label keep their faces too. Numbers and labels keep the theme faces. */
	.gen-section[data-display='serif']
		:global(:is(h1, h2, .gen-heading, .gen-display):not(.font-mono, :has(button))) {
		font-family: var(--font-display, var(--font-serif));
		font-weight: 400;
		letter-spacing: -0.012em;
	}
	/* Classic: a light book serif, airier than the display cut, as travel and hospitality pages
	   set their headlines. */
	.gen-section[data-display='classic']
		:global(:is(h1, h2, .gen-heading, .gen-display):not(.font-mono, :has(button))) {
		font-family: var(--font-classic, var(--font-serif));
		font-weight: 400;
		letter-spacing: 0;
	}
	/* Display leading belongs to headline-sized type only: display lines (`gen-display`) set their
	   own, from a giant numeral's `leading-none` to a two-line item title's `leading-snug`. */
	.gen-section[data-display='serif'] :global(:is(h1, h2, .gen-heading):not(:has(button))) {
		line-height: 1.1;
	}
	.gen-section[data-display='classic'] :global(:is(h1, h2, .gen-heading):not(:has(button))) {
		line-height: 1.08;
	}

	/* The backdrop: token lines or a primary glow behind the content, masked so it fades out. */
	.gen-backdrop {
		position: absolute;
		inset: 0;
		pointer-events: none;
		overflow: hidden;
		--gen-line: color-mix(in oklab, var(--color-neutral) 12%, transparent);
		--gen-glow: color-mix(in oklab, var(--color-primary) 22%, transparent);
	}
	.gen-backdrop[data-backdrop='grid'] {
		background-image:
			linear-gradient(to right, var(--gen-line) 1px, transparent 1px),
			linear-gradient(to bottom, var(--gen-line) 1px, transparent 1px);
		background-size: 3rem 3rem;
		background-position: center top;
	}
	.gen-backdrop[data-backdrop='dots'] {
		background-image: radial-gradient(
			circle,
			color-mix(in oklab, var(--color-neutral) 22%, transparent) 1px,
			transparent 1.5px
		);
		background-size: 1.25rem 1.25rem;
	}
	.gen-backdrop[data-backdrop='glow'] {
		background-image: radial-gradient(60% 55% at 50% 0%, var(--gen-glow), transparent 72%);
	}
	.gen-backdrop[data-backdrop='glow'][data-fade='center'] {
		background-image: radial-gradient(50% 50% at 50% 50%, var(--gen-glow), transparent 75%);
	}
	.gen-backdrop[data-backdrop='glow'][data-fade='corner'] {
		background-image: radial-gradient(55% 60% at 100% 0%, var(--gen-glow), transparent 75%);
	}
	.gen-backdrop[data-backdrop='mesh'] {
		background-image:
			radial-gradient(40% 50% at 15% 20%, var(--gen-glow), transparent 70%),
			radial-gradient(
				45% 55% at 85% 30%,
				color-mix(in oklab, var(--color-primary) 14%, transparent),
				transparent 70%
			),
			radial-gradient(
				50% 45% at 50% 100%,
				color-mix(in oklab, var(--color-neutral) 8%, transparent),
				transparent 70%
			);
	}
	/* Line patterns fade out by mask; glows are already shaped by their gradients. */
	.gen-backdrop:is([data-backdrop='grid'], [data-backdrop='dots'])[data-fade='center'] {
		mask-image: radial-gradient(ellipse 60% 70% at 50% 45%, black 20%, transparent 75%);
	}
	.gen-backdrop:is([data-backdrop='grid'], [data-backdrop='dots'])[data-fade='top'] {
		mask-image: linear-gradient(to bottom, black, transparent 75%);
	}
	.gen-backdrop:is([data-backdrop='grid'], [data-backdrop='dots'])[data-fade='corner'] {
		mask-image: radial-gradient(circle at 100% 0%, black 10%, transparent 60%);
	}
	.gen-inner {
		position: relative;
		--gen-gutter: var(--layout-space-md);
		--gen-pad: var(--layout-space-xl);
		--gen-gap: var(--layout-space-lg);
		padding-inline: var(--layout-space-md);
		padding-block: var(--gen-pad);
	}
	.gen-content {
		margin-inline: auto;
		width: 100%;
		max-width: 72rem;
	}
	.gen-content[data-width='narrow'] {
		max-width: 48rem;
	}
	[data-density='compact'] > .gen-inner {
		--gen-pad: var(--layout-space-lg);
		--gen-gap: var(--layout-space-md);
	}
	[data-density='comfortable'] > .gen-inner {
		--gen-pad: calc(var(--layout-space-xl) * 1.5);
		--gen-gap: var(--layout-space-xl);
	}
	[data-bar] > .gen-inner {
		--gen-pad: var(--space-md);
		--gen-gap: var(--space-xl);
	}

	@container section (min-width: 48rem) {
		.gen-inner {
			--gen-gutter: var(--layout-space-lg);
			padding-inline: var(--layout-space-xl);
		}
		[data-density='compact'] > .gen-inner {
			--gen-pad: var(--layout-space-xl);
			--gen-gap: var(--layout-space-lg);
		}
		[data-density='normal'] > .gen-inner {
			--gen-pad: calc(var(--layout-space-xl) * 2);
			--gen-gap: var(--layout-space-xl);
		}
		[data-density='comfortable'] > .gen-inner {
			--gen-pad: calc(var(--layout-space-xl) * 3);
			--gen-gap: calc(var(--layout-space-xl) * 1.5);
		}
		[data-bar][data-density='compact'] > .gen-inner {
			--gen-pad: var(--space-lg);
		}
		[data-bar][data-density='normal'] > .gen-inner {
			--gen-pad: var(--space-xl);
		}
	}

	/* Layout vocabulary for the sections inside: a 12-column grid that collapses to one column
	   below the section breakpoint, columns placed by span/start/row variables, and a vertical
	   flow spaced by the density gap. */
	.gen-section :global(.gen-grid) {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--gen-gap) var(--gen-gutter);
	}
	.gen-section :global(.gen-col) {
		grid-column: 1 / -1;
		min-width: 0;
	}
	.gen-section :global(.gen-flow) {
		display: flex;
		flex-direction: column;
		gap: var(--gen-gap);
	}
	/* Item grids (cards, quotes, plans) share the section gutter, so every grid on a page lines up. */
	.gen-section :global(.gen-items) {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--gen-gutter);
	}
	@container section (min-width: 36rem) {
		.gen-section :global(.gen-items:not([data-cols='1'])) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@container section (min-width: 56rem) {
		.gen-section :global(.gen-items[data-cols='3']) {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.gen-section :global(.gen-items[data-cols='4']) {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
		.gen-section :global(.gen-items[data-cols='6']) {
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}
	}
	@container section (min-width: 48rem) {
		.gen-section :global(.gen-grid) {
			grid-template-columns: repeat(12, minmax(0, 1fr));
		}
		.gen-section :global(.gen-col) {
			grid-column: var(--gen-start, auto) / span var(--gen-span, 12);
			grid-row: var(--gen-row, auto);
		}
		.gen-section :global(.gen-desktop-hidden) {
			display: none;
		}
	}
	@container section (max-width: calc(48rem - 0.02px)) {
		.gen-section :global(.gen-mobile-hidden) {
			display: none;
		}
	}
	/* A phone column takes the section heading one step down the type scale (an h2 reads at the
	   desktop h3 size), so a 36-character headline holds two or three lines instead of four and the
	   content still starts on the first screen. Every step stays above the one under it. */
	@container section (max-width: calc(36rem - 0.02px)) {
		.gen-section :global(.gen-heading[data-level='h1']) {
			font-size: var(--text-3xl);
		}
		.gen-section :global(.gen-heading[data-level='h2']) {
			font-size: var(--text-2xl);
		}
		.gen-section :global(.gen-heading[data-level='h3']) {
			font-size: var(--text-xl);
		}
	}
</style>
