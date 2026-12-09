<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { AnimatedNumber } from 'entasis/animated-number';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Chip } from 'entasis/chip';
	import { SegmentedControl } from 'entasis/segmented-control';
	import { Slider } from 'entasis/slider';
	import { Switch } from 'entasis/switch';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { checkIcon } from 'entasis/icons/check';
	import { checkCircleIcon } from 'entasis/icons/checkCircle';
	import { shieldCheckIcon } from 'entasis/icons/shieldCheck';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import { planAddons, planSets, singleIncludes, tierPlans, type TierPlan } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Cards = 'ghost' | 'outline' | 'soft' | 'solid';
	type Look = {
		variant: 'outline' | 'soft' | 'solid';
		color: 'neutral' | 'primary';
		elevation: 1 | 2 | 3 | 4;
		class: string;
		onPrimary: boolean;
		ribbon: boolean;
	};

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'columns' | 'band' | 'split');
	const count = $derived(Number(params.plans));
	const featured = $derived(params.featured as 'ring' | 'inverted' | 'raised');
	const controls = $derived(params.controls as 'none' | 'toggle' | 'tabs' | 'seats' | 'addons');
	const cards = $derived(params.cards as Cards);
	const single = $derived(count === 1);
	const split = $derived(layout === 'split');
	// Beside the plans the header reads from the start edge; above them it centres.
	const center = $derived(!split);
	const shown = $derived(planSets[count].map((index) => tierPlans[index]));
	const featuredIndex = $derived(shown.findIndex((plan) => plan.featured));
	// Four plans share one row: each lists four lines instead of five.
	const lineCount = $derived(count === 4 ? 4 : 5);
	// A later plan lists what it adds: lines an earlier shown plan already has drop from its list.
	const lists = $derived(
		shown.map((plan, index) => {
			const before = new Set(shown.slice(0, index).flatMap((entry) => entry.features));
			return plan.features.filter((feature) => !before.has(feature)).slice(0, lineCount);
		})
	);
	const innerGap = $derived(density === 'comfortable' ? 'gap-layout-sm' : 'gap-xl');

	let period = $state<'monthly' | 'yearly'>('monthly');
	const yearly = $derived((controls === 'toggle' || controls === 'tabs') && period === 'yearly');
	let seats = $state(24);
	let picked = $state<string[]>([]);
	const extra = $derived(
		controls === 'addons'
			? planAddons
					.filter((addon) => picked.includes(addon.id))
					.reduce((sum, addon) => sum + addon.price, 0)
			: 0
	);

	const currency: Intl.NumberFormatOptions = {
		style: 'currency',
		currency: 'USD',
		maximumFractionDigits: 0
	};
	const money = (value: number) => new Intl.NumberFormat('en-US', currency).format(value);
	/** A plan's price per member and month as shown: yearly when billed so, add-ons included. */
	const rateOf = (plan: TierPlan) =>
		plan.monthly === null || plan.yearly === null
			? null
			: plan.monthly === 0
				? 0
				: (yearly ? plan.yearly : plan.monthly) + extra;
	const cadenceOf = (plan: TierPlan) =>
		plan.monthly === null
			? 'annual agreement'
			: plan.monthly === 0
				? 'free forever'
				: yearly
					? 'per member / month, billed yearly'
					: 'per member / month';

	// Track fills step off a muted band, where the recessed rung would vanish.
	const trackFill = $derived(tone === 'muted' ? 'var(--color-surface)' : undefined);
	const ruled = $derived(cards !== 'soft');

	/** How a plan's card reads: the recommended one rings, inverts or lifts off the others. */
	function lookOf(index: number): Look {
		const base: Cards = cards === 'ghost' ? 'outline' : cards;
		if (index !== featuredIndex)
			return {
				variant: base,
				color: 'neutral',
				elevation: 1,
				class: '',
				onPrimary: false,
				ribbon: false
			};
		if (featured === 'inverted')
			return {
				variant: 'solid',
				color: 'primary',
				elevation: 3,
				class: '',
				onPrimary: true,
				ribbon: false
			};
		if (featured === 'raised')
			return {
				variant: 'solid',
				color: 'neutral',
				elevation: 4,
				class: '',
				onPrimary: false,
				ribbon: true
			};
		return {
			variant: base,
			color: 'neutral',
			elevation: 2,
			class: 'ring-2 ring-primary',
			onPrimary: false,
			ribbon: false
		};
	}

	/**
	 * The recommended plan's action. On a primary fill it takes the neutral role; on a soft card a
	 * soft action would sink into the fill, so it turns solid.
	 */
	function featuredAction(onPrimary: boolean) {
		const action = kit.action(onPrimary);
		return cards === 'soft' && action.variant === 'soft'
			? { ...action, variant: 'solid' as const }
			: action;
	}

	/**
	 * Other plans' actions. A neutral hairline or fill vanishes on a soft card, and primary ink
	 * falls under 4.5:1 there: the action becomes an outline filled with the base surface.
	 */
	function quietAction() {
		const action: ReturnType<typeof kit.quiet> & { class?: string } = kit.quiet();
		const drawsMuted = action.variant === 'outline' || action.variant === 'soft';
		return cards === 'soft' && drawsMuted
			? {
					color: 'neutral' as const,
					variant: 'outline' as const,
					class: '[--button-outline-fill:var(--color-surface)]'
				}
			: action;
	}

	/** The badge never matches its surface: neutral on a primary fill, solid on a soft card. */
	function badgeOf(onPrimary: boolean) {
		if (onPrimary) return { variant: 'solid' as const, color: 'neutral' as const };
		return {
			variant: cards === 'soft' && kit.chip === 'soft' ? ('solid' as const) : kit.chip,
			color: kit.accent
		};
	}

	// Band cells fall in one row at their breakpoint; between them, hairline rules.
	const bandCols = $derived(
		count === 2
			? '@min-[36rem]/section:grid-cols-2'
			: count === 3
				? '@min-[56rem]/section:grid-cols-3'
				: '@min-[56rem]/section:grid-cols-4'
	);
	const bandRule = $derived(
		count === 2
			? 'border-neutral-muted border-t @min-[36rem]/section:border-t-0 @min-[36rem]/section:border-s'
			: 'border-neutral-muted border-t @min-[56rem]/section:border-t-0 @min-[56rem]/section:border-s'
	);
	// Side by side, a plain cell keeps the same room from a rule as from the highlighted card.
	const bandPad = $derived(
		count === 2 ? '@min-[36rem]/section:px-xl' : '@min-[56rem]/section:px-xl'
	);
	// A lifted plan overhangs the band it sits in by a step past the frame's own padding. Its ribbon
	// is exactly that overhang tall in a normal or bare frame, so the plan's name lines up with its
	// neighbours'; a comfortable frame pads a step more, and the lifted body steps down by it.
	const overhang = $derived(
		count === 2
			? cards === 'ghost'
				? '@min-[36rem]/section:-my-[calc(var(--space-xl)+var(--space-md))]'
				: density === 'comfortable'
					? '@min-[36rem]/section:-my-[calc(var(--layout-space-md)+var(--space-md))]'
					: '@min-[36rem]/section:-my-[calc(var(--space-xl)+var(--space-md))]'
			: cards === 'ghost'
				? '@min-[56rem]/section:-my-[calc(var(--space-xl)+var(--space-md))]'
				: density === 'comfortable'
					? '@min-[56rem]/section:-my-[calc(var(--layout-space-md)+var(--space-md))]'
					: '@min-[56rem]/section:-my-[calc(var(--space-xl)+var(--space-md))]'
	);
	const liftPad = $derived(
		cards === 'ghost' || density !== 'comfortable'
			? ''
			: count === 2
				? '@min-[36rem]/section:pt-md'
				: '@min-[56rem]/section:pt-md'
	);
	/** A rule only between two plain cells: the highlighted cell is drawn by its own surface. */
	const ruleBefore = (index: number) =>
		ruled && index > 0 && index !== featuredIndex && index - 1 !== featuredIndex;
</script>

{#snippet ribbon()}
	<!-- A fixed height, so the plans beside a lifted one step down by exactly the ribbon. The cover
	     sets its children to block, so the label centres by its line height. -->
	<div
		class="bg-primary text-primary-contrast h-[var(--layout-space-md)] text-center font-mono text-xs leading-[var(--layout-space-md)] font-medium tracking-widest uppercase"
	>
		Most popular
	</div>
{/snippet}

{#snippet check(onPrimary: boolean)}
	<span
		class="flex h-[1lh] shrink-0 items-center {onPrimary
			? 'text-primary-contrast'
			: 'text-primary-readable'}"
		aria-hidden="true"
	>
		{@render checkIcon()}
	</span>
{/snippet}

{#snippet price(plan: TierPlan, quiet: string, large: boolean)}
	{@const rate = rateOf(plan)}
	<div class="gap-xs flex flex-col">
		<div class="gap-sm flex flex-wrap items-baseline">
			<span class="{large ? 'text-5xl' : 'text-4xl'} font-bold tracking-tight tabular-nums">
				{#if rate === null}
					Custom
				{:else}
					<AnimatedNumber value={rate} format={currency} locale="en-US" />
				{/if}
			</span>
			{#if yearly && plan.monthly && plan.monthly !== plan.yearly}
				<span class="text-lg tabular-nums line-through {quiet}">
					<span class="sr-only">Was </span>{money(plan.monthly + extra)}
				</span>
			{/if}
		</div>
		<span class="text-sm {quiet}">{cadenceOf(plan)}</span>
		{#if large && controls === 'none' && plan.yearly !== null}
			<!-- The single plan's yearly rate reads as part of its price, at the price's own step. -->
			<span class="text-sm {quiet}">or {money(plan.yearly)} a month, billed yearly</span>
		{/if}
		{#if controls === 'seats'}
			<!-- Four plans side by side: the longest seat line wraps, so every plan keeps two lines
			     for it and the buttons under the prices stay level. -->
			<span
				class="text-sm font-medium text-pretty tabular-nums {count === 4
					? '@min-[36rem]/section:min-h-[2lh]'
					: ''}"
			>
				{#if rate === null}
					Volume pricing from 100 members
				{:else if rate === 0}
					{seats <= 5 ? `Free for your ${seats} members` : 'Fits teams of up to 5'}
				{:else}
					<AnimatedNumber value={rate * seats} format={currency} locale="en-US" /> a month for {seats}
					members
				{/if}
			</span>
		{:else if controls === 'addons' && extra > 0 && rate}
			<span class="text-sm font-medium tabular-nums">Includes {money(extra)} in add-ons</span>
		{/if}
	</div>
{/snippet}

{#snippet planTop(plan: TierPlan, index: number, look: Look)}
	<div class="gap-xs flex flex-col">
		<div class="gap-md flex min-h-6 flex-wrap items-center justify-between">
			<h3 class="text-base font-semibold">{plan.name}</h3>
			{#if index === featuredIndex && !look.ribbon}
				<Chip size={kit.step(-1)} {...badgeOf(look.onPrimary)}>Most popular</Chip>
			{/if}
		</div>
		<p
			class="text-sm text-pretty {count === 4
				? '@min-[36rem]/section:min-h-[2lh]'
				: ''} {look.onPrimary ? 'text-primary-contrast' : 'text-neutral/70'}"
		>
			{plan.description}
		</p>
	</div>
{/snippet}

{#snippet featureList(index: number, onPrimary: boolean)}
	<div
		class="gap-md flex flex-col {ruled
			? `pt-lg border-t ${onPrimary ? 'border-primary-contrast/30' : 'border-neutral-muted'}`
			: ''}"
	>
		<span
			class="font-mono text-xs tracking-widest uppercase {onPrimary
				? 'text-primary-contrast'
				: 'text-neutral/70'}"
		>
			{index > 0 ? `All of ${shown[index - 1].name}, plus` : 'What’s included'}
		</span>
		<ul class="gap-sm flex flex-col text-sm">
			{#each lists[index] as feature (feature)}
				<li class="gap-sm flex items-start">
					{@render check(onPrimary)}
					<span>{feature}</span>
				</li>
			{/each}
		</ul>
	</div>
{/snippet}

{#snippet planBody(plan: TierPlan, index: number, look: Look)}
	{@const quiet = look.onPrimary ? 'text-primary-contrast' : 'text-neutral/70'}
	<div
		class="flex h-full flex-col {innerGap} {look.onPrimary
			? 'text-primary-contrast'
			: 'text-neutral'}"
	>
		{@render planTop(plan, index, look)}
		{@render price(plan, quiet, false)}
		<Button
			href={resolve('/blocks/generative')}
			size={kit.size}
			fullWidth
			{...index === featuredIndex ? featuredAction(look.onPrimary) : quietAction()}
		>
			{plan.cta}
		</Button>
		{@render featureList(index, look.onPrimary)}
	</div>
{/snippet}

{#snippet planCard(plan: TierPlan, index: number)}
	{@const look = lookOf(index)}
	<!-- A lifted plan stands taller than the row: the others step down beside it. -->
	<div
		class="h-full {featured === 'raised' && index !== featuredIndex
			? '@min-[56rem]/section:pt-layout-md'
			: ''}"
	>
		<Card
			variant={look.variant}
			color={look.color}
			elevation={look.elevation}
			{density}
			class="h-full {look.class}"
			cover={look.ribbon ? ribbon : undefined}
		>
			{@render planBody(plan, index, look)}
		</Card>
	</div>
{/snippet}

{#snippet bandCells()}
	<div class="grid {bandCols}">
		{#each shown as plan, index (plan.name)}
			{@const look = lookOf(index)}
			{#if index === featuredIndex}
				<!-- The highlighted plan is its own card inside the band; lifted, it overhangs it. -->
				<Card
					variant={look.variant}
					color={look.color}
					elevation={look.elevation}
					density="compact"
					class="my-lg {count === 2
						? '@min-[36rem]/section:my-0'
						: '@min-[56rem]/section:my-0'} {look.class} {look.ribbon ? overhang : ''}"
					cover={look.ribbon ? ribbon : undefined}
				>
					{#if look.ribbon && liftPad}
						<div class={liftPad}>{@render planBody(plan, index, look)}</div>
					{:else}
						{@render planBody(plan, index, look)}
					{/if}
				</Card>
			{:else}
				<div class="p-lg {bandPad} {ruleBefore(index) ? bandRule : ''}">
					{@render planBody(plan, index, look)}
				</div>
			{/if}
		{/each}
	</div>
{/snippet}

{#snippet frame(body: Snippet)}
	{#if cards === 'ghost'}
		<div class="border-neutral-muted py-xl border-y">{@render body()}</div>
	{:else}
		<Card variant={cards} elevation={2} {density} class="text-neutral">{@render body()}</Card>
	{/if}
{/snippet}

{#snippet guarantee(onPrimary: boolean)}
	<div class="gap-sm flex items-start text-sm">
		<span
			class="flex h-[1lh] shrink-0 items-center {onPrimary
				? 'text-primary-contrast'
				: 'text-primary-readable'}"
			aria-hidden="true"
		>
			{@render shieldCheckIcon()}
		</span>
		<span class={onPrimary ? 'text-primary-contrast' : 'text-neutral/70'}>
			30-day money-back guarantee. No questions asked.
		</span>
	</div>
{/snippet}

{#snippet singleBody(look: Look, inline: boolean)}
	{@const plan = shown[0]}
	{@const quiet = look.onPrimary ? 'text-primary-contrast' : 'text-neutral/70'}
	<div class="flex flex-col {innerGap} {look.onPrimary ? 'text-primary-contrast' : 'text-neutral'}">
		<div class="gap-xs flex flex-col">
			<div class="gap-md flex flex-wrap items-center justify-between">
				<h3 class="text-base font-semibold">{plan.name}</h3>
				{#if !look.ribbon}
					<Chip size={kit.step(-1)} {...badgeOf(look.onPrimary)}>14-day trial</Chip>
				{/if}
			</div>
			<p class="text-sm text-pretty {quiet}">{plan.description}</p>
		</div>
		{@render price(plan, quiet, true)}
		<div class="gap-sm flex {inline ? 'flex-wrap' : 'flex-col'}">
			<Button
				href={resolve('/blocks/generative')}
				size={kit.step(1)}
				fullWidth={!inline}
				{...featuredAction(look.onPrimary)}
				suffix={arrowRightIcon}
			>
				{plan.cta}
			</Button>
			<Button
				href={resolve('/blocks/generative')}
				size={kit.step(1)}
				fullWidth={!inline}
				{...look.onPrimary
					? { color: 'neutral' as const, variant: 'ghost' as const, class: 'text-primary-contrast' }
					: quietAction()}
			>
				Talk to sales
			</Button>
		</div>
		{@render guarantee(look.onPrimary)}
	</div>
{/snippet}

{#snippet singleCard(cardDensity: SectionDensity | 'compact', inline: boolean)}
	{@const look = lookOf(0)}
	<Card
		variant={look.variant}
		color={look.color}
		elevation={look.elevation}
		density={cardDensity}
		class={look.class}
		cover={look.ribbon ? trialRibbon : undefined}
	>
		{@render singleBody(look, inline)}
	</Card>
{/snippet}

{#snippet trialRibbon()}
	<div
		class="bg-primary text-primary-contrast py-xs text-center font-mono text-xs font-medium tracking-widest uppercase"
	>
		14-day trial · no card
	</div>
{/snippet}

{#snippet included(columns: boolean)}
	<div class="gap-lg flex flex-col">
		<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase">
			Everything in {shown[0].name}
		</span>
		<ul class="gap-x-xl gap-y-md grid {columns ? '@min-[36rem]/section:grid-cols-2' : ''}">
			{#each singleIncludes as item (item)}
				<li class="gap-md flex items-start text-base">
					<span class="text-primary-readable flex h-[1lh] shrink-0 items-center" aria-hidden="true">
						{@render checkCircleIcon()}
					</span>
					<span>{item}</span>
				</li>
			{/each}
		</ul>
	</div>
{/snippet}

{#snippet seatPanel()}
	<div class="gap-sm pt-sm flex w-full max-w-md flex-col">
		<div class="gap-md flex items-baseline justify-between">
			<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase">Team size</span>
			<span class="gap-xs flex items-baseline">
				<span class="text-2xl font-bold tracking-tight tabular-nums">
					<AnimatedNumber value={seats} variant="blur" />
				</span>
				<span class="text-neutral/70 text-sm">members</span>
			</span>
		</div>
		<div class="px-sm">
			<Slider
				thumbLabels={['Team size, in members']}
				value={seats}
				onValueChange={(value) => {
					if (typeof value === 'number') seats = value;
				}}
				min={1}
				max={150}
				step={1}
				size={kit.size}
				color={kit.accent === 'neutral' ? 'neutral' : 'primary'}
				formatValue={(value) => `${value} members`}
			/>
		</div>
		<div class="text-neutral/70 flex justify-between text-xs tabular-nums">
			<span>1</span><span>150+</span>
		</div>
	</div>
{/snippet}

{#snippet controlRow()}
	{#if controls === 'toggle'}
		<div class="gap-md pt-sm flex flex-wrap items-center {center ? 'justify-center' : ''}">
			<Switch
				label="Bill yearly"
				size={kit.step(-1)}
				value={period === 'yearly'}
				onValueChange={(value) => (period = value ? 'yearly' : 'monthly')}
			/>
			<Chip size={kit.step(-1)} variant="soft" color="success">2 months free</Chip>
		</div>
	{:else if controls === 'tabs'}
		<!-- Centred, the control itself sits on the axis and its chip hangs off its end edge; a phone
		     wraps the chip under it. -->
		<div
			class="gap-md pt-sm flex flex-wrap items-center {center
				? 'justify-center @min-[36rem]/section:relative @min-[36rem]/section:mx-auto @min-[36rem]/section:w-fit'
				: ''}"
			style:--segmented-fill={trackFill}
		>
			<SegmentedControl
				label="Billing period"
				size={kit.size}
				bind:value={period}
				items={[
					{ value: 'monthly', label: 'Monthly' },
					{ value: 'yearly', label: 'Yearly' }
				]}
			/>
			<span
				class="flex {center
					? '@min-[36rem]/section:ms-md @min-[36rem]/section:absolute @min-[36rem]/section:start-full @min-[36rem]/section:top-1/2 @min-[36rem]/section:-translate-y-1/2 @min-[36rem]/section:whitespace-nowrap'
					: ''}"
			>
				<Chip size={kit.step(-1)} variant="soft" color="success">2 months free</Chip>
			</span>
		</div>
	{:else if controls === 'seats'}
		{@render seatPanel()}
	{/if}
{/snippet}

{#snippet header()}
	<SectionHeader
		align={center ? 'center' : 'start'}
		headline={params.headline as Headline}
		title={controls === 'seats'
			? 'Price it for the team you have.'
			: single
				? 'One plan. Everything your team needs.'
				: 'Simple pricing that grows with your team.'}
		body={controls === 'seats'
			? 'Pay per member, never for guests. Slide to your team size and see what it costs.'
			: single
				? 'No tiers to compare. Pay per member and invite guests for free.'
				: 'Start free and upgrade when the plan needs more people. Every paid plan starts with two weeks free.'}
	>
		{@render controlRow()}
	</SectionHeader>
{/snippet}

{#snippet addonRow()}
	<div class="gap-lg flex flex-col">
		<div class="gap-x-lg gap-y-xs flex flex-wrap items-baseline justify-between">
			<h3 class="text-base font-semibold">Add-ons</h3>
			<span class="text-neutral/70 text-sm tabular-nums" aria-live="polite">
				{extra > 0
					? `+${money(extra)} per paid member, added to the prices above`
					: 'Switch one on and the prices above follow'}
			</span>
		</div>
		<div class="gen-items" data-cols="3">
			{#each planAddons as addon (addon.id)}
				{@const on = picked.includes(addon.id)}
				<Card
					variant={cards === 'ghost' ? 'outline' : cards}
					color={on && cards !== 'solid' ? 'primary' : 'neutral'}
					{density}
					class="h-full {on && cards === 'solid' ? 'ring-primary ring-2' : ''}"
				>
					<!-- The card's own padding lines its text up with the plans above; the price sits on
					     one line across the row whatever the length of the sentence. -->
					<div class="gap-md text-neutral flex h-full items-start justify-between">
						<div class="gap-xs flex h-full min-w-0 flex-col">
							<span class="text-sm font-semibold">{addon.title}</span>
							<span class="text-neutral/70 text-sm text-pretty">{addon.body}</span>
							<span class="pt-xs mt-auto text-sm font-medium tabular-nums">
								+{money(addon.price)} / member
							</span>
						</div>
						<Switch
							size={kit.step(-1)}
							value={on}
							inputAttrs={{ 'aria-label': `Add ${addon.title}` }}
							onValueChange={(value) =>
								(picked = value ? [...picked, addon.id] : picked.filter((id) => id !== addon.id))}
						/>
					</div>
				</Card>
			{/each}
		</div>
	</div>
{/snippet}

{#snippet footnote()}
	<p class="text-neutral/70 text-sm text-pretty {center ? 'text-center' : ''}">
		Prices in USD, before tax. Guests are always free, and seats change any time.
	</p>
{/snippet}

<SectionShell {tone} {density} label="Pricing">
	<div class="gen-flow">
		{#if single && split}
			<div class="gen-grid items-center">
				<div class="gen-col" style:--gen-span={7} style:--gen-row={1}>
					<div class="gen-flow">
						{@render header()}
						{@render included(true)}
					</div>
				</div>
				<div class="gen-col" style:--gen-span={5} style:--gen-start={8} style:--gen-row={1}>
					{@render singleCard(density, false)}
				</div>
			</div>
		{:else if single}
			<div class="gen-grid">
				<div class="gen-col" style:--gen-span={8} style:--gen-start={3}>
					{@render header()}
				</div>
			</div>
			{#snippet singleBand()}
				<div class="gen-grid items-center">
					<div class="gen-col" style:--gen-span={5} style:--gen-row={1}>
						{@render singleCard('compact', true)}
					</div>
					<div class="gen-col" style:--gen-span={7} style:--gen-start={6} style:--gen-row={1}>
						{@render included(true)}
					</div>
				</div>
			{/snippet}
			{@render frame(singleBand)}
		{:else if split}
			<div class="gen-grid items-start">
				<div class="gen-col" style:--gen-span={4} style:--gen-row={1}>
					{@render header()}
				</div>
				<div
					class="gen-col gen-items"
					data-cols="2"
					style:--gen-span={8}
					style:--gen-start={5}
					style:--gen-row={1}
				>
					{#each shown as plan, index (plan.name)}
						{@render planCard(plan, index)}
					{/each}
				</div>
			</div>
		{:else}
			<div class="gen-grid">
				<div class="gen-col" style:--gen-span={8} style:--gen-start={3}>
					{@render header()}
				</div>
			</div>
			{#if layout === 'band'}
				{@render frame(bandCells)}
			{:else if count === 2}
				<div class="gen-grid">
					<div class="gen-col gen-items" data-cols="2" style:--gen-span={8} style:--gen-start={3}>
						{#each shown as plan, index (plan.name)}
							{@render planCard(plan, index)}
						{/each}
					</div>
				</div>
			{:else}
				<div class="gen-items" data-cols={count}>
					{#each shown as plan, index (plan.name)}
						{@render planCard(plan, index)}
					{/each}
				</div>
			{/if}
		{/if}
		{#if controls === 'addons'}
			{@render addonRow()}
		{:else if !single}
			{@render footnote()}
		{/if}
	</div>
</SectionShell>
