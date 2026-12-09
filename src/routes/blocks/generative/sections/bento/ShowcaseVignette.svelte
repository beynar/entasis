<script lang="ts">
	import { Avatar, AvatarGroup } from 'entasis/avatar';
	import { Chip } from 'entasis/chip';
	import { Kbd } from 'entasis/kbd';
	import { Sparkline } from 'entasis/sparkline';
	import { chatCircleTextIcon } from 'entasis/icons/chatCircleText';
	import { compassIcon } from 'entasis/icons/compass';
	import { cursorIconFill } from 'entasis/icons/cursor';
	import { figmaLogoIcon } from 'entasis/icons/figmaLogo';
	import { gitPullRequestIcon } from 'entasis/icons/gitPullRequest';
	import { githubLogoIcon } from 'entasis/icons/githubLogo';
	import { googleDriveLogoIcon } from 'entasis/icons/googleDriveLogo';
	import { magnifyingGlassIcon } from 'entasis/icons/magnifyingGlass';
	import { mapTrifoldIcon } from 'entasis/icons/mapTrifold';
	import { notionLogoIcon } from 'entasis/icons/notionLogo';
	import { slackLogoIcon } from 'entasis/icons/slackLogo';
	import { userIcon } from 'entasis/icons/user';
	import type { ShowcaseTile } from './copy.js';
	import { useSectionKit } from '../sectionKit.js';

	/**
	 * One living product vignette per showcase tile, composed from Entasis components. Each one
	 * fills the panel it is given and centres itself in it, so a tile can grow without leaving a
	 * hole under its picture.
	 */
	interface Props {
		tile: ShowcaseTile;
		/** The panel surface, chosen by the section so it never matches the card under it. */
		frame: string;
		/** A tile spanning two tracks: the vignette spreads into the room. */
		wide?: boolean;
	}

	let { tile, frame, wide = false }: Props = $props();
	const kit = useSectionKit();
	const ink = $derived(kit.accent === 'neutral' ? 'neutral' : 'primary');

	const velocity = [18, 22, 20, 27, 25, 31, 29, 36, 34, 41, 39, 46];
	const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
	// Six integrations around the mark, as angles on the orbit.
	const orbit = [
		{ icon: githubLogoIcon, angle: -90 },
		{ icon: slackLogoIcon, angle: -30 },
		{ icon: figmaLogoIcon, angle: 30 },
		{ icon: notionLogoIcon, angle: 90 },
		{ icon: googleDriveLogoIcon, angle: 150 },
		{ icon: gitPullRequestIcon, angle: 210 }
	];
	const results = [
		{ icon: mapTrifoldIcon, title: 'Q3 roadmap', meta: 'Project' },
		{ icon: chatCircleTextIcon, title: 'Ship v3 in May', meta: 'Decision' },
		{ icon: userIcon, title: 'Nora Ellis', meta: 'Person' }
	];
	const milestones = [
		{
			name: 'Public beta',
			value: 92,
			status: 'On track',
			color: 'success' as const,
			owner: 'Maya Chen',
			due: 'May 12'
		},
		{
			name: 'Billing v2',
			value: 64,
			status: 'At risk',
			color: 'warning' as const,
			owner: 'Ravi Shah',
			due: 'Jun 3'
		},
		{
			name: 'Mobile app',
			value: 38,
			status: 'On track',
			color: 'success' as const,
			owner: 'Theo Park',
			due: 'Jul 21'
		},
		{
			name: 'SSO rollout',
			value: 15,
			status: 'Planned',
			color: 'neutral' as const,
			owner: 'Nora Ellis',
			due: 'Aug 30'
		}
	];
	const closed = [2, 3, 2, 4, 3, 5, 4, 3, 5, 6, 4, 7];
	// The bars are pictures inside an aria-hidden vignette, so they are drawn, not announced.
	const barInk = $derived({
		success: kit.accent === 'neutral' ? 'bg-neutral' : 'bg-primary',
		warning: 'bg-warning',
		neutral: 'bg-neutral/35'
	});
	const digest = [
		{ name: 'Theo Park', action: 'approved', target: 'Design review' },
		{ name: 'Maya Chen', action: 'moved', target: 'Public beta to May 12' },
		{ name: 'Ravi Shah', action: 'logged', target: 'a decision on pricing' }
	];
</script>

<div
	class="p-lg relative flex min-h-44 flex-1 flex-col justify-center overflow-hidden rounded-md {frame}"
	aria-hidden="true"
>
	{#if tile === 'trend'}
		<div class="gap-md flex flex-col">
			<div class="gap-md flex items-start justify-between">
				<div class="flex flex-col">
					<span class="text-neutral/70 text-xs">Team velocity</span>
					<span class="text-2xl font-semibold tracking-tight tabular-nums">46 pts</span>
				</div>
				<Chip size="small" variant="soft" color="success">+18% this quarter</Chip>
			</div>
			<Sparkline
				data={velocity}
				variant="area"
				curved
				color={ink}
				markers={['last']}
				class="w-full {wide ? 'h-28' : 'h-20'}"
				label="Team velocity"
			/>
			<div class="text-neutral/70 flex justify-between font-mono text-[0.625rem] uppercase">
				{#each months as month (month)}<span>{month}</span>{/each}
			</div>
		</div>
	{:else if tile === 'sync'}
		<div class="relative mx-auto aspect-square w-full max-w-48">
			<span class="border-neutral/15 absolute inset-[12%] rounded-full border"></span>
			<span class="border-neutral/10 absolute inset-[32%] rounded-full border border-dashed"></span>
			<span
				class="bg-primary text-primary-contrast absolute top-1/2 left-1/2 grid size-11 -translate-1/2 place-items-center rounded-lg text-xl shadow-md"
			>
				{@render compassIcon()}
			</span>
			{#each orbit as node (node.angle)}
				<span
					class="bg-surface ring-neutral-muted text-neutral/80 absolute grid size-9 -translate-1/2 place-items-center rounded-full text-base shadow-sm ring-1"
					style:left="{50 + 38 * Math.cos((node.angle * Math.PI) / 180)}%"
					style:top="{50 + 38 * Math.sin((node.angle * Math.PI) / 180)}%"
				>
					{@render node.icon()}
				</span>
			{/each}
		</div>
	{:else if tile === 'presence'}
		<div class="gap-md flex flex-col">
			<div class="flex items-center justify-between">
				<AvatarGroup
					size={kit.stack(-1)}
					items={[{ name: 'Maya Chen' }, { name: 'Theo Park' }, { name: 'Nora Ellis' }]}
				/>
				<span class="text-neutral/70 gap-xs flex items-center text-xs">
					<span class="bg-success size-2 rounded-full"></span>3 editing
				</span>
			</div>
			<div
				class="bg-surface ring-neutral-muted p-md gap-sm relative flex flex-col rounded-md ring-1"
			>
				<span class="text-xs font-semibold">Launch plan</span>
				<span class="bg-neutral/12 h-2 w-11/12 rounded-full"></span>
				<span class="bg-primary/25 h-2 w-3/4 rounded-full"></span>
				<span class="bg-neutral/12 h-2 w-5/6 rounded-full"></span>
				<span class="absolute top-[58%] left-[62%] flex items-start">
					<span class="text-primary text-sm">{@render cursorIconFill()}</span>
					<span
						class="bg-primary text-primary-contrast px-xs mt-sm rounded-sm text-[0.625rem] font-medium"
					>
						Maya
					</span>
				</span>
			</div>
		</div>
	{:else if tile === 'command'}
		<div
			class="bg-surface ring-neutral-muted flex flex-col overflow-hidden rounded-md shadow-sm ring-1"
		>
			<div class="border-neutral-muted gap-sm px-md py-sm flex items-center border-b">
				<span class="text-neutral/70">{@render magnifyingGlassIcon()}</span>
				<span class="text-neutral/70 flex-1 truncate text-xs">Search Meridian…</span>
				<Kbd size="small" keys={['⌘', 'K']} />
			</div>
			<div class="p-xs flex flex-col">
				{#each results as result, index (result.title)}
					<div
						class="gap-sm px-sm py-xs flex items-center rounded-sm text-xs {index === 0
							? 'bg-primary-muted text-primary-muted-readable'
							: ''}"
					>
						<span class={index === 0 ? '' : 'text-neutral/70'}>{@render result.icon()}</span>
						<span class="min-w-0 flex-1 truncate font-medium">{result.title}</span>
						{#if index === 0}
							<Kbd size="small">↵</Kbd>
						{:else}
							<span class="text-neutral/70">{result.meta}</span>
						{/if}
					</div>
				{/each}
			</div>
		</div>
	{:else if tile === 'milestones'}
		<!-- Rows keep their natural rhythm; a tall tile gives its spare height to the space above
		     the footer, which stays pinned to the bottom. -->
		<div class="gap-lg flex flex-col {wide ? 'flex-1' : ''}">
			{#if wide}
				<div class="border-neutral-muted pb-md flex items-center justify-between border-b">
					<div class="flex flex-col">
						<span class="text-sm font-semibold">Q3 roadmap</span>
						<span class="text-neutral/70 text-xs">4 milestones · 38 tasks</span>
					</div>
					<AvatarGroup
						size={kit.stack(-1)}
						items={[{ name: 'Maya Chen' }, { name: 'Theo Park' }, { name: 'Ravi Shah' }]}
					/>
				</div>
			{/if}
			{#each milestones.slice(0, wide ? 4 : 3) as milestone (milestone.name)}
				<div class="gap-sm flex flex-col">
					<div class="gap-sm flex items-center text-xs">
						<span class="min-w-0 flex-1 truncate font-medium">{milestone.name}</span>
						<span class="text-neutral/70 tabular-nums">{milestone.value}%</span>
						<Chip size="small" variant="soft" color={milestone.color}>{milestone.status}</Chip>
					</div>
					<span class="bg-neutral/10 h-1.5 overflow-hidden rounded-full">
						<span
							class="block h-full rounded-full {barInk[milestone.color]}"
							style:width="{milestone.value}%"
						></span>
					</span>
					{#if wide}
						<span class="text-neutral/70 gap-xs flex items-center text-[0.6875rem]">
							<Avatar name={milestone.owner} size="small" class="size-5 text-[0.5rem]" />
							{milestone.owner} · Due {milestone.due}
						</span>
					{/if}
				</div>
			{/each}
			{#if wide}
				<!-- The spare height of a tall tile goes to the work itself: tasks closed per week. -->
				<div class="gap-xs flex min-h-20 flex-1 flex-col">
					<span class="text-neutral/70 flex justify-between text-[0.6875rem]">
						<span>Tasks closed per week</span><span class="tabular-nums">38 this quarter</span>
					</span>
					<Sparkline
						data={closed}
						variant="bar"
						barGap={0.35}
						color={ink}
						class="min-h-12 w-full flex-1 opacity-80"
						label="Tasks closed per week"
					/>
				</div>
				<div
					class="border-neutral-muted pt-md gap-md mt-auto flex items-center justify-between border-t text-xs"
				>
					<span class="text-neutral/70">Next review · Friday, 10:00</span>
					<Kbd size="small" keys={['G', 'R']} />
				</div>
			{/if}
		</div>
	{:else}
		<!-- A stack of notifications: the newest in front, two older ones peeking above it, each a
		     step smaller and fainter, with their edges kept so the pile reads as a pile. -->
		<div class="gap-md mx-auto flex w-full max-w-80 flex-col">
			<div class="flex items-center justify-between text-xs">
				<span class="font-semibold">Today’s digest</span>
				<span class="text-neutral/70">{digest.length} updates</span>
			</div>
			<div class="grid grid-cols-[minmax(0,1fr)] pt-7">
				{#each digest.toReversed() as note, depth (note.name)}
					{@const back = digest.length - 1 - depth}
					<div
						class="bg-surface ring-neutral-muted p-md gap-sm relative col-start-1 row-start-1 flex origin-top items-center rounded-md ring-1 {back
							? 'shadow-sm [&>*]:invisible'
							: 'shadow-md'}"
						style:transform={back
							? `translateY(${back * -0.875}rem) scale(${1 - back * 0.06})`
							: undefined}
						style:opacity={back ? 1 - back * 0.18 : undefined}
						style:z-index={digest.length - back}
					>
						<Avatar name={note.name} size="small" />
						<p class="min-w-0 flex-1 truncate text-xs">
							<span class="font-semibold">{note.name}</span>
							<span class="text-neutral/70">{note.action} {note.target}</span>
						</p>
						<span class="text-neutral/70 text-[0.625rem]">now</span>
					</div>
				{/each}
			</div>
			<span class="text-neutral/70 text-center text-[0.6875rem]">2 more since this morning</span>
		</div>
	{/if}
</div>
