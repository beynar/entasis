<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = {
		chartBalance: en.chartBalance,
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
	import { waterfallSteps } from './waterfall.js';
	import type { WaterfallProps } from './waterfall.props.js';
	import { useWaterfallTheme } from './waterfall.theme.js';

	let {
		ref = $bindable(),
		class: className,
		label,
		data,
		variant = 'soft',
		shape = 'soft',
		orientation = 'auto',
		color,
		increaseColor = 'success',
		decreaseColor = 'danger',
		size,
		density: densityProp,
		showConnectors = true,
		showValues = true,
		showBalance = false,
		tooltip = true,
		format,
		locale: localeProp,
		theme,
		...attachments
	}: WaterfallProps = $props();

	const density = $derived(useDefaultDensity(densityProp));
	const classes = $derived(useWaterfallTheme(theme));
	const roleColor = $derived(useDefaultColor(color));
	const t = $derived(useScopedI18n(I18N));
	const locale = $derived(localeProp ?? t.locale);
	const themed = hasContext('entasisTheme');
	const hintColor = $derived(typeof tooltip === 'string' ? tooltip : 'neutral');
	const { steps, min, max } = $derived(waterfallSteps(data));
	let width = $state(0);
	const horizontal = $derived(
		orientation === 'horizontal' ||
			(orientation === 'auto' && width > 0 && width < steps.length * 72)
	);
	const percent = (n: number) => (max === min ? 0 : ((n - min) / (max - min)) * 100);
	const zero = $derived(percent(0) + '%');
	const display = (n: number) => formatNumber(n, locale, format);
	const signed = $derived({
		signDisplay: 'exceptZero',
		...format
	} satisfies Intl.NumberFormatOptions);
	const captions = $derived(
		steps.map((step) => {
			const change = step.type === 'change';
			const amount =
				step.value === null
					? t.chartUnavailable
					: change
						? formatNumber(step.value, locale, signed)
						: display(step.value);
			const balance = step.to === null ? t.chartUnavailable : display(step.to);
			const movement = change
				? ` · ${step.from === null ? t.chartUnavailable : display(step.from)} → ${balance}`
				: '';
			return {
				id: step.id,
				amount,
				balance,
				caption: `${step.label} · ${amount}${movement}`,
				inspectable: !!tooltip && (!showValues || change)
			};
		})
	);
	const navigation = useChartSteps(() => captions);
</script>

<div
	{...attachments}
	bind:this={ref}
	data-slot="waterfall"
	data-orientation={horizontal ? 'horizontal' : 'vertical'}
	class={classes.root({ className, size, density })}
>
	<div
		aria-hidden="true"
		class="pointer-events-none absolute inset-x-0 top-0 h-0"
		bind:clientWidth={width}
	></div>
	<ol aria-label={label} class={classes.list({ horizontal, showValues })}>
		{#each steps as step, i (step.id)}
			{@const change = step.type === 'change'}
			{@const tone =
				step.color ??
				(!change || step.value === null || step.value === 0
					? roleColor
					: step.value > 0
						? increaseColor
						: decreaseColor)}
			{@const start = percent(Math.min(step.from ?? 0, step.to ?? 0))}
			{@const end = percent(Math.max(step.from ?? 0, step.to ?? 0))}
			{@const length = end - start + '%'}
			{@const { amount, balance, caption, inspectable } = captions[i]}
			{@const hints = themed && inspectable}
			{#snippet detail()}{caption}{/snippet}
			{#snippet reading()}<span
					class={classes.value({ horizontal })}
					style:bottom={horizontal ? undefined : end + '%'}
					data-slot="waterfall-value"
				>
					<TextFit>{amount}</TextFit>
				</span>{/snippet}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
			<li
				data-slot="waterfall-step"
				data-color={tone}
				data-type={step.type}
				data-unavailable={step.to === null ? '' : undefined}
				{@attach inspectable ? chartTap(() => navigation.inspect(step.id)) : undefined}
				aria-label={caption}
				class={classes.step({ horizontal })}
				tabindex={hints ? navigation.tabindex(step.id) : undefined}
				onfocus={() => navigation.focus(step.id)}
				onkeydown={hints ? navigation.navigate : undefined}
				title={inspectable && !themed ? caption : undefined}
				{@attach hints ? hint({ content: detail, delay: 0, color: hintColor }) : undefined}
			>
				<div class={classes.plot({ horizontal })} aria-hidden="true">
					<span
						class={classes.baseline({ horizontal })}
						style:bottom={horizontal ? undefined : zero}
						style:inset-inline-start={horizontal ? zero : undefined}
					></span>
					{#if showConnectors && step.to !== null && steps[i + 1]?.to != null && steps[i + 1].type !== 'absolute'}
						<span
							data-slot="waterfall-connector"
							class={classes.connector({ horizontal })}
							style:bottom={horizontal ? undefined : percent(step.to) + '%'}
							style:inset-inline-start={horizontal ? percent(step.to) + '%' : undefined}
						></span>
					{/if}
					{#if step.to !== null && step.from !== null}<span
							data-slot="waterfall-bar"
							data-from={step.from}
							data-to={step.to}
							class={classes.bar({ horizontal, variant, shape })}
							style:bottom={horizontal ? undefined : start + '%'}
							style:height={horizontal ? undefined : length}
							style:inset-inline-start={horizontal ? start + '%' : undefined}
							style:width={horizontal ? length : undefined}
						></span>
					{:else}
						<span class={classes.missing()} data-slot="waterfall-gap">—</span>
					{/if}
					{#if showValues && !horizontal && step.to !== null}{@render reading()}{/if}
				</div>
				<div aria-hidden="true" class={classes.label({ horizontal })}>
					{step.label}{#if showValues && horizontal}{@render reading()}{/if}
					{#if showValues && !horizontal && step.to === null}<span class={classes.missingValue()}>
							{amount}
						</span>{/if}
					{#if change && (step.value !== null || !showValues) && (showBalance || step.to === null)}
						<span data-slot="waterfall-balance" class={classes.balance()}>
							{t.chartBalance}
							{balance}
						</span>
					{/if}
				</div>
			</li>
		{/each}
	</ol>
	{#if navigation.detail}<ChartDetail text={navigation.detail} />{/if}
</div>
