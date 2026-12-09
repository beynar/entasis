<script lang="ts" module>
	import type { PhotoSubject } from '../content.js';

	export type CoverStyle = 'photo' | 'block' | 'type';
	export type CoverFill = 'primary' | 'ink' | 'muted';

	export interface CoverData {
		masthead: string;
		number: string;
		season: string;
		coverLine: string;
		subline: string;
		photo?: [PhotoSubject, number];
	}
</script>

<script lang="ts">
	import { photoOf } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';

	/**
	 * A magazine cover drawn from tokens: a masthead set to the cover's width, an issue rule, the
	 * art (a photograph under a veil of the surface, geometric shapes in the cover's ink, or a
	 * giant issue numeral) and a cover line. It is one image to assistive technology, named by
	 * `label`, and every length is relative to the cover itself, so it reads the same at any size.
	 */
	interface Props {
		cover: CoverData;
		style: CoverStyle;
		fill: CoverFill;
		/** Which geometric composition a colour-block cover draws; any integer, wrapped. */
		art?: number;
		lifted?: boolean;
		class?: string;
	}

	let { cover, style, fill, art = 0, lifted = false, class: className = '' }: Props = $props();

	const fills: Record<CoverFill, { surface: string; bg: string }> = {
		primary: { surface: 'bg-primary text-primary-contrast', bg: 'bg-primary' },
		ink: { surface: 'bg-neutral text-neutral-contrast', bg: 'bg-neutral' },
		muted: { surface: 'bg-primary-muted text-primary-muted-readable', bg: 'bg-primary-muted' }
	};
	const surface = $derived(style === 'photo' ? 'bg-surface text-neutral' : fills[fill].surface);
	const inner = $derived(fills[fill].bg);
	const kit = useSectionKit();
	// The masthead fills the cover's width: longer titles step down so they never clip. The estimate
	// is set for the sans face; the display serifs set narrower (the condensed serif fills 0.60 of
	// the measure, the classic one 0.72, where the sans fills 0.87), so they scale up to the same
	// width.
	const faceWidth: Record<string, number> = { serif: 1.44, classic: 1.2 };
	const mastheadSize = $derived(
		`${(Math.min(20, 88 / (cover.masthead.length * 0.62)) * (faceWidth[kit.display] ?? 1)).toFixed(1)}cqw`
	);
	// A masthead with descenders (Monday) drops them below its tight line box: it keeps them clear
	// of the issue rule under it.
	const descends = $derived(/[gjpqy]/.test(cover.masthead));
	const composition = $derived(Math.abs(art) % 4);
	const numeral = $derived(cover.number.replace(/\D/g, ''));
	// The giant numeral fills the cover's measure: three digits step down so the last never clips.
	const numeralSize = $derived(`${Math.min(52, 80 / (numeral.length * 0.62)).toFixed(1)}cqw`);
</script>

<div
	role="img"
	aria-label="Cover of {cover.masthead}, {cover.number}, {cover.season}: {cover.coverLine}"
	class="cover relative aspect-3/4 overflow-hidden rounded-sm {surface} {lifted
		? 'shadow-lg'
		: 'ring-neutral-muted ring-1'} {className}"
>
	{#if style === 'photo' && cover.photo}
		<img
			src={photoOf(cover.photo[0], cover.photo[1])}
			alt=""
			loading="lazy"
			class="absolute inset-0 size-full object-cover"
		/>
		<div class="cover-veil absolute inset-0"></div>
	{/if}
	<div class="cover-pad relative flex h-full flex-col">
		<span
			class="gen-display cover-masthead block font-black"
			data-descends={descends || undefined}
			style:font-size={mastheadSize}
		>
			{cover.masthead}
		</span>
		<div class="cover-meta flex justify-between border-t border-current font-mono uppercase">
			<span>{cover.number}</span>
			<span>{cover.season}</span>
		</div>

		<div class="relative min-h-0 flex-1">
			{#if style === 'block'}
				{#if composition === 0}
					<span class="cover-disc absolute start-1/2 top-1/2 rounded-full bg-current"></span>
					<span class="cover-dot absolute rounded-full {inner}"></span>
				{:else if composition === 1}
					<div class="cover-bars absolute inset-x-0 top-1/2 flex flex-col">
						<span class="w-[85%] rounded-full bg-current"></span>
						<span class="w-[70%] rounded-full bg-current"></span>
						<span class="w-[92%] rounded-full bg-current"></span>
						<span class="w-[48%] rounded-full bg-current"></span>
					</div>
				{:else if composition === 2}
					<span class="cover-sun absolute rounded-full bg-current"></span>
					<span class="cover-arch absolute start-[8%] bottom-0 w-[84%] rounded-t-full bg-current"
					></span>
				{:else}
					<div class="cover-towers absolute inset-x-[6%] bottom-0 flex items-end">
						<span class="h-[55%] flex-1 bg-current"></span>
						<span class="h-[90%] flex-1 bg-current"></span>
						<span class="h-[38%] flex-1 bg-current"></span>
					</div>
				{/if}
			{:else if style === 'type'}
				<span
					class="gen-display cover-numeral absolute start-0 bottom-0 font-black tabular-nums"
					style:font-size={numeralSize}
				>
					{numeral}
				</span>
			{/if}
		</div>

		<div class="cover-lines flex flex-col">
			<span class="gen-display cover-line font-bold text-balance">{cover.coverLine}</span>
			<span class="cover-sub">{cover.subline}</span>
		</div>
	</div>
</div>

<style>
	.cover {
		container: cover / inline-size;
	}
	/* Text over a photograph sits on a veil of the surface, strongest under the masthead and lines. */
	.cover-veil {
		background-image: linear-gradient(
			to bottom,
			color-mix(in oklab, var(--color-surface) 88%, transparent) 0%,
			color-mix(in oklab, var(--color-surface) 30%, transparent) 34%,
			transparent 52%,
			color-mix(in oklab, var(--color-surface) 40%, transparent) 66%,
			color-mix(in oklab, var(--color-surface) 92%, transparent) 100%
		);
	}
	.cover-pad {
		padding: 6cqw;
		gap: 2.5cqw;
	}
	.cover-masthead {
		line-height: 0.86;
		letter-spacing: -0.04em;
		white-space: nowrap;
	}
	.cover-masthead[data-descends] {
		padding-bottom: 0.14em;
	}
	.cover-meta {
		padding-top: 1.6cqw;
		font-size: 3.4cqw;
		letter-spacing: 0.06em;
	}
	.cover-line {
		font-size: 8cqw;
		line-height: 1;
		letter-spacing: -0.02em;
	}
	.cover-sub {
		font-size: 3.8cqw;
		line-height: 1.25;
	}
	.cover-lines {
		gap: 1.5cqw;
	}
	.cover-disc {
		width: 54cqw;
		height: 54cqw;
		translate: -50% -50%;
	}
	:global([dir='rtl']) .cover-disc {
		translate: 50% -50%;
	}
	.cover-dot {
		width: 16cqw;
		height: 16cqw;
		inset-inline-start: 50%;
		top: 32%;
	}
	.cover-bars {
		gap: 4cqw;
		translate: 0 -50%;
	}
	.cover-bars > span {
		height: 7cqw;
	}
	.cover-sun {
		width: 22cqw;
		height: 22cqw;
		inset-inline-end: 10%;
		top: 6%;
	}
	.cover-arch {
		height: 42cqw;
	}
	.cover-towers {
		gap: 4cqw;
		height: 100%;
	}
	.cover-numeral {
		line-height: 0.8;
		letter-spacing: -0.06em;
	}
</style>
