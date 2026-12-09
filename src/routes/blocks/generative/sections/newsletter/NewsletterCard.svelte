<script lang="ts">
	import { resolve } from '$app/paths';
	import { Avatar, AvatarGroup } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Chip } from 'entasis/chip';
	import { TextInput } from 'entasis/text-input';
	import { arrowUpRightIcon } from 'entasis/icons/arrowUpRight';
	import { calendarDotIcon } from 'entasis/icons/calendarDot';
	import { checkCircleIcon } from 'entasis/icons/checkCircle';
	import { envelopeSimpleIcon } from 'entasis/icons/envelopeSimple';
	import { quotesIconFill } from 'entasis/icons/quotes';
	import { isOnColor, type Headline, type SectionDensity, type Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import Media from '../Media.svelte';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import {
		communityCopy,
		issues,
		issuesCopy,
		perkList,
		readerNames,
		readerQuotes,
		signupCopy
	} from './copy.js';

	type Aside = 'none' | 'photo' | 'pattern' | 'issues' | 'covers' | 'featured' | 'quotes' | 'crowd';
	type CardVariant = 'ghost' | 'outline' | 'soft' | 'solid';
	type Issue = (typeof issues)[number];

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const headline = $derived(params.headline as Headline);
	const layout = $derived(params.layout as 'open' | 'inset' | 'split' | 'framed');
	const aside = $derived(params.aside as Aside);
	const cards = $derived(params.cards as CardVariant);
	const sideStart = $derived(params.mediaSide === 'start');
	const open = $derived(layout === 'open');

	const archive = $derived(aside === 'issues' || aside === 'covers' || aside === 'featured');
	const social = $derived(aside === 'quotes' || aside === 'crowd');
	const copy = $derived(
		archive
			? { eyebrow: issuesCopy.eyebrow, title: issuesCopy.title, body: issuesCopy.body }
			: social
				? { eyebrow: undefined, title: communityCopy.title, body: communityCopy.body }
				: { eyebrow: undefined, ...signupCopy }
	);
	const submitLabel = $derived(social ? 'Join them' : 'Subscribe');

	// In an open section the form sits in a panel of the card variant when nothing else carries
	// cards; beside cover, featured or quote cards, the variant styles those and the form stays open.
	const formPanel = $derived(
		open && cards !== 'ghost' && aside !== 'covers' && aside !== 'featured' && aside !== 'quotes'
	);
	// Copy reads the brand colour only where it sits on the section itself.
	const onBrand = $derived(open && isOnColor(tone));
	const formOnBrand = $derived(onBrand && !formPanel);
	const quiet = $derived(formOnBrand ? 'text-primary-contrast' : 'text-neutral/70');
	// Cards inside a holding card step off it: soft in a solid card, solid in a soft one, and
	// against the section surface inside an outline.
	const itemVariant = $derived<CardVariant>(
		open
			? cards
			: cards === 'solid'
				? 'soft'
				: cards === 'soft'
					? 'solid'
					: tone === 'muted' || tone === 'tint'
						? 'solid'
						: 'soft'
	);
	const cardDensity = $derived(density === 'compact' ? 'normal' : 'comfortable');
	const innerPad: Record<SectionDensity, string> = {
		compact: '',
		normal: '@min-[48rem]/section:p-md',
		comfortable: '@min-[48rem]/section:p-lg'
	};
	const panePad: Record<SectionDensity, string> = {
		compact: 'p-xl @min-[48rem]/section:p-layout-lg',
		normal: 'p-layout-md @min-[48rem]/section:p-layout-xl',
		comfortable: 'p-layout-md @min-[48rem]/section:p-layout-xl'
	};
	// A split pane without a photo is a colour field, one step off the card on any tone.
	const fieldSurface = $derived(
		tone === 'tint' || tone === 'brand'
			? 'bg-surface-recessed text-neutral'
			: 'bg-primary-muted text-primary-muted-readable'
	);
	// A masthead cover steps off whatever it sits on: the primary tint, the base surface on a tint,
	// or the base surface on a soft card, which is as light as the tint.
	const coverSurface = $derived(
		open && tone === 'tint'
			? 'bg-surface-recessed text-neutral'
			: itemVariant === 'soft'
				? 'bg-surface text-primary-readable'
				: 'bg-primary-muted text-primary-muted-readable'
	);
	const mediaTone = $derived<Tone>(cards === 'outline' ? tone : 'plain');
	const chipVariant = $derived(
		open && tone === 'tint' && kit.chip === 'soft' ? 'outline' : kit.chip
	);
	const chipColor = $derived(
		open && tone === 'tint' && chipVariant === 'outline' ? 'neutral' : kit.accent
	);

	// Cloud avatars cycle through fills one step off the surface, so the crowd has depth.
	const cloudFills = $derived(
		onBrand
			? ['bg-primary-contrast text-primary', 'bg-surface text-neutral']
			: [
					'bg-primary-muted text-primary-muted-readable',
					'bg-surface-recessed text-neutral',
					'bg-primary text-primary-contrast'
				]
	);
	/**
	 * The cloud: readers placed around the statement on a fixed constellation, each one step off the
	 * kit size, so the field reads as a crowd rather than a row. Positions are percentages of the
	 * body, so the cloud scales with the container and never moves the grid.
	 */
	const constellation: Array<{ x: number; y: number; step: number; delay: number }> = [
		{ x: 6, y: 18, step: 1, delay: 0 },
		{ x: 16, y: 58, step: 0, delay: 1 },
		{ x: 5, y: 86, step: -1, delay: 2 },
		{ x: 24, y: 8, step: -1, delay: 3 },
		{ x: 23, y: 88, step: 0, delay: 4 },
		{ x: 94, y: 14, step: 0, delay: 2 },
		{ x: 82, y: 6, step: -1, delay: 0 },
		{ x: 86, y: 52, step: 1, delay: 3 },
		{ x: 95, y: 84, step: -1, delay: 1 },
		{ x: 76, y: 90, step: 0, delay: 4 }
	];

	// Open archives and side media share 12 columns; the side lever swaps the two spans.
	const spans = $derived(archive ? { text: 5, aside: 7, gap: 0 } : { text: 6, aside: 5, gap: 1 });
	const textStart = $derived(sideStart ? spans.aside + spans.gap + 1 : 1);
	const asideStart = $derived(sideStart ? 1 : spans.text + spans.gap + 1);
	const archiveIssues = $derived(issues.slice(0, aside === 'covers' ? 4 : 3));
	// Real faces for most of the crowd; the rest keep coloured initials, so it reads as many people.
	const portraitFor = (index: number) => {
		const slot = [0, 2, 3, 5, 6, 8].indexOf(index);
		return slot < 0 ? undefined : photoOf('portrait', slot);
	};
	const stackReaders = readerNames
		.slice(0, 5)
		.map((name, index) => ({ name, src: photoOf('portrait', index) }));
	let submitted = $state(false);
	// Initials sit on a tinted disc so a quote's byline reads as a person, not two loose letters;
	// the disc steps off whatever is under it: the brand ink, a tint band, or a card.
	// A soft card is as light as primary-muted, so on one the disc takes the base surface.
	const initialsFill = (bare: boolean) =>
		bare && onBrand
			? 'bg-primary-contrast text-primary'
			: bare && tone === 'tint'
				? 'bg-surface text-neutral'
				: !bare && itemVariant === 'soft'
					? 'bg-surface text-primary-readable'
					: 'bg-primary-muted text-primary-muted-readable';
	const initials = (bare: boolean) => ({ avatarInitials: { base: initialsFill(bare) } });
</script>

{#snippet header(centered: boolean)}
	<SectionHeader
		align={centered ? 'center' : 'start'}
		{headline}
		eyebrow={copy.eyebrow}
		title={copy.title}
		body={copy.body}
		{onBrand}
	/>
{/snippet}

{#snippet signup(centered: boolean, brand: boolean)}
	<form
		class="gap-md flex w-full max-w-md flex-col {centered ? 'items-center' : 'items-start'}"
		onsubmit={(event) => {
			event.preventDefault();
			submitted = true;
		}}
	>
		<div class="gap-sm flex w-full">
			<TextInput
				type="email"
				placeholder="you@company.com"
				prefix={envelopeSimpleIcon}
				size={kit.step(1)}
				class="min-w-0 flex-1"
				inputAttrs={{ 'aria-label': 'Email address', autocomplete: 'email' }}
			/>
			<Button type="submit" size={kit.step(1)} {...kit.action(brand)}>{submitLabel}</Button>
		</div>
		{#if submitted}
			<p role="status" class="text-sm font-medium">
				{archive
					? `You’re on the list. Issue ${issues[0].number + 1} lands on Monday.`
					: 'You’re on the list. Check your inbox to confirm.'}
			</p>
		{:else if archive}
			<p
				class="gap-sm flex items-center text-xs {brand
					? 'text-primary-contrast'
					: 'text-neutral/70'}"
			>
				<span aria-hidden="true">{@render calendarDotIcon()}</span>{issuesCopy.cadence}
			</p>
		{:else}
			<p class="text-xs {brand ? 'text-primary-contrast' : 'text-neutral/70'}">
				No spam. Your address never leaves Meridian.
			</p>
		{/if}
	</form>
{/snippet}

{#snippet form(centered: boolean)}
	{#if formPanel}
		<Card variant={cards} density="normal" elevation={1} class="w-full max-w-md text-start">
			<div class="gap-md flex flex-col">
				{@render signup(centered, false)}
				{#if aside === 'photo' || aside === 'pattern'}{@render perks(false)}{/if}
			</div>
		</Card>
	{:else}
		{@render signup(centered, formOnBrand)}
	{/if}
{/snippet}

{#snippet perks(row: boolean)}
	<!-- A centred row stacks as one block with a shared start edge on a phone, rather than
	     centring each wrapped perk on its own line. -->
	<ul
		class="text-sm {row
			? 'gap-x-lg gap-y-sm mx-auto flex w-fit flex-col @min-[36rem]/section:w-auto @min-[36rem]/section:flex-row @min-[36rem]/section:flex-wrap @min-[36rem]/section:justify-center'
			: 'gap-sm flex flex-col'}"
	>
		{#each perkList as perk (perk)}
			<li class="gap-sm flex items-center">
				<span class={onBrand && !formPanel ? '' : 'text-primary-readable'} aria-hidden="true">
					{@render checkCircleIcon()}
				</span>
				{perk}
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet badge()}
	<span
		class="bg-primary-muted text-primary-muted-readable grid size-12 place-items-center rounded-full text-xl"
		aria-hidden="true"
	>
		{@render envelopeSimpleIcon()}
	</span>
{/snippet}

<!-- Issue titles from the body step up are the section's item titles: in an editorial kit they take
     the display face, as the headings of other journals do. -->
{#snippet issueLabel(issue: Issue)}
	<span class="text-neutral/70 font-mono text-xs tracking-wide uppercase tabular-nums">
		No. {issue.number} · {issue.date}
	</span>
{/snippet}

{#snippet masthead(issue: Issue, ratio: 'wide' | 'landscape', thumb = false)}
	<!-- A typographic cover: the issue number set large on a dotted tint, like a printed masthead.
	     Stacked one per row on a phone, a landscape cover flattens to 16:9 so the issues stay short. -->
	<div
		aria-hidden="true"
		class="dotted-grid relative overflow-hidden rounded-md {coverSurface} {ratio === 'wide'
			? 'aspect-video'
			: thumb
				? 'aspect-4/3'
				: 'aspect-video @min-[36rem]/section:aspect-4/3'}"
	>
		{#if !thumb}
			<span class="top-md left-md absolute font-mono text-xs tracking-wide uppercase">
				{issue.topic}
			</span>
		{/if}
		<span
			class="absolute font-semibold tracking-tighter tabular-nums {thumb
				? 'bottom-xs left-sm text-2xl'
				: ratio === 'wide'
					? 'bottom-sm left-md text-7xl'
					: 'bottom-sm left-md text-5xl'}"
		>
			{issue.number}
		</span>
	</div>
{/snippet}

{#snippet ruledIndex()}
	<ol class="border-neutral-muted flex flex-col border-b">
		{#each archiveIssues as issue (issue.number)}
			<li class="border-neutral-muted border-t">
				<a
					href={resolve('/blocks/generative')}
					class="group gap-x-lg gap-y-xs py-lg grid grid-cols-[minmax(0,1fr)_auto] items-start"
				>
					<span class="gap-xs flex min-w-0 flex-col">
						{@render issueLabel(issue)}
						<span
							class="gen-display text-base font-semibold text-balance underline-offset-4 group-hover:underline"
						>
							{issue.title}
						</span>
						<span class="text-neutral/70 text-sm text-pretty">{issue.summary}</span>
					</span>
					<span class="text-neutral/70 gap-sm pt-xs flex items-center text-xs whitespace-nowrap">
						{issue.minutes} min
						<span
							class="group-hover:text-neutral transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
							aria-hidden="true"
						>
							{@render arrowUpRightIcon()}
						</span>
					</span>
				</a>
			</li>
		{/each}
	</ol>
{/snippet}

{#snippet numberedIndex(field: boolean)}
	<!-- Inside a card or on a colour field hairlines vanish: the rows space out on large numerals. -->
	<div class="gap-lg flex flex-col">
		<p class="font-mono text-xs tracking-wide uppercase {field ? '' : 'text-neutral/70'}">
			Recent issues
		</p>
		<ol class="gap-lg flex flex-col">
			{#each issues.slice(0, 3) as issue (issue.number)}
				<li>
					<a
						href={resolve('/blocks/generative')}
						class="group gap-md grid grid-cols-[2.5rem_minmax(0,1fr)] items-baseline"
					>
						<span class="text-2xl font-semibold tracking-tighter tabular-nums">{issue.number}</span>
						<span class="gap-xs flex min-w-0 flex-col">
							<!-- At this small step a light display cut reads thin: the title keeps the theme face. -->
							<span
								class="text-sm font-semibold text-balance underline-offset-4 group-hover:underline"
							>
								{issue.title}
							</span>
							<span class="text-xs {field ? '' : 'text-neutral/70'}">
								{issue.date} · {issue.minutes} min read
							</span>
						</span>
					</a>
				</li>
			{/each}
		</ol>
	</div>
{/snippet}

{#snippet issueCard(issue: Issue, lead: boolean)}
	<Card
		variant={itemVariant}
		density={lead ? 'normal' : 'compact'}
		class="group relative h-full {itemVariant === 'ghost' ? 'py-0' : ''}"
		theme={{ content: { base: `flex flex-1 flex-col ${itemVariant === 'ghost' ? 'px-0' : ''}` } }}
	>
		<div class="gap-md flex flex-1 flex-col">
			{#if lead}
				<div class="aspect-video overflow-hidden rounded-md">
					<img
						src={photoOf('workplace', 1)}
						alt=""
						aria-hidden="true"
						loading="lazy"
						class="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
					/>
				</div>
			{:else}
				{@render masthead(issue, 'landscape')}
			{/if}
			<div class="gap-xs flex flex-1 flex-col">
				{@render issueLabel(issue)}
				<a
					href={resolve('/blocks/generative')}
					class="gen-display font-semibold text-balance underline-offset-4 group-hover:underline after:absolute after:inset-0 after:content-[''] {lead
						? 'text-xl'
						: 'text-base'}"
				>
					{issue.title}
				</a>
				{#if lead}<p class="text-neutral/70 text-sm text-pretty">{issue.summary}</p>{/if}
			</div>
			<div class="gap-sm flex items-center justify-between">
				<Chip size="small" variant={chipVariant} color={chipColor}>{issue.topic}</Chip>
				<span class="text-neutral/70 text-xs">{issue.minutes} min read</span>
			</div>
		</div>
	</Card>
{/snippet}

{#snippet compactRow(issue: Issue)}
	<Card
		variant={itemVariant}
		density="compact"
		class="group relative {itemVariant === 'ghost' ? 'py-0' : ''}"
		theme={{ content: { base: itemVariant === 'ghost' ? 'px-0' : '' } }}
	>
		<div class="gap-md flex items-center">
			<div class="w-28 shrink-0">{@render masthead(issue, 'landscape', true)}</div>
			<div class="gap-xs flex min-w-0 flex-col">
				{@render issueLabel(issue)}
				<a
					href={resolve('/blocks/generative')}
					class="text-sm font-semibold text-balance underline-offset-4 group-hover:underline after:absolute after:inset-0 after:content-['']"
				>
					{issue.title}
				</a>
				<span class="text-neutral/70 text-xs">{issue.minutes} min read</span>
			</div>
		</div>
	</Card>
{/snippet}

{#snippet archiveBlock()}
	<div class="gap-md flex flex-col">
		<div class="gap-md flex items-baseline justify-between">
			<p class="text-sm font-semibold">Recent issues</p>
			<a
				href={resolve('/blocks/generative')}
				class="text-sm underline-offset-4 hover:underline {onBrand
					? 'text-primary-contrast'
					: 'text-neutral/70 hover:text-neutral'}"
			>
				Browse the archive
			</a>
		</div>
		{#if aside === 'issues'}
			{@render ruledIndex()}
		{:else if aside === 'covers'}
			<div class="gen-items" data-cols="2">
				{#each archiveIssues as issue (issue.number)}{@render issueCard(issue, false)}{/each}
			</div>
		{:else}
			<!-- One lead issue over two compact rows, side by side once the column allows. -->
			<div class="gap-gutter grid">
				{@render issueCard(archiveIssues[0], true)}
				<div class="gap-gutter grid content-start @min-[36rem]/section:grid-cols-2">
					{#each archiveIssues.slice(1) as issue (issue.number)}{@render compactRow(issue)}{/each}
				</div>
			</div>
		{/if}
	</div>
{/snippet}

{#snippet quoteCard(item: (typeof readerQuotes)[number])}
	<Card
		variant={itemVariant}
		density="normal"
		class="h-full text-start {itemVariant === 'ghost' ? 'py-0' : ''}"
		theme={{ content: { base: itemVariant === 'ghost' ? 'px-0' : '' } }}
	>
		<figure class="gap-md flex h-full flex-col">
			<span
				class={onBrand && itemVariant === 'ghost' ? 'text-xl' : 'text-primary-readable text-xl'}
				aria-hidden="true"
			>
				{@render quotesIconFill()}
			</span>
			<blockquote class="flex-1 text-sm text-pretty">{item.quote}</blockquote>
			<figcaption class="gap-sm flex items-center">
				<Avatar name={item.name} size={kit.step(-1)} theme={initials(itemVariant === 'ghost')} />
				<span class="flex flex-col leading-tight">
					<span class="text-sm font-medium">{item.name}</span>
					<span class="text-xs {onBrand && itemVariant === 'ghost' ? '' : 'text-neutral/70'}">
						{item.role}
					</span>
				</span>
			</figcaption>
		</figure>
	</Card>
{/snippet}

{#snippet bigQuote(field: boolean)}
	{@const item = readerQuotes[0]}
	<figure class="gap-lg flex flex-col">
		<span class="text-2xl {field ? '' : 'text-primary-readable'}" aria-hidden="true">
			{@render quotesIconFill()}
		</span>
		<blockquote class="text-lg font-medium text-balance">{item.quote}</blockquote>
		<figcaption class="gap-sm flex items-center">
			<Avatar
				name={item.name}
				size={kit.step(0)}
				theme={{
					avatarInitials: { base: field ? 'bg-surface text-neutral' : initialsFill(false) }
				}}
			/>
			<span class="flex flex-col leading-tight">
				<span class="text-sm font-semibold">{item.name}</span>
				<span class="text-xs {field ? '' : 'text-neutral/70'}">{item.role}</span>
			</span>
		</figcaption>
	</figure>
{/snippet}

{#snippet crowdStack(centered: boolean)}
	<div class="gap-md flex items-center {centered ? 'justify-center' : ''}">
		<AvatarGroup size={kit.stack(0)} items={stackReaders} />
		<div class="flex flex-col text-start leading-tight">
			<span class="text-lg font-semibold tabular-nums">{communityCopy.count}</span>
			<span class="text-xs {onBrand ? 'text-primary-contrast' : 'text-neutral/70'}">
				{communityCopy.countLabel}
			</span>
		</div>
	</div>
{/snippet}

{#snippet crowdWall(field: boolean)}
	{@const fills = field
		? [
				'bg-surface text-neutral',
				'bg-primary text-primary-contrast',
				'bg-surface-recessed text-neutral'
			]
		: [
				'bg-primary text-primary-contrast',
				cards === 'soft'
					? 'bg-surface text-primary-readable'
					: 'bg-primary-muted text-primary-muted-readable'
			]}
	<!-- Fills cycle over the readers without a photo, so neighbours differ; off a colour field the
	     recessed grey is left out, as it vanishes on a white card. -->
	{@const faceless = readerNames.map((_, index) => portraitFor(index) === undefined)}
	{@const fillAt = (index: number) =>
		fills[faceless.slice(0, index).filter(Boolean).length % fills.length]}
	<!-- A wall of readers above the headcount: the community as a picture, not a sentence. -->
	<div class="gap-lg flex flex-col">
		<ul class="gap-sm grid w-fit grid-cols-5" aria-label="Some of our readers">
			{#each readerNames as name, index (name)}
				<li>
					<Avatar
						{name}
						src={portraitFor(index)}
						size={kit.step(1)}
						theme={{ avatarInitials: { base: fillAt(index) } }}
					/>
				</li>
			{/each}
		</ul>
		<div class="flex flex-col">
			<span class="text-4xl font-semibold tracking-tight tabular-nums">{communityCopy.count}</span>
			<span class="text-sm {field ? '' : 'text-neutral/70'}">{communityCopy.countLabel}</span>
		</div>
	</div>
{/snippet}

{#snippet photo(ratio: string, index: number)}
	<div class="overflow-hidden rounded-lg {ratio}">
		<img
			src={photoOf('desk', index)}
			alt="A notebook and laptop on a quiet desk"
			loading="lazy"
			class="size-full object-cover"
		/>
	</div>
{/snippet}

{#snippet centredBody()}
	{@const cloud = aside === 'crowd'}
	<!-- The statement and the form on one axis; readers orbit it, or quotes and covers sit below. -->
	<div class="relative">
		{#if cloud}
			<div aria-hidden="true" class="gen-mobile-hidden pointer-events-none absolute inset-0">
				{#each constellation as dot, index (index)}
					<span
						class="cloud-dot absolute -translate-x-1/2 -translate-y-1/2"
						style:left="{dot.x}%"
						style:top="{dot.y}%"
						style:animation-delay="{dot.delay * -1.3}s"
					>
						<span class="lift-1 block rounded-full">
							<Avatar
								name={readerNames[index % readerNames.length]}
								src={portraitFor(index)}
								size={kit.step(dot.step)}
								theme={{ avatarInitials: { base: cloudFills[index % cloudFills.length] } }}
							/>
						</span>
					</span>
				{/each}
			</div>
		{/if}
		<div class="gap-layout-sm relative mx-auto flex max-w-xl flex-col items-center text-center">
			{#if cloud}
				<div class="gen-desktop-hidden">{@render crowdStack(true)}</div>
			{:else if aside === 'quotes'}
				{@render crowdStack(true)}
			{:else if aside === 'none'}
				{@render badge()}
			{/if}
			{@render header(true)}
			{@render form(true)}
			{#if cloud}
				<p class="gen-mobile-hidden text-sm {quiet}">
					<span class="font-semibold {onBrand ? '' : 'text-neutral'}">{communityCopy.count}</span>
					{communityCopy.countLabel}
				</p>
			{/if}
		</div>
		{#if aside === 'none'}
			<!-- Perks run wider than the statement, so all three hold one line. -->
			<div class="pt-layout-sm relative">{@render perks(true)}</div>
		{:else if aside === 'quotes'}
			<div class="gen-items pt-layout-md relative mx-auto max-w-3xl" data-cols="2">
				{#each readerQuotes as item (item.name)}{@render quoteCard(item)}{/each}
			</div>
		{:else if aside === 'covers'}
			<div class="gen-items pt-layout-md relative" data-cols="3">
				{#each issues.slice(0, 3) as issue (issue.number)}{@render issueCard(issue, false)}{/each}
			</div>
		{/if}
	</div>
{/snippet}

<SectionShell
	{tone}
	{density}
	label="Newsletter"
	width={layout === 'inset' && aside === 'none' ? 'narrow' : 'content'}
>
	{#if layout === 'open'}
		{#if aside === 'crowd'}
			{@render centredBody()}
		{:else}
			<div class="gen-grid {archive ? 'items-start' : 'items-center'}">
				<div
					class="gen-col"
					style:--gen-span={spans.text}
					style:--gen-start={textStart}
					style:--gen-row={1}
				>
					<div class="gap-layout-sm flex flex-col items-start">
						{@render header(false)}
						{@render form(false)}
						{#if aside === 'quotes'}{@render crowdStack(false)}{/if}
						{#if !formPanel && (aside === 'photo' || aside === 'pattern')}{@render perks(
								false
							)}{/if}
					</div>
				</div>
				<div
					class="gen-col"
					style:--gen-span={spans.aside}
					style:--gen-start={asideStart}
					style:--gen-row={1}
				>
					{#if archive}
						<div
							class={sideStart
								? '@min-[48rem]/section:pr-layout-md'
								: '@min-[48rem]/section:pl-layout-md'}
						>
							{@render archiveBlock()}
						</div>
					{:else if aside === 'quotes'}
						<div class="gap-md flex flex-col">
							{#each readerQuotes as item, index (item.name)}
								<!-- A staggered pair: both cards share one width, offset to opposite sides. -->
								<div
									class={index === 1
										? '@min-[48rem]/section:ml-layout-md'
										: '@min-[48rem]/section:mr-layout-md'}
								>
									{@render quoteCard(item)}
								</div>
							{/each}
						</div>
					{:else if aside === 'photo'}
						{@render photo('aspect-4/3 @min-[48rem]/section:aspect-4/5', sideStart ? 1 : 0)}
					{:else}
						<Media kind="pattern" ratio="portrait" {tone} />
					{/if}
				</div>
			</div>
		{/if}
	{:else if layout === 'split'}
		<!-- Two flush panes: the form on the card's own surface, and a photo or a colour field. -->
		<Card
			variant={cards}
			elevation={2}
			class="text-neutral overflow-hidden py-0"
			theme={{ content: { base: 'px-0' } }}
		>
			<div class="grid @min-[48rem]/section:grid-cols-12">
				<div
					class="gap-layout-sm flex flex-col justify-center @min-[48rem]/section:col-span-7 @min-[48rem]/section:row-start-1 {sideStart
						? '@min-[48rem]/section:col-start-6'
						: '@min-[48rem]/section:col-start-1'} {panePad[density]}"
				>
					{@render header(false)}
					{@render form(false)}
					{#if aside === 'photo'}{@render perks(false)}{/if}
				</div>
				<div
					class="relative @min-[48rem]/section:col-span-5 @min-[48rem]/section:row-start-1 {sideStart
						? '@min-[48rem]/section:col-start-1'
						: '@min-[48rem]/section:col-start-8'}"
				>
					{#if aside === 'photo'}
						<img
							src={photoOf('workplace', sideStart ? 0 : 3)}
							alt="A team planning together around a table"
							loading="lazy"
							class="aspect-4/3 w-full object-cover @min-[48rem]/section:absolute @min-[48rem]/section:inset-0 @min-[48rem]/section:aspect-auto @min-[48rem]/section:h-full"
						/>
					{:else}
						<div
							class="gap-lg flex h-full flex-col justify-center {fieldSurface} {panePad[density]}"
						>
							{#if aside === 'issues'}
								{@render numberedIndex(true)}
							{:else if aside === 'quotes'}
								{@render bigQuote(true)}
							{:else if aside === 'crowd'}
								{@render crowdWall(true)}
							{:else}
								<span
									class="bg-surface text-primary-readable grid size-12 place-items-center rounded-full text-xl"
									aria-hidden="true"
								>
									{@render envelopeSimpleIcon()}
								</span>
								{@render perks(false)}
							{/if}
						</div>
					{/if}
				</div>
			</div>
		</Card>
	{:else if layout === 'framed'}
		<Card
			variant={cards}
			elevation={3}
			density={cardDensity}
			class="text-neutral relative overflow-hidden"
		>
			<!-- Dots at the edges only: a radial mask clears the middle for the statement. -->
			<div aria-hidden="true" class="dotted-grid framed-backdrop absolute inset-0"></div>
			<div class="py-layout-md @min-[48rem]/section:px-layout-md relative">
				{@render centredBody()}
			</div>
		</Card>
	{:else}
		<Card variant={cards} density={cardDensity} elevation={2} class="text-neutral">
			<div class={innerPad[density]}>
				{#if aside === 'none'}
					<div class="gap-layout-sm flex flex-col items-center text-center">
						{@render badge()}
						{@render header(true)}
						{@render form(true)}
						{@render perks(true)}
					</div>
				{:else}
					<div class="gen-grid items-center">
						<div
							class="gen-col"
							style:--gen-span={7}
							style:--gen-start={sideStart ? 6 : 1}
							style:--gen-row={1}
						>
							<div class="gap-layout-sm flex flex-col">
								{@render header(false)}
								{@render form(false)}
								{#if aside === 'photo' || aside === 'pattern'}{@render perks(false)}{/if}
							</div>
						</div>
						<div
							class="gen-col"
							style:--gen-span={5}
							style:--gen-start={sideStart ? 1 : 8}
							style:--gen-row={1}
						>
							{#if aside === 'photo'}
								{@render photo('aspect-4/3', sideStart ? 1 : 2)}
							{:else if aside === 'pattern'}
								<Media kind="pattern" ratio="landscape" tone={mediaTone} />
							{:else if aside === 'issues'}
								{@render numberedIndex(false)}
							{:else if aside === 'quotes'}
								<Card variant={itemVariant} density="normal">{@render bigQuote(false)}</Card>
							{:else}
								{@render crowdWall(false)}
							{/if}
						</div>
					</div>
				{/if}
			</div>
		</Card>
	{/if}
</SectionShell>

<style>
	.gap-gutter {
		gap: var(--gen-gutter);
	}
	.cloud-dot {
		animation: drift 9s ease-in-out infinite alternate;
	}
	@keyframes drift {
		from {
			translate: 0 -4px;
		}
		to {
			translate: 0 4px;
		}
	}
	.framed-backdrop {
		mask-image: radial-gradient(ellipse at center, transparent 35%, black 85%);
	}
	@media (prefers-reduced-motion: reduce) {
		.cloud-dot {
			animation: none;
		}
	}
</style>
