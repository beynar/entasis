<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';
	import { CHART_RANGE_I18N } from '$lib/utils/chartRange.js';

	const I18N = {
		...CHART_RANGE_I18N,
		chartUnavailable: en.chartUnavailable,
		locale: en.locale,
		meter: en.meter
	};
</script>

<script lang="ts">
	import ArcMask from '../Slot/ArcMask.svelte';
	import AnimatedNumber from '../AnimatedNumber/AnimatedNumber.svelte';
	import { useTextFit } from '$lib/utils/useTextFit.js';
	import TextFit from '$lib/components/Slot/TextFit.svelte';
	import { formatNumber } from '$lib/utils/number.js';
	import { toPercent } from '$lib/utils/range.js';
	import { useDefaultColor } from '../Theme/theme.state.svelte.js';
	import { chartRange, chartReading, colorStops } from '$lib/utils/chartRange.js';
	import type { GaugeProps } from './gauge.props.js';
	import { useGaugeTheme } from './gauge.theme.js';

	let {
		ref = $bindable(),
		class: className,
		value,
		min: lower = 0,
		max: upper = 100,
		color,
		size,
		indicatorStyle = 'soft',
		trackVariant = 'rounded',
		pointerType = 'ring',
		label,
		variant = 'fill',
		thresholds = [],
		showPointer = true,
		showLimits = true,
		tickCount = 0,
		showIndicatorAs = 'value',
		animatedNumber = true,
		format,
		locale: localeProp,
		getAriaValueText,
		theme,
		...attachments
	}: GaugeProps = $props();

	const classes = $derived(useGaugeTheme(theme));
	const t = $derived(useScopedI18n(I18N));
	const locale = $derived(localeProp ?? t.locale);
	const baseColor = $derived(useDefaultColor(color));
	const { min, max } = $derived(chartRange(lower, upper));
	const reading = $derived(chartReading(value, min, max));
	const percent = $derived(reading.position);
	const percentage = $derived(showIndicatorAs === 'percentage');
	const amount = (n: number) => formatNumber(n, locale, format);
	const display = (n: number) =>
		percentage ? formatNumber((n - min) / (max - min), locale, { style: 'percent' }) : amount(n);
	const compactFormat = { notation: 'compact', maximumSignificantDigits: 3 } as const;
	const canCompact = (n: number | null) =>
		n !== null && !percentage && !format && Math.abs(n) >= 1000;
	const compact = (n: number) =>
		canCompact(n) ? formatNumber(n, locale, compactFormat) : undefined;
	const explicitTitle = (n: number | null) => {
		if (n === null || percentage || format?.notation !== 'compact') return;
		const full = formatNumber(n, locale, { ...format, notation: 'standard' });
		return full === display(n) ? undefined : full;
	};
	const formattedValue = $derived(
		reading.value === null ? t.chartUnavailable : display(reading.value)
	);
	let tight = $state(false);
	const measureReading = (node: HTMLElement) =>
		useTextFit(node, (next) => {
			tight = next;
		});
	const readingFormat = $derived(
		percentage
			? ({ style: 'percent' } as const)
			: canCompact(reading.value) && tight
				? compactFormat
				: format
	);
	const ticks = $derived(
		Number.isFinite(tickCount) ? Math.min(50, Math.max(0, Math.floor(tickCount))) : 0
	);

	const angles = $derived(Array.from({ length: ticks }, (_, i) => ((i + 1) * 180) / (ticks + 1)));

	const stops = $derived(colorStops(thresholds, min, max, baseColor));
	const band = $derived(
		stops.findLast((stop) => reading.bounded !== undefined && reading.bounded >= stop.value)
	);
	const active = $derived(band?.color ?? baseColor);
	const status = $derived([band?.label, reading.limitText(t, amount)].filter(Boolean).join(' · '));
	const spoken = $derived(
		reading.value === null
			? undefined
			: (getAriaValueText?.({ value: reading.value, formattedValue, min, max }) ??
					[formattedValue, status].filter(Boolean).join(' · '))
	);
	const clipId = $props.id();
	const maskId = clipId + '-indicator';
	const mask = $derived(indicatorStyle === 'striped' ? 'url(#' + maskId + ')' : undefined);
	const thickness = $derived(trackVariant === 'rounded' ? 14 : trackVariant === 'soft' ? 18 : 24);
	const cap = $derived(trackVariant === 'flat' ? 'butt' : 'round');
	const arc = 'M22 120 A98 98 0 0 1 218 120';
</script>

<div
	{...attachments}
	bind:this={ref}
	data-slot="gauge"
	class={classes.root({ size, className })}
	role={reading.value === null ? 'img' : 'meter'}
	data-overflow={reading.overflow}
	aria-label={reading.value === null
		? `${label || t.meter} · ${t.chartUnavailable}`
		: label || t.meter}
	aria-valuemin={reading.value === null ? undefined : min}
	aria-valuemax={reading.value === null ? undefined : max}
	aria-valuenow={reading.bounded}
	aria-valuetext={spoken}
>
	<div class={classes.dial()} aria-hidden="true">
		<svg class={classes.svg()} viewBox="0 0 240 134" stroke-width={thickness}>
			{#if trackVariant === 'soft'}
				<!-- Preserve the round moving fill tip, but trim the two fixed caps to a 4-unit radius. -->
				<defs>
					<clipPath id={clipId}>
						<path
							d="M0 0H240V120H227Q227 124 223 124H213Q209 124 209 120H31Q31 124 27 124H17Q13 124 13 120H0Z"
						/>
					</clipPath>
				</defs>
			{/if}
			{#if mask}
				<ArcMask id={maskId} cx={120} cy={120} />
			{/if}
			<g
				mask={variant === 'bands' ? mask : undefined}
				clip-path={trackVariant === 'soft' ? `url(#${clipId})` : undefined}
			>
				{#if variant === 'bands'}
					{#if cap === 'round'}
						<!-- Only the two ends of the scale are rounded. Interior caps would distort short bands. -->
						<path
							class={classes.band({ indicatorStyle })}
							data-color={stops[0].color}
							d="M22 120v0"
							stroke-linecap="round"
						/>
						<path
							class={classes.band({ indicatorStyle })}
							data-color={stops.findLast((stop) => stop.value < max)?.color}
							d="M218 120v0"
							stroke-linecap="round"
						/>
					{/if}
					{#each stops as stop, i (stop.value)}
						{@const start = toPercent(stop.value, min, max)}
						{@const end = toPercent(stops[i + 1]?.value ?? max, min, max)}
						<path
							data-slot="gauge-band"
							data-color={stop.color}
							class={classes.band({ indicatorStyle })}
							d={arc}
							pathLength="100"
							stroke-dasharray="0 {start} {end - start} 100"
						/>
					{/each}
					{#each stops.slice(1) as stop (stop.value)}
						{#if stop.value < max}
							<path
								class={classes.outline()}
								d="M9 120h26"
								stroke-width="2.5"
								transform="rotate({toPercent(stop.value, min, max) * 1.8} 120 120)"
							/>
						{/if}
					{/each}
				{:else}
					<path class={classes.track()} d={arc} stroke-linecap={cap} />
					<path
						data-slot="gauge-indicator"
						{mask}
						data-color={active}
						class={classes.indicator({ indicatorStyle })}
						d={arc}
						pathLength="100"
						stroke-dasharray="100"
						stroke-linecap={percent === 0 ? 'butt' : cap}
						style:stroke-dashoffset={100 - percent}
					/>
				{/if}
			</g>
			{#each angles as angle (angle)}
				<path
					class={classes.tick()}
					d="M{29 + thickness / 2} 120h4"
					stroke-linecap="round"
					stroke-width="1.5"
					transform="rotate({angle} 120 120)"
				/>
			{/each}
			{#if reading.value !== null && (showPointer || variant === 'bands')}
				<g
					data-slot="gauge-pointer"
					class={classes.pointer({ pointerType })}
					style:transform-origin="120px 120px"
					style:transform="rotate({percent * 1.8}deg)"
					data-color={active}
				>
					{#if pointerType === 'ring'}
						<circle class={classes.outline()} cx="22" cy="120" r="10" stroke-width="5" />
						<circle cx="22" cy="120" r="8" stroke-width="5" />
					{:else}
						{@const half = pointerType === 'pill' ? 6 : thickness / 2 + 4}
						{@const weight = pointerType === 'pill' ? 8 : 4}
						{@const mark = `M${22 - half} 120h${half * 2}`}
						<path
							class={classes.outline()}
							d={mark}
							stroke-linecap="round"
							stroke-width={weight + 4}
						/>
						<path d={mark} stroke-linecap="round" stroke-width={weight} />
					{/if}
				</g>
			{/if}
		</svg>
		<div
			class={classes.value()}
			data-slot="gauge-value"
			title={animatedNumber && readingFormat === compactFormat
				? formattedValue
				: explicitTitle(reading.value)}
		>
			{#if reading.value === null}<TextFit>{t.chartUnavailable}</TextFit>{:else if animatedNumber}
				{#if canCompact(reading.value)}
					<!-- Measure the full reading independently of the moving digits and compact suffix. -->
					<span class="invisible absolute inset-0 flex overflow-clip">
						<span class="w-max shrink-0 whitespace-nowrap" {@attach measureReading}>
							{formattedValue}
						</span>
					</span>
				{/if}
				<AnimatedNumber
					value={percentage ? reading.share! : reading.value}
					{locale}
					format={readingFormat}
				/>
			{:else}
				<TextFit compact={compact(reading.value)} compactTitle={formattedValue}>
					{formattedValue}
				</TextFit>
			{/if}
		</div>
	</div>
	{#if label || showLimits}
		<div class={classes.footer()} aria-hidden="true" dir="ltr">
			{#if showLimits}<span class={classes.limit()} title={explicitTitle(min)}>
					<TextFit compact={compact(min)} compactTitle={display(min)}>{display(min)}</TextFit>
				</span>{/if}
			{#if label}<span class={classes.label()} dir="auto">{label}</span>{/if}
			{#if showLimits}<span class={classes.limit()} title={explicitTitle(max)}>
					<TextFit compact={compact(max)} compactTitle={display(max)}>{display(max)}</TextFit>
				</span>{/if}
		</div>
	{/if}
	{#if status}<div aria-hidden="true" data-slot="gauge-status" class={classes.status()}>
			{status}
		</div>{/if}
</div>
