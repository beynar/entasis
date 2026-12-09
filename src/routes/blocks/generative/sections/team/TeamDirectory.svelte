<script lang="ts">
	import { resolve } from '$app/paths';
	import { Avatar, AvatarGroup } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Tabbar } from 'entasis/tabbar';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { mapPinIcon } from 'entasis/icons/mapPin';
	import { quotesIcon } from 'entasis/icons/quotes';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { departments, founder, members, type Department, type DirectoryPerson } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	const uid = $props.id();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'groups' | 'list' | 'tabs' | 'split' | 'featured');
	const roster = $derived(params.roster as 'tiles' | 'avatars' | 'mosaic');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const withQuote = $derived(params.founder === 'quote');
	const groups = $derived(departments.slice(0, Number(params.departments)));
	const everyone = $derived(groups.flatMap((group) => group.people));
	const company = departments.flatMap((group) => group.people);
	const cities = $derived(new Set(everyone.map((person) => person.location)).size);
	// The spotlight lifts the founder out; the rest of the team stays sorted by department.
	const rest = $derived(
		groups
			.map((group) => ({
				...group,
				people: group.people.filter((person) => person.name !== founder.name)
			}))
			.filter((group) => group.people.length > 0)
	);
	const textCols = $derived(roster === 'mosaic' ? 5 : 6);
	// People are small tiles: their cards pad one density step tighter than the section.
	const tileDensity = $derived(density === 'comfortable' ? 'normal' : 'compact');
	const rowPad = $derived(
		density === 'compact' ? 'py-sm' : density === 'comfortable' ? 'py-lg' : 'py-md'
	);
	// Hairlines vanish on a tint; spacing and solid cards carry the structure there.
	const rules = $derived(tone !== 'tint');
	// Inside a solid card the hairlines sit on the raised surface, so they hold on a tint too.
	const cardRules = $derived(rules || cards === 'solid');
	// When the founder speaks above the roster, the roster starts with the next person.
	const rosterPeople = $derived(
		withQuote
			? company.filter((person) => person.name !== founder.name).slice(0, 4)
			: company.slice(0, 5)
	);
	// A tinted disc gives each initial a portrait's presence; it steps off the surface under it. In
	// the spotlight only the founder takes a card: the team beside it sits bare on the band.
	const discClass = $derived(
		tone === 'tint' && (cards !== 'solid' || layout === 'featured')
			? 'bg-surface'
			: cards === 'soft' && layout !== 'featured'
				? 'bg-surface'
				: 'bg-primary-muted'
	);
	// The initials fill the disc and take its ink, so each reads as one portrait rather than a small
	// avatar ringed by a second circle.
	const discSize = { small: 'size-8', normal: 'size-10', large: 'size-12' };
	const discAvatar = $derived({
		avatarInitials: {
			base: `bg-transparent ${discClass === 'bg-primary-muted' ? 'text-primary-muted-readable' : 'text-neutral'}`
		}
	});
	// Stacked initials sit on the same tinted disc as a single avatar, a step smaller so two
	// letters clear the next circle's overlap; the count matches them.
	const stackText = $derived(kit.stack(1) === 'large' ? 'text-sm' : 'text-xs');
	const stackFill = $derived({
		avatarInitials: {
			base: `${discClass} ${discClass === 'bg-primary-muted' ? 'text-primary-muted-readable' : 'text-neutral'} ${stackText}`
		},
		avatarGroupCount: { base: `${discClass} ${stackText}` }
	});
	// A veil over a photo is the section's own surface, so its text keeps the section's contrast.
	const veil: Record<Tone, string> = {
		plain: 'bg-surface',
		muted: 'bg-surface-recessed',
		tint: 'bg-primary-muted',
		inverse: 'bg-surface',
		brand: 'bg-primary text-primary-contrast'
	};
	const linkInk = $derived(
		tone === 'tint' ? 'text-primary-muted-readable' : 'text-primary-readable'
	);
	const pad = (count: number) => String(count).padStart(2, '0');

	let chosen = $state('all');
	const tabs = $derived([
		{ value: 'all', label: 'Everyone' },
		...groups.map((group) => ({ value: group.id, label: group.name }))
	]);
	const tabIndex = $derived(
		Math.max(
			0,
			tabs.findIndex((tab) => tab.value === chosen)
		)
	);
	const filtered = $derived(tabIndex === 0 ? everyone : (groups[tabIndex - 1]?.people ?? everyone));

	// The mosaic: the founder's portrait over two rows, four more faces, and a way to meet everyone.
	const faces = members
		.filter((member) => member.photo !== undefined && member.name !== founder.name)
		.slice(0, 4);
	const figures = [
		{ value: String(company.length), label: 'people' },
		{ value: String(new Set(company.map((person) => person.location)).size), label: 'cities' },
		{ value: '4', label: 'open roles' }
	];
</script>

{#snippet place(person: DirectoryPerson, size = 'text-xs')}
	<span class="text-neutral/70 gap-xs inline-flex items-center {size}">
		<span class="flex" aria-hidden="true">{@render mapPinIcon()}</span>{person.location}
	</span>
{/snippet}

{#snippet portrait(person: DirectoryPerson)}
	<span class="grid shrink-0 place-items-center rounded-full {discSize[kit.size]} {discClass}">
		<Avatar name={person.name} size={kit.size} class="size-full border-0" theme={discAvatar} />
	</span>
{/snippet}

{#snippet profile(person: DirectoryPerson)}
	<div class="gap-md flex min-w-0 items-center">
		{@render portrait(person)}
		<div class="flex min-w-0 flex-col">
			<span class="truncate text-sm font-semibold">{person.name}</span>
			<span class="text-neutral/70 truncate text-xs">{person.role}</span>
			{#if params.location}
				<span class="pt-xs">{@render place(person)}</span>
			{/if}
		</div>
	</div>
{/snippet}

{#snippet tile(person: DirectoryPerson)}
	{#if cards === 'ghost'}
		{@render profile(person)}
	{:else}
		<Card variant={cards} density={tileDensity} class="text-neutral h-full">
			{@render profile(person)}
		</Card>
	{/if}
{/snippet}

{#snippet groupLabel(name: string, count: number)}
	<div class="gap-xs flex flex-col">
		<h3 class="text-base font-semibold">{name}</h3>
		<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase tabular-nums">
			{pad(count)}
			{count === 1 ? 'person' : 'people'}
		</span>
	</div>
{/snippet}

{#snippet table(people: DirectoryPerson[], ruledTop: boolean)}
	<ul class="flex flex-col">
		{#each people as person, index (person.name)}
			<!-- On a phone the avatar holds its own column and the name, role and city stack beside
			     it; wide, they spread over the table's columns. -->
			<li
				class="gap-x-md gap-y-xs grid grid-cols-[auto_minmax(0,1fr)] items-center {rowPad} {(index >
					0 ||
					ruledTop) &&
				rules
					? 'border-neutral-muted border-t'
					: ''} @min-[48rem]/section:gap-x-lg @min-[48rem]/section:grid-cols-12"
			>
				<div
					class="@min-[48rem]/section:gap-md contents @min-[48rem]/section:col-span-5 @min-[48rem]/section:flex @min-[48rem]/section:min-w-0 @min-[48rem]/section:items-center"
				>
					<span class="row-span-3 flex shrink-0 self-start @min-[48rem]/section:self-auto">
						{@render portrait(person)}
					</span>
					<span class="truncate text-sm font-semibold">{person.name}</span>
				</div>
				<span
					class="text-neutral/70 text-sm {params.location
						? '@min-[48rem]/section:col-span-4'
						: '@min-[48rem]/section:col-span-7'}"
				>
					{person.role}
				</span>
				{#if params.location}
					<!-- The city takes the role's size: they share the row. -->
					<span class="@min-[48rem]/section:col-span-3 @min-[48rem]/section:text-end">
						{@render place(person, 'text-sm')}
					</span>
				{/if}
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet rows(people: DirectoryPerson[], ruled: boolean)}
	<!-- A compact roster: avatar, name and role on one line, the city at the end. -->
	<ul class="flex flex-col">
		{#each people as person, index (person.name)}
			<li
				class="gap-md py-md flex items-center {index > 0 && ruled
					? 'border-neutral-muted border-t'
					: ''}"
			>
				{@render portrait(person)}
				<div class="flex min-w-0 flex-1 flex-col">
					<span class="truncate text-sm font-medium">{person.name}</span>
					<span class="text-neutral/70 truncate text-xs">{person.role}</span>
				</div>
				{#if params.location}
					<span class="shrink-0">{@render place(person)}</span>
				{/if}
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet stacks(list: Department[], ruled: boolean)}
	<!-- One avatar stack per department, with its count: who is where at a glance. -->
	<ul class="flex flex-col">
		{#each list as group, index (group.id)}
			<li
				class="gap-md py-md flex flex-wrap items-center justify-between {index > 0 && ruled
					? 'border-neutral-muted border-t'
					: ''}"
			>
				{@render groupLabel(group.name, group.people.length)}
				<AvatarGroup
					size={kit.stack(1)}
					items={group.people.map((person) => ({ name: person.name }))}
					max={4}
					theme={stackFill}
				/>
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet quote(compact: boolean)}
	<!-- Compact, beside a heading, the quote hangs from a primary rule; in a roster it opens on a mark. -->
	<figure class="gap-md flex flex-col {compact ? 'border-primary ps-lg border-s-2' : ''}">
		{#if !compact}
			<span class="flex text-2xl {linkInk}" aria-hidden="true">{@render quotesIcon()}</span>
		{/if}
		<blockquote class="{compact ? 'text-base' : 'text-lg'} font-medium tracking-tight text-balance">
			{compact ? `“${founder.quote}”` : founder.quote}
		</blockquote>
		<figcaption class="gap-md flex items-center">
			<img
				src={photoOf('portrait', founder.photo)}
				alt=""
				aria-hidden="true"
				loading="lazy"
				class="size-10 shrink-0 rounded-full object-cover object-top"
			/>
			<span class="flex flex-col">
				<span class="text-sm font-semibold">{founder.name}</span>
				<span class="text-neutral/70 text-xs">{founder.role}</span>
			</span>
		</figcaption>
	</figure>
{/snippet}

{#snippet meetEveryone()}
	<a
		href={resolve('/blocks/generative')}
		class="gap-xs inline-flex items-center text-sm font-medium hover:underline {linkInk}"
	>
		Meet all {company.length} of us {@render arrowRightIcon()}
	</a>
{/snippet}

{#snippet panel()}
	{#if cards === 'ghost'}
		<!-- Bare, the roster keeps its closing link a step away, as a card footer would. -->
		<div class="gap-lg flex flex-col">
			{#if withQuote}<div class="pb-sm">{@render quote(false)}</div>{/if}
			{#if roster === 'avatars'}{@render stacks(departments, rules)}{:else}{@render rows(
					rosterPeople,
					rules
				)}{/if}
			{@render meetEveryone()}
		</div>
	{:else}
		<Card
			variant={cards}
			elevation={2}
			{density}
			class="text-neutral"
			title="Who you will work with"
			description="Product, design, engineering and support, across {figures[1].value} cities."
			footer={meetEveryone}
		>
			<div class="gap-lg flex flex-col">
				{#if withQuote}
					<div class="pb-lg {cardRules ? 'border-neutral-muted border-b' : ''}">
						{@render quote(false)}
					</div>
				{/if}
				{#if roster === 'avatars'}{@render stacks(departments, cardRules)}{:else}{@render rows(
						rosterPeople,
						cardRules
					)}{/if}
			</div>
		</Card>
	{/if}
{/snippet}

{#snippet mosaic()}
	<!-- The founder's portrait over two rows, four more faces, then a tile that opens everyone. -->
	<div class="gap-md grid grid-cols-2 @min-[36rem]/section:grid-cols-3">
		<div
			class="bg-surface-recessed relative col-span-2 aspect-4/3 overflow-hidden rounded-lg @min-[36rem]/section:row-span-2 @min-[36rem]/section:aspect-auto"
		>
			<img
				src={photoOf('portrait', founder.photo)}
				alt="Portrait of {founder.name}"
				loading="lazy"
				class="absolute inset-0 size-full object-cover object-top"
			/>
			<div
				class="bottom-sm p-md gap-xs absolute inset-x-[var(--space-sm)] flex flex-col rounded-md shadow-sm {veil[
					tone
				]}"
			>
				{#if withQuote}
					<p class="text-sm font-medium text-pretty">“{founder.quote}”</p>
				{/if}
				<p class="text-sm">
					<span class="font-semibold">{founder.name}</span>
					<span class="text-neutral/70">· {founder.role}</span>
				</p>
			</div>
		</div>
		{#each faces as person (person.name)}
			<div class="bg-surface-recessed relative aspect-square overflow-hidden rounded-lg">
				<img
					src={photoOf('portrait', person.photo ?? 0)}
					alt="Portrait of {person.name}"
					loading="lazy"
					style:object-position={person.focus}
					class="absolute inset-0 size-full object-cover object-top"
				/>
				<div
					class="bottom-xs px-sm py-xs absolute inset-x-[var(--space-xs)] flex flex-col rounded-md shadow-sm {veil[
						tone
					]}"
				>
					<span class="truncate text-xs font-semibold">{person.name}</span>
					<span class="text-neutral/70 truncate text-xs">{person.role}</span>
				</div>
			</div>
		{/each}
		<Card
			variant={cards}
			elevation={1}
			density="compact"
			href={resolve('/blocks/generative')}
			class="text-neutral col-span-2 justify-center @min-[36rem]/section:col-span-1"
		>
			<div class="gap-xs flex flex-col items-center text-center">
				<span class="text-2xl font-semibold tracking-tight tabular-nums">
					+{company.length - faces.length - 1}
				</span>
				<span class="gap-xs inline-flex items-center text-xs font-medium">
					Meet everyone {@render arrowRightIcon()}
				</span>
			</div>
		</Card>
	</div>
{/snippet}

{#snippet founderPhoto(rounded: boolean)}
	<img
		src={photoOf('portrait', founder.photo)}
		alt="Portrait of {founder.name}"
		loading="lazy"
		class="w-full object-cover object-top {roster === 'avatars'
			? 'aspect-square'
			: 'aspect-4/5'} {rounded ? 'rounded-lg' : ''}"
	/>
{/snippet}

{#snippet founderText()}
	<div class="gap-lg flex flex-col">
		{#if withQuote}
			<blockquote class="text-xl font-medium tracking-tight text-balance">
				“{founder.quote}”
			</blockquote>
		{:else}
			<p class="text-neutral/70 text-base text-pretty">{founder.note}</p>
		{/if}
		<div class="flex flex-col">
			<span class="text-base font-semibold">{founder.name}</span>
			<span class="text-neutral/70 text-sm">{founder.role}</span>
		</div>
	</div>
{/snippet}

{#snippet directoryHeader()}
	<div class="gen-grid items-end">
		<div class="gen-col" style:--gen-span={withQuote ? 7 : 8} style:--gen-row={1}>
			<SectionHeader
				headline={params.headline as Headline}
				title="Everyone at Meridian."
				body="{everyone.length} people in {groups.length} teams and {cities} cities. Say hello — we answer our own email."
			/>
		</div>
		{#if withQuote}
			<div class="gen-col" style:--gen-span={4} style:--gen-start={9} style:--gen-row={1}>
				{@render quote(true)}
			</div>
		{/if}
	</div>
{/snippet}

<SectionShell {tone} {density} label="Team directory">
	{#if layout === 'split'}
		<div class="gen-grid items-center">
			<div class="gen-col" style:--gen-span={textCols} style:--gen-row={1}>
				<SectionHeader
					headline={params.headline as Headline}
					eyebrow="We’re hiring"
					title="A small team with a long view."
					body="We are building the planning tool we always wanted. We work in the open, write our decisions down, and ship every week."
				>
					<dl class="gap-lg py-sm grid w-full max-w-md grid-cols-3">
						{#each figures as figure (figure.label)}
							<div class="gap-xs flex flex-col-reverse">
								<dt class="text-neutral/70 text-sm">{figure.label}</dt>
								<dd class="text-2xl font-semibold tracking-tight tabular-nums">{figure.value}</dd>
							</div>
						{/each}
					</dl>
					<div class="gap-md pt-sm flex flex-wrap">
						<Button
							href={resolve('/blocks/generative')}
							size={kit.step(1)}
							{...kit.action()}
							suffix={arrowRightIcon}
						>
							See open roles
						</Button>
						<Button href={resolve('/blocks/generative')} size={kit.step(1)} {...kit.quiet()}>
							Read our story
						</Button>
					</div>
				</SectionHeader>
			</div>
			<div
				class="gen-col"
				style:--gen-span={12 - textCols}
				style:--gen-start={textCols + 1}
				style:--gen-row={1}
			>
				{#if roster === 'mosaic'}
					{@render mosaic()}
				{:else}
					{@render panel()}
				{/if}
			</div>
		</div>
	{:else if layout === 'featured'}
		<div class="gen-flow">
			<div class="gen-grid">
				<div class="gen-col" style:--gen-span={8}>
					<SectionHeader
						headline={params.headline as Headline}
						title="Started by planners, built by a team that writes things down."
						body="{everyone.length} people in {groups.length} teams and {cities} cities, led by the people who spent a decade fighting their old tools."
					/>
				</div>
			</div>
			<div class="gen-grid">
				<div class="gen-col" style:--gen-span={5} style:--gen-row={1}>
					<div class="@min-[48rem]/section:top-md @min-[48rem]/section:sticky">
						{#if cards === 'ghost'}
							<div class="gap-lg flex flex-col">
								{@render founderPhoto(true)}
								{@render founderText()}
							</div>
						{:else}
							<Card variant={cards} elevation={2} {density} class="text-neutral overflow-hidden">
								{#snippet cover()}
									{@render founderPhoto(false)}
								{/snippet}
								<div class="pt-lg">{@render founderText()}</div>
							</Card>
						{/if}
					</div>
				</div>
				<!-- A few avatar stacks hold the middle of the portrait's height rather than its top. -->
				<div
					class="gen-col {roster === 'avatars' ? 'self-center' : ''}"
					style:--gen-span={7}
					style:--gen-start={6}
					style:--gen-row={1}
				>
					{#if roster === 'avatars'}
						{@render stacks(rest, rules)}
					{:else}
						<div class="gen-flow">
							{#each rest as group (group.id)}
								<div
									class="gap-lg flex flex-col {rules ? 'border-neutral-muted pt-lg border-t' : ''}"
								>
									{@render groupLabel(group.name, group.people.length)}
									<div class="gen-items" data-cols="2">
										{#each group.people as person (person.name)}
											{@render profile(person)}
										{/each}
									</div>
								</div>
							{/each}
						</div>
					{/if}
				</div>
			</div>
		</div>
	{:else}
		<div class="gen-flow">
			{@render directoryHeader()}
			{#if layout === 'groups'}
				<div class="gen-flow">
					{#each groups as group (group.id)}
						<!-- Stacked on a phone, a team's label sits a step above its people, not a section gap. -->
						<div
							class="gen-grid {rules ? 'border-neutral-muted pt-lg border-t' : ''}"
							style:row-gap="var(--space-md)"
						>
							<div class="gen-col" style:--gen-span={3} style:--gen-row={1}>
								{@render groupLabel(group.name, group.people.length)}
							</div>
							<div class="gen-col" style:--gen-span={9} style:--gen-start={4} style:--gen-row={1}>
								<div class="gen-items" data-cols="3">
									{#each group.people as person (person.name)}
										{@render tile(person)}
									{/each}
								</div>
							</div>
						</div>
					{/each}
				</div>
			{:else if layout === 'list'}
				<div class="gen-flow">
					{#each groups as group (group.id)}
						<div class="gap-md flex flex-col">
							{@render groupLabel(group.name, group.people.length)}
							{#if cards === 'ghost'}
								{@render table(group.people, true)}
							{:else}
								<Card variant={cards} {density} class="text-neutral">
									{@render table(group.people, false)}
								</Card>
							{/if}
						</div>
					{/each}
				</div>
			{:else}
				<div class="gen-flow">
					<Tabbar
						id={uid}
						controlsPanels
						label="Departments"
						items={tabs}
						value={tabs[tabIndex].value}
						onValueChange={({ value }) => (chosen = value)}
						variant="pill"
						size={kit.size}
						color={kit.accent}
						scrollFade
					/>
					<div role="tabpanel" id="{uid}-panel-{tabIndex}" aria-labelledby="{uid}-tab-{tabIndex}">
						<div class="gen-items" data-cols="4">
							{#each filtered as person (person.name)}
								{@render tile(person)}
							{/each}
						</div>
					</div>
				</div>
			{/if}
		</div>
	{/if}
</SectionShell>
