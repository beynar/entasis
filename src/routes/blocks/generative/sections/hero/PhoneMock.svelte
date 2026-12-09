<script lang="ts">
	import { AvatarGroup } from 'entasis/avatar';
	import { Chip } from 'entasis/chip';
	import { Progress } from 'entasis/progress';
	import { batteryFullIcon } from 'entasis/icons/batteryFull';
	import { bellIcon } from 'entasis/icons/bell';
	import { cellSignalFullIcon } from 'entasis/icons/cellSignalFull';
	import { checkCircleIcon } from 'entasis/icons/checkCircle';
	import { circleIcon } from 'entasis/icons/circle';
	import { houseIcon } from 'entasis/icons/house';
	import { kanbanIcon } from 'entasis/icons/kanban';
	import { magnifyingGlassIcon } from 'entasis/icons/magnifyingGlass';
	import { wifiHighIcon } from 'entasis/icons/wifiHigh';
	import { useSectionKit } from '../sectionKit.js';
	import { facesOf } from './copy.js';

	/**
	 * Meridian on a phone: today's plan in a device frame, built from Entasis components. The frame
	 * is drawn in neutral ink so it reads as hardware on any tone; the screen is the light surface.
	 */
	const kit = useSectionKit();
	const accent = $derived(kit.accent === 'neutral' ? 'neutral' : 'primary');
	const tasks = [
		{ title: 'Review launch checklist', done: true, tag: 'Launch' },
		{ title: 'Approve pricing copy', done: true, tag: 'Pricing' },
		{ title: 'Sync with design on onboarding', done: false, tag: 'Design' },
		{ title: 'Draft the Q4 roadmap', done: false, tag: 'Planning' }
	];
</script>

<div
	class="bg-neutral p-xs raised-lg mx-auto w-[17rem] max-w-full rounded-[2.75rem]"
	aria-hidden="true"
>
	<div
		class="bg-surface text-neutral relative flex aspect-[9/18.5] flex-col overflow-hidden rounded-[2.5rem]"
	>
		<div class="px-lg pt-md flex items-center justify-between text-xs font-semibold">
			<span class="tabular-nums">9:41</span>
			<span
				class="bg-neutral absolute start-1/2 top-2 h-5 w-20 -translate-x-1/2 rounded-full rtl:translate-x-1/2"
			></span>
			<span class="gap-micro flex items-center">
				{@render cellSignalFullIcon()}{@render wifiHighIcon()}{@render batteryFullIcon()}
			</span>
		</div>
		<div class="gap-md px-lg pt-lg pb-md flex flex-1 flex-col">
			<div class="flex items-center justify-between">
				<div class="gap-micro flex flex-col">
					<span class="text-neutral/70 text-xs">Thursday</span>
					<span class="text-xl font-semibold tracking-tight">Today's plan</span>
				</div>
				<span class="bg-surface-recessed grid size-9 place-items-center rounded-full">
					{@render bellIcon()}
				</span>
			</div>
			<div class="bg-primary-muted gap-sm p-md flex flex-col rounded-lg">
				<div class="flex items-center justify-between text-xs">
					<span class="font-medium">Launch week</span>
					<span class="text-neutral/70 tabular-nums">2 of 4</span>
				</div>
				<Progress value={50} size="small" color={accent} />
				<AvatarGroup size={kit.stack(-1)} items={facesOf('Maya Chen', 'Theo Park', 'Nora Ellis')} />
			</div>
			<div class="gap-xs flex flex-col">
				{#each tasks as task (task.title)}
					<div class="gap-sm py-xs border-neutral-muted flex items-center border-b last:border-b-0">
						<span class={task.done ? 'text-success-readable' : 'text-neutral/70'}>
							{@render (task.done ? checkCircleIcon : circleIcon)()}
						</span>
						<span
							class="min-w-0 flex-1 truncate text-sm {task.done
								? 'text-neutral/70 line-through'
								: ''}"
						>
							{task.title}
						</span>
						<Chip size="small" variant="soft" color="neutral">{task.tag}</Chip>
					</div>
				{/each}
			</div>
		</div>
		<div
			class="border-neutral-muted px-xl py-md text-neutral/70 flex items-center justify-between border-t text-lg"
		>
			<span class="text-primary-readable">{@render houseIcon()}</span>
			{@render kanbanIcon()}
			{@render magnifyingGlassIcon()}
			{@render bellIcon()}
		</div>
	</div>
</div>
