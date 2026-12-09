<script lang="ts">
	import { Chip } from 'entasis/chip';
	import { Progress } from 'entasis/progress';
	import { batteryFullIconFill } from 'entasis/icons/batteryFull';
	import { bellIcon } from 'entasis/icons/bell';
	import { cellSignalFullIconFill } from 'entasis/icons/cellSignalFull';
	import { chartBarIcon } from 'entasis/icons/chartBar';
	import { compassIcon } from 'entasis/icons/compass';
	import { houseIconFill } from 'entasis/icons/house';
	import { listChecksIcon } from 'entasis/icons/listChecks';
	import { wifiHighIcon } from 'entasis/icons/wifiHigh';
	import { useSectionKit } from '../sectionKit.js';
	import { phoneScreens } from './copy.js';

	/**
	 * A phone drawn from tokens: a raised bezel, the base surface as its screen, and a Meridian
	 * screen composed from Entasis pieces. Decorative: the section's copy says what it shows.
	 */
	interface Props {
		screen: 'today' | 'digest';
		class?: string;
	}

	let { screen, class: className = '' }: Props = $props();
	const kit = useSectionKit();
	const accent = $derived(kit.accent === 'neutral' ? 'neutral' : 'primary');
</script>

<!-- The screen reads from its own start edge, whatever alignment the section around it sets. -->
<div
	class="bg-surface-raised ring-neutral/15 relative shrink-0 rounded-[2.25rem] p-1.5 text-start shadow-2xl ring-1 {className}"
	aria-hidden="true"
>
	<div class="bg-surface relative flex aspect-[9/19] flex-col overflow-hidden rounded-[1.875rem]">
		<div class="px-lg pt-sm flex items-center justify-between text-[0.625rem] font-semibold">
			<span>9:41</span>
			<span class="bg-neutral h-4 w-16 rounded-full"></span>
			<span class="gap-xs flex items-center text-xs">
				{@render cellSignalFullIconFill()}{@render wifiHighIcon()}{@render batteryFullIconFill()}
			</span>
		</div>
		{#if screen === 'today'}
			<div class="px-md pt-lg gap-md flex flex-1 flex-col">
				<div class="flex items-end justify-between">
					<div class="flex flex-col">
						<span class="text-neutral/70 text-[0.625rem] font-medium tracking-widest uppercase">
							Thursday
						</span>
						<span class="text-xl font-bold tracking-tight">Today</span>
					</div>
					<span
						class="bg-primary text-primary-contrast grid size-7 place-items-center rounded-full text-sm"
					>
						{@render compassIcon()}
					</span>
				</div>
				<div class="bg-primary-muted p-sm gap-xs flex flex-col rounded-lg">
					<span class="text-primary-muted-readable text-[0.625rem] font-semibold">
						Q3 roadmap · 68%
					</span>
					<Progress value={68} size="small" color={accent} />
				</div>
				{#each phoneScreens.today as item (item.title)}
					<div class="bg-surface-recessed p-sm gap-sm flex items-center rounded-lg">
						<div class="flex min-w-0 flex-1 flex-col">
							<span class="truncate text-xs font-semibold">{item.title}</span>
							<span class="text-neutral/70 truncate text-[0.625rem]">{item.meta}</span>
						</div>
						<Chip size="small" variant="soft" color={item.color}>{item.status}</Chip>
					</div>
				{/each}
			</div>
			<div class="border-neutral-muted px-lg py-sm flex justify-between border-t text-base">
				<span class="text-primary-readable">{@render houseIconFill()}</span>
				<span class="text-neutral/70">{@render listChecksIcon()}</span>
				<span class="text-neutral/70">{@render chartBarIcon()}</span>
				<span class="text-neutral/70">{@render bellIcon()}</span>
			</div>
		{:else}
			<div class="pt-layout-md flex flex-col items-center">
				<span class="text-neutral/70 text-xs font-medium">Thursday, May 8</span>
				<span class="text-5xl font-semibold tracking-tight tabular-nums">9:41</span>
			</div>
			<div class="px-sm pt-lg gap-sm flex flex-col">
				{#each phoneScreens.digest as note (note.title)}
					<div
						class="bg-surface-recessed ring-neutral-muted p-sm gap-sm flex items-start rounded-lg ring-1"
					>
						<span
							class="bg-primary text-primary-contrast grid size-6 shrink-0 place-items-center rounded-md text-xs"
						>
							{@render compassIcon()}
						</span>
						<div class="flex min-w-0 flex-col">
							<span class="truncate text-[0.6875rem] font-semibold">{note.title}</span>
							<span class="text-neutral/70 line-clamp-2 text-[0.625rem]">{note.body}</span>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</div>
</div>
