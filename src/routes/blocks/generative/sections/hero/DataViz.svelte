<script lang="ts">
	import { Card } from 'entasis/card';
	import { Chip } from 'entasis/chip';
	import { Meter } from 'entasis/meter';
	import { SegmentedControl } from 'entasis/segmented-control';
	import { Sparkline } from 'entasis/sparkline';
	import { useSectionKit } from '../sectionKit.js';
	import { dataViz } from './copy.js';

	/**
	 * A live delivery dashboard: three numbers, a trend across the range, and each team's progress.
	 * The range control works, and every figure follows it. The card measures its own width, so the
	 * numbers sit in a row when it is wide and stack when it is not.
	 */
	const kit = useSectionKit();
	const accent = $derived(kit.accent === 'neutral' ? 'neutral' : 'primary');
	let range = $state('week');
	// No label floats over the bar, so the track sits at the header row's own gap.
	const trackTheme = { track: { labelsPosition: { top: 'mt-0' } } };
	const shown = $derived(
		dataViz.ranges.find((entry) => entry.value === range) ?? dataViz.ranges[0]
	);
</script>

<Card elevation={3} class="@container/viz w-full">
	<div class="gap-lg flex flex-col">
		<div class="gap-md flex flex-wrap items-center justify-between">
			<div class="gap-micro flex flex-col">
				<span class="text-sm font-semibold">{dataViz.title}</span>
				<span class="text-neutral/70 text-xs">All teams · updated just now</span>
			</div>
			<SegmentedControl
				label="Range"
				size={kit.step(-1)}
				bind:value={range}
				items={dataViz.ranges.map((entry) => ({ value: entry.value, label: entry.label }))}
			/>
		</div>
		<dl class="gap-sm grid grid-cols-3">
			{#each shown.kpis as kpi (kpi.label)}
				<div
					class="bg-surface-recessed gap-micro p-sm @min-[28rem]/viz:p-md flex flex-col rounded-md"
				>
					<dt class="text-neutral/70 order-1 truncate text-xs">{kpi.label}</dt>
					<dd
						class="order-2 text-xl font-semibold tracking-tight tabular-nums @min-[28rem]/viz:text-2xl"
					>
						{kpi.value}
					</dd>
					<dd class="order-3">
						<Chip size="small" variant="soft" color="success">{kpi.trend}</Chip>
					</dd>
				</div>
			{/each}
		</dl>
		<Sparkline
			data={shown.series}
			variant="area"
			color={accent}
			class="h-24 w-full"
			label="Items shipped over the {range}"
		/>
		<div class="gap-lg flex flex-col">
			{#each dataViz.teams as team (team.name)}
				{@const value = range === 'week' ? team.value : Math.min(96, team.value + 9)}
				<!-- The name and its share share one row, so every figure lines up at the end. -->
				<Meter
					{value}
					label={team.name}
					color={accent}
					getAriaValueText={() => `${value}%`}
					theme={trackTheme}
				>
					<!-- The share sits in the header row, so the bar carries no floating label. -->
					{#snippet indicator()}{/snippet}
					{#snippet header()}
						<span class="gap-md flex w-full items-baseline justify-between text-sm">
							<span>{team.name}</span>
							<span class="text-neutral/70 text-xs tabular-nums">{value}%</span>
						</span>
					{/snippet}
				</Meter>
			{/each}
		</div>
	</div>
</Card>
