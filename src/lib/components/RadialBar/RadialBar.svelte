<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';
	import { CHART_RANGE_I18N } from '$lib/utils/chartRange.js';

	const I18N = {
		...CHART_RANGE_I18N,
		chartRange: en.chartRange,
		chartUnavailable: en.chartUnavailable,
		locale: en.locale
	};
</script>

<script lang="ts">
	import ChartDetail from '../Slot/ChartDetail.svelte';
	import { chartTap } from '../chartTap.js';
	import ArcMask from '../Slot/ArcMask.svelte';
	import { hasContext } from 'svelte';
	import { tooltip as hint } from '../Tooltip/tooltip.attachment.svelte.js';
	import { formatNumber } from '$lib/utils/number.js';
	import { chartRange, chartReading } from '$lib/utils/chartRange.js';
	import { useDefaultColor } from '../Theme/theme.state.svelte.js';
	import AnimatedNumber from '../AnimatedNumber/AnimatedNumber.svelte';
	import TextFit from '../Slot/TextFit.svelte';
	import type { RadialBarProps } from './radialBar.props.js';
	import { useRadialBarTheme } from './radialBar.theme.js';

	let {
		ref = $bindable(),
		class: className,
		label,
		data,
		showLegend = true,
		showValue = true,
		centerMode = 'first',
		showIndicatorAs = 'value',
		variant = 'full',
		indicatorStyle = 'soft',
		trackVariant = 'rounded',
		thickness = 'normal',
		trackColor = 'neutral',
		showTrack = true,
		tooltip = true,
		color,
		size,
		min: lower,
		max: upper,
		locale: localeProp,
		format,
		theme,
		...attachments
	}: RadialBarProps = $props();
	const themed = hasContext('entasisTheme');
	const hints = $derived(themed && tooltip !== false);
	const hintColor = $derived(typeof tooltip === 'string' ? tooltip : 'neutral');
	const classes = $derived(useRadialBarTheme(theme));
	const t = $derived(useScopedI18n(I18N));
	const locale = $derived(localeProp ?? t.locale);
	const roleColor = $derived(useDefaultColor(color));
	const percentage = $derived(showIndicatorAs === 'percentage');
	const inspectable = $derived(!!tooltip || centerMode === 'active');
	const amount = (n: number) => formatNumber(n, locale, format);
	const sweep = $derived(variant === 'arc' ? 75 : 100);
	const rotation = $derived(variant === 'arc' ? 'rotate(135 100 100)' : 'rotate(-90 100 100)');
	const cap = $derived(trackVariant === 'rounded' ? 'round' : 'butt');
	const pitch = $derived(Math.min(16, 46 / Math.max(data.length, 1)));
	const rings = $derived(
		data.map((item, index) => {
			const { min, max } = chartRange(item.min ?? lower, item.max ?? upper);
			const reading = chartReading(item.value, min, max);
			const share =
				reading.share === null ? '—' : formatNumber(reading.share, locale, { style: 'percent' });
			const raw = reading.value === null ? t.chartUnavailable : amount(reading.value);
			const limit = reading.limitText(t, amount);
			const scale =
				min === 0
					? `${raw} / ${amount(max)} · ${share}`
					: `${raw} · ${t.chartRange(share, amount(min), amount(max))}`;
			const detail = reading.value === null ? raw : [scale, limit].filter(Boolean).join(' · ');
			return {
				id: item.id,
				label: item.label,
				color: item.color ?? roleColor,
				min,
				max,
				...reading,
				percent: reading.position,
				text: percentage && reading.value !== null ? share : raw,
				detail,
				radius: 98 - (index + 0.5) * pitch
			};
		})
	);
	type Id = string | number;
	let hovered = $state<Id>();
	let focused = $state<Id>();
	let touched = $state<Id>();
	const selected = $derived(inspectable ? (hovered ?? touched ?? focused) : undefined);
	const first = $derived(rings[0]);
	const current = $derived(rings.find((ring) => ring.id === selected) ?? first);
	const center = $derived(centerMode === 'active' ? current : first);
	const tap = (id: Id) =>
		chartTap(() => {
			hovered = focused = undefined;
			touched = touched === id ? undefined : id;
		});
	function enter(event: PointerEvent, id: Id) {
		if (event.pointerType === 'touch') return;
		touched = undefined;
		hovered = id;
	}
	function navigate(event: KeyboardEvent) {
		if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
		const rtl = getComputedStyle(event.currentTarget as Element).direction === 'rtl';
		const step =
			event.key === (rtl ? 'ArrowLeft' : 'ArrowRight') || event.key === 'ArrowDown'
				? 1
				: event.key === (rtl ? 'ArrowRight' : 'ArrowLeft') || event.key === 'ArrowUp'
					? -1
					: 0;
		if (!step && event.key !== 'Home' && event.key !== 'End') return;
		event.preventDefault();
		const index =
			event.key === 'Home'
				? 0
				: event.key === 'End'
					? rings.length - 1
					: (rings.indexOf(current) + step + rings.length) % rings.length;
		hovered = touched = undefined;
		focused = rings[index].id;
	}
	const chartId = $props.id();
	const stripeMaskId = chartId + '-stripe';
</script>

{#snippet ringHint(ring: (typeof rings)[number])}
	{ring.label} · {ring.detail}
{/snippet}
{#snippet dialHint()}{#if current}{@render ringHint(current)}{/if}{/snippet}

<div
	{...attachments}
	bind:this={ref}
	class={classes.root({ className })}
	data-slot="radial-bar"
	role="group"
	aria-label={label}
>
	{#if first}
		<!-- One focus stop for inspecting read-only rings with arrow keys. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<div
			data-slot="radial-bar-dial"
			class={classes.dial({ size, fluid: !size })}
			role="group"
			aria-label={selected !== undefined && !hints
				? `${label} · ${current.label} · ${current.detail}`
				: label}
			tabindex={inspectable ? 0 : undefined}
			onfocus={(event) => {
				if (event.currentTarget.matches(':focus-visible')) focused = first.id;
			}}
			onblur={() => (focused = undefined)}
			onkeydown={inspectable ? navigate : undefined}
			{@attach hints ? hint({ content: dialHint, color: hintColor, delay: 0 }) : undefined}
		>
			<svg
				class={classes.svg()}
				aria-hidden="true"
				viewBox="0 0 200 200"
				stroke-width={pitch * { thin: 0.4, normal: 0.74, thick: 0.92 }[thickness]}
			>
				{#if indicatorStyle === 'striped'}
					<ArcMask id={stripeMaskId} cx={100} cy={100} />
				{/if}
				{#each rings as ring (ring.id)}
					<g
						role="presentation"
						data-highlighted={selected === ring.id ? '' : undefined}
						opacity={selected !== undefined && current.id !== ring.id ? 0.45 : 1}
						onpointerover={inspectable ? (event) => enter(event, ring.id) : undefined}
						onpointerleave={() => (hovered = undefined)}
						{@attach inspectable ? tap(ring.id) : undefined}
					>
						{#if showTrack}
							<circle
								cx="100"
								cy="100"
								r={ring.radius}
								class={classes.track()}
								data-slot="radial-bar-track"
								data-color={trackColor}
								pathLength="100"
								stroke-dasharray={sweep + ' 100'}
								stroke-linecap={cap}
								transform={rotation}
							/>
						{/if}
						<circle
							cx="100"
							cy="100"
							r={ring.radius}
							data-slot="radial-bar-ring"
							mask={indicatorStyle === 'striped' ? 'url(#' + stripeMaskId + ')' : undefined}
							data-color={ring.color}
							class={classes.ring({ indicatorStyle })}
							pathLength="100"
							stroke-dasharray={sweep + ' 100'}
							stroke-linecap={ring.percent === 0 ? 'butt' : cap}
							transform={rotation}
							style:stroke-dashoffset={(sweep * (100 - ring.percent)) / 100}
						/>
					</g>
				{/each}
			</svg>
			{#if showValue}
				<div class={classes.center()} aria-hidden="true">
					{#if center.value === null}<TextFit>{t.chartUnavailable}</TextFit>{:else}
						<AnimatedNumber
							class={classes.value()}
							value={percentage ? center.share! : center.value}
							format={percentage ? { style: 'percent' } : format}
							{locale}
						/>
					{/if}
					<TextFit>
						{center.label}{center.overflow === 'above'
							? ' ↑'
							: center.overflow === 'below'
								? ' ↓'
								: ''}
					</TextFit>
				</div>
			{/if}
		</div>
	{/if}
	<div data-slot="radial-bar-legend" class={showLegend ? classes.legend() : 'sr-only'}>
		{#each rings as ring (ring.id)}
			{#snippet itemHint()}{@render ringHint(ring)}{/snippet}
			<div
				tabindex="-1"
				{@attach hints && showLegend
					? hint({ content: itemHint, color: hintColor, delay: 0 })
					: undefined}
				role={ring.value === null ? 'img' : 'meter'}
				aria-label={ring.value === null ? `${ring.label} · ${ring.detail}` : ring.label}
				aria-valuenow={ring.bounded}
				aria-valuemin={ring.value === null ? undefined : ring.min}
				aria-valuemax={ring.value === null ? undefined : ring.max}
				aria-valuetext={ring.value === null ? undefined : ring.detail}
				data-overflow={ring.overflow}
				data-highlighted={selected === ring.id ? '' : undefined}
				onpointerenter={inspectable ? (event) => enter(event, ring.id) : undefined}
				onpointerleave={() => (hovered = undefined)}
				{@attach inspectable ? tap(ring.id) : undefined}
				class={classes.item()}
			>
				<span class={classes.swatch()} data-color={ring.color}></span>
				<span>{ring.label}</span>
				<TextFit>
					{ring.overflow === 'above' ? '↑ ' : ring.overflow === 'below' ? '↓ ' : ''}{ring.text}
				</TextFit>
			</div>
		{/each}
	</div>
	{#if tooltip && selected !== undefined && current?.id === selected && (!hints || touched !== undefined)}
		<ChartDetail text={`${current.label} · ${current.detail}`} />
	{/if}
</div>
