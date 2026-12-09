<script lang="ts">
	import { AvatarGroup } from 'entasis/avatar';
	import { Card } from 'entasis/card';
	import { Chip } from 'entasis/chip';
	import { Kbd } from 'entasis/kbd';
	import { Progress } from 'entasis/progress';
	import { magnifyingGlassIcon } from 'entasis/icons/magnifyingGlass';
	import type { Tone } from '../../engine/levers.js';
	import { useSectionKit } from '../sectionKit.js';
	import type { Release } from './copy.js';

	/**
	 * A release's picture: a small product moment composed from Entasis components, framed on a
	 * panel one rung off the section surface. It is an illustration, so it is hidden from assistive
	 * technology; the release text says the same thing.
	 */
	let {
		kind,
		tone,
		compact = false
	}: { kind: Release['vignette']; tone: Tone; compact?: boolean } = $props();
	const kit = useSectionKit();
	const accent = $derived(kit.accent === 'neutral' ? 'neutral' : 'primary');
	const frame = $derived(
		tone === 'tint' || tone === 'brand' ? 'bg-surface-recessed' : 'bg-primary-muted'
	);
	const scenarios = [
		{ name: 'Scenario A · Current', date: 'Mar 14', value: 64 },
		{ name: 'Scenario B · Add a squad', date: 'Feb 21', value: 82 },
		{ name: 'Scenario C · Cut scope', date: 'Feb 6', value: 91 }
	];
	const results = [
		{ title: 'Move billing to usage-based pricing', meta: 'Decided Oct 2 · Maya Chen' },
		{ title: 'Keep the API v1 until June', meta: 'Decided Sep 18 · Jonas Berg' },
		{ title: 'Pricing page ships with the launch', meta: 'Decided Aug 30 · Lena Marsh' }
	];
	const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
</script>

<!-- Compact, in a grid of release cards, every frame takes the tallest moment's height, so the
     stamps and titles under them line up across the row. -->
<div
	aria-hidden="true"
	class="flex items-center justify-center overflow-hidden rounded-lg {frame} {compact
		? 'p-lg min-h-52'
		: 'p-layout-md'}"
>
	<Card class="w-full max-w-lg" elevation={2} density="compact">
		{#if kind === 'scenarios'}
			<div class="gap-md flex flex-col">
				<div class="flex items-center justify-between">
					<span class="text-sm font-semibold">Q1 launch · scenarios</span>
					<Chip size="small" variant="soft" color="success">Chosen: C</Chip>
				</div>
				{#each scenarios as scenario (scenario.name)}
					<div class="gap-xs flex flex-col">
						<div class="flex items-center justify-between text-xs">
							<span class="truncate">{scenario.name}</span>
							<span class="text-neutral/70 tabular-nums">{scenario.date}</span>
						</div>
						<Progress value={scenario.value} size="small" color={accent} />
					</div>
				{/each}
			</div>
		{:else if kind === 'search'}
			<div class="gap-md flex flex-col">
				<div
					class="border-neutral-muted gap-sm px-md py-sm flex items-center rounded-md border text-sm"
				>
					<span class="text-neutral/70 flex">{@render magnifyingGlassIcon()}</span>
					<span class="flex-1">pricing</span>
					<Kbd keys={['⌘', 'K']} size="small" />
				</div>
				{#each results.slice(0, compact ? 2 : 3) as result, index (result.title)}
					<div
						class="gap-xs px-md py-sm flex flex-col rounded-md {index === 0
							? 'bg-surface-recessed'
							: ''}"
					>
						<span class="truncate text-sm font-medium">{result.title}</span>
						<span class="text-neutral/70 text-xs">{result.meta}</span>
					</div>
				{/each}
			</div>
		{:else if kind === 'calendar'}
			<div class="gap-md flex flex-col">
				<div class="flex items-center justify-between">
					<span class="text-sm font-semibold">Week of Nov 23</span>
					<Chip size="small" variant="soft" color="info">Synced</Chip>
				</div>
				<div class="gap-xs grid grid-cols-5">
					{#each days as day, index (day)}
						<div class="gap-xs flex flex-col">
							<span class="text-neutral/70 text-center text-xs">{day}</span>
							<div class="bg-surface-recessed gap-xs p-xs flex h-20 flex-col rounded-md">
								{#if index === 1}
									<span
										class="bg-primary text-primary-contrast truncate rounded-sm px-1 text-[0.625rem]"
									>
										Beta
									</span>
								{:else if index === 3}
									<span
										class="bg-primary-muted text-primary-muted-readable truncate rounded-sm px-1 text-[0.625rem]"
									>
										Review
									</span>
									<span
										class="bg-primary text-primary-contrast truncate rounded-sm px-1 text-[0.625rem]"
									>
										Launch
									</span>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			</div>
		{:else}
			<div class="gap-md flex flex-col">
				<div class="flex items-center justify-between">
					<span class="text-sm font-semibold">Importing from Jira</span>
					<span class="text-neutral/70 text-xs tabular-nums">1,284 / 1,560</span>
				</div>
				<Progress value={82} color={accent} />
				<div class="gap-sm grid grid-cols-3 text-center">
					{#each [['412', 'Epics'], ['1,148', 'Issues'], ['96', 'Links']] as [count, label] (label)}
						<div class="bg-surface-recessed py-sm flex flex-col rounded-md">
							<span class="text-base font-semibold tabular-nums">{count}</span>
							<span class="text-neutral/70 text-xs">{label}</span>
						</div>
					{/each}
				</div>
				<div class="flex items-center justify-between">
					<AvatarGroup
						theme={{ avatarInitials: { base: 'bg-primary-muted text-primary-muted-readable' } }}
						size={kit.stack(-1)}
						items={[{ name: 'Theo Park' }, { name: 'Ana Ruiz' }, { name: 'Idris Okafor' }]}
					/>
					<span class="text-neutral/70 text-xs">About 2 minutes left</span>
				</div>
			</div>
		{/if}
	</Card>
</div>
