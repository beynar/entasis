<script lang="ts">
	import { Avatar, AvatarGroup } from 'entasis/avatar';
	import { Card } from 'entasis/card';
	import { Chip } from 'entasis/chip';
	import { Progress } from 'entasis/progress';
	import { checkCircleIcon } from 'entasis/icons/checkCircle';
	import { circleDashedIcon } from 'entasis/icons/circleDashed';
	import { circleHalfIcon } from 'entasis/icons/circleHalf';
	import type { Tone } from '../../engine/levers.js';
	import { useSectionKit } from '../sectionKit.js';
	import { facesOf } from './copy.js';

	/**
	 * The Meridian roadmap as a board, framed on a rung off the section surface and fading out at
	 * its foot, so it reads as a window into the product rather than a screenshot pasted in. It
	 * measures its own width: three columns when it is wide, two, then one.
	 *
	 * `chrome` draws the card's head as the board's own header (panel) or as a browser window with
	 * an address bar (window). `frame` false drops the tinted surround, for media that already
	 * sits on a panel.
	 */
	let {
		tone,
		chrome = 'panel',
		frame = true
	}: { tone: Tone; chrome?: 'panel' | 'window'; frame?: boolean } = $props();
	const kit = useSectionKit();

	const frameClass = $derived(
		tone === 'tint' || tone === 'brand' ? 'bg-surface-recessed' : 'bg-primary-muted'
	);
	const columns = [
		{
			title: 'Planned',
			icon: circleDashedIcon,
			ink: 'text-neutral/70',
			tasks: [
				{ title: 'Usage-based billing', tag: 'Billing', owner: 'Ravi Shah' },
				{ title: 'Audit export to CSV', tag: 'Admin', owner: 'Lena Marsh' }
			]
		},
		{
			title: 'In progress',
			icon: circleHalfIcon,
			ink: 'text-warning-readable',
			tasks: [
				{ title: 'Guest access for clients', tag: 'Sharing', owner: 'Nora Ellis', progress: 64 },
				{ title: 'Two-way GitHub sync', tag: 'Integrations', owner: 'Theo Park', progress: 38 }
			]
		},
		{
			title: 'Shipped',
			icon: checkCircleIcon,
			ink: 'text-success-readable',
			tasks: [
				{ title: 'Decision log 2.0', tag: 'Core', owner: 'Maya Chen' },
				{ title: 'Daily digest', tag: 'Notifications', owner: 'Idris Okafor' }
			]
		}
	];
	// Narrow boards show the work in flight first.
	const visibility = ['hidden @min-[26rem]/board:flex', 'flex', 'hidden @min-[38rem]/board:flex'];
</script>

<div
	class="@container/board overflow-hidden [mask-image:linear-gradient(to_bottom,black_72%,transparent)] {frame
		? `p-sm @min-[30rem]/board:p-md rounded-xl ${frameClass}`
		: ''}"
	aria-hidden="true"
>
	<Card elevation={3} class="w-full" theme={{ content: { base: 'p-0' } }}>
		<div class="border-neutral-muted gap-md px-lg py-md flex items-center border-b">
			<span class="gap-xs flex shrink-0" aria-hidden="true">
				<span class="bg-neutral/15 size-2.5 rounded-full"></span>
				<span class="bg-neutral/15 size-2.5 rounded-full"></span>
				<span class="bg-neutral/15 size-2.5 rounded-full"></span>
			</span>
			{#if chrome === 'window'}
				<span
					class="bg-surface-recessed text-neutral/70 px-md py-xs mx-auto max-w-72 min-w-0 flex-1 truncate rounded-md text-center font-mono text-xs"
				>
					meridian.app/roadmaps/q3
				</span>
				<span class="size-2.5 shrink-0"></span>
			{:else}
				<span class="text-neutral/70 min-w-0 flex-1 truncate text-sm">
					Meridian <span class="text-neutral/70">/</span>
					<span class="text-neutral font-medium">Q3 roadmap</span>
				</span>
				<AvatarGroup size={kit.stack(-1)} items={facesOf('Maya Chen', 'Theo Park', 'Nora Ellis')} />
				<Chip
					size="small"
					variant={kit.chip}
					color={kit.accent}
					class="hidden @min-[30rem]/board:flex"
				>
					Live
				</Chip>
			{/if}
		</div>
		{#if chrome === 'window'}
			<div class="border-neutral-muted gap-md px-lg py-sm flex items-center border-b">
				<span class="min-w-0 flex-1 truncate text-sm font-semibold">Q3 roadmap</span>
				<AvatarGroup size={kit.stack(-1)} items={facesOf('Maya Chen', 'Theo Park', 'Nora Ellis')} />
				<Chip size="small" variant={kit.chip} color={kit.accent}>Live</Chip>
			</div>
		{/if}
		<div
			class="gap-md p-lg grid grid-cols-1 @min-[26rem]/board:grid-cols-2 @min-[38rem]/board:grid-cols-3"
		>
			{#each columns as column, index (column.title)}
				<div class="gap-sm flex-col {visibility[index]}">
					<p class="gap-xs text-neutral/70 flex items-center text-xs font-medium">
						<span class={column.ink}>{@render column.icon()}</span>
						{column.title}
						<span class="text-neutral/70 tabular-nums">{column.tasks.length}</span>
					</p>
					{#each column.tasks as task (task.title)}
						<div class="bg-surface-recessed gap-sm p-md flex flex-col rounded-md">
							<span class="text-sm font-medium">{task.title}</span>
							{#if 'progress' in task}
								<Progress
									value={task.progress}
									size="small"
									color={kit.accent === 'neutral' ? 'neutral' : 'primary'}
								/>
							{/if}
							<span class="flex items-center justify-between">
								<Chip size="small" variant="outline" color="neutral">{task.tag}</Chip>
								<Avatar name={task.owner} size="small" />
							</span>
						</div>
					{/each}
				</div>
			{/each}
		</div>
	</Card>
</div>
