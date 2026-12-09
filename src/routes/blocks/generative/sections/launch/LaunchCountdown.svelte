<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { prefersReducedMotion } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import type { TransitionConfig } from 'svelte/transition';
	import { Avatar } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Chip } from 'entasis/chip';
	import { Countdown, type CountdownPayload } from 'entasis/countdown';
	import { Meter } from 'entasis/meter';
	import { Progress } from 'entasis/progress';
	import { TextInput } from 'entasis/text-input';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { calendarDotIcon } from 'entasis/icons/calendarDot';
	import { calendarPlusIcon } from 'entasis/icons/calendarPlus';
	import { envelopeSimpleIcon } from 'entasis/icons/envelopeSimple';
	import { isOnColor, type Headline, type SectionDensity, type Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import {
		conferenceSessions,
		launchHighlights,
		salePrice,
		subjects,
		webinarHosts,
		type CountdownSubject
	} from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const style = $derived(params.style as 'numerals' | 'rings' | 'flap' | 'bar');
	const layout = $derived(params.layout as 'centered' | 'split' | 'card');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const subject = $derived(params.subject as CountdownSubject);
	const copy = $derived(subjects[subject]);
	const headline = $derived(params.headline as Headline);
	const inCard = $derived(layout === 'card');
	const centered = $derived(layout === 'centered');
	// Copy painted on the brand colour reads in contrast ink; inside the card it sits on the card.
	const onBrand = $derived(isOnColor(tone) && !inCard);
	// The units sit on tiles of the card variant, bare inside the card layout (no card in a card).
	const tiles = $derived(inCard ? 'ghost' : cards);
	const bareOnBrand = $derived(onBrand && tiles === 'ghost');
	const quiet = $derived(onBrand ? 'text-primary-contrast' : 'text-neutral/70');
	const cardDensity = $derived(density === 'comfortable' ? 'comfortable' : 'normal');
	const secondary = $derived(
		onBrand ? ({ color: 'neutral', variant: 'soft' } as const) : kit.quiet()
	);
	const stockLeft = $derived(copy.stock.total - copy.stock.taken);
	let submitted = $state(false);

	// The Meter prints its label and value in neutral or primary ink: on the brand colour both take
	// the contrast ink, and on a tint the value takes neutral ink (primary on tint is under 4.5:1).
	// Its default track is the muted grey of a soft card, so there it takes the Progress track ink.
	const meterInk = (onColor: boolean, onTint: boolean, onSoft = false) =>
		onColor
			? {
					label: { base: 'text-primary-contrast' },
					indicator: { base: 'text-primary-contrast' },
					track: { base: 'bg-primary-contrast/25' }
				}
			: onTint
				? { indicator: { base: 'text-neutral' } }
				: onSoft
					? { track: { base: 'bg-neutral/20' } }
					: undefined;

	/**
	 * The clock is relative to the render, so the server and the first client render read the same
	 * fixed remaining time (rounded up to the second), and the client then ticks it down. The
	 * window start only feeds the rings and the bar.
	 */
	const reference = Date.now();
	const until = $derived(reference + copy.remaining);
	const from = $derived(until - copy.span);

	const units = ['days', 'hours', 'minutes', 'seconds'] as const;
	const unitLabels = { days: 'Days', hours: 'Hours', minutes: 'Minutes', seconds: 'Seconds' };
	const pad = (value: number) => String(value).padStart(2, '0');
	const spoken = (p: CountdownPayload) =>
		`${copy.event} in ${p.days} days, ${p.hours} hours and ${p.minutes} minutes`;
	// What share of each unit's cycle is still left, for the rings.
	const ringShare = (p: CountdownPayload, unit: (typeof units)[number]) =>
		unit === 'days'
			? Math.min(1, p.days / Math.max(1, Math.ceil(copy.span / 86_400_000)))
			: unit === 'hours'
				? p.hours / 24
				: p[unit] / 60;
	const RADIUS = 44;
	const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

	// Each changed flap digit falls from its top half; with reduced motion it simply changes.
	const flip: (node: Element) => TransitionConfig = () => ({
		duration: prefersReducedMotion.current ? 0 : 320,
		easing: cubicOut,
		css: (t: number) =>
			`transform: perspective(24rem) rotateX(${(1 - t) * 80}deg); transform-origin: 50% 0;`
	});

	// Sizes follow the room the clock gets: the whole grid when centred, half of it beside the copy.
	const numeralSize = $derived(
		centered ? 'text-5xl @min-[48rem]/section:text-8xl' : 'text-4xl @min-[48rem]/section:text-6xl'
	);
	// The board keeps its own width: in the card, which gives the clock the whole row, it takes the
	// numerals' step instead of shrinking into the middle of an empty band. On a phone the card pads
	// the board in twice, so its digits take a step down to keep the units apart.
	const flapSize = $derived(
		inCard
			? 'text-2xl @min-[30rem]/section:text-3xl @min-[48rem]/section:text-6xl'
			: centered
				? 'text-3xl @min-[48rem]/section:text-7xl'
				: 'text-3xl @min-[48rem]/section:text-5xl'
	);

	function addToCalendar() {
		const stamp = (time: number) =>
			new Date(time)
				.toISOString()
				.replace(/[-:]/g, '')
				.replace(/\.\d{3}/, '');
		const start = Date.now() + copy.remaining;
		const ics = [
			'BEGIN:VCALENDAR',
			'VERSION:2.0',
			'PRODID:-//Meridian//Launch//EN',
			'BEGIN:VEVENT',
			`UID:${subject}-${start}@meridian.app`,
			`DTSTAMP:${stamp(Date.now())}`,
			`DTSTART:${stamp(start)}`,
			`DTEND:${stamp(start + 3_600_000)}`,
			`SUMMARY:${copy.event}`,
			`DESCRIPTION:${copy.when}`,
			'END:VEVENT',
			'END:VCALENDAR'
		].join('\r\n');
		const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
		const link = document.createElement('a');
		link.href = url;
		link.download = `meridian-${subject}.ics`;
		link.click();
		URL.revokeObjectURL(url);
		submitted = true;
	}
</script>

{#snippet unitLabel(unit: (typeof units)[number], onColor: boolean)}
	<span
		class="font-mono text-xs tracking-widest uppercase {onColor
			? 'text-primary-contrast'
			: 'text-neutral/70'}"
	>
		{unitLabels[unit]}
	</span>
{/snippet}

<!-- A unit's tile: bare on the section, or a Card of the cards variant. -->
{#snippet tile(content: Snippet)}
	{#if tiles === 'ghost'}
		<div class="flex min-w-0 flex-col items-center">{@render content()}</div>
	{:else}
		<Card
			variant={tiles}
			elevation={2}
			density="compact"
			class="min-w-0"
			theme={{ content: { base: 'px-sm @min-[48rem]/section:px-lg flex flex-col items-center' } }}
		>
			{@render content()}
		</Card>
	{/if}
{/snippet}

{#snippet numerals(p: CountdownPayload)}
	<div
		class="grid w-full grid-cols-4 items-start {tiles === 'ghost'
			? 'gap-xs'
			: 'gap-sm @min-[48rem]/section:gap-md'}"
	>
		{#each units as unit, index (unit)}
			{#snippet body()}
				<span class="gap-xs flex flex-col items-center">
					<span
						class="leading-none font-semibold tracking-tighter tabular-nums {numeralSize} {bareOnBrand
							? 'text-primary-contrast'
							: 'text-neutral'}"
					>
						{pad(p[unit])}
					</span>
					{@render unitLabel(unit, bareOnBrand)}
				</span>
			{/snippet}
			<div class="relative min-w-0">
				{@render tile(body)}
				{#if tiles === 'ghost' && index < units.length - 1}
					<!-- Centred on the cell edge, which is the middle between two centred numbers. -->
					<span
						aria-hidden="true"
						class="gen-mobile-hidden absolute top-0 right-0 translate-x-1/2 -translate-y-[0.08em] leading-none font-light opacity-40 {numeralSize}"
					>
						:
					</span>
				{/if}
			</div>
		{/each}
	</div>
{/snippet}

{#snippet rings(p: CountdownPayload)}
	<div class="gap-sm @min-[48rem]/section:gap-md grid w-full grid-cols-4">
		{#each units as unit (unit)}
			{#snippet body()}
				<span class="gap-sm flex w-full flex-col items-center">
					<span class="relative block aspect-square w-full max-w-36">
						<svg viewBox="0 0 100 100" class="size-full -rotate-90" aria-hidden="true">
							<circle
								cx="50"
								cy="50"
								r={RADIUS}
								fill="none"
								stroke="currentColor"
								stroke-width="5"
								class="opacity-15"
							/>
							<circle
								cx="50"
								cy="50"
								r={RADIUS}
								fill="none"
								stroke="currentColor"
								stroke-width="5"
								stroke-linecap="round"
								stroke-dasharray={CIRCUMFERENCE}
								stroke-dashoffset={CIRCUMFERENCE * (1 - ringShare(p, unit))}
								class="ring-arc {bareOnBrand ? 'text-primary-contrast' : 'text-primary'}"
							/>
						</svg>
						<span
							class="absolute inset-0 grid place-items-center text-xl font-semibold tracking-tight tabular-nums @min-[48rem]/section:text-3xl {bareOnBrand
								? 'text-primary-contrast'
								: 'text-neutral'}"
						>
							{pad(p[unit])}
						</span>
					</span>
					{@render unitLabel(unit, bareOnBrand)}
				</span>
			{/snippet}
			{@render tile(body)}
		{/each}
	</div>
{/snippet}

{#snippet flapBoard(p: CountdownPayload)}
	<!-- The board is 8.7 digits wide: its step is capped by its own width (10cqi), so the tiles
	     never run past the column edges beside the copy. -->
	<div class="@container w-full {flapSize}">
		<div
			class="flex w-full justify-center gap-[0.4em] {tiles === 'solid'
				? 'bg-surface-raised lift-2 p-md @min-[48rem]/section:p-lg rounded-lg'
				: ''}"
			style:font-size="min(1em, 10cqi)"
		>
			<!-- The units sit apart by a share of the digit size, so each pair reads as one number. -->
			{#each units as unit (unit)}
				<div class="gap-sm flex min-w-0 flex-col items-center">
					<div class="flex gap-[0.08em]">
						{#each pad(p[unit]).split('') as digit, index (index)}
							<span
								class="flap bg-neutral text-neutral-contrast relative grid h-[1.4em] w-[0.9em] place-items-center overflow-hidden rounded-md leading-none font-semibold tabular-nums"
							>
								{#key digit}
									<span in:flip class="block">{digit}</span>
								{/key}
							</span>
						{/each}
					</div>
					{@render unitLabel(unit, bareOnBrand)}
				</div>
			{/each}
		</div>
	</div>
{/snippet}

{#snippet bar(p: CountdownPayload)}
	{#snippet body()}
		<div class="gap-lg flex w-full flex-col">
			<!-- Centred, the readout and its caption stay on the axis when they wrap onto two lines. -->
			<div
				class="gap-x-lg gap-y-sm flex flex-wrap items-baseline {centered
					? 'justify-center @min-[36rem]/section:justify-between'
					: 'justify-between'}"
			>
				<span
					class="text-3xl font-semibold tracking-tight tabular-nums @min-[48rem]/section:text-5xl {bareOnBrand
						? 'text-primary-contrast'
						: 'text-neutral'}"
				>
					{p.days}<span class="text-[0.55em] {bareOnBrand ? '' : 'text-neutral/70'}">d</span>
					{pad(p.hours)}<span class="text-[0.55em] {bareOnBrand ? '' : 'text-neutral/70'}">h</span>
					{pad(p.minutes)}<span class="text-[0.55em] {bareOnBrand ? '' : 'text-neutral/70'}">
						m
					</span>
					{pad(p.seconds)}<span class="text-[0.55em] {bareOnBrand ? '' : 'text-neutral/70'}">
						s
					</span>
				</span>
				<span
					class="font-mono text-xs tracking-wide uppercase {bareOnBrand ? '' : 'text-neutral/70'}"
				>
					{Math.round((p.fraction ?? 0) * 100)}% of the wait is behind us
				</span>
			</div>
			<Progress
				value={(p.fraction ?? 0) * 100}
				label="Time elapsed before {copy.event}"
				color={bareOnBrand || cards === 'soft' || kit.accent === 'neutral' ? 'neutral' : 'primary'}
				size="large"
				theme={{ label: { base: 'sr-only' } }}
			/>
			<div class="gap-md flex justify-between text-xs {bareOnBrand ? '' : 'text-neutral/70'}">
				<span>Announced</span>
				<span class="text-end">{copy.when}</span>
			</div>
		</div>
	{/snippet}
	{#if tiles === 'ghost'}
		{@render body()}
	{:else}
		<Card variant={tiles} elevation={2} density="normal" class="w-full">{@render body()}</Card>
	{/if}
{/snippet}

{#snippet clock()}
	<Countdown {until} {from} format="clock" class="block w-full">
		{#snippet children(p)}
			<span class="sr-only">{spoken(p)}</span>
			<span aria-hidden="true" class="block w-full">
				{#if style === 'numerals'}
					{@render numerals(p)}
				{:else if style === 'rings'}
					{@render rings(p)}
				{:else if style === 'flap'}
					{@render flapBoard(p)}
				{:else}
					{@render bar(p)}
				{/if}
			</span>
		{/snippet}
	</Countdown>
{/snippet}

{#snippet actions(align: 'start' | 'center' | 'end')}
	{#if params.capture === 'email'}
		<form
			class="gap-md flex w-full max-w-md flex-col {align === 'center'
				? 'items-center'
				: 'items-start'} {align === 'end' ? '@min-[48rem]/section:ml-auto' : ''}"
			onsubmit={(event) => {
				event.preventDefault();
				submitted = true;
			}}
		>
			<!-- A narrow field stacks the button under the input instead of cutting the placeholder. -->
			<div class="@container/signup w-full">
				<div class="gap-sm flex flex-col @min-[20rem]/signup:flex-row">
					<TextInput
						type="email"
						placeholder="you@company.com"
						prefix={envelopeSimpleIcon}
						size={kit.step(1)}
						class="min-w-0 flex-1"
						inputAttrs={{ 'aria-label': 'Email address', autocomplete: 'email' }}
					/>
					<Button type="submit" size={kit.step(1)} {...kit.action(onBrand)}>{copy.email}</Button>
				</div>
			</div>
			{#if submitted}
				<p role="status" class="text-sm font-medium">{copy.success}</p>
			{/if}
		</form>
	{:else}
		<div
			class="gap-sm flex w-full flex-col {align === 'center'
				? 'items-center'
				: align === 'end'
					? 'items-start @min-[48rem]/section:items-end'
					: 'items-start'}"
		>
			<div
				class="gap-md flex flex-wrap {align === 'center'
					? 'justify-center'
					: align === 'end'
						? '@min-[48rem]/section:justify-end'
						: ''}"
			>
				{#if params.capture === 'calendar'}
					<Button
						size={kit.step(1)}
						prefix={calendarPlusIcon}
						onclick={addToCalendar}
						{...kit.action(onBrand)}
					>
						Add to calendar
					</Button>
				{:else}
					<Button
						href={resolve('/blocks/generative')}
						size={kit.step(1)}
						suffix={arrowRightIcon}
						{...kit.action(onBrand)}
					>
						{copy.primary}
					</Button>
				{/if}
				<Button href={resolve('/blocks/generative')} size={kit.step(1)} {...secondary}>
					{copy.secondary}
				</Button>
			</div>
			{#if submitted}
				<p role="status" class="text-sm font-medium">Saved: the invite is in your downloads.</p>
			{/if}
		</div>
	{/if}
{/snippet}

{#snippet when(align: 'start' | 'center')}
	<p
		class="gap-x-md gap-y-xs flex flex-wrap items-center text-sm {quiet} {align === 'center'
			? 'justify-center'
			: ''}"
	>
		<span class="gap-xs flex items-center">
			<span aria-hidden="true">{@render calendarDotIcon()}</span>{copy.when}
		</span>
		<span aria-hidden="true">·</span>
		<span><span class="font-semibold">{stockLeft}</span> {copy.stock.unit} left</span>
	</p>
{/snippet}

<!-- What the clock counts down to: a vignette per subject, with the stock that is left. -->
{#snippet details(onColor: boolean, wide = false)}
	<div
		class="gap-lg grid w-full {wide
			? '@min-[48rem]/section:gap-layout-md items-center @min-[48rem]/section:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]'
			: ''}"
	>
		{#if subject === 'launch'}
			<div class="gap-sm flex flex-wrap">
				{#each launchHighlights as item (item)}
					<Chip
						size={kit.step(-1)}
						variant={onColor ? 'solid' : tone === 'tint' ? 'outline' : kit.chip}
						color={onColor || tone === 'tint' ? 'neutral' : kit.accent}
					>
						{item}
					</Chip>
				{/each}
			</div>
		{:else if subject === 'webinar'}
			<div class="gap-md grid @min-[36rem]/section:grid-cols-2">
				{#each webinarHosts as host (host.name)}
					<div class="gap-sm flex items-center">
						<Avatar name={host.name} size={kit.step(0)} />
						<span class="flex min-w-0 flex-col leading-tight">
							<span class="text-sm font-medium">{host.name}</span>
							<span class="text-xs {onColor ? 'text-primary-contrast' : 'text-neutral/70'}">
								{host.role}
							</span>
						</span>
					</div>
				{/each}
			</div>
		{:else if subject === 'sale'}
			<div class="gap-md flex items-baseline">
				<span class="text-4xl font-semibold tracking-tight tabular-nums">{salePrice.now}</span>
				<span
					class="text-lg tabular-nums line-through {onColor
						? 'text-primary-contrast'
						: 'text-neutral/70'}"
				>
					<span class="sr-only">was </span>{salePrice.was}
				</span>
				<span class="text-xs {onColor ? 'text-primary-contrast' : 'text-neutral/70'}">
					{salePrice.per}
				</span>
			</div>
		{:else}
			<ol class="gap-sm flex flex-col">
				{#each conferenceSessions as session (session.time)}
					<li class="gap-md flex items-baseline">
						<span
							class="w-12 shrink-0 font-mono text-xs tabular-nums {onColor
								? 'text-primary-contrast'
								: 'text-neutral/70'}"
						>
							{session.time}
						</span>
						<span class="min-w-0 flex-1 truncate text-sm font-medium">{session.title}</span>
						<span class="text-xs {onColor ? 'text-primary-contrast' : 'text-neutral/70'}">
							{session.speaker}
						</span>
					</li>
				{/each}
			</ol>
		{/if}
		<div>
			<Meter
				value={Math.round((copy.stock.taken / copy.stock.total) * 100)}
				label="{copy.stock.label} claimed"
				showIndicatorAs="percentage"
				color={onColor || cards === 'soft' || kit.accent === 'neutral' ? 'neutral' : 'primary'}
				theme={meterInk(onColor, tone === 'tint' && !inCard, inCard && cards === 'soft')}
			/>
			<p class="pt-xs text-xs {onColor ? 'text-primary-contrast' : 'text-neutral/70'}">
				{copy.stock.taken.toLocaleString('en-US')} of {copy.stock.total.toLocaleString('en-US')} taken
				·
				{stockLeft}
				{copy.stock.unit} left
			</p>
		</div>
	</div>
{/snippet}

{#snippet header(align: 'start' | 'center', onColor: boolean)}
	<SectionHeader
		{align}
		{headline}
		eyebrow={copy.eyebrow}
		title={copy.title}
		body={copy.body}
		onBrand={onColor}
	/>
{/snippet}

<SectionShell {tone} {density} label="Countdown">
	{#if layout === 'split'}
		<div class="gen-grid items-center">
			<div class="gen-col" style:--gen-span={6} style:--gen-row={1}>
				<div class="gap-layout-sm flex flex-col">
					{@render header('start', onBrand)}
					{@render actions('start')}
					{@render when('start')}
				</div>
			</div>
			<div class="gen-col" style:--gen-span={6} style:--gen-start={7} style:--gen-row={1}>
				<div class="gap-layout-sm flex flex-col">
					{@render clock()}
					<div
						class="border-neutral-muted pt-lg border-t {tone === 'tint'
							? 'border-transparent'
							: ''}"
					>
						{@render details(onBrand)}
					</div>
				</div>
			</div>
		</div>
	{:else if inCard}
		<!-- A soft card inks its content in muted-readable grey: the heading keeps the neutral ink. -->
		<Card
			variant={cards}
			elevation={3}
			density={cardDensity}
			class="w-full {cards === 'soft' ? 'text-neutral' : ''}"
		>
			<div class="gap-layout-md @min-[48rem]/section:p-md flex flex-col">
				<!-- Stacked on a phone, the actions stay with the heading group, not a section gap below it. -->
				<div class="gen-grid items-end" style:row-gap="var(--layout-space-sm)">
					<div class="gen-col" style:--gen-span={7} style:--gen-row={1}>
						{@render header('start', false)}
					</div>
					<div class="gen-col" style:--gen-span={5} style:--gen-start={8} style:--gen-row={1}>
						<!-- Across from the heading, the actions close the row at the card's end edge. -->
						{@render actions('end')}
					</div>
				</div>
				{@render clock()}
				<div class="border-neutral-muted pt-layout-sm border-t">
					{@render details(false, true)}
				</div>
			</div>
		</Card>
	{:else}
		<div class="gen-flow items-center">
			<div class="gap-layout-sm flex max-w-3xl flex-col items-center text-center">
				{@render header('center', onBrand)}
			</div>
			<div class="w-full {style === 'bar' ? 'max-w-3xl' : 'max-w-4xl'}">{@render clock()}</div>
			<div class="gap-md flex w-full flex-col items-center">
				{@render actions('center')}
				{@render when('center')}
			</div>
		</div>
	{/if}
</SectionShell>

<style>
	.ring-arc {
		transition: stroke-dashoffset 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
	}
	/* The flap hinge: a hairline across the middle of every digit tile. */
	.flap::after {
		content: '';
		position: absolute;
		inset-inline: 0;
		top: 50%;
		height: 1px;
		background: color-mix(in oklab, var(--color-surface) 35%, transparent);
	}
	@media (prefers-reduced-motion: reduce) {
		.ring-arc {
			transition: none;
		}
	}
</style>
