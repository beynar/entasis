<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = {
		locale: en.locale,
		traceDuration: en.traceDuration,
		traceError: en.traceError,
		traceLabel: en.traceLabel,
		traceOperation: en.traceOperation,
		tracePending: en.tracePending,
		traceRunning: en.traceRunning,
		traceSkipped: en.traceSkipped,
		traceSuccess: en.traceSuccess
	};
</script>

<script lang="ts">
	import { slide } from 'svelte/transition';
	import { on } from 'svelte/events';
	import { useDefaultColor, useDefaultDensity } from '../Theme/theme.state.svelte.js';
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	import { prefersReducedMotion } from '$lib/utils/motion.svelte.js';
	import { useNavigation } from '$lib/utils/useNavigation.svelte.js';
	import { presence } from '$lib/utils/stateAttributes.js';
	import { getNumberFormatter } from '$lib/utils/number.js';
	import { caretDownIcon } from '../Icons/caretDown.js';
	import { checkCircleIcon } from '../Icons/checkCircle.js';
	import { xCircleIcon } from '../Icons/xCircle.js';
	import { minusCircleIcon } from '../Icons/minusCircle.js';
	import { circleIcon } from '../Icons/circle.js';
	import { spinnerIcon } from '../Icons/spinner.js';
	import { traceEntry, traceModel } from './trace.items.js';
	import type { TraceProps, TraceStatus } from './trace.props.js';
	import { useTraceTheme } from './trace.theme.js';

	let {
		items,
		view = 'steps',
		value = $bindable(),
		defaultValue = null,
		onValueChange,
		elapsed,
		startedAt,
		duration,
		label,
		size = 'normal',
		density: densityProp,
		disabled = false,
		detail,
		formatDuration,
		class: className,
		theme,
		i18n,
		ref = $bindable(null),
		...attrs
	}: TraceProps = $props();
	const t = $derived(useScopedI18n(I18N, i18n));
	const classes = $derived(useTraceTheme(theme));
	const density = $derived(useDefaultDensity(densityProp));
	const defaultColor = $derived(useDefaultColor());
	const selected = createBindableValue<string | null>(
		() => value,
		(next) => {
			value = next;
		},
		() => defaultValue
	);
	const model = $derived(traceModel(items));
	const icons = {
		success: checkCircleIcon,
		error: xCircleIcon,
		running: spinnerIcon,
		pending: circleIcon,
		skipped: minusCircleIcon
	};
	const labels = $derived({
		success: t.traceSuccess,
		error: t.traceError,
		running: t.traceRunning,
		pending: t.tracePending,
		skipped: t.traceSkipped
	});
	const tint = (status: TraceStatus) =>
		status === 'error'
			? 'danger'
			: status === 'success'
				? 'success'
				: status === 'running'
					? 'info'
					: 'neutral';
	const seconds = $derived(
		getNumberFormatter(t.locale, { style: 'unit', unit: 'second', maximumFractionDigits: 2 })
	);
	const milliseconds = $derived(
		getNumberFormatter(t.locale, {
			style: 'unit',
			unit: 'millisecond',
			maximumFractionDigits: 1
		})
	);
	const defaultFormat = (ms: number) =>
		ms >= 1000 ? seconds.format(ms / 1000) : milliseconds.format(ms);
	const format = $derived(formatDuration ?? defaultFormat);
	let clock = $state<number>();
	$effect(() => {
		const origin = startedAt;
		if (
			elapsed !== undefined ||
			origin === undefined ||
			!Number.isFinite(origin) ||
			!model.running
		) {
			clock = undefined;
			return;
		}
		const update = () => {
			clock = Math.max(0, Date.now() - origin);
		};
		update();
		const timer = setInterval(update, 250);
		return () => clearInterval(timer);
	});
	const current = $derived(
		elapsed !== undefined ? (Number.isFinite(elapsed) ? Math.max(0, elapsed) : 0) : clock
	);
	const scale = $derived(
		Math.max(
			1,
			model.duration,
			current ?? 0,
			duration !== undefined && Number.isFinite(duration) ? duration : 0
		)
	);
	const navigation = useNavigation({
		enabled: () => !disabled,
		disabledItemsFocusable: true,
		renderedItems: () => ({ count: model.rows.length, isUnfocusable: () => disabled }),
		orientation: () => 'vertical',
		enableHoverFocus: false,
		focusableContainer: false,
		preventKeyboardDefault: false,
		defaultFocusedIndex: () => {
			const index = model.rows.findIndex(({ item }) => item.id === selected.value);
			return index < 0 ? null : index;
		}
	});
	// Detail content can contain a field, code block or its own set of navigation keys.
	const detailKeys = (node: HTMLElement) =>
		on(node, 'keydown', (event) => {
			if (['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) event.stopPropagation();
		});
	function inspect(id: string) {
		if (disabled) return;
		selected.value = id === selected.value ? null : id;
		onValueChange?.(selected.value);
	}
</script>

<div
	{...attrs}
	bind:this={ref}
	data-slot="trace"
	data-view={view}
	data-size={size}
	data-density={density}
	class={classes.root({ size, className })}
>
	{#if view === 'timeline'}
		<div
			aria-hidden="true"
			class={classes.row({ view, density, class: 'text-neutral/70 min-h-0 text-xs' })}
		>
			<span>{t.traceOperation}</span>
			<span
				class={classes.axis({
					class: '@max-[22rem]/trace:col-span-2 @max-[22rem]/trace:row-start-2'
				})}
			>
				<span>0</span><span>{format(scale / 2)}</span><span>{format(scale)}</span>
			</span>
			<span class="text-end">{t.traceDuration}</span>
		</div>
	{/if}
	<ol
		aria-label={label ?? t.traceLabel}
		class={classes.list({ density })}
		{@attach navigation.containerReference}
	>
		{#each model.rows as row, index (row.item.id)}
			{@const entry = traceEntry(row, current)}
			{@const item = row.item}
			{@const state = entry.status}
			{@const interval = entry.duration}
			{@const tone = item.color ?? tint(state)}
			{@const active = selected.value === item.id}
			{@const icon = icons[state]}
			<li
				data-depth={row.depth}
				data-status={state}
				data-selected={presence(active)}
				data-disabled={presence(disabled)}
				style:--trace-depth={row.depth}
			>
				<button
					type="button"
					data-color={defaultColor}
					class={classes.row({ density, view, selected: active })}
					{disabled}
					aria-expanded={active}
					tabindex={navigation.tabIndexAt(index)}
					{@attach navigation.itemReference}
					onclick={() => inspect(item.id)}
				>
					<span
						class={classes.label({ density })}
						style:padding-inline-start="min(calc(var(--trace-depth) * 1em), 33%)"
					>
						<span
							aria-hidden="true"
							class={classes.marker({ color: state === 'pending' ? 'neutral' : tint(state) })}
						>
							{@render icon({
								class:
									state === 'running' ? 'size-[1.15em] motion-safe:animate-spin' : 'size-[1.15em]'
							})}
						</span>
						<span class="truncate">{item.label}</span>
						<span class="sr-only">{labels[state]}</span>
					</span>
					{#if view === 'timeline'}
						<span aria-hidden="true" class={classes.track({ size })}>
							<span
								class={classes.bar({ color: state === 'pending' ? 'neutral' : tone, size })}
								style:--trace-start={(100 * row.start) / scale + '%'}
								style:--trace-width={(100 * interval) / scale + '%'}
							>
							</span>
						</span>
					{/if}
					<span class={classes.duration()}>
						{state === 'pending' || state === 'skipped' ? '—' : format(interval)}
						{@render caretDownIcon({ class: active ? 'size-3 rotate-180' : 'size-3' })}
					</span>
				</button>
				{#if active}
					<div transition:slide={{ duration: prefersReducedMotion() ? 0 : 160 }}>
						<div class={classes.detail({ size, density })} {@attach detailKeys}>
							{#if detail}
								{@render detail(entry)}
							{:else}
								<div
									class="mb-xs gap-md text-neutral/70 flex flex-wrap items-center text-xs tabular-nums"
								>
									<span>{labels[state]}</span>
									{#if state !== 'pending' && state !== 'skipped'}
										<bdi>{format(entry.start)} → {format(entry.end)}</bdi>
									{/if}
								</div>
								{#if (state === 'success' || state === 'error') && item.detail}<p>
										{item.detail}
									</p>{/if}
							{/if}
						</div>
					</div>
				{/if}
			</li>
		{/each}
	</ol>
</div>
