<script lang="ts">
	import { AvatarGroup } from 'entasis/avatar';
	import { Chip } from 'entasis/chip';
	import { Progress } from 'entasis/progress';
	import { useSectionKit } from '../sectionKit.js';

	/**
	 * The two sides of the story as product pictures, built from tokens: a hand-kept status sheet
	 * full of question marks, and the Meridian board that replaces it. Both fill the same frame, so
	 * they can sit side by side or under a before/after divider.
	 */
	interface Props {
		kind: 'before' | 'after';
		/** The frame steps off what it sits on. */
		frame?: string;
		/** Large fills a wide stage, such as the before/after slider. */
		scale?: 'normal' | 'large';
		class?: string;
	}

	let {
		kind,
		frame = 'bg-surface-recessed',
		scale = 'normal',
		class: className = ''
	}: Props = $props();
	const large = $derived(scale === 'large');
	const kit = useSectionKit();

	const sheet = [
		['Public beta', 'Maya?', 'On track', 'May 12'],
		['Billing v2', 'Ravi', 'ask Ravi', '??'],
		['Mobile app', '—', 'late?', 'Jun'],
		['SSO rollout', 'Theo', 'TBD', 'TBD'],
		['Digest emails', 'Nora', 'see thread', 'Jul 2']
	];
	const flagged = new Set(['??', 'late?', 'TBD', 'ask Ravi', 'Maya?', 'see thread', '—']);
	const milestones = [
		{ name: 'Public beta', value: 92, status: 'On track', color: 'success' as const },
		{ name: 'Billing v2', value: 64, status: 'At risk', color: 'warning' as const },
		{ name: 'Mobile app', value: 38, status: 'On track', color: 'success' as const }
	];
</script>

<div
	class="p-md @min-[36rem]/section:p-lg flex size-full items-center justify-center overflow-hidden rounded-lg {frame} {className}"
	aria-hidden="true"
>
	{#if kind === 'before'}
		<div
			class="bg-surface ring-neutral-muted w-full -rotate-1 overflow-hidden rounded-md font-mono shadow-sm ring-1 {large
				? 'max-w-xl text-[0.6875rem] @min-[48rem]/section:text-sm'
				: 'max-w-md text-[0.6875rem]'}"
		>
			<div class="border-neutral-muted bg-surface-recessed px-sm py-xs gap-xs flex border-b">
				<span class="text-neutral/70">status_FINAL_v7.xlsx</span>
			</div>
			<div class="grid grid-cols-[1.6fr_1fr_1.2fr_0.8fr]">
				{#each ['Milestone', 'Owner', 'Status', 'Due'] as head (head)}
					<span
						class="border-neutral-muted bg-surface-recessed px-sm py-xs border-e border-b font-semibold"
					>
						{head}
					</span>
				{/each}
				{#each sheet as row (row[0])}
					{#each row as cell, index (index)}
						<span
							class="border-neutral-muted px-sm py-xs truncate border-e border-b {flagged.has(cell)
								? 'bg-warning/15 text-neutral italic'
								: ''}"
						>
							{cell}
						</span>
					{/each}
				{/each}
			</div>
		</div>
	{:else}
		<div
			class="bg-surface-raised ring-neutral-muted p-md gap-md flex w-full flex-col rounded-lg shadow-md ring-1 {large
				? '@min-[48rem]/section:p-lg max-w-lg'
				: 'max-w-md'}"
		>
			<div class="flex items-center justify-between">
				<div class="flex flex-col">
					<span class="text-sm font-semibold">Q3 roadmap</span>
					<span class="text-neutral/70 text-xs">Updated just now</span>
				</div>
				<AvatarGroup
					size={kit.stack(-1)}
					items={[{ name: 'Maya Chen' }, { name: 'Ravi Shah' }, { name: 'Theo Park' }]}
				/>
			</div>
			{#each milestones as milestone (milestone.name)}
				<div class="gap-xs flex flex-col">
					<div class="flex items-center justify-between text-xs">
						<span class="font-medium">{milestone.name}</span>
						<Chip size="small" variant="soft" color={milestone.color}>{milestone.status}</Chip>
					</div>
					<Progress
						value={milestone.value}
						size="small"
						color={kit.accent === 'neutral' ? 'neutral' : 'primary'}
					/>
				</div>
			{/each}
		</div>
	{/if}
</div>
