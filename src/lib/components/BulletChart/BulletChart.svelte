<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';
	import { CHART_RANGE_I18N } from '$lib/utils/chartRange.js';

	const I18N = {
		...CHART_RANGE_I18N,
		bulletChartTarget: en.bulletChartTarget,
		chartUnavailable: en.chartUnavailable,
		locale: en.locale
	};
</script>

<script lang="ts">
	import { chartRange, chartReading, colorStops } from '$lib/utils/chartRange.js';
	import { toPercent } from '$lib/utils/range.js';
	import { formatNumber } from '$lib/utils/number.js';
	import { useDefaultColor } from '../Theme/theme.state.svelte.js';
	import AnimatedNumber from '../AnimatedNumber/AnimatedNumber.svelte';
	import TextFit from '../Slot/TextFit.svelte';
	import type { BulletChartProps } from './bulletChart.props.js';
	import { useBulletChartTheme } from './bulletChart.theme.js';

	let {
		ref = $bindable(),
		class: className,
		label,
		value,
		target,
		targetLabel,
		showDelta = false,
		thresholds = [],
		showLimits = true,
		variant = 'marker',
		indicatorStyle = 'soft',
		trackVariant = 'soft',
		trackStyle = 'soft',
		pointerType = 'line',
		targetColor = 'neutral',
		trackColor,
		color,
		size = 'normal',
		min: lower,
		max: upper,
		locale: localeProp,
		format,
		theme,
		...attachments
	}: BulletChartProps = $props();
	const classes = $derived(useBulletChartTheme(theme));
	const t = $derived(useScopedI18n(I18N));
	const locale = $derived(localeProp ?? t.locale);
	const roleColor = $derived(useDefaultColor(color));
	const { min, max } = $derived(chartRange(lower, upper));
	const reading = $derived(chartReading(value, min, max));
	const goal = $derived(chartReading(target, min, max));
	const marker = $derived(variant === 'marker');
	const display = (n: number) => formatNumber(n, locale, format);
	const stops = $derived(colorStops(thresholds, min, max, trackColor ?? roleColor));
	const status = $derived(
		stops.findLast((stop) => reading.bounded !== undefined && stop.value <= reading.bounded)?.label
	);
	const delta = $derived(
		showDelta && reading.value !== null && goal.value !== null
			? formatNumber(reading.value - goal.value, locale, { ...format, signDisplay: 'exceptZero' })
			: ''
	);
	const notes = $derived(
		[status, reading.limitText(t, display), delta && `Δ ${delta}`].filter(Boolean).join(' · ')
	);
	const readingText = $derived(
		[reading.value === null ? t.chartUnavailable : display(reading.value), notes]
			.filter(Boolean)
			.join(' · ')
	);
	const goalText = $derived(
		[
			`${targetLabel ?? t.bulletChartTarget} ${goal.value === null ? t.chartUnavailable : display(goal.value)}`,
			goal.limitText(t, display)
		]
			.filter(Boolean)
			.join(' · ')
	);
	const stacked = $derived(
		!showLimits ||
			!!goal.overflow ||
			goalText.length > 18 ||
			Math.max(display(min).length, display(max).length) > 9
	);
</script>

<div
	{...attachments}
	bind:this={ref}
	data-slot="bullet-chart"
	class={classes.root({ className })}
	role={reading.value === null ? 'img' : 'meter'}
	data-overflow={reading.overflow}
	aria-label={reading.value === null ? `${label} · ${readingText} · ${goalText}` : label}
	aria-valuemin={reading.value === null ? undefined : min}
	aria-valuemax={reading.value === null ? undefined : max}
	aria-valuenow={reading.bounded}
	aria-valuetext={reading.value === null ? undefined : `${readingText}, ${goalText}`}
>
	<div class={classes.header()} aria-hidden="true">
		<span class={classes.label()}>{label}</span>
		<span class={classes.value({ size })}>
			{#if reading.value === null}<TextFit>{t.chartUnavailable}</TextFit>{:else}
				<AnimatedNumber value={reading.value} {format} {locale} />
			{/if}
		</span>
	</div>
	<div class={classes.track({ size, marker })} aria-hidden="true" dir="ltr">
		<div class={classes.scale({ trackVariant })}>
			<svg
				class={classes.svg({ trackVariant, trackStyle })}
				viewBox="0 0 100 24"
				preserveAspectRatio="none"
			>
				{#each stops as stop, i (stop.value)}
					{@const x = toPercent(stop.value, min, max)}
					<rect
						data-slot="bullet-chart-band"
						class={classes.band({ trackStyle })}
						data-color={stop.color}
						{x}
						width={toPercent(stops[i + 1]?.value ?? max, min, max) - x}
						height="24"
					/>
					{#if trackStyle !== 'solid' && x > 0 && x < 100}
						<line
							data-slot="bullet-chart-threshold"
							x1={x}
							x2={x}
							y1="0"
							y2="24"
							vector-effect="non-scaling-stroke"
							class={classes.threshold()}
						/>
					{/if}
				{/each}
			</svg>
			<span
				data-slot={marker ? 'bullet-chart-tint' : 'bullet-chart-bar'}
				data-color={roleColor}
				class={classes.bar({
					variant,
					trackVariant: marker ? 'flat' : trackVariant,
					indicatorStyle
				})}
				style:width="{reading.position}%"
			></span>
		</div>
		{#if marker && reading.value !== null}
			<svg
				data-slot="bullet-chart-marker"
				data-color={roleColor}
				class={classes.marker()}
				style:left="{reading.position}%"
				viewBox="0 0 12 7"
			>
				<path d="M1.5 0h9a1 1 0 0 1 .71 1.71l-4.5 4.5a1 1 0 0 1-1.42 0l-4.5-4.5A1 1 0 0 1 1.5 0Z" />
			</svg>
		{/if}
		{#if goal.value !== null}<span
				data-overflow={goal.overflow}
				class={classes.target({ pointerType, marker })}
				data-color={targetColor}
				data-slot="bullet-chart-target"
				style:left="{goal.position}%"
			></span>{/if}
	</div>
	<div class={classes.footer({ stacked })} aria-hidden="true" dir="ltr">
		{#if showLimits}<TextFit>{formatNumber(min, locale, format)}</TextFit>{/if}
		<span data-slot="bullet-chart-goal" class={classes.goal({ stacked })} dir="auto">
			{goalText}
		</span>
		{#if showLimits}<TextFit>{formatNumber(max, locale, format)}</TextFit>{/if}
	</div>
	{#if notes}<div data-slot="bullet-chart-status" aria-hidden="true" class={classes.status()}>
			{notes}
		</div>{/if}
</div>
