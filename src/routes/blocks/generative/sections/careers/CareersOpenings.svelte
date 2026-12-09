<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Chip } from 'entasis/chip';
	import { Select } from 'entasis/select';
	import { Tabbar } from 'entasis/tabbar';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { arrowUpRightIcon } from 'entasis/icons/arrowUpRight';
	import { clockIcon } from 'entasis/icons/clock';
	import { envelopeSimpleIcon } from 'entasis/icons/envelopeSimple';
	import { mapPinIcon } from 'entasis/icons/mapPin';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { roles, roleTeams, type Role } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	const uid = $props.id();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'rows' | 'cards' | 'grouped' | 'featured');
	const beside = $derived(params.header === 'beside');
	const filter = $derived(params.filter as 'none' | 'tabs' | 'select');
	const full = $derived(params.meta === 'full');
	const photos = $derived(params.photos === 'on');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');

	let team = $state('all');
	const teamItems = [
		{ value: 'all', label: 'All teams' },
		...roleTeams.map((name) => ({ value: name, label: name }))
	];
	const teamIndex = $derived(
		Math.max(
			0,
			teamItems.findIndex((item) => item.value === team)
		)
	);
	const shown = $derived(
		filter !== 'none' && team !== 'all' ? roles.filter((role) => role.team === team) : roles
	);
	const groups = $derived(
		roleTeams
			.map((name) => ({ name, roles: shown.filter((role) => role.team === name) }))
			.filter((group) => group.roles.length > 0)
	);
	const lead = $derived(shown[0] as Role | undefined);
	const rest = $derived(shown.slice(1));

	const rowPad = $derived(
		density === 'compact' ? 'py-md' : density === 'comfortable' ? 'py-xl' : 'py-lg'
	);
	const innerGap = $derived(
		density === 'compact' ? 'gap-md' : density === 'comfortable' ? 'gap-xl' : 'gap-lg'
	);
	// A soft card paints the muted rung, so a soft team chip on it turns solid.
	const chipVariant = $derived(cards === 'soft' && kit.chip === 'soft' ? 'solid' : kit.chip);
	const pad = (count: number) => String(count).padStart(2, '0');
	const photoFor = (role: Role) => photoOf(role.photo.subject, role.photo.index);
</script>

{#snippet meta(role: Role)}
	<span class="text-neutral/70 gap-x-md gap-y-xs flex flex-wrap items-center text-sm">
		<span class="gap-xs inline-flex items-center">
			<span class="flex" aria-hidden="true">{@render mapPinIcon()}</span>{role.location}
		</span>
		{#if full}
			<span class="gap-xs inline-flex items-center">
				<span class="flex" aria-hidden="true">{@render clockIcon()}</span>{role.type}
			</span>
		{/if}
	</span>
{/snippet}

{#snippet teamChip(role: Role)}
	<Chip size="small" variant={chipVariant} color={kit.accent}>{role.team}</Chip>
{/snippet}

{#snippet title(role: Role, className: string)}
	<!-- The title's link stretches over its whole row or card, so the entire item opens the role. -->
	<a
		href={resolve('/blocks/generative')}
		class="{className} after:absolute after:inset-0 after:content-[''] hover:underline"
	>
		{role.title}
	</a>
{/snippet}

{#snippet row(role: Role, showTeam: boolean)}
	<li class="group border-neutral-muted relative border-t {rowPad} first:border-t-0">
		<div class="gap-x-lg gap-y-sm flex items-center">
			{#if photos}
				<img
					src={photoFor(role)}
					alt={role.photo.alt}
					loading="lazy"
					class="aspect-4/3 w-20 shrink-0 self-start rounded-md object-cover @min-[36rem]/section:w-28 @min-[36rem]/section:self-center"
				/>
			{/if}
			<div class="gap-sm flex min-w-0 flex-1 flex-col">
				<div class="gap-sm flex flex-wrap items-center">
					{@render title(role, 'text-base font-semibold')}
					{#if showTeam}{@render teamChip(role)}{/if}
				</div>
				{#if full}
					<p class="text-neutral/70 text-sm text-pretty">{role.summary}</p>
				{/if}
				{@render meta(role)}
			</div>
			<span
				class="text-neutral/70 group-hover:text-primary-readable hidden text-base transition-[color,translate] group-hover:translate-x-1 motion-reduce:transition-none @min-[36rem]/section:flex"
				aria-hidden="true"
			>
				{@render arrowRightIcon()}
			</span>
		</div>
	</li>
{/snippet}

{#snippet ruled(list: Role[], showTeam: boolean)}
	{#if cards === 'ghost'}
		<ul class="border-neutral-muted flex flex-col border-y">
			{#each list as role (role.title)}
				{@render row(role, showTeam)}
			{/each}
		</ul>
	{:else}
		<Card variant={cards} {density} class="text-neutral">
			<ul class="-my-md flex flex-col">
				{#each list as role (role.title)}
					{@render row(role, showTeam)}
				{/each}
			</ul>
		</Card>
	{/if}
{/snippet}

{#snippet roleCard(role: Role)}
	<Card variant={cards} {density} class="group text-neutral relative h-full">
		<div class="flex h-full flex-col {innerGap}">
			{#if photos}
				<img
					src={photoFor(role)}
					alt={role.photo.alt}
					loading="lazy"
					class="aspect-video w-full rounded-md object-cover"
				/>
			{/if}
			<!-- The team chip heads its title, a step above it rather than a density gap away; the
			     arrow centres on the chip. -->
			<div class="gap-sm flex flex-1 flex-col">
				<div class="gap-md flex items-center justify-between">
					{@render teamChip(role)}
					<span
						class="text-neutral/70 group-hover:text-primary-readable flex text-lg transition-[color,translate] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
						aria-hidden="true"
					>
						{@render arrowUpRightIcon()}
					</span>
				</div>
				<div class="gap-xs flex flex-col">
					{@render title(role, 'text-base font-semibold text-balance')}
					{#if full}
						<p class="text-neutral/70 text-sm text-pretty">{role.summary}</p>
					{/if}
				</div>
			</div>
			{@render meta(role)}
		</div>
	</Card>
{/snippet}

{#snippet featuredCard(role: Role)}
	<!-- The lead opening: a raised card, its photo beside the copy when the grid gives it room. -->
	<Card
		variant={cards}
		color={cards === 'outline' ? 'primary' : 'neutral'}
		elevation={2}
		{density}
		class="group text-neutral relative"
	>
		<div
			class="gap-xl grid items-center {photos && !beside
				? '@min-[48rem]/section:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]'
				: ''}"
		>
			{#if photos}
				<img
					src={photoFor(role)}
					alt={role.photo.alt}
					loading="lazy"
					class="aspect-video w-full rounded-md object-cover {beside
						? ''
						: '@min-[48rem]/section:aspect-4/3'}"
				/>
			{/if}
			<div class="flex flex-col items-start {innerGap}">
				<div class="gap-sm flex flex-wrap items-center">
					<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase">
						Featured role
					</span>
					{@render teamChip(role)}
				</div>
				<div class="gap-sm flex flex-col">
					<h3 class="text-xl font-semibold tracking-tight text-balance">
						{@render title(role, '')}
					</h3>
					<p class="text-neutral/70 text-base text-pretty">{role.summary}</p>
				</div>
				{@render meta(role)}
				<dl
					class="gap-x-xl gap-y-md border-neutral-muted pt-lg grid w-full grid-cols-2 border-t @min-[36rem]/section:grid-cols-3"
				>
					<!-- Two facts a row on a phone: the process, the longest, takes the row under them. -->
					{#each [{ term: 'Salary', detail: role.salary }, { term: 'Reports to', detail: role.reportsTo }, { term: 'Process', detail: 'Three talks, one paid task' }] as fact, index (fact.term)}
						<div
							class="gap-xs flex flex-col {index === 2
								? 'col-span-2 @min-[36rem]/section:col-span-1'
								: ''}"
						>
							<dt class="text-neutral/70 font-mono text-xs tracking-widest uppercase">
								{fact.term}
							</dt>
							<dd class="text-sm font-medium">{fact.detail}</dd>
						</div>
					{/each}
				</dl>
				<span
					class="text-primary-readable gap-xs inline-flex items-center text-sm font-medium"
					aria-hidden="true"
				>
					Read the role {@render arrowRightIcon()}
				</span>
			</div>
		</div>
	</Card>
{/snippet}

{#snippet groupLabel(name: string, count: number)}
	<div class="gap-xs flex flex-col">
		<h3 class="text-base font-semibold">{name}</h3>
		<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase tabular-nums">
			{pad(count)} open
		</span>
	</div>
{/snippet}

{#snippet filterControl()}
	{#if filter === 'tabs'}
		<Tabbar
			id={uid}
			controlsPanels
			label="Team"
			items={teamItems}
			value={teamItems[teamIndex].value}
			onValueChange={({ value }) => (team = value)}
			variant="pill"
			size={kit.step(-1)}
			color={kit.accent}
			scrollFade
		/>
	{:else if filter === 'select'}
		<div class="w-44">
			<Select
				size={kit.step(-1)}
				items={teamItems}
				value={team}
				onValueChange={(value) => (team = value ?? 'all')}
				triggerAttrs={{ 'aria-label': 'Filter roles by team' }}
			/>
		</div>
	{/if}
{/snippet}

{#snippet roleBody()}
	{#if layout === 'rows'}
		{@render ruled(shown, true)}
	{:else if layout === 'cards'}
		<div class="gen-items" data-cols={beside ? 2 : 3}>
			{#each shown as role (role.title)}
				{@render roleCard(role)}
			{/each}
		</div>
	{:else if layout === 'grouped'}
		<div class="gen-flow">
			{#each groups as group (group.name)}
				<div
					class="gap-lg grid {beside
						? ''
						: '@min-[48rem]/section:grid-cols-12 @min-[48rem]/section:gap-(--gen-gutter)'}"
				>
					<div class={beside ? '' : '@min-[48rem]/section:col-span-3'}>
						{@render groupLabel(group.name, group.roles.length)}
					</div>
					<div class={beside ? '' : '@min-[48rem]/section:col-span-9'}>
						{@render ruled(group.roles, false)}
					</div>
				</div>
			{/each}
		</div>
	{:else if lead}
		<div class="gen-flow">
			{@render featuredCard(lead)}
			{#if rest.length}
				<div class="gap-md flex flex-col">
					<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase">
						More open roles
					</span>
					{@render ruled(rest, true)}
				</div>
			{/if}
		</div>
	{/if}
{/snippet}

{#snippet roleList()}
	<div class="gen-flow">
		<!-- The count and the filter head the list they govern, a step closer to it than the section
		     gap that separates the list from the heading and the closing action. -->
		<div class="gap-lg flex flex-col">
			<div class="gap-md flex flex-wrap items-center justify-between">
				<span
					class="text-neutral/70 font-mono text-xs tracking-widest uppercase tabular-nums"
					aria-live="polite"
				>
					{pad(shown.length)} open {shown.length === 1 ? 'role' : 'roles'}
				</span>
				{#if filter !== 'none'}
					<div class="max-w-full min-w-0">{@render filterControl()}</div>
				{/if}
			</div>
			{#if filter === 'tabs'}
				<div role="tabpanel" id="{uid}-panel-{teamIndex}" aria-labelledby="{uid}-tab-{teamIndex}">
					{@render roleBody()}
				</div>
			{:else}
				{@render roleBody()}
			{/if}
		</div>
		{#if !beside}
			<div>
				<Button
					href={resolve('/blocks/generative')}
					size={kit.size}
					class={kit.flush(kit.size)}
					{...kit.quiet()}
					suffix={arrowRightIcon}
				>
					See all roles
				</Button>
			</div>
		{/if}
	</div>
{/snippet}

{#snippet header()}
	<SectionHeader
		headline={params.headline as Headline}
		eyebrow="We’re hiring"
		title="Help teams plan with less noise."
		body="We are a small, remote team that writes things down, ships every week, and takes August slowly."
	/>
{/snippet}

{#snippet openApplication()}
	<!-- Beside the roles, the header column closes on a way in for everyone the list misses. -->
	<div
		class="gap-md flex flex-col items-start {tone === 'tint'
			? ''
			: 'border-neutral-muted pt-lg border-t'}"
	>
		<p class="text-neutral/70 text-sm text-pretty">
			Don’t see your role? We read every open application, and reply to each one.
		</p>
		<Button
			href={resolve('/blocks/generative')}
			size={kit.size}
			class={kit.flush(kit.size)}
			{...kit.quiet()}
			prefix={envelopeSimpleIcon}
		>
			Write to us
		</Button>
	</div>
{/snippet}

<SectionShell {tone} {density} label="Open roles">
	{#if beside}
		<div class="gen-grid items-start">
			<div class="gen-col" style:--gen-span={5} style:--gen-row={1}>
				<div class="gen-flow @min-[48rem]/section:top-md @min-[48rem]/section:sticky">
					{@render header()}
					{@render openApplication()}
				</div>
			</div>
			<div class="gen-col" style:--gen-span={7} style:--gen-start={6} style:--gen-row={1}>
				{@render roleList()}
			</div>
		</div>
	{:else}
		<div class="gen-flow">
			<div class="gen-grid">
				<div class="gen-col" style:--gen-span={8}>{@render header()}</div>
			</div>
			{@render roleList()}
		</div>
	{/if}
</SectionShell>
