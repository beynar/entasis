<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Chip } from 'entasis/chip';
	import { Progress } from 'entasis/progress';
	import { checkIcon } from 'entasis/icons/check';
	import { checkCircleIcon } from 'entasis/icons/checkCircle';
	import { clockIcon } from 'entasis/icons/clock';
	import { downloadSimpleIcon } from 'entasis/icons/downloadSimple';
	import { eyeIconFill } from 'entasis/icons/eye';
	import { globeHemisphereEastIconFill } from 'entasis/icons/globeHemisphereEast';
	import { lockKeyIconFill } from 'entasis/icons/lockKey';
	import { usersThreeIconFill } from 'entasis/icons/usersThree';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import {
		complianceCopy,
		frameworks,
		pillarCopy,
		posture,
		securityPack,
		statusLabels,
		upcoming,
		type Framework
	} from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	// Item titles keep the theme sans in every kit (the shell sets only headings in the display face).
	const itemTitle = 'text-base';

	type Layout = 'split' | 'pillars' | 'status';
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const count = $derived(Number(params.pillars));
	const withStatus = $derived(params.status === 'frameworks' && layout !== 'status');
	const cta = $derived(params.cta as 'none' | 'trust-center' | 'pack');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const center = $derived(layout !== 'split' && params.align === 'center');
	const onBrand = $derived(tone === 'brand');

	const pillarIcons = [
		lockKeyIconFill,
		usersThreeIconFill,
		globeHemisphereEastIconFill,
		eyeIconFill
	];
	const pillars = $derived(
		pillarCopy.slice(0, count).map((pillar, index) => ({ ...pillar, icon: pillarIcons[index] }))
	);
	// The status board: certified frameworks, with the one still on its way last.
	const board = $derived([...frameworks.slice(0, count - 1), upcoming]);

	const bare = $derived(cards === 'ghost');
	const quiet = (inCard: boolean) =>
		onBrand && !inCard ? 'text-primary-contrast' : 'text-neutral/70';
	const accentInk = (inCard: boolean) =>
		onBrand && !inCard
			? ''
			: tone === 'tint' && !inCard
				? 'text-primary-muted-readable'
				: 'text-primary-readable';
	const tile = (inCard: boolean) =>
		onBrand && !inCard
			? 'bg-primary-contrast/15 text-primary-contrast'
			: tone === 'tint' && !inCard
				? 'bg-surface text-primary-muted-readable'
				: 'bg-primary-muted text-primary-muted-readable';
	const rule = $derived(onBrand ? 'border-primary-contrast/25' : 'border-neutral-muted');
	const statusColor = {
		certified: 'success',
		compliant: 'info',
		'in-progress': 'warning'
	} as const;
	const secondary = $derived(
		onBrand ? ({ color: 'neutral', variant: 'soft' } as const) : kit.quiet()
	);
	const micro = 'font-mono text-xs tracking-wide uppercase';
	// A vignette always stands on a card: on a bare section it takes the solid surface.
	const vignette = $derived(bare ? 'solid' : cards);
</script>

{#snippet header(align: 'start' | 'center')}
	<SectionHeader
		{align}
		headline={params.headline as Headline}
		eyebrow={complianceCopy.eyebrow}
		title={complianceCopy.title}
		body={complianceCopy.body}
		{onBrand}
	/>
{/snippet}

{#snippet trustActions()}
	{#if cta === 'trust-center'}
		<div class="gap-md flex flex-wrap {center ? 'justify-center' : ''}">
			<Button href={resolve('/blocks/generative')} size={kit.step(0)} {...kit.action(onBrand)}>
				{complianceCopy.trustCenter}
			</Button>
			<Button href={resolve('/blocks/generative')} size={kit.step(0)} {...secondary}>
				{complianceCopy.contact}
			</Button>
		</div>
	{/if}
{/snippet}

{#snippet frameworkStrip()}
	{#if withStatus}
		<!-- A narrow column holds three of the four on a line and leaves one alone under them: beside
		     the posture card the frameworks pair up in two columns, and on a phone they stack, as one
		     block in the middle under a centred heading. -->
		<ul
			aria-label="Frameworks"
			class="gap-x-xl gap-y-md {layout === 'split'
				? 'grid @min-[30rem]/section:grid-cols-2'
				: `grid w-fit @min-[48rem]/section:flex @min-[48rem]/section:w-auto @min-[48rem]/section:flex-wrap ${center ? 'mx-auto @min-[48rem]/section:justify-center' : ''}`}"
		>
			{#each frameworks.slice(0, 4) as framework (framework.id)}
				<li class="gap-sm flex items-center text-sm font-medium">
					<span class="leading-none {accentInk(false)}" aria-hidden="true">
						{@render checkCircleIcon()}
					</span>
					{framework.name}
					<span class={quiet(false)}>· {statusLabels[framework.status]}</span>
				</li>
			{/each}
		</ul>
	{/if}
{/snippet}

{#snippet pack()}
	{#if cta === 'pack'}
		<Card variant={vignette} {density} elevation={2}>
			<div
				class="gap-xl grid @min-[48rem]/section:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] @min-[48rem]/section:items-center"
			>
				<div class="gap-md flex flex-col items-start">
					<span
						class="grid size-10 place-items-center rounded-md text-xl {tile(true)}"
						aria-hidden="true"
					>
						{@render downloadSimpleIcon()}
					</span>
					<h3 class="text-xl font-semibold text-balance">{securityPack.title}</h3>
					<p class="text-neutral/70 text-sm text-pretty">{securityPack.body}</p>
					<Button
						href={resolve('/blocks/generative')}
						size={kit.step(0)}
						suffix={downloadSimpleIcon}
						{...kit.action()}
					>
						{securityPack.action}
					</Button>
				</div>
				<ul class="gap-x-xl gap-y-md grid @min-[36rem]/section:grid-cols-2">
					{#each securityPack.items as entry (entry)}
						<li class="gap-sm border-neutral-muted pb-md flex items-center border-b text-sm">
							<span class="text-primary-readable leading-none" aria-hidden="true">
								{@render checkIcon()}
							</span>
							{entry}
						</li>
					{/each}
				</ul>
			</div>
		</Card>
	{/if}
{/snippet}

{#snippet postureCard()}
	<Card variant={vignette} {density} elevation={3} class="w-full">
		<div class="gap-xl flex flex-col">
			<div class="gap-md flex items-center justify-between">
				<span class="text-base font-semibold">Security posture</span>
				<Chip variant={kit.chip} color="success" size={kit.step(-1)}>All systems normal</Chip>
			</div>
			<div class="gap-sm flex flex-col">
				<div class="flex items-baseline justify-between">
					<span class="text-neutral/70 text-sm">Controls passing</span>
					<span class="text-sm font-semibold tabular-nums">
						{posture.controls.passing} / {posture.controls.total}
					</span>
				</div>
				<Progress value={100} color="success" size="small" />
			</div>
			<ul class="flex flex-col">
				{#each posture.checks as check (check.label)}
					{@const passing = check.state === 'Passing'}
					<li class="border-neutral-muted py-md flex items-center justify-between border-t text-sm">
						<span class="gap-sm flex items-center">
							<span
								class="leading-none {passing ? 'text-success-readable' : 'text-warning-readable'}"
								aria-hidden="true"
							>
								{#if passing}{@render checkCircleIcon()}{:else}{@render clockIcon()}{/if}
							</span>
							{check.label}
						</span>
						<span class="text-neutral/70">{check.state}</span>
					</li>
				{/each}
			</ul>
			<div class="border-neutral-muted pt-lg gap-xl flex border-t">
				<div class="flex flex-col">
					<span class="text-2xl font-semibold tracking-tight tabular-nums">{posture.uptime}</span>
					<span class="{micro} text-neutral/70">Uptime, 12 months</span>
				</div>
				<div class="flex flex-col">
					<span class="text-2xl font-semibold tracking-tight tabular-nums">72 h</span>
					<span class="{micro} text-neutral/70">Disclosure promise</span>
				</div>
			</div>
		</div>
	</Card>
{/snippet}

{#snippet pillar(entry: (typeof pillars)[number], inCard: boolean, compact: boolean)}
	<div
		class="gap-md flex {compact
			? 'items-start'
			: `h-full flex-col ${center ? 'items-center text-center' : 'items-start'}`}"
	>
		<span
			class="grid size-10 shrink-0 place-items-center rounded-md text-xl {tile(inCard)}"
			aria-hidden="true"
		>
			{@render entry.icon()}
		</span>
		<div class="gap-xs flex flex-col {center && !compact ? 'items-center' : ''}">
			<h3 class="{itemTitle} font-semibold text-balance">{entry.title}</h3>
			<p class="text-sm text-pretty {quiet(inCard)}">{entry.body}</p>
			{#if !compact}
				<ul class="gap-xs mt-sm flex flex-col">
					{#each entry.points as point (point)}
						<li class="gap-sm flex items-start text-start text-sm">
							<span class="flex h-lh shrink-0 items-center {accentInk(inCard)}" aria-hidden="true">
								{@render checkIcon()}
							</span>
							<span class="text-pretty">{point}</span>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	</div>
{/snippet}

{#snippet statusCard(framework: Framework)}
	<Card
		variant={vignette}
		{density}
		class="h-full"
		theme={{ content: { base: 'flex flex-1 flex-col' } }}
	>
		<div class="gap-lg flex h-full flex-col">
			<div class="gap-md flex items-start justify-between">
				<span
					class="grid size-10 place-items-center rounded-md text-xl {tile(true)}"
					aria-hidden="true"
				>
					{@render framework.icon()}
				</span>
				<Chip variant={kit.chip} color={statusColor[framework.status]} size={kit.step(-1)}>
					{statusLabels[framework.status]}
				</Chip>
			</div>
			<div class="gap-xs flex flex-col">
				<h3 class="{itemTitle} font-semibold">{framework.name}</h3>
				<p class="text-neutral/70 text-sm text-pretty">{framework.description}</p>
			</div>
			<div class="gap-sm mt-auto flex flex-col">
				{#if framework.progress !== undefined}
					<Progress value={framework.progress} color="warning" size="small" />
				{/if}
				<span class="{micro} text-neutral/70">{framework.body} · {framework.detail}</span>
			</div>
		</div>
	</Card>
{/snippet}

<SectionShell {tone} {density} label="Security and compliance">
	<div class="gen-flow">
		{#if layout === 'split'}
			<div class="gen-grid items-center">
				<div class="gen-col gap-layout-md flex flex-col items-start" style:--gen-span={6}>
					{@render header('start')}
					<ul class="gap-lg flex flex-col">
						{#each pillars as entry (entry.title)}
							<li>{@render pillar(entry, false, true)}</li>
						{/each}
					</ul>
					{@render frameworkStrip()}
					{@render trustActions()}
				</div>
				<div class="gen-col" style:--gen-span={5} style:--gen-start={8}>
					{@render postureCard()}
				</div>
			</div>
		{:else}
			{@render header(center ? 'center' : 'start')}
			{#if layout === 'pillars'}
				<ul class="gen-items" data-cols={count}>
					{#each pillars as entry, index (entry.title)}
						<li class="relative min-w-0">
							<!-- Bare pillars are ruled apart in the middle of the gutter, so every column keeps
							     the same width and centres between its rules. -->
							{#if bare && index > 0 && tone !== 'tint'}
								<span
									aria-hidden="true"
									class="absolute inset-y-0 -start-[calc(var(--gen-gutter)/2)] hidden border-s @min-[56rem]/section:block {rule}"
								></span>
							{/if}
							{#if bare}
								{@render pillar(entry, false, false)}
							{:else}
								<Card
									variant={cards}
									{density}
									class="h-full"
									theme={{ content: { base: 'flex flex-1 flex-col' } }}
								>
									{@render pillar(entry, true, false)}
								</Card>
							{/if}
						</li>
					{/each}
				</ul>
				{@render frameworkStrip()}
			{:else}
				<ul class="gen-items" data-cols={count}>
					{#each board as framework (framework.id)}
						<li class="min-w-0">{@render statusCard(framework)}</li>
					{/each}
				</ul>
			{/if}
			{@render trustActions()}
		{/if}
		{@render pack()}
	</div>
</SectionShell>
