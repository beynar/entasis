<script lang="ts">
	import { Avatar } from 'entasis/avatar';
	import { Chip } from 'entasis/chip';
	import { Sparkline } from 'entasis/sparkline';
	import { compassIcon } from 'entasis/icons/compass';
	import { figmaLogoIcon } from 'entasis/icons/figmaLogo';
	import { githubLogoIcon } from 'entasis/icons/githubLogo';
	import { slackLogoIcon } from 'entasis/icons/slackLogo';
	import { useSectionKit } from '../sectionKit.js';

	/**
	 * A small product vignette for one step of the process: the tools connecting, the roadmap
	 * taking shape, a decision logged, the release reported. Built from Entasis components on a
	 * frame that steps off whatever surface holds it.
	 */
	interface Props {
		index: number;
		/** The frame's surface, chosen by the section so it never matches what is under it. */
		frame: string;
	}

	let { index, frame }: Props = $props();
	const kit = useSectionKit();
	const tools = [githubLogoIcon, slackLogoIcon, figmaLogoIcon];
	const bars = [
		{ start: 0, width: 46, label: 'Research' },
		{ start: 30, width: 40, label: 'Design' },
		{ start: 58, width: 42, label: 'Build' }
	];
	const shipped = [12, 14, 13, 17, 16, 21, 20, 24, 27, 26, 31, 34];
	const review = [
		{ label: 'Planned', value: 100, shipped: false },
		{ label: 'Shipped', value: 88, shipped: true }
	];
	const barInk = $derived(kit.accent === 'neutral' ? 'bg-neutral' : 'bg-primary');
</script>

<div class="p-md rounded-md {frame}" aria-hidden="true">
	{#if index === 0}
		<div class="gap-sm flex items-center">
			{#each tools as tool, toolIndex (toolIndex)}
				<span
					class="bg-surface ring-neutral-muted text-neutral/80 grid size-8 shrink-0 place-items-center rounded-md ring-1"
				>
					{@render tool()}
				</span>
			{/each}
			<span class="border-primary/40 min-w-4 flex-1 border-t border-dashed"></span>
			<span
				class="bg-primary text-primary-contrast grid size-8 shrink-0 place-items-center rounded-md"
			>
				{@render compassIcon()}
			</span>
		</div>
	{:else if index === 1}
		<div class="gap-sm flex flex-col">
			{#each bars as bar (bar.label)}
				<div class="bg-neutral/8 relative h-5 overflow-hidden rounded-sm">
					<span
						class="bg-primary text-primary-contrast px-xs absolute inset-y-0 flex items-center truncate rounded-sm text-[0.625rem] font-medium"
						style:inset-inline-start="{bar.start}%"
						style:width="{bar.width}%"
					>
						{bar.label}
					</span>
				</div>
			{/each}
		</div>
	{:else if index === 2}
		<div class="gap-sm flex items-center">
			<Avatar name="Nora Ellis" size="small" />
			<div class="flex min-w-0 flex-1 flex-col">
				<span class="truncate text-xs font-semibold">Ship v3 in May</span>
				<span class="text-neutral/70 truncate text-[0.6875rem]">Decision · 4 linked tasks</span>
			</div>
			<Chip size="small" variant="soft" color="success">Approved</Chip>
		</div>
	{:else if index === 4}
		<div class="gap-xs flex flex-col">
			{#each review as row (row.label)}
				<div class="gap-sm flex items-center text-[0.6875rem]">
					<span class="text-neutral/70 w-14 shrink-0">{row.label}</span>
					<span class="bg-neutral/8 h-2 flex-1 overflow-hidden rounded-full">
						<span
							class="block h-full rounded-full {row.shipped ? barInk : 'bg-neutral/35'}"
							style:width="{row.value}%"
						></span>
					</span>
					<span class="w-8 text-end font-medium tabular-nums">{row.value}%</span>
				</div>
			{/each}
		</div>
	{:else}
		<div class="gap-md flex items-end">
			<div class="flex flex-col">
				<span class="text-lg leading-none font-semibold tabular-nums">+24%</span>
				<span class="text-neutral/70 text-[0.6875rem]">shipped this quarter</span>
			</div>
			<Sparkline
				data={shipped}
				variant="area"
				curved
				color={kit.accent === 'neutral' ? 'neutral' : 'primary'}
				class="h-10 min-w-0 flex-1"
				label="Work shipped per week"
			/>
		</div>
	{/if}
</div>
