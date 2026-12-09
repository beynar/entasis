<script lang="ts">
	import { Avatar, AvatarGroup } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Chip } from 'entasis/chip';
	import { Countdown } from 'entasis/countdown';
	import { Kbd } from 'entasis/kbd';
	import { Meter } from 'entasis/meter';
	import { TextInput } from 'entasis/text-input';
	import { checkCircleIcon } from 'entasis/icons/checkCircle';
	import { clockCountdownIcon } from 'entasis/icons/clockCountdown';
	import { envelopeSimpleIcon } from 'entasis/icons/envelopeSimple';
	import { lockSimpleIcon } from 'entasis/icons/lockSimple';
	import { isOnColor, type Headline, type SectionDensity, type Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { waitlistCopy as copy, waitlistReaders } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'stacked' | 'split' | 'card');
	const media = $derived(params.media as 'none' | 'photo' | 'product');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const center = $derived(params.align === 'center');
	const headline = $derived(params.headline as Headline);
	const onBrand = $derived(isOnColor(tone));
	// Stacked and split forms sit open on the section (ghost) or in a panel of the card variant.
	const panel = $derived(layout !== 'card' && cards !== 'ghost');
	// Only copy painted straight on the brand colour reads in contrast ink; panels and the card carry
	// their own surface.
	const copyOnBrand = $derived(onBrand && layout !== 'card');
	const formOnBrand = $derived(copyOnBrand && !panel);
	const cardDensity = $derived(density === 'compact' ? 'normal' : 'comfortable');
	// A soft card inks its content in the muted-readable grey, which sets the heading no darker than
	// its body copy: the heading group keeps the neutral ink inside it.
	const softInk = $derived(cards === 'soft' ? 'text-neutral' : '');
	const overPhoto = $derived(layout === 'card' && media === 'photo');
	// A wide card holds the copy beside the form (or a product preview); a narrow one stacks them.
	const wideCard = $derived(layout === 'card' && !overPhoto && (media === 'product' || !center));
	// The clock is relative to the render: the server and the first client render both read the
	// fixed remaining time, then the client ticks it down.
	const until = Date.now() + copy.remaining;
	const readers = waitlistReaders.map((name) => ({ name }));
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

	// The pane beside the copy when split has no media: one step off the surface on any tone.
	const fieldSurface = $derived(
		tone === 'tint' || tone === 'brand'
			? 'bg-surface text-neutral'
			: 'bg-primary-muted text-primary-muted-readable'
	);
	const veil = $derived(
		tone === 'brand'
			? 'bg-primary/60'
			: tone === 'muted'
				? 'bg-surface-recessed/45'
				: 'bg-surface/40'
	);
</script>

{#snippet clock(centered: boolean, onColor: boolean)}
	<div
		class="gap-sm px-md py-xs flex w-fit items-center rounded-full text-sm {onColor
			? 'ring-primary-contrast/40 text-primary-contrast ring-1'
			: tone === 'tint'
				? 'bg-surface text-neutral'
				: 'bg-primary-muted text-primary-muted-readable'} {centered ? 'self-center' : ''}"
	>
		<span aria-hidden="true">{@render clockCountdownIcon()}</span>
		<span>{copy.countdownLabel}</span>
		<Countdown {until} format="clock" class="font-mono font-semibold" />
	</div>
{/snippet}

{#snippet proof(centered: boolean, onColor: boolean, fill = false)}
	{#if params.proof === 'avatars'}
		<div class="gap-x-md gap-y-sm flex flex-wrap items-center {centered ? 'justify-center' : ''}">
			<AvatarGroup size={kit.stack(-1)} items={readers} />
			<p class="text-sm whitespace-nowrap {onColor ? 'text-primary-contrast' : 'text-neutral/70'}">
				<span class="font-semibold {onColor ? '' : 'text-neutral'}">{copy.count}</span>
				{copy.countLabel}
			</p>
		</div>
	{:else if params.proof === 'count'}
		<div class="w-full {fill ? '' : 'max-w-md'}">
			<Meter
				value={copy.cohort.value}
				label={copy.cohort.label}
				showIndicatorAs="percentage"
				color={onColor || cards === 'soft' || kit.accent === 'neutral' ? 'neutral' : 'primary'}
				theme={meterInk(
					onColor,
					tone === 'tint' && !panel && layout !== 'card',
					cards === 'soft' && (panel || layout === 'card')
				)}
			/>
			<!-- The caption reads from the meter's own label edge, also in a centred layout. -->
			<p class="pt-xs text-start text-xs {onColor ? 'text-primary-contrast' : 'text-neutral/70'}">
				{copy.count}
				{copy.countLabel} · {copy.position}
			</p>
		</div>
	{/if}
{/snippet}

{#snippet form(centered: boolean, onColor: boolean, fill = false)}
	<form
		class="gap-md flex w-full {fill ? '' : 'max-w-md'} flex-col {centered
			? 'items-center'
			: 'items-start'}"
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
					inputAttrs={{ 'aria-label': 'Work email', autocomplete: 'email' }}
				/>
				<Button type="submit" size={kit.step(1)} {...kit.action(onColor)}>{copy.cta}</Button>
			</div>
		</div>
		{#if submitted}
			<p role="status" class="text-sm font-medium">{copy.success}</p>
		{:else}
			<p class="text-xs {onColor ? 'text-primary-contrast' : 'text-neutral/70'}">{copy.note}</p>
		{/if}
	</form>
{/snippet}

<!-- The form, its clock and its proof: open on the section, or in a panel of the card variant. -->
{#snippet signup(centered: boolean)}
	{#if panel}
		<Card
			variant={cards}
			elevation={2}
			density={density === 'compact' ? 'compact' : 'normal'}
			class="w-full max-w-lg {centered ? 'mx-auto' : ''} {softInk}"
		>
			<div class="gap-lg flex flex-col {centered ? 'items-center text-center' : ''}">
				<!-- The panel sets the measure: the form and the meter run to its inner edge. -->
				{#if params.countdown === 'inline'}{@render clock(centered, false)}{/if}
				{@render form(centered, false, true)}
				{@render proof(centered, false, true)}
			</div>
		</Card>
	{:else}
		<div class="gap-lg flex w-full flex-col {centered ? 'items-center' : 'items-start'}">
			{#if params.countdown === 'inline'}{@render clock(centered, formOnBrand)}{/if}
			{@render form(centered, formOnBrand)}
			{@render proof(centered, formOnBrand)}
		</div>
	{/if}
{/snippet}

{#snippet header(centered: boolean, onColor: boolean)}
	<SectionHeader
		align={centered ? 'center' : 'start'}
		{headline}
		eyebrow={copy.eyebrow}
		title={copy.title}
		body={copy.body}
		onBrand={onColor}
	/>
{/snippet}

<!-- A product preview built from Entasis parts: the beta room a new member lands in. -->
{#snippet product(onSurface: boolean)}
	<div
		class="p-layout-sm @min-[48rem]/section:p-layout-md flex items-center justify-center rounded-lg {onSurface
			? 'bg-surface-recessed'
			: tone === 'tint' || tone === 'brand'
				? 'bg-surface-recessed'
				: 'bg-primary-muted'}"
	>
		<Card
			class="w-full max-w-md"
			title="Spaces · Q1 planning"
			description="Private beta · 14 members"
			elevation={3}
		>
			<div class="gap-lg flex flex-col">
				<ul class="gap-sm flex flex-col">
					{#each copy.features as feature (feature.title)}
						<li class="gap-md bg-surface-recessed px-md py-sm flex items-center rounded-md">
							<span class="text-success-readable" aria-hidden="true">
								{@render checkCircleIcon()}
							</span>
							<span class="min-w-0 flex-1 text-sm text-pretty">{feature.title}</span>
							<Chip size="small" variant="soft" color={feature.tag === 'New' ? 'primary' : 'info'}>
								{feature.tag}
							</Chip>
						</li>
					{/each}
				</ul>
				<div class="gap-md flex items-center justify-between">
					<AvatarGroup size={kit.stack(-1)} items={readers.slice(0, 3)} />
					<span class="text-neutral/70 gap-xs flex items-center text-xs">
						<span aria-hidden="true">{@render lockSimpleIcon()}</span>Invite code
						<Kbd size="small">MRD-7</Kbd>
					</span>
				</div>
			</div>
		</Card>
	</div>
{/snippet}

{#snippet perksPane()}
	<div
		class="gap-layout-sm p-layout-md @min-[48rem]/section:p-layout-lg flex h-full flex-col justify-center rounded-lg {fieldSurface}"
	>
		<p class="font-mono text-xs tracking-wide uppercase">What the beta brings</p>
		<ul class="gap-lg flex flex-col">
			{#each copy.perks as perk, index (perk)}
				<li class="gap-md flex items-start">
					<span
						class="bg-surface text-neutral grid size-8 shrink-0 place-items-center rounded-full font-mono text-xs font-semibold"
						aria-hidden="true"
					>
						0{index + 1}
					</span>
					<span class="pt-xs text-base font-medium text-pretty">{perk}</span>
				</li>
			{/each}
		</ul>
		<!-- The attribution takes its own line, so a wrapped quote never leaves a dangling dot. -->
		<div class="gap-sm flex items-center">
			<Avatar name="Maya Chen" size={kit.step(-1)} />
			<p class="flex flex-col text-sm">
				<span>“We read every request in the beta.”</span>
				<span class="text-xs">Maya Chen, CEO</span>
			</p>
		</div>
	</div>
{/snippet}

<SectionShell {tone} {density} label="Waitlist" class={overPhoto ? 'overflow-hidden' : ''}>
	{#if layout === 'split'}
		<div class="gen-grid items-center">
			<div class="gen-col" style:--gen-span={6} style:--gen-row={1}>
				<div class="gap-layout-sm flex flex-col">
					{@render header(false, copyOnBrand)}
					{@render signup(false)}
				</div>
			</div>
			<div
				class="gen-col self-stretch"
				style:--gen-span={6}
				style:--gen-start={7}
				style:--gen-row={1}
			>
				{#if media === 'photo'}
					<div class="aspect-4/5 h-full max-h-[36rem] w-full overflow-hidden rounded-lg">
						<img
							src={photoOf('workplace', 1)}
							alt="A team planning together around a table"
							loading="lazy"
							class="size-full object-cover"
						/>
					</div>
				{:else if media === 'product'}
					{@render product(false)}
				{:else}
					{@render perksPane()}
				{/if}
			</div>
		</div>
	{:else if layout === 'card'}
		{#if overPhoto}
			<img
				src={photoOf('workplace', 3)}
				alt=""
				aria-hidden="true"
				loading="lazy"
				class="absolute inset-0 size-full object-cover"
			/>
			<div aria-hidden="true" class="absolute inset-0 {veil}"></div>
		{/if}
		<div
			class="relative flex {center ? 'justify-center' : 'justify-start'} {overPhoto
				? 'py-layout-sm @min-[48rem]/section:py-layout-lg'
				: ''}"
		>
			<Card
				variant={cards}
				elevation={overPhoto ? 4 : 2}
				density={cardDensity}
				class="w-full {wideCard ? '' : 'max-w-xl'} {softInk}"
			>
				<!-- A compact card still keeps its heading off the edge on a wide container. -->
				<div
					class={density === 'compact' ? '@min-[48rem]/section:p-sm' : '@min-[48rem]/section:p-md'}
				>
					{#if wideCard && media === 'product'}
						<div class="gen-grid items-center">
							<div class="gen-col" style:--gen-span={6} style:--gen-row={1}>
								<div class="gap-layout-sm flex flex-col">
									{@render header(false, false)}
									{@render signup(false)}
								</div>
							</div>
							<div class="gen-col" style:--gen-span={6} style:--gen-start={7} style:--gen-row={1}>
								{@render product(true)}
							</div>
						</div>
					{:else if wideCard}
						<!-- Stacked on a phone, the form keeps the heading group's distance, as in the other
						     layouts, instead of a section gap. -->
						<div class="gen-grid items-center" style:row-gap="var(--layout-space-sm)">
							<div class="gen-col" style:--gen-span={6} style:--gen-row={1}>
								{@render header(false, false)}
							</div>
							<div class="gen-col" style:--gen-span={5} style:--gen-start={8} style:--gen-row={1}>
								{@render signup(false)}
							</div>
						</div>
					{:else}
						<div class="gap-layout-sm flex flex-col {center ? 'items-center text-center' : ''}">
							{@render header(center, false)}
							{@render signup(center)}
						</div>
					{/if}
				</div>
			</Card>
		</div>
	{:else}
		<div class="gen-flow">
			<div
				class="gap-layout-sm flex flex-col {center
					? 'mx-auto max-w-2xl items-center text-center'
					: 'max-w-2xl'}"
			>
				{@render header(center, copyOnBrand)}
				{@render signup(center)}
			</div>
			{#if media === 'photo'}
				<div
					class="aspect-video w-full overflow-hidden rounded-lg @min-[48rem]/section:aspect-21/9"
				>
					<img
						src={photoOf('workplace', 0)}
						alt="A bright studio where a team works at long tables"
						loading="lazy"
						class="size-full object-cover"
					/>
				</div>
			{:else if media === 'product'}
				<!-- Start-aligned, the preview keeps the copy's measure, so the column has one right edge. -->
				<div class="w-full {center ? 'mx-auto max-w-3xl' : 'max-w-2xl'}">
					{@render product(false)}
				</div>
			{/if}
		</div>
	{/if}
</SectionShell>
