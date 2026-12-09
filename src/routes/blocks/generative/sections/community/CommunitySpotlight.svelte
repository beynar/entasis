<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Snippet } from 'svelte';
	import { Avatar, AvatarGroup } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Chip } from 'entasis/chip';
	import { Sparkline } from 'entasis/sparkline';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { chatCircleIcon } from 'entasis/icons/chatCircle';
	import { checkCircleIcon } from 'entasis/icons/checkCircle';
	import { clockIcon } from 'entasis/icons/clock';
	import { discordLogoIcon } from 'entasis/icons/discordLogo';
	import { gitForkIcon } from 'entasis/icons/gitFork';
	import { githubLogoIcon } from 'entasis/icons/githubLogo';
	import { starIcon } from 'entasis/icons/star';
	import { xLogoIcon } from 'entasis/icons/xLogo';
	import { youtubeLogoIcon } from 'entasis/icons/youtubeLogo';
	import { isOnColor, type Headline, type SectionDensity, type Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import { communityHeader, communityStats, event, forum, repo, threads } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	// Item titles keep the theme sans in every kit (the shell sets only headings in the display face).
	const itemTitle = 'text-base';

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const onBrand = $derived(isOnColor(tone));
	const split = $derived(params.layout === 'split');
	const start = $derived(params.side === 'start');
	const feature = $derived(params.feature as 'repo' | 'event' | 'forum');
	const cards = $derived(params.cards as 'outline' | 'soft' | 'solid');
	const iconsOnly = $derived(params.socials === 'icons');
	const href = resolve('/blocks/generative');
	const quiet = $derived(onBrand ? 'text-primary-contrast' : 'text-neutral/70');
	const rule = $derived(onBrand ? 'border-primary-contrast/30' : 'border-neutral-muted');
	// On the brand colour the secondary actions take a soft neutral fill, as every brand band does.
	const social = $derived(onBrand ? ({ color: 'neutral', variant: 'soft' } as const) : kit.quiet());
	const accent = $derived(kit.accent === 'neutral' ? 'neutral' : 'primary');
	const socials: { name: string; icon: Snippet }[] = [
		{ name: 'Discord', icon: discordLogoIcon },
		{ name: 'GitHub', icon: githubLogoIcon },
		{ name: 'X', icon: xLogoIcon },
		{ name: 'YouTube', icon: youtubeLogoIcon }
	];
	// An outline or soft action on a soft card matches the card's fill: it stands on the base surface.
	const liftQuiet = $derived(
		cards === 'soft' && (kit.secondary === 'outline' || kit.secondary === 'soft')
	);
	let saved = $state(false);
	// A stack overlaps each disc by a fifth: initials one step down stay clear of the next disc.
	const stackInitials = {
		avatarInitials: {
			size: { small: 'text-[0.625rem]', normal: 'text-xs', large: 'text-sm' }
		}
	};
	// Initials sit on a tinted disc so a byline reads as a person, not two loose letters.
	const fill = $derived({
		avatarInitials: {
			base:
				tone === 'tint' ? 'bg-surface text-neutral' : 'bg-primary-muted text-primary-muted-readable'
		}
	});
</script>

{#snippet actions(centered: boolean)}
	<div class="gap-md flex flex-col {centered ? 'items-center' : 'items-start'}">
		<div class="gap-sm flex flex-wrap items-center {centered ? 'justify-center' : ''}">
			<Button {href} size={kit.step(1)} suffix={arrowRightIcon} {...kit.action(onBrand)}>
				Join the community
			</Button>
			{#if iconsOnly}
				<div class="gap-xs flex items-center">
					{#each socials as entry (entry.name)}
						<Button {href} size={kit.step(1)} squared label={entry.name} {...social}>
							{@render entry.icon()}
						</Button>
					{/each}
				</div>
			{/if}
		</div>
		{#if !iconsOnly}
			<!-- On a phone four labelled buttons wrap three and one: they pair up in two columns there. -->
			<div
				class="gap-sm grid grid-cols-2 @min-[30rem]/section:flex @min-[30rem]/section:flex-wrap {centered
					? '@min-[30rem]/section:justify-center'
					: ''}"
			>
				{#each socials as entry (entry.name)}
					<Button {href} size={kit.step(0)} prefix={entry.icon} {...social}>{entry.name}</Button>
				{/each}
			</div>
		{/if}
	</div>
{/snippet}

{#snippet stats(centered: boolean)}
	{#if params.stats}
		<dl
			class="gap-x-layout-lg gap-y-lg flex flex-wrap {centered ? 'justify-center' : ''} {split
				? `pt-xl border-t ${rule}`
				: ''}"
		>
			{#each communityStats as stat (stat.label)}
				<div class="flex flex-col {centered ? 'items-center' : ''}">
					<dt class="text-sm {quiet} order-2">{stat.label}</dt>
					<dd class="text-3xl font-semibold tracking-tight tabular-nums">{stat.value}</dd>
				</div>
			{/each}
		</dl>
	{/if}
{/snippet}

{#snippet repoCard()}
	<div class="gap-lg flex flex-col">
		<div class="gap-md flex items-start justify-between">
			<div class="gap-md flex min-w-0 items-center">
				<span
					aria-hidden="true"
					class="bg-surface-recessed grid size-10 shrink-0 place-items-center rounded-md text-xl"
				>
					{@render githubLogoIcon()}
				</span>
				<div class="flex min-w-0 flex-col">
					<span class="truncate font-mono text-sm font-semibold">{repo.name}</span>
					<span class="text-neutral/70 text-xs">{repo.updated}</span>
				</div>
			</div>
			<Chip size="small" variant="outline" color="neutral">Public</Chip>
		</div>
		<p class="text-neutral/70 text-sm text-pretty">{repo.description}</p>
		<div class="gap-xs flex flex-col">
			<Sparkline
				data={repo.commits}
				variant="bar"
				barGap={0.35}
				color={accent}
				class="h-16 w-full"
				label="Commits per week, last fourteen weeks"
			/>
			<span class="text-neutral/70 text-xs">Commits per week · last 14 weeks</span>
		</div>
		<div class="gap-x-lg gap-y-sm flex flex-wrap items-center text-sm">
			<span class="gap-xs inline-flex items-center">
				<span class="bg-info size-2.5 rounded-full" aria-hidden="true"></span>{repo.language}
			</span>
			<span class="gap-xs inline-flex items-center tabular-nums">
				<span class="text-neutral/70 flex" aria-hidden="true">
					{@render starIcon()}
				</span>{repo.stars}
				<span class="sr-only">stars</span>
			</span>
			<span class="gap-xs inline-flex items-center tabular-nums">
				<span class="text-neutral/70 flex" aria-hidden="true">
					{@render gitForkIcon()}
				</span>{repo.forks}
				<span class="sr-only">forks</span>
			</span>
			<Chip size="small" variant="soft" color="success">Latest {repo.release}</Chip>
		</div>
		<div
			class="border-neutral-muted gap-md pt-lg flex flex-wrap items-center justify-between border-t"
		>
			<div class="gap-sm flex items-center">
				<!-- A stack keeps the default bordered discs: tinted fills run together where they overlap. -->
				<AvatarGroup
					size={kit.stack(-1)}
					items={repo.contributors.map((name) => ({ name }))}
					theme={stackInitials}
				/>
				<span class="text-neutral/70 text-xs">1,250 contributors</span>
			</div>
			<Button
				{href}
				size={kit.step(-1)}
				prefix={starIcon}
				class={liftQuiet ? 'bg-surface' : ''}
				{...kit.quiet()}
			>
				Star
			</Button>
		</div>
	</div>
{/snippet}

{#snippet eventCard()}
	<div class="gap-lg flex flex-col">
		<div class="gap-lg flex items-start">
			<span
				class="bg-primary-muted text-primary-muted-readable grid size-16 shrink-0 place-content-center rounded-lg text-center leading-none"
			>
				<span class="text-xs font-semibold tracking-wide uppercase">{event.month}</span>
				<span class="text-2xl font-semibold tabular-nums">{event.day}</span>
			</span>
			<div class="gap-xs flex min-w-0 flex-col">
				<span class="gap-xs inline-flex items-center text-xs font-medium">
					<span class="relative flex size-2" aria-hidden="true">
						<span
							class="bg-danger absolute inset-0 rounded-full opacity-60 motion-safe:animate-ping"
						></span>
						<span class="bg-danger relative size-2 rounded-full"></span>
					</span>
					{event.kind}
				</span>
				<h3 class="text-lg leading-snug font-semibold tracking-tight text-balance">
					{event.title}
				</h3>
			</div>
		</div>
		<p class="text-neutral/70 text-sm text-pretty">{event.body}</p>
		<div class="gap-sm flex flex-col text-sm">
			<span class="gap-sm inline-flex items-center">
				<span class="text-neutral/70 flex" aria-hidden="true">
					{@render clockIcon()}
				</span>{event.time}
			</span>
			<span class="gap-sm inline-flex items-center">
				{#each event.hosts as host (host)}<Avatar name={host} size="small" theme={fill} />{/each}
				<span><span class="text-neutral/70">Hosted by</span> {event.hosts.join(' & ')}</span>
			</span>
		</div>
		<div
			class="border-neutral-muted gap-md pt-lg flex flex-wrap items-center justify-between border-t"
		>
			<div class="gap-sm flex items-center">
				<!-- A stack keeps the default bordered discs: tinted fills run together where they overlap. -->
				<AvatarGroup
					size={kit.stack(-1)}
					items={event.attendees.map((name) => ({ name }))}
					theme={stackInitials}
				/>
				<span class="text-neutral/70 text-xs">{event.going}</span>
			</div>
			<Button
				size={kit.step(-1)}
				prefix={saved ? checkCircleIcon : undefined}
				pressed={saved}
				onclick={() => (saved = !saved)}
				{...kit.action()}
			>
				{saved ? 'Seat saved' : event.action}
			</Button>
		</div>
		<p role="status" class="sr-only">{saved ? event.saved : ''}</p>
	</div>
{/snippet}

{#snippet forumCard()}
	<div class="gap-md flex flex-col">
		<!-- In a narrow card the count drops under the title instead of squeezing both onto two lines. -->
		<div class="gap-x-md gap-y-xs flex flex-wrap items-baseline justify-between">
			<h3 class="{itemTitle} font-semibold">{forum.title}</h3>
			<span class="text-neutral/70 text-xs whitespace-nowrap">{forum.meta}</span>
		</div>
		<ul class="divide-neutral-muted flex flex-col divide-y">
			{#each threads as thread (thread.title)}
				<li>
					<a {href} class="gap-md py-md group flex items-start">
						<Avatar name={thread.author} size={kit.step(-1)} theme={fill} />
						<div class="gap-xs flex min-w-0 flex-1 flex-col">
							<span class="text-sm font-medium text-pretty group-hover:underline">
								{thread.title}
							</span>
							<span class="gap-sm flex flex-wrap items-center">
								<span class="text-neutral/70 text-xs">{thread.author}</span>
								<Chip size="small" variant="outline" color="neutral">{thread.tag}</Chip>
								{#if thread.solved}
									<Chip size="small" variant="soft" color="success">Solved</Chip>
								{/if}
							</span>
						</div>
						<span
							class="text-neutral/70 gap-xs inline-flex shrink-0 items-center text-xs tabular-nums"
						>
							<span class="flex" aria-hidden="true">
								{@render chatCircleIcon()}
							</span>{thread.replies}
							<span class="sr-only">replies</span>
						</span>
					</a>
				</li>
			{/each}
		</ul>
	</div>
{/snippet}

{#snippet featured()}
	<Card variant={cards} {density} elevation={2} class="w-full">
		{#if feature === 'repo'}{@render repoCard()}{:else if feature === 'event'}{@render eventCard()}{:else}{@render forumCard()}{/if}
	</Card>
{/snippet}

<SectionShell {tone} {density} label="Community">
	{#if split}
		<div class="gen-grid items-center">
			<div
				class="gen-col gap-xl flex flex-col"
				style:--gen-span={6}
				style:--gen-start={start ? 7 : 1}
				style:--gen-row={1}
			>
				<SectionHeader
					headline={params.headline as Headline}
					eyebrow={communityHeader.eyebrow}
					title={communityHeader.title}
					body={communityHeader.body}
					{onBrand}
				/>
				{@render actions(false)}
				{@render stats(false)}
			</div>
			<div
				class="gen-col"
				style:--gen-span={5}
				style:--gen-start={start ? 1 : 8}
				style:--gen-row={1}
			>
				{@render featured()}
			</div>
		</div>
	{:else}
		<div class="gen-flow items-center">
			<SectionHeader
				align="center"
				headline={params.headline as Headline}
				eyebrow={communityHeader.eyebrow}
				title={communityHeader.title}
				body={communityHeader.body}
				{onBrand}
			/>
			{@render actions(true)}
			{@render stats(true)}
			<div class="w-full max-w-xl">{@render featured()}</div>
		</div>
	{/if}
</SectionShell>
