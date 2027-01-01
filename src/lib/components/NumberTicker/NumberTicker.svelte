<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = { chartUnavailable: en.chartUnavailable, locale: en.locale };
</script>

<script lang="ts">
	import { formatNumber } from '$lib/utils/number.js';
	import AnimatedNumber from '../AnimatedNumber/AnimatedNumber.svelte';
	import { useDefaultColor, useDefaultDensity } from '../Theme/theme.state.svelte.js';
	import type { NumberTickerProps } from './numberTicker.props.js';
	import { useNumberTickerTheme } from './numberTicker.theme.js';

	let {
		ref = $bindable(),
		class: className,
		label,
		value,
		variant = 'soft',
		split = true,
		color,
		size,
		density: densityProp,
		trend = 'auto',
		continuous = false,
		animated = true,
		duration = 650,
		prefix = '',
		suffix = '',
		format,
		locale: localeProp,
		theme,
		...attachments
	}: NumberTickerProps = $props();

	const density = $derived(useDefaultDensity(densityProp));
	const classes = $derived(useNumberTickerTheme(theme));
	const roleColor = $derived(useDefaultColor(color));
	const t = $derived(useScopedI18n(I18N));
	const locale = $derived(localeProp ?? t.locale);
	const reading = $derived(typeof value === 'bigint' || Number.isFinite(value) ? value : null);
	const timing = $derived(Number.isFinite(duration) ? Math.max(0, duration) : 650);
	const text = $derived(prefix + formatNumber(reading, locale, format) + suffix);
	// Size the wheels before hydration. AnimatedNumber fits the actual glyph
	// run when a currency sign or localized separator needs additional room.
	const wheels = $derived(text.match(/\p{Number}/gu)?.length ?? 0);
	const units = $derived(Math.max(1, wheels * 0.94 + (Array.from(text).length - wheels) * 0.4));
</script>

<div
	{...attachments}
	bind:this={ref}
	data-slot="number-ticker"
	data-split={split ? '' : undefined}
	role="group"
	aria-label={label}
	data-color={roleColor}
	class={classes.root({ className })}
	style:--ticker-units={units}
	style:--ticker-wheels={wheels}
>
	{#if label}<span data-slot="number-ticker-label" class={classes.label()} aria-hidden="true">
			{label}
		</span>{/if}
	{#if reading === null}<span class={classes.label()}>{t.chartUnavailable}</span>{:else}
		<AnimatedNumber
			value={reading}
			{format}
			{locale}
			{prefix}
			{suffix}
			{trend}
			{continuous}
			animated={animated && timing > 0}
			duration={timing}
			class={classes.number({ size, density })}
			theme={{
				digit: { base: classes.digit({ variant, split }) },
				symbol: { base: classes.symbol() }
			}}
		/>
	{/if}
</div>

<style>
	/* Each wheel advances one place at a time. Its signed offset controls both
	   directions, even when a new value interrupts a half-finished flip. */
	[data-split] {
		--animated-number-wheel-easing: staggered;
	}
	/* The lip, seam and hinge pins belong to the frame, above both faces. */
	[data-split] :global([data-wheel])::after {
		background: linear-gradient(
			transparent 50%,
			rgb(0 0 0 / 0.11) 50% calc(50% + 1px),
			rgb(0 0 0 / 0.045) calc(50% + 1px)
		);
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 0.18),
			inset 0 -0.035em 0 rgb(0 0 0 / 0.1);
	}
	[data-split] :global([data-wheel])::before {
		content: '';
		position: absolute;
		z-index: 11;
		inset: 46.5% 0;
		border-inline: max(1px, 0.022em) solid color-mix(in oklab, currentColor 16%, transparent);
		pointer-events: none;
	}

	/* Keep the real localized glyph in flow for its width and baseline. Only
	   the two faces on either side of the current wheel position are visible. */
	[data-split] :global([data-slot='animated-number-numeral'][data-glyph]) {
		--distance: abs(var(--_offset));
		width: 100%;
		left: 0;
		transform: none;
		background-color: inherit;
		visibility: hidden;
		opacity: clamp(0, 1 - round(down, var(--distance), 1), 1);
		z-index: calc(2 - round(nearest, var(--distance), 1));
	}
	[data-split] :global([data-glyph][data-current]) {
		position: relative;
	}
	[data-split] :global([data-glyph])::before,
	[data-split] :global([data-glyph])::after {
		content: attr(data-glyph);
		position: absolute;
		inset: 0;
		padding: inherit;
		background-color: inherit;
		visibility: visible;
		backface-visibility: hidden;
		pointer-events: none;
		--fold: clamp(0, var(--side) * var(--_offset) * 2, 1);
		transform: perspective(4em) rotateX(calc(var(--side) * 90deg * pow(var(--fold), 1.4)));
		box-shadow: inset 0 0 0 1em rgb(0 0 0 / calc(var(--fold) * 0.25));
	}
	[data-split] :global([data-glyph])::before {
		--side: -1;
		clip-path: inset(0 0 50%);
	}
	[data-split] :global([data-glyph])::after {
		--side: 1;
		clip-path: inset(50% 0 0);
	}
</style>
