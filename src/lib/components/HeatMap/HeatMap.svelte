<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = { locale: en.locale };
</script>

<script lang="ts">
	import ChartDetail from '../Slot/ChartDetail.svelte';
	import { chartTap } from '../chartTap.js';
	import { flushSync, hasContext, tick } from 'svelte';
	import { tooltip as hint } from '../Tooltip/tooltip.attachment.svelte.js';
	import { formatNumber } from '$lib/utils/number.js';
	import { heatMapExtent, heatMapScale } from './heatMap.scale.js';
	import { on } from 'svelte/events';
	import { inputModality } from '$lib/utils/inputModality.js';
	import { useDefaultColor, useDefaultDensity } from '../Theme/theme.state.svelte.js';
	import type { HeatMapProps } from './heatMap.props.js';
	import { useHeatMapTheme } from './heatMap.theme.js';

	let {
		ref = $bindable(),
		class: className,
		label,
		data,
		rowLabels,
		columnLabels,
		variant = 'square',
		showLegend = true,
		density: densityProp,
		thresholds = [],
		center,
		belowColor = 'danger',
		tooltip = true,
		color,
		size,
		wrap = true,
		min,
		max,
		locale: localeProp,
		format,
		theme,
		...attachments
	}: HeatMapProps = $props();

	const density = $derived(useDefaultDensity(densityProp));
	const themed = hasContext('entasisTheme');
	const hints = $derived(themed && tooltip !== false);
	const hintColor = $derived(typeof tooltip === 'string' ? tooltip : 'neutral');
	const classes = $derived(useHeatMapTheme(theme));
	const t = $derived(useScopedI18n(I18N));
	const locale = $derived(localeProp ?? t.locale);
	const roleColor = $derived(useDefaultColor(color));
	const extent = $derived(heatMapExtent(data));
	const scale = $derived(
		heatMapScale(extent, { min, max, center, thresholds, color: roleColor, belowColor })
	);
	const count = $derived(Math.max(extent.columns, columnLabels?.length ?? 0));
	// The server sends a single accessible table. CSS already lays its cells out in
	// balanced groups. Once measured, give each group its own table and headers.
	let measuredGroups = $state(0);
	let renderedGroups = $state(0);
	const initial = $derived(!renderedGroups && wrap && count > 1);
	const groupCount = $derived(Math.max(1, Math.min(count, renderedGroups)));
	const span = $derived(Math.max(1, Math.ceil(count / groupCount)));
	const groups = $derived.by(() => {
		// Inverse of the CSS placement floor(column * groups / columns).
		const boundary = (i: number) => Math.ceil((i * count) / groupCount);
		return Array.from({ length: groupCount }, (_, i) => {
			const start = boundary(i);
			return Array.from({ length: boundary(i + 1) - start }, (_, offset) => start + offset);
		});
	});

	let focused = $state({ row: 0, col: 0 });
	const active = $derived(
		focused.row < data.length && focused.col < count ? focused : { row: 0, col: 0 }
	);
	function focusCell(row: number, col: number, preventScroll = false) {
		ref
			?.querySelector<HTMLTableCellElement>(`td[data-row="${row}"][data-col="${col}"]`)
			?.focus({ preventScroll });
	}
	// Accept the initial measurement synchronously. Defer subsequent regrouping
	// out of ResizeObserver delivery because a tooltip can observe a replaced cell.
	$effect(() => {
		const next = measuredGroups;
		if (!next || renderedGroups === next) return;
		if (!renderedGroups) {
			renderedGroups = next;
			return;
		}
		const frame = requestAnimationFrame(async () => {
			const previous = ref?.ownerDocument.activeElement;
			renderedGroups = next;
			if (!previous || !ref?.contains(previous) || !previous.matches('td[data-col]')) return;
			await tick();
			if (
				!previous.isConnected &&
				ref &&
				ref.ownerDocument.activeElement === ref.ownerDocument.body
			)
				focusCell(active.row, active.col, true);
		});
		return () => cancelAnimationFrame(frame);
	});
	function groupLabel(columns: number[]) {
		if (groupCount === 1) return label;
		const name = (col: number) => columnLabels?.[col] ?? col + 1;
		const start = name(columns[0]);
		return columns.length === 1
			? `${label} · ${start}`
			: `${label} · ${start}–${name(columns[columns.length - 1])}`;
	}
	function navigate(event: KeyboardEvent, row: number, col: number) {
		if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return;
		const cell = event.currentTarget as HTMLTableCellElement;
		const rtl = getComputedStyle(cell).direction === 'rtl';
		switch (event.key) {
			case 'ArrowUp':
				row--;
				break;
			case 'ArrowDown':
				row++;
				break;
			case 'ArrowLeft':
				col += rtl ? 1 : -1;
				break;
			case 'ArrowRight':
				col += rtl ? -1 : 1;
				break;
			case 'Home':
				col = 0;
				break;
			case 'End':
				col = count - 1;
				break;
			default:
				return;
		}
		event.preventDefault();
		focusCell(row, col);
	}
	const display = (value: number) => formatNumber(value, locale, format);
	type Cell = { row: number; col: number };
	function describe(value: number | null | undefined) {
		if (value == null || !Number.isFinite(value)) return '—';
		const status = scale.stopAt(value)?.label;
		return status ? `${display(value)} · ${status}` : display(value);
	}
	function caption({ row, col }: Cell) {
		return `${rowLabels?.[row] ?? row + 1} · ${columnLabels?.[col] ?? col + 1} · ${describe(data[row]?.[col])}`;
	}
	const coordinates = (cell: HTMLElement) => ({
		row: Number(cell.dataset.row),
		col: Number(cell.dataset.col)
	});
	let inspected = $state<Cell>();
	let trigger = $state<HTMLTableCellElement>();
	let showFocusedDetail = $state(false);
	const detail = $derived(
		tooltip && inspected && inspected.row < data.length && inspected.col < count
			? inspected
			: undefined
	);
	const tap = chartTap((target) => {
		const cell = target.closest<HTMLTableCellElement>('td[data-col]');
		if (!cell) return;
		const { row, col } = coordinates(cell);
		inspected = inspected?.row === row && inspected.col === col ? undefined : { row, col };
	});
	// Prepare just the current cell before mouseenter or focusin reaches it.
	// Installing a full tooltip on every cell would also install thousands of window listeners.
	function inspection(viewport: HTMLElement) {
		function activate(event: Event) {
			if (event instanceof PointerEvent && event.pointerType === 'touch') return;
			if (event.type === 'focus' && inputModality(viewport.ownerDocument) === 'touch') return;
			const cell =
				event.target instanceof Element
					? event.target.closest<HTMLTableCellElement>('td[data-col]')
					: null;
			if (!cell) {
				if (!trigger?.matches(':focus-visible')) trigger = undefined;
				return;
			}
			// Outside Theme the native title already covers hover. Inserting a
			// detail row under a stationary pointer would shift the layout on mount.
			if (!themed && event.type === 'focus') showFocusedDetail = cell.matches(':focus-visible');
			if (trigger === cell) return;
			flushSync(() => {
				trigger = cell;
				inspected = undefined;
			});
		}
		const offs = [
			on(viewport, 'pointerover', activate, { capture: true }),
			on(viewport, 'focus', activate, { capture: true }),
			on(viewport, 'focusout', () => {
				showFocusedDetail = false;
				trigger = undefined;
			}),
			on(viewport, 'pointerleave', () => {
				if (!trigger?.matches(':focus-visible')) trigger = undefined;
			})
		];
		$effect(() => {
			const cell = trigger;
			if (!cell || !hints) return;
			return hint({ content: cellHint, color: hintColor, delay: 0 })(cell);
		});
		$effect(() => {
			// A resize can replace the group that contained the active cell.
			if (!groups.length || !data.length) return;
			if (trigger && !viewport.contains(trigger)) trigger = undefined;
			const cell = detail ?? (trigger ? coordinates(trigger) : undefined);
			if (!cell) return;
			const marked = viewport.querySelectorAll(
				`[data-row="${cell.row}"], [data-col="${cell.col}"]`
			);
			for (const el of marked) el.setAttribute('data-highlighted', '');
			const selected = viewport.querySelector(`td[data-row="${cell.row}"][data-col="${cell.col}"]`);
			selected?.setAttribute('data-active', '');
			return () => {
				for (const el of marked) el.removeAttribute('data-highlighted');
				selected?.removeAttribute('data-active');
			};
		});
		return () => {
			offs.forEach((off) => off());
			showFocusedDetail = false;
			trigger = undefined;
			inspected = undefined;
		};
	}
	const cellClass = $derived(classes.cell());
	const tileClass = $derived(classes.tile());
	const svgClass = $derived(classes.svg());
</script>

{#snippet cellHint()}{#if trigger}{caption(coordinates(trigger))}{/if}{/snippet}

{#snippet tables()}
	{#each groups as columns (columns[0] ?? 0)}
		<table
			aria-label={groupLabel(columns)}
			class={classes.grid()}
			class:initial
			class:withRows={!!rowLabels}
			style:--span={initial ? undefined : span}
			style:max-width={size ? 'var(--natural-width)' : undefined}
			style:min-width={!wrap ? 'var(--natural-width)' : undefined}
		>
			{#if columnLabels || groupCount > 1 || initial}
				<thead class:auto={!columnLabels}>
					<tr>
						{#if rowLabels}<td></td>{/if}
						{#each columns as col (col)}
							<th
								style:--column={initial ? col : undefined}
								data-col={col}
								scope="col"
								class={classes.column()}
							>
								<span class="block truncate" title={columnLabels?.[col]}>
									{columnLabels?.[col] ?? col + 1}
								</span>
							</th>
						{/each}
					</tr>
				</thead>
			{/if}
			<tbody>
				{#each data as row, r (r)}
					<tr
						style:--row={initial ? r + 1 : undefined}
						style:--caption={initial && rowLabels
							? JSON.stringify(String(rowLabels[r] ?? r + 1).replace(/\s+/g, ' '))
							: undefined}
					>
						{#if rowLabels}<th data-row={r} scope="row" class={classes.row()}>
								<span class="line-clamp-2" title={rowLabels[r]}>{rowLabels[r] ?? r + 1}</span>
							</th>{/if}
						{#each columns as col (col)}
							{@const value = row[col]}
							{@const present = value != null && Number.isFinite(value)}
							{@const text = describe(value)}
							<td
								style:--column={initial ? col : undefined}
								data-row={r}
								data-col={col}
								class={cellClass}
								aria-label={text}
								title={tooltip && !themed ? caption({ row: r, col }) : undefined}
								tabindex={tooltip ? (active.row === r && active.col === col ? 0 : -1) : undefined}
								onfocus={() => (focused = { row: r, col })}
								onkeydown={tooltip ? (event) => navigate(event, r, col) : undefined}
							>
								<svg aria-hidden="true" viewBox="0 0 24 24" class={svgClass}>
									{#if present}
										<rect
											data-slot="heat-map-cell"
											class={tileClass}
											width="24"
											height="24"
											data-color={scale.tone(value)}
											transform={variant === 'diamond'
												? 'translate(12 12) rotate(45) scale(.7071) translate(-12 -12)'
												: undefined}
											rx={variant === 'circle'
												? 12
												: variant === 'flat'
													? 0
													: variant === 'diamond'
														? 2
														: 4}
											fill-opacity={scale.opacity(value)}
										/>
									{:else}
										<path
											class={classes.gap()}
											stroke-linecap="round"
											stroke-width="2"
											d="M9 12h6"
										/>
									{/if}
								</svg>
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	{/each}
{/snippet}

<div
	{...attachments}
	bind:this={ref}
	data-slot="heat-map"
	data-color={roleColor}
	class={classes.root({ className })}
>
	<div
		{@attach tooltip ? inspection : undefined}
		{@attach tooltip ? tap : undefined}
		data-slot="heat-map-viewport"
		class={classes.viewport({ density })}
	>
		<div class="row-size">
			<span
				class="invisible block h-0 overflow-hidden whitespace-pre {rowLabels ? classes.row() : ''}"
				aria-hidden="true"
			>
				{rowLabels
					? Array.from({ length: data.length }, (_, r) => rowLabels[r] ?? r + 1).join('\n')
					: ''}
			</span>
			<div class="@container">
				<div class="tile-size">
					<span
						class="invisible h-0 overflow-hidden {classes.measure({ size })} {classes.column({
							class: 'pb-0'
						})}"
						aria-hidden="true"
					>
						{columnLabels
							? Array.from({ length: count }, (_, c) => columnLabels[c] ?? c + 1).join('\n')
							: ''}
					</span>
					<div class="@container">
						<div
							class="groups gap-lg grid"
							style:--columns={Math.max(1, count)}
							style:--rows={data.length}
							style:--labels={rowLabels ? 1 : 0}
							style:--group-count={!wrap || count < 2 ? 1 : undefined}
						>
							<!-- One pixel per group lets Svelte observe just the integer CSS result. -->
							<div class="absolute inset-x-0 top-0 h-0 overflow-hidden" aria-hidden="true">
								<span
									class="block"
									style:width="calc(var(--group-count) * 1px)"
									bind:clientWidth={measuredGroups}
								></span>
							</div>
							{@render tables()}
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
	{#if detail}
		<ChartDetail text={caption(detail)} />
	{:else if showFocusedDetail && trigger}
		<ChartDetail text={caption(active)} />
	{/if}
	{#if showLegend && !extent.empty}
		<div data-slot="heat-map-legend" class={classes.legend()}>
			{#if scale.stops}
				{#each scale.stops as stop (stop.value)}
					<span class={classes.step()}>
						<span class={classes.swatch({ variant })} data-color={stop.color}></span>
						{stop.label ? `${stop.label} · ` : ''}{display(stop.value)}
					</span>
				{/each}
			{:else}
				{#if scale.start !== scale.end}<bdi>
						{scale.clippedLow ? '≤ ' : ''}{display(scale.start)}
					</bdi>{/if}
				{#each scale.ramps as ramp, i (i)}
					<span class={classes.ramp()}>
						{#each ramp as sample, j (j)}
							<span
								class={classes.swatch({ variant })}
								data-color={scale.tone(sample)}
								style:opacity={scale.opacity(sample)}
							></span>
						{/each}
					</span>
					{#if i + 1 < scale.ramps.length}<bdi>{display(ramp[ramp.length - 1])}</bdi>{/if}
				{/each}
				<bdi>
					{scale.start === scale.end ? scale.prefix : scale.clippedHigh ? '≥ ' : ''}{display(
						scale.end
					)}
				</bdi>
			{/if}
		</div>
	{/if}
</div>

<style>
	/* Resolve each length against its own container before passing it on.
	   The two zero-height text rulers size themselves in the actual label font.
	   Inline containment keeps the visible tables out of both measurements. */
	@property --heat-map-width {
		syntax: '<length>';
		inherits: true;
		initial-value: 0px;
	}
	@property --heat-map-row {
		syntax: '<length>';
		inherits: true;
		initial-value: 0px;
	}
	.row-size {
		--heat-map-width: 100cqi;
		width: max-content;
		max-width: 38%;
	}
	.tile-size {
		/* Round up to whole pixels so @property <length> never truncates a fractional
		   ruler width by 1/64px and wraps a single-line row label under overflow-wrap. */
		--heat-map-row: round(up, 100cqi, 1px);
		width: max-content;
	}
	.groups {
		width: var(--heat-map-width);
		--gutter: calc(
			var(--heat-map-gap) + var(--labels) * (var(--heat-map-row) + var(--heat-map-gap))
		);
		--pitch: calc(100cqi + var(--heat-map-gap));
		/* tan(atan2(a, b)) gives a unitless a / b even without CSS length
		   division. Allow for floating point error at an exact fit. */
		--capacity: max(
			1,
			round(down, tan(atan2(var(--heat-map-width) - var(--gutter), var(--pitch))) + 0.00001, 1)
		);
		/* All counts and indexes are integers. Offset the numerator by half
		   a unit so round() never lands on a floating point boundary. */
		--group-count: round(up, (var(--columns) - 0.5) / var(--capacity), 1);
	}
	table {
		--span: round(up, (var(--columns) - 0.5) / var(--group-count), 1);
		--natural-width: calc(var(--gutter) + var(--span) * var(--pitch));
		--tiles: repeat(var(--span), minmax(0, 1fr));
		--tracks: var(--tiles);
		grid-template-columns: minmax(0, 1fr);
	}
	table.withRows {
		--tracks: var(--heat-map-row) var(--tiles);
	}
	thead,
	tbody {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		row-gap: var(--heat-map-gap);
	}
	tr {
		display: grid;
		grid-template-columns: var(--tracks);
		column-gap: var(--heat-map-gap);
		align-items: center;
	}
	th {
		min-width: 0;
	}

	/* Until hydration, place the cells of the single table in the same
	   tracks as the grouped tables, including the space between groups. */
	.initial {
		grid-template-columns: var(--tracks);
		--row: 0;
		--column: 0;
		--skip: 0;
	}
	.initial :is(thead, tbody, tr) {
		display: contents;
	}
	.initial :is(th, td) {
		--group: round(down, (var(--column) * var(--group-count) + 0.5) / var(--columns), 1);
		--start: round(up, (var(--group) * var(--columns) - 0.5) / var(--group-count), 1);
		grid-row: max(1, 1 + var(--row) + var(--group) * (var(--rows) + 1) - var(--skip));
		grid-column: 1;
		align-self: center;
	}
	.initial [data-col] {
		grid-column: calc(1 + var(--labels) + var(--column) - var(--start));
	}
	.initial thead th {
		margin-top: calc(min(1, var(--group)) * (var(--space-lg) + var(--heat-map-gap)));
	}
	.initial thead.auto th {
		height: calc(min(1, var(--group-count) - 1) * 1lh);
		overflow: hidden;
		padding-bottom: 0;
		margin-bottom: calc(min(1, var(--group-count) - 1) * var(--space-xs));
	}

	.initial:has(thead.auto) {
		--skip: max(0, 2 - var(--group-count));
	}
	/* Reserve the same row height for wrapped labels in every group.
	   Reveal only the first copy in groups without a real row header. */
	.initial.withRows tbody td {
		display: grid;
		grid-template-columns: 0 100%;
		align-items: center;
	}
	.initial.withRows tbody td::before {
		content: var(--caption) / '';
		pointer-events: none;
		grid-area: 1 / 1;
		width: var(--heat-map-row);
		margin-inline-start: calc(-1 * (var(--heat-map-row) + var(--heat-map-gap)));
		padding-inline-end: var(--space-sm);
		font-weight: 500;
		overflow-wrap: anywhere;
		overflow: hidden;
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		opacity: min(1, var(--group), 1 + var(--start) - var(--column));
	}
	.initial.withRows tbody svg {
		grid-area: 1 / 2;
	}
</style>
