<script lang="ts">
	import { Avatar } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { CalendarPrimitive } from 'entasis/calendar';
	import { Card } from 'entasis/card';
	import { MiniCalendar } from 'entasis/mini-calendar';
	import { SegmentedControl } from 'entasis/segmented-control';
	import { Select } from 'entasis/select';
	import { calendarCheckIcon } from 'entasis/icons/calendarCheck';
	import { checkIcon } from 'entasis/icons/check';
	import { clockIcon } from 'entasis/icons/clock';
	import { videoCameraIcon } from 'entasis/icons/videoCamera';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import {
		bookingBenefits,
		bookingHeader,
		bookingQuotes,
		callTypes,
		hosts,
		slotsFor,
		timezones
	} from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Layout = 'calendar' | 'week' | 'types' | 'team';
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const aside = $derived(params.aside as 'portrait' | 'benefits' | 'testimonials');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const asideEnd = $derived(params.asideSide === 'end');

	// Today at noon, so date maths never trips over a timezone edge; dates are never mutated.
	const now = new Date();
	const noon = (offset: number) =>
		new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 12);
	const today = noon(0);
	/** The first weekday from today on: a booking never opens on an empty weekend. */
	const firstOpen = noon(today.getDay() === 6 ? 2 : today.getDay() === 0 ? 1 : 0);

	let date = $state<Date | null>(firstOpen);
	let slot = $state<string | null>(null);
	let minutes = $state<'15' | '30' | '45'>('30');
	let type = $state('demo');
	let host = $state(hosts[0].name);
	let zone = $state<string | null>(timezones[0].value);
	let booked = $state(false);

	const slots = $derived(date ? slotsFor(date.getDay()) : []);
	const length = $derived(
		layout === 'types'
			? (callTypes.find((item) => item.value === type)?.minutes ?? 30)
			: Number(minutes)
	);
	const dayLabel = (value: Date) =>
		value.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
	const hostOf = $derived(hosts.find((person) => person.name === host) ?? hosts[0]);
	const zoneLabel = $derived(
		timezones.find((item) => item.value === zone)?.label ?? 'Lisbon (WET)'
	);
	const pick = (value: Date | null) => {
		date = value;
		slot = null;
	};
	// The day strip spans the widget: the arrows sit at its edges and the days spread between them.
	const stripTheme = {
		root: { base: 'flex w-full' },
		days: { base: 'flex-1' },
		track: { base: 'justify-between' },
		dayMonth: { base: 'opacity-100' }
	};
	const ink = $derived(tone === 'tint' ? 'text-neutral' : 'text-primary-readable');
	// A tile steps off what it sits on. The aside sits on the section: a tint band takes the base
	// surface. The widget sits on its card when it has one: a soft card is as light as
	// primary-muted, so the tile takes the base surface there, and a surface card keeps the tint.
	const tile = $derived(
		tone === 'tint' ? 'bg-surface text-neutral' : 'bg-primary-muted text-primary-muted-readable'
	);
	const widgetTile = $derived(
		cards === 'ghost'
			? tile
			: cards === 'soft'
				? 'bg-surface text-primary-readable'
				: 'bg-primary-muted text-primary-muted-readable'
	);
	// An outline hairline is the soft card's own grey: there the free slots, call types and hosts
	// sit on the base surface, so they still read as buttons.
	const slotFill = $derived(cards === 'soft' ? 'bg-surface' : '');
	// The day strip shows the days its width holds: a clipped half day beside the arrows reads as a fault.
	let stripWidth = $state(0);
	const dayPitch = { small: 46, normal: 60, large: 72 } as const;
	const stripChrome = { small: 84, normal: 104, large: 124 } as const;
	const stripDays = $derived.by(() => {
		if (!stripWidth) return 5;
		const size = kit.step(0);
		return Math.max(3, Math.min(5, Math.floor((stripWidth - stripChrome[size]) / dayPitch[size])));
	});
</script>

{#snippet label(text: string)}
	<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase">{text}</span>
{/snippet}

{#snippet slotGrid()}
	<div class="gap-md flex flex-col">
		{@render label(date ? dayLabel(date) : 'Pick a day')}
		{#if slots.length}
			<div
				class="gap-sm grid {layout === 'calendar' ? 'grid-cols-2' : 'grid-cols-3'}"
				role="group"
				aria-label="Available times"
			>
				{#each slots as time (time)}
					<Button
						size={kit.step(-1)}
						variant={slot === time ? 'solid' : 'outline'}
						color={slot === time ? kit.action().color : 'neutral'}
						pressed={slot === time}
						class={slot === time ? '' : slotFill}
						onclick={() => (slot = time)}
					>
						{time}
					</Button>
				{/each}
			</div>
		{:else}
			<p class="text-neutral/70 py-md text-sm">No times on weekends. Pick a weekday.</p>
		{/if}
	</div>
{/snippet}

{#snippet options()}
	{#if params.duration || params.timezone}
		<div class="gap-md flex flex-wrap items-end">
			{#if params.duration}
				<div class="gap-xs flex flex-col">
					{@render label('Length')}
					<SegmentedControl
						label="Call length"
						size={kit.step(-1)}
						items={[
							{ value: '15', label: '15 min' },
							{ value: '30', label: '30 min' },
							{ value: '45', label: '45 min' }
						]}
						bind:value={minutes}
					/>
				</div>
			{/if}
			{#if params.timezone}
				<!-- Labelled like every other step of the widget, in the mono caps above the control. -->
				<div class="gap-xs flex min-w-48 flex-1 flex-col">
					{@render label('Time zone')}
					<Select
						size={kit.step(-1)}
						items={timezones}
						bind:value={zone}
						triggerAttrs={{ 'aria-label': 'Time zone' }}
					/>
				</div>
			{/if}
		</div>
	{/if}
{/snippet}

{#snippet picker()}
	{#if layout === 'types'}
		<div class="gap-sm flex flex-col">
			{@render label('Choose a call')}
			<div class="gap-sm grid @min-[36rem]/booking:grid-cols-3" role="group" aria-label="Call type">
				{#each callTypes as item (item.value)}
					{@const on = type === item.value}
					<button
						type="button"
						class="p-md gap-xs focus-visible:outline-primary flex flex-col rounded-md border text-start transition-colors focus-visible:outline-2 motion-reduce:transition-none {on
							? 'border-primary bg-primary-muted'
							: `border-neutral-muted hover:bg-surface-recessed ${slotFill}`}"
						aria-pressed={on}
						onclick={() => (type = item.value)}
					>
						<span class="gap-sm flex items-center justify-between">
							<span class="text-sm font-semibold">{item.label}</span>
							<span class="text-neutral/70 font-mono text-xs whitespace-nowrap">
								{item.minutes} min
							</span>
						</span>
						<span class="text-neutral/70 text-xs text-pretty">{item.body}</span>
					</button>
				{/each}
			</div>
		</div>
	{:else if layout === 'team'}
		<div class="gap-sm flex flex-col">
			{@render label('Meet with')}
			<div class="gap-sm grid @min-[36rem]/booking:grid-cols-3" role="group" aria-label="Host">
				{#each hosts as person (person.name)}
					{@const on = host === person.name}
					<button
						type="button"
						class="p-sm gap-md focus-visible:outline-primary flex items-center rounded-md border text-start transition-colors focus-visible:outline-2 motion-reduce:transition-none {on
							? 'border-primary bg-primary-muted'
							: `border-neutral-muted hover:bg-surface-recessed ${slotFill}`}"
						aria-pressed={on}
						onclick={() => (host = person.name)}
					>
						<span aria-hidden="true">
							<Avatar size={kit.stack(0)} src={person.photo} name={person.name} />
						</span>
						<span class="flex min-w-0 flex-col">
							<span class="truncate text-sm font-semibold">{person.name}</span>
							<span class="text-neutral/70 truncate text-xs">{person.role}</span>
						</span>
					</button>
				{/each}
			</div>
		</div>
	{/if}
{/snippet}

{#snippet widget()}
	<div class="gap-lg @container/booking flex flex-col">
		{#if booked && date && slot}
			<div class="gap-md py-layout-md flex flex-col items-start" role="status">
				<span
					class="grid size-12 place-items-center rounded-full text-2xl {widgetTile}"
					aria-hidden="true"
				>
					{@render calendarCheckIcon()}
				</span>
				<p class="text-xl font-semibold tracking-tight">You’re booked.</p>
				<p class="text-neutral/70 text-sm text-pretty">
					{dayLabel(date)} at {slot} ({zoneLabel}), {length} minutes with {layout === 'team'
						? hostOf.name
						: 'a planning lead'}. The invitation is on its way; nothing was sent from this preview.
				</p>
				<Button
					size={kit.step(-1)}
					{...kit.quiet()}
					onclick={() => {
						booked = false;
						slot = null;
					}}
				>
					Pick another time
				</Button>
			</div>
		{:else}
			<div class="gap-md flex flex-wrap items-center justify-between">
				<span class="gap-md flex items-center">
					<span
						class="grid size-10 place-items-center rounded-md text-lg {widgetTile}"
						aria-hidden="true"
					>
						{@render videoCameraIcon()}
					</span>
					<span class="flex flex-col">
						<span class="font-semibold">
							{layout === 'types'
								? (callTypes.find((item) => item.value === type)?.label ?? 'Product demo')
								: 'Product demo'}
						</span>
						<span class="text-neutral/70 gap-xs flex items-center text-sm">
							<span aria-hidden="true">{@render clockIcon()}</span>{length} min · Video call
						</span>
					</span>
				</span>
			</div>
			{@render picker()}
			{#if layout === 'calendar'}
				<div class="gap-lg grid @min-[34rem]/booking:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
					<div class="gap-sm flex flex-col">
						{@render label('Choose a day')}
						<CalendarPrimitive
							type="calendar"
							value={date}
							onValueChange={(value) => pick(value)}
							minDate={today}
							weekStartsOnMonday
						/>
					</div>
					<div class="gap-lg flex flex-col">
						{@render options()}
						{@render slotGrid()}
					</div>
				</div>
			{:else}
				<div class="gap-sm flex flex-col" bind:clientWidth={stripWidth}>
					{@render label('Choose a day')}
					<MiniCalendar
						days={stripDays}
						size={kit.step(0)}
						color={tone === 'tint' ? 'neutral' : kit.accent}
						value={date}
						onValueChange={(value) => pick(value)}
						class="w-full"
						theme={stripTheme}
					/>
				</div>
				{@render options()}
				{@render slotGrid()}
			{/if}
			<div
				class="border-neutral-muted pt-lg gap-md flex flex-wrap items-center justify-between border-t"
			>
				<span class="text-neutral/70 text-sm" aria-live="polite">
					{slot && date ? `${dayLabel(date)} · ${slot}` : 'Pick a time to continue'}
				</span>
				<Button
					size={kit.step(0)}
					{...kit.action()}
					disabled={!slot}
					onclick={() => (booked = true)}
				>
					Confirm booking
				</Button>
			</div>
		{/if}
	</div>
{/snippet}

{#snippet asideBlock()}
	<div class="gap-layout-md flex flex-col">
		<SectionHeader
			headline={params.headline as Headline}
			eyebrow={bookingHeader.eyebrow}
			title={bookingHeader.title}
			body={bookingHeader.body}
		/>
		{#if aside === 'portrait'}
			<figure class="gap-md flex items-center">
				<img
					src={hosts[0].photo}
					alt="Portrait of {hosts[0].name}"
					loading="lazy"
					class="bg-surface-recessed aspect-square w-20 shrink-0 rounded-lg object-cover"
				/>
				<figcaption class="flex flex-col">
					<span class="font-semibold">{hosts[0].name}</span>
					<span class="text-neutral/70 text-sm">{hosts[0].role}, your host</span>
					<span class="text-neutral/70 text-sm">Answers within the hour</span>
				</figcaption>
			</figure>
			<ul class="gap-sm flex flex-col">
				{#each bookingBenefits.slice(0, 3) as benefit (benefit)}
					<li class="gap-sm flex items-start text-sm">
						<span class="mt-0.5 shrink-0 {ink}" aria-hidden="true">
							{@render checkIcon()}
						</span>{benefit}
					</li>
				{/each}
			</ul>
		{:else if aside === 'benefits'}
			<ul class="gap-md flex flex-col">
				{#each bookingBenefits as benefit (benefit)}
					<li class="gap-md flex items-start">
						<span
							class="grid size-7 shrink-0 place-items-center rounded-full text-sm {tile}"
							aria-hidden="true"
						>
							{@render checkIcon()}
						</span>
						<span class="text-base text-pretty">{benefit}</span>
					</li>
				{/each}
			</ul>
		{:else}
			<div class="gap-lg flex flex-col">
				{#each bookingQuotes as item (item.name)}
					<figure class="gap-sm border-primary/40 ps-lg flex flex-col border-s-2">
						<blockquote class="text-base text-pretty">“{item.quote}”</blockquote>
						<figcaption class="text-neutral/70 text-sm">
							<span class="text-neutral font-semibold">{item.name}</span> · {item.role}
						</figcaption>
					</figure>
				{/each}
			</div>
		{/if}
	</div>
{/snippet}

<SectionShell {tone} {density} label="Book a demo">
	<div class="gen-grid items-start">
		<div
			class="gen-col"
			style:--gen-span={5}
			style:--gen-start={asideEnd ? 8 : 1}
			style:--gen-row={1}
		>
			{@render asideBlock()}
		</div>
		<div
			class="gen-col"
			style:--gen-span={7}
			style:--gen-start={asideEnd ? 1 : 6}
			style:--gen-row={1}
		>
			{#if cards === 'ghost'}
				{@render widget()}
			{:else}
				<Card variant={cards} {density} elevation={cards === 'solid' ? 3 : 1}>
					{@render widget()}
				</Card>
			{/if}
		</div>
	</div>
</SectionShell>
