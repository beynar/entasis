<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = {
		chartChange: en.chartChange,
		chartCompared: en.chartCompared,
		chartUnavailable: en.chartUnavailable,
		locale: en.locale
	};
</script>

<script lang="ts">
	import ChartDetail from '../Slot/ChartDetail.svelte';
	import { chartTap } from '../chartTap.js';
	import { hasContext } from 'svelte';
	import { formatNumber } from '$lib/utils/number.js';
	import { useDefaultColor, useDefaultDensity } from '../Theme/theme.state.svelte.js';
	import { tooltip as hint } from '../Tooltip/tooltip.attachment.svelte.js';
	import { useChartSteps } from '../chartSteps.svelte.js';
	import TextFit from '../Slot/TextFit.svelte';
	import type { FunnelProps } from './funnel.props.js';
	import { useFunnelTheme } from './funnel.theme.js';

	let {
		ref = $bindable(),
		class: className,
		label,
		data,
		variant = 'soft',
		shape = 'tapered',
		align = 'center',
		labelPosition = 'auto',
		rate = 'first',
		showValues = true,
		showDelta = false,
		color,
		size,
		density: densityProp,
		tooltip = true,
		format,
		locale: localeProp,
		theme,
		...attachments
	}: FunnelProps = $props();

	const density = $derived(useDefaultDensity(densityProp));
	const classes = $derived(useFunnelTheme(theme));
	const roleColor = $derived(useDefaultColor(color));
	const t = $derived(useScopedI18n(I18N));
	const locale = $derived(localeProp ?? t.locale);
	const themed = hasContext('entasisTheme');
	const hintColor = $derived(typeof tooltip === 'string' ? tooltip : 'neutral');
	const stages = $derived.by(() => {
		const values = data.map(({ value }) =>
			value !== null && Number.isFinite(value) && value >= 0 ? value : null
		);
		const max = values.reduce<number>((largest, n) => Math.max(largest, n ?? 0), 0);
		const widths = values.map((n) => (max && n !== null ? (n / max) * 100 : 0));
		const percent = (ratio: number) =>
			Number.isFinite(ratio)
				? formatNumber(ratio, locale, { style: 'percent', maximumFractionDigits: 1 })
				: '—';
		return data.map((item, i) => {
			const value = values[i];
			const amount = value === null ? t.chartUnavailable : formatNumber(value, locale, format);
			const previous = values[i - 1];
			const baseIndex = rate === 'previous' && i > 0 ? i - 1 : 0;
			const base = values[baseIndex];
			const conversion = value !== null && base ? percent(value / base) : '—';
			const delta = value !== null && previous != null ? value - previous : null;
			const difference =
				delta === null
					? '—'
					: formatNumber(delta, locale, { ...format, signDisplay: 'exceptZero' });
			const relative =
				delta !== null && previous
					? formatNumber(delta / previous, locale, {
							style: 'percent',
							signDisplay: 'exceptZero',
							maximumFractionDigits: 1
						})
					: '—';
			const caption = [item.label, amount];
			if (i && rate !== 'none') {
				caption.push(
					`${conversion} · ${t.chartCompared(data[baseIndex].label)} (${base === null ? t.chartUnavailable : formatNumber(base, locale, format)})`
				);
			}
			if (i && (showDelta || rate !== 'none')) {
				caption.push(`${t.chartChange} (${data[i - 1].label}) ${difference} · ${relative}`);
			}
			return {
				...item,
				amount,
				conversion,
				difference,
				caption: caption.join(' · '),
				inspectable: !!tooltip && (!showValues || (i > 0 && (showDelta || rate !== 'none'))),
				width: widths[i],
				// A zero has no surface. Do not interpolate across an unknown next count.
				next: !widths[i] || values[i + 1] == null ? widths[i] : widths[i + 1]
			};
		});
	});
	const navigation = useChartSteps(() => stages);
	function taper(width: number, next: number) {
		const x = align === 'center' ? (100 - width) / 2 : 0;
		const y = align === 'center' ? (100 - next) / 2 : 0;
		return `polygon(${x}% 0, ${x + width}% 0, ${y + next}% 100%, ${y}% 100%)`;
	}
</script>

<div {...attachments} bind:this={ref} data-slot="funnel" class={classes.root({ className })}>
	<ol aria-label={label} class={classes.list({ density })}>
		{#each stages as stage, i (stage.id)}
			{@const hints = themed && stage.inspectable}
			{#snippet detail()}{stage.caption}{/snippet}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
			<li
				data-slot="funnel-stage"
				{@attach stage.inspectable ? chartTap(() => navigation.inspect(stage.id)) : undefined}
				aria-label={stage.caption}
				class={classes.stage({ size, labelPosition })}
				data-color={stage.color ?? roleColor}
				tabindex={hints ? navigation.tabindex(stage.id) : undefined}
				onfocus={() => navigation.focus(stage.id)}
				onkeydown={hints ? navigation.navigate : undefined}
				title={stage.inspectable && !themed ? stage.caption : undefined}
				{@attach hints ? hint({ content: detail, delay: 0, color: hintColor }) : undefined}
			>
				<div class={classes.plot({ align })} aria-hidden="true">
					<span
						data-slot="funnel-segment"
						style:visibility={stage.width === 0 ? 'hidden' : undefined}
						class={classes.segment({ variant, shape })}
						style:width={shape === 'tapered' ? undefined : stage.width + '%'}
						style:clip-path={shape === 'tapered' ? taper(stage.width, stage.next) : undefined}
						style:opacity={variant === 'striped' && !stage.color
							? 1 - (0.42 * i) / Math.max(1, stages.length - 1)
							: undefined}
					></span>
				</div>
				<div class={classes.caption({ labelPosition })} aria-hidden="true">
					<span class={classes.label()}>{stage.label}</span>
					{#if showValues || rate !== 'none'}
						<div class={classes.metrics()}>
							{#if showValues}<span class={classes.value()} data-slot="funnel-value">
									<TextFit>{stage.amount}</TextFit>
								</span>{/if}
							{#if rate !== 'none'}<span class={classes.rate()} data-slot="funnel-rate">
									<TextFit>{stage.conversion}</TextFit>
								</span>{/if}
						</div>
					{/if}
					{#if showDelta && i > 0}<span data-slot="funnel-delta" class={classes.delta()}>
							Δ {stage.difference}
						</span>{/if}
				</div>
			</li>
		{/each}
	</ol>
	{#if navigation.detail}<ChartDetail text={navigation.detail} />{/if}
</div>
