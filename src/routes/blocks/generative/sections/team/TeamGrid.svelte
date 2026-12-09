<script lang="ts">
	import { resolve } from '$app/paths';
	import { Avatar } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Carousel } from 'entasis/carousel';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { linkedinLogoIcon } from 'entasis/icons/linkedinLogo';
	import { userPlusIcon } from 'entasis/icons/userPlus';
	import { xLogoIcon } from 'entasis/icons/xLogo';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { bios, hiring, members, type Member } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Cell = Member | 'hiring';

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'grid' | 'portraits' | 'carousel' | 'masonry');
	const center = $derived(params.align === 'center');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const columns = $derived(Number(params.columns));
	const details = $derived(params.details as 'role' | 'bio' | 'socials' | 'hover');
	const withHiring = $derived(params.hiring === 'card');
	// Initials fill two rows; four portraits across keep to one, since the set holds six faces; a
	// carousel always slides six cards. The hiring card takes the last cell.
	const cellCount = $derived(
		layout === 'carousel' ? 6 : columns * (layout === 'grid' || columns === 3 ? 2 : 1)
	);
	const cells = $derived<Cell[]>([
		...members.slice(0, cellCount - (withHiring ? 1 : 0)),
		...(withHiring ? (['hiring'] as const) : [])
	]);
	// The avatar steps up a size when three share a row.
	const avatar = $derived(kit.step(columns === 3 ? 1 : 0));
	const discSize = { small: 'size-12', normal: 'size-16', large: 'size-20' };
	// The disc steps off whatever it sits on: a soft card or a tint seen through a bare cell already
	// paints the muted rung, so the disc lifts to the base surface there.
	const discClass = $derived(
		cards === 'soft' || (tone === 'tint' && cards !== 'solid') ? 'bg-surface' : 'bg-primary-muted'
	);
	// The initials fill the disc and take its ink, set a step larger than the avatar's own, so the
	// disc reads as one portrait rather than a small avatar ringed by a second circle.
	const discInk = $derived(
		discClass === 'bg-primary-muted' ? 'text-primary-muted-readable' : 'text-neutral'
	);
	const discText = { small: 'text-base', normal: 'text-lg', large: 'text-xl' };
	const discAvatar = $derived({
		avatarInitials: { base: `bg-transparent tracking-wide ${discInk} ${discText[avatar]}` }
	});
	// A veil over a photo is the section's own surface, so its text keeps the section's contrast.
	const veil: Record<Tone, string> = {
		plain: 'bg-surface',
		muted: 'bg-surface-recessed',
		tint: 'bg-primary-muted',
		inverse: 'bg-surface',
		brand: 'bg-primary text-primary-contrast'
	};
	// The hiring card is the one accent in the set: a primary-muted fill, or a raised surface where
	// that fill would match the band or the solid cards around it.
	const hiringCard = $derived(
		tone === 'tint' || cards === 'solid'
			? { variant: 'solid' as const, color: 'neutral' as const }
			: { variant: 'soft' as const, color: 'primary' as const }
	);
	// In the initials grid the hiring cell reads as one more profile: an icon disc where the
	// initials sit, the title for a name, and a link for a role, so it keeps the row's height.
	// Among bare profiles it goes bare too, so its disc keeps their edge, and a solid accent disc
	// marks it instead of a card.
	const hiringDisc = $derived(
		cards === 'ghost'
			? 'bg-primary text-primary-contrast'
			: hiringCard.variant === 'soft'
				? 'bg-surface text-primary-readable'
				: 'bg-primary-muted text-primary-muted-readable'
	);
	const hiringLink = $derived(
		(cards === 'ghost' ? tone === 'tint' : hiringCard.variant === 'soft')
			? 'text-primary-muted-readable'
			: 'text-primary-readable'
	);
	// Below the two-column step, short centred profiles and role-only portraits pair up two a row,
	// rather than one portrait or a single initials disc a screen.
	const pairs = $derived(
		layout === 'portraits'
			? details === 'role' || details === 'socials'
			: layout === 'grid' && center && details !== 'bio'
	);
	const hiringAction = $derived.by(() => {
		const action = kit.action();
		return hiringCard.variant === 'soft' && action.variant === 'soft'
			? { ...action, variant: 'solid' as const }
			: action;
	});
	// Each slide is a share of the track less one gap, which leaves a gap's worth of the next slide
	// at the trailing edge. Handing each slide back its share of that gap lays the visible slides
	// flush with both edges of the content column, so the row centres like a grid does.
	const slideGap = 24;
	const slideLayout = $derived(
		columns === 4 ? { xs: 1, sm: 2, lg: 3, xl: 4 } : { xs: 1, sm: 2, lg: 3 }
	);
	const flush = $derived(
		Object.fromEntries(
			Object.entries(slideLayout).map(([step, count]) => [step, -slideGap / count])
		) as Record<keyof typeof slideLayout, number>
	);
	// The progress track is the recessed rung, which a muted band already paints: it takes a
	// neutral wash that holds on every tone.
	const carouselTheme = $derived({
		progress: { base: `bg-neutral/10 ${center ? 'w-40 flex-none' : ''}` },
		...(center ? { footer: { base: 'justify-center gap-xl' }, navigation: { base: 'ms-0' } } : {})
	});
	const socials = [
		{ network: 'LinkedIn', icon: linkedinLogoIcon },
		{ network: 'X', icon: xLogoIcon }
	];
	// Staggered columns: round-robin on the section's columns, two columns below the breakpoint.
	const lanes = (count: number) =>
		Array.from({ length: count }, (_, lane) => cells.filter((_, index) => index % count === lane));
	// Tall and square frames alternate across lanes, so every lane ends at the same height.
	const masonryRatio = (lane: number, row: number, lanesCount: number) =>
		lanesCount === 4 ? 'aspect-4/5' : (lane + row) % 2 === 0 ? 'aspect-4/5' : 'aspect-square';
</script>

{#snippet links(person: Member)}
	<div class="gap-md flex items-center">
		{#each socials as social (social.network)}
			<a
				href={resolve('/blocks/generative')}
				aria-label="{person.name} on {social.network}"
				class="text-neutral/70 hover:text-neutral flex transition-colors motion-reduce:transition-none"
			>
				{@render social.icon()}
			</a>
		{/each}
	</div>
{/snippet}

{#snippet caption(person: Member)}
	<div class="gap-xs flex min-w-0 flex-col {center ? 'items-center text-center' : 'items-start'}">
		<h3 class="text-base font-semibold">{person.name}</h3>
		<p class="text-neutral/70 text-sm">{person.role}</p>
		{#if details === 'bio' && bios[person.name]}
			<p class="text-neutral/70 pt-xs text-sm {center ? 'text-balance' : 'text-pretty'}">
				{bios[person.name]}
			</p>
		{:else if details === 'socials'}
			<div class="pt-xs">{@render links(person)}</div>
		{/if}
	</div>
{/snippet}

{#snippet photo(person: Member, ratio: string, rounded: boolean)}
	<div
		class="group/photo bg-surface-recessed relative overflow-hidden {ratio} {rounded
			? 'rounded-lg'
			: ''}"
	>
		<img
			src={photoOf('portrait', person.photo ?? 0)}
			alt="Portrait of {person.name}"
			style:object-position={person.focus}
			loading="lazy"
			class="size-full object-cover object-top transition-transform duration-500 group-hover/photo:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover/photo:scale-100"
		/>
		{#if details === 'hover'}
			<!-- A veil of the section's surface rises over the photo on hover, or when a link inside it
			     takes focus; on a touch screen there is no hover, so it simply stays up. -->
			<div
				class="bottom-sm p-md gap-sm absolute inset-x-[var(--space-sm)] flex translate-y-2 flex-col rounded-md opacity-0 shadow-sm transition-[opacity,translate] duration-300 group-focus-within/photo:translate-y-0 group-focus-within/photo:opacity-100 group-hover/photo:translate-y-0 group-hover/photo:opacity-100 motion-reduce:translate-y-0 motion-reduce:transition-none [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100 {veil[
					tone
				]}"
			>
				<p class="text-sm text-pretty">{bios[person.name]}</p>
				{@render links(person)}
			</div>
		{/if}
	</div>
{/snippet}

{#snippet profile(person: Member)}
	<!-- Initials on a tinted disc: stacked over the name when centred, beside it from the start. -->
	<div
		class="gap-md flex {center
			? 'flex-col items-center text-center'
			: details === 'role'
				? 'items-center'
				: 'items-start'}"
	>
		<span class="grid shrink-0 place-items-center rounded-full {discSize[avatar]} {discClass}">
			<Avatar name={person.name} size={avatar} class="size-full border-0" theme={discAvatar} />
		</span>
		{@render caption(person)}
	</div>
{/snippet}

<!-- In a grid row the card stretches to its neighbours. In a staggered lane it keeps its own frame,
     so it ends level with the pictures beside it rather than with the offset lane's captions, and
     in the two narrow lanes of a phone it drops the line of copy that would break a word a line. -->
{#snippet hiringCell(ratio: string, lane = false, narrow = false)}
	<Card
		variant={hiringCard.variant}
		color={hiringCard.color}
		elevation={1}
		{density}
		class="justify-center {lane ? '' : 'h-full'} {ratio}"
	>
		<div class="gap-lg text-neutral flex flex-col {center ? 'items-center text-center' : ''}">
			<span
				class="grid size-10 place-items-center rounded-md text-lg {hiringCard.variant === 'soft'
					? 'bg-surface text-primary-readable'
					: 'bg-primary-muted text-primary-muted-readable'}"
				aria-hidden="true"
			>
				{@render userPlusIcon()}
			</span>
			<div class="gap-xs flex flex-col">
				<h3 class="text-base font-semibold">{hiring.title}</h3>
				{#if !narrow}
					<p class="text-sm {center ? 'text-balance' : 'text-pretty'}">{hiring.body}</p>
				{/if}
			</div>
			<div>
				<Button
					href={resolve('/blocks/generative')}
					size={kit.step(-1)}
					{...hiringAction}
					suffix={arrowRightIcon}
				>
					{hiring.action}
				</Button>
			</div>
		</div>
	</Card>
{/snippet}

{#snippet hiringProfileBody()}
	<div
		class="gap-md flex {center
			? 'flex-col items-center text-center'
			: details === 'role'
				? 'items-center'
				: 'items-start'}"
	>
		<span
			class="grid shrink-0 place-items-center rounded-full {discSize[avatar]} {discText[
				avatar
			]} {hiringDisc}"
			aria-hidden="true"
		>
			{@render userPlusIcon()}
		</span>
		<div class="gap-xs flex min-w-0 flex-col {center ? 'items-center' : 'items-start'}">
			<h3 class="text-base font-semibold">{hiring.title}</h3>
			{#if details === 'bio'}
				<p class="text-neutral/70 text-sm text-pretty">{hiring.body}</p>
			{/if}
			<a
				href={resolve('/blocks/generative')}
				class="gap-xs inline-flex items-center text-sm font-medium hover:underline {details ===
				'bio'
					? 'pt-xs'
					: ''} {hiringLink}"
			>
				{hiring.action}
				{@render arrowRightIcon()}
			</a>
		</div>
	</div>
{/snippet}

{#snippet hiringProfile()}
	{#if cards === 'ghost'}
		{@render hiringProfileBody()}
	{:else}
		<Card
			variant={hiringCard.variant}
			color={hiringCard.color}
			elevation={1}
			{density}
			class="text-neutral h-full"
		>
			{@render hiringProfileBody()}
		</Card>
	{/if}
{/snippet}

{#snippet portraitCell(cell: Cell)}
	{#if cell === 'hiring'}
		{@render hiringCell('')}
	{:else if cards === 'ghost'}
		<div class="gap-md flex flex-col">
			{@render photo(cell, 'aspect-4/5', true)}
			{@render caption(cell)}
		</div>
	{:else}
		<Card variant={cards} {density} class="text-neutral h-full overflow-hidden">
			{#snippet cover()}
				{@render photo(cell, 'aspect-4/5', false)}
			{/snippet}
			{@render caption(cell)}
		</Card>
	{/if}
{/snippet}

{#snippet initialsCell(cell: Cell)}
	{#if cell === 'hiring'}
		{@render hiringProfile()}
	{:else if cards === 'ghost'}
		{@render profile(cell)}
	{:else}
		<Card variant={cards} {density} class="text-neutral h-full">{@render profile(cell)}</Card>
	{/if}
{/snippet}

{#snippet wall(count: number)}
	<div class="gap-gutter grid" style:grid-template-columns="repeat({count}, minmax(0, 1fr))">
		{#each lanes(count) as lane, laneIndex (laneIndex)}
			<div class="gap-gutter flex flex-col {laneIndex % 2 === 1 ? 'pt-layout-xl' : ''}">
				{#each lane as cell, row (cell === 'hiring' ? cell : cell.name)}
					{@const ratio = masonryRatio(laneIndex, row, count)}
					{#if cell === 'hiring'}
						{@render hiringCell(ratio, true, count === 2)}
					{:else}
						<div class="gap-md flex flex-col">
							{@render photo(cell, ratio, true)}
							<div class="gap-xs flex flex-col {center ? 'items-center text-center' : ''}">
								<h3 class="text-base font-semibold">{cell.name}</h3>
								<p class="text-neutral/70 text-sm">{cell.role}</p>
							</div>
						</div>
					{/if}
				{/each}
			</div>
		{/each}
	</div>
{/snippet}

<SectionShell {tone} {density} label="Team">
	<div class="gen-flow">
		<div class="gen-grid">
			<div class="gen-col" style:--gen-span={8} style:--gen-start={center ? 3 : 1}>
				<SectionHeader
					align={center ? 'center' : 'start'}
					headline={params.headline as Headline}
					title="The people behind Meridian."
					body="A small team of builders, designers, and operators who would rather ship than sync."
				/>
			</div>
		</div>
		{#if layout === 'carousel'}
			<!-- Slides per view follow the carousel's own width: one, two, then the columns lever. The
			     slider bleeds past its box for shadow room: a clip just past the trailing edge keeps
			     the next portrait, a gap away, from peeking past the content column, and the 1px lead-in keeps the
			     first card's ring. Centred, the progress line and the arrows centre under the track. -->
			<div class="-ms-px ps-px [clip-path:inset(-4rem_-2px_-4rem_0)]">
				<Carousel
					items={cells}
					snapAlign="start"
					layout={slideLayout}
					gaps={slideGap}
					partialDelta={flush}
					navigationButton={{ color: 'neutral', size: kit.size }}
					pagination={{ variant: 'line', color: kit.accent }}
					theme={carouselTheme}
				>
					{#snippet children({ item })}
						<div class="h-full whitespace-normal">{@render portraitCell(item)}</div>
					{/snippet}
				</Carousel>
			</div>
		{:else if layout === 'masonry'}
			<div class="gen-mobile-hidden">{@render wall(columns)}</div>
			<div class="gen-desktop-hidden">{@render wall(2)}</div>
		{:else}
			<div class="gen-items" class:pairs data-cols={columns}>
				{#each cells as cell (cell === 'hiring' ? cell : cell.name)}
					{#if layout === 'portraits'}
						{@render portraitCell(cell)}
					{:else}
						{@render initialsCell(cell)}
					{/if}
				{/each}
			</div>
		{/if}
	</div>
</SectionShell>

<style>
	.gap-gutter {
		gap: var(--gen-gutter);
	}
	@container section (max-width: calc(36rem - 0.02px)) {
		.gen-items.pairs[data-cols] {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
