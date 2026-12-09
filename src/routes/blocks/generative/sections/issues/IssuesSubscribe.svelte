<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from 'entasis/button';
	import { Checkbox } from 'entasis/checkbox';
	import { Heading } from 'entasis/heading';
	import { SegmentedControl } from 'entasis/segmented-control';
	import { TextInput } from 'entasis/text-input';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { envelopeSimpleIcon } from 'entasis/icons/envelopeSimple';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import Cover, { type CoverData, type CoverFill, type CoverStyle } from './Cover.svelte';
	import CoverFan from './CoverFan.svelte';
	import {
		issues,
		journal,
		mastheadMeta,
		plans,
		publications,
		subscribeCopy,
		type Issue
	} from './copy.js';

	type Layout = 'covers' | 'list' | 'trio' | 'masthead';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const headline = $derived(params.headline as Headline);
	const layout = $derived(params.layout as Layout);
	const asideStart = $derived(params.aside === 'start');
	const price = $derived(params.price as 'none' | 'line' | 'toggle');
	const consent = $derived(params.consent as 'none' | 'checkbox' | 'note');
	const action = $derived(params.action as 'email' | 'button');
	const center = $derived(params.align === 'center');

	const quiet = 'text-neutral/70';
	const micro = 'font-mono text-xs tracking-wider uppercase text-neutral/70';
	const rule = 'border-neutral-muted';
	const href = resolve('/blocks/generative');
	const trio = $derived(layout === 'trio');
	// The band's wordmark fills its width in the sans face; the display serifs set narrower and
	// scale up to the same width (as on the covers).
	const faceWidth: Record<string, number> = { serif: 1.44, classic: 1.2 };
	const wordmarkSize = $derived(`${(21 * (faceWidth[kit.display] ?? 1)).toFixed(1)}cqw`);

	let plan = $state('print');
	const chosen = $derived(plans.find((item) => item.value === plan) ?? plans[0]);
	let submitted = $state(false);

	const coverOf = (issue: Issue): CoverData => ({
		masthead: journal.name,
		number: `No. ${issue.number}`,
		season: issue.season,
		coverLine: issue.coverLine,
		subline: issue.subline,
		photo: issue.photo
	});
	const fills: CoverFill[] = ['primary', 'ink', 'muted'];
	const fan = issues
		.slice(0, 3)
		.map((issue, index) => ({ cover: coverOf(issue), fill: fills[index], art: index }))
		.reverse();
	const recent = issues.slice(0, 4);
	// Three publications, three cover treatments: shapes, type and a photograph.
	const trioStyles: CoverStyle[] = ['block', 'type', 'photo'];
	const trioFills: CoverFill[] = ['ink', 'primary', 'muted'];
	const trioCovers = publications.map((publication, index) => ({
		publication,
		style: trioStyles[index],
		fill: trioFills[index],
		cover: {
			masthead: publication.masthead,
			number: publication.number,
			season: publication.format,
			coverLine: publication.coverLine,
			subline: publication.subline,
			photo: ['architecture', 2] as CoverData['photo']
		} satisfies CoverData
	}));
</script>

{#snippet priceBlock()}
	{#if price === 'line'}
		<p class="text-sm font-medium">
			{trio ? subscribeCopy.trioPriceLine : subscribeCopy.priceLine}
		</p>
	{:else if price === 'toggle'}
		<div class="gap-md flex flex-col {center ? 'items-center' : 'items-start'}">
			<SegmentedControl label="Edition" items={plans} bind:value={plan} size={kit.step(-1)} />
			<p class="gap-sm flex items-baseline" aria-live="polite">
				<span class="gen-display text-4xl leading-none font-semibold tabular-nums">
					{chosen.price}
				</span>
				<span class="text-sm {quiet}">{chosen.per} · {chosen.detail}</span>
			</p>
		</div>
	{/if}
{/snippet}

{#snippet signupForm()}
	{#if action === 'email'}
		<form
			class="gap-md flex w-full max-w-md flex-col {center ? 'items-center' : 'items-start'}"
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
				<Button type="submit" size={kit.step(1)} {...kit.action()}>{subscribeCopy.action}</Button>
			</div>
			{#if submitted}
				<p role="status" class="text-sm font-medium">{subscribeCopy.done}</p>
			{:else if consent === 'checkbox'}
				<Checkbox size={kit.step(-1)} label={subscribeCopy.consent} />
			{:else if consent === 'note'}
				<p class="text-xs {quiet}">{subscribeCopy.note}</p>
			{/if}
		</form>
	{:else}
		<div class="gap-sm flex flex-wrap {center ? 'justify-center' : ''}">
			<Button {href} size={kit.step(1)} {...kit.action()} suffix={arrowRightIcon}>
				{subscribeCopy.action}{price === 'toggle' ? ` · ${chosen.price}` : ''}
			</Button>
			<Button {href} size={kit.step(1)} {...kit.quiet()}>{subscribeCopy.secondary}</Button>
		</div>
	{/if}
{/snippet}

{#snippet signup()}
	<div class="gap-lg flex flex-col {center ? 'items-center text-center' : 'items-start'}">
		<div
			class="{headline === 'h3' ? 'gap-lg' : 'gap-xl'} flex flex-col {center
				? 'items-center'
				: 'items-start'}"
		>
			<span class={micro}>{subscribeCopy.label}</span>
			<Heading
				as="h2"
				class="gen-heading"
				size={headline}
				weight="bold"
				balanced
				align={center ? 'center' : 'left'}
			>
				{trio ? subscribeCopy.trioTitle : subscribeCopy.title}
			</Heading>
			<p class="max-w-2xl text-base text-balance {quiet}">
				{trio ? subscribeCopy.trioBody : subscribeCopy.body}
			</p>
		</div>
		{@render priceBlock()}
		{@render signupForm()}
	</div>
{/snippet}

{#snippet issueList()}
	<div class="gap-md flex flex-col">
		<p class={micro}>{subscribeCopy.listLabel}</p>
		<ol class="border-t border-b {rule}">
			{#each recent as issue, index (issue.number)}
				<li class="gap-lg py-md flex items-center border-t first:border-t-0 {rule}">
					<div class="w-12 shrink-0 @min-[48rem]/section:w-14">
						<Cover cover={coverOf(issue)} style="block" fill={fills[index % 3]} art={index} />
					</div>
					<span class="gen-display min-w-12 shrink-0 text-3xl leading-none tabular-nums">
						{issue.number}
					</span>
					<div class="gap-xs flex min-w-0 flex-1 flex-col">
						<a
							{href}
							class="text-base font-medium text-balance decoration-1 underline-offset-4 outline-none hover:underline focus-visible:underline @min-[48rem]/section:text-lg"
						>
							{issue.coverLine}
						</a>
						<span class="text-sm text-pretty {quiet}">{issue.subline}</span>
					</div>
					<span class="gen-mobile-hidden font-mono text-xs tracking-wider uppercase {quiet}">
						{issue.season}
					</span>
				</li>
			{/each}
		</ol>
	</div>
{/snippet}

<SectionShell {tone} {density} label="Subscribe">
	{#if layout === 'covers' || layout === 'list'}
		<div class="gen-grid items-center">
			<div
				class="gen-col"
				style:--gen-span={layout === 'covers' ? 6 : 5}
				style:--gen-start={asideStart ? (layout === 'covers' ? 7 : 8) : 1}
				style:--gen-row={1}
			>
				{@render signup()}
			</div>
			<div
				class="gen-col"
				style:--gen-span={layout === 'covers' ? 6 : 6}
				style:--gen-start={asideStart ? 1 : 7}
				style:--gen-row={1}
			>
				{#if layout === 'covers'}
					<CoverFan covers={fan} style="block" />
				{:else}
					{@render issueList()}
				{/if}
			</div>
		</div>
	{:else if layout === 'trio'}
		<div class="gen-flow">
			{@render signup()}
			<ul
				class="trio gap-y-lg grid w-full grid-cols-1 gap-x-[var(--gen-gutter)] {center
					? 'mx-auto'
					: ''} @min-[36rem]/section:grid-cols-3"
			>
				{#each trioCovers as item, index (item.publication.id)}
					<li class="gap-md flex flex-col {index === 1 ? '@min-[36rem]/section:mb-layout-lg' : ''}">
						<Cover cover={item.cover} style={item.style} fill={item.fill} art={index + 1} />
						<div class="gap-xs flex flex-col {center ? 'items-center text-center' : ''}">
							<span class="font-medium">{item.publication.masthead}</span>
							<span class={micro}>{item.publication.format} · {item.publication.cadence}</span>
						</div>
					</li>
				{/each}
			</ul>
		</div>
	{:else}
		<div class="gen-flow">
			<div class="masthead-band bg-primary text-primary-contrast p-layout-md rounded-md">
				<p
					class="gen-display masthead-word leading-none font-black tracking-tighter"
					style:font-size={wordmarkSize}
					aria-hidden="true"
				>
					{journal.name}
				</p>
				<span class="sr-only">{journal.full}</span>
				<dl
					class="gap-x-lg gap-y-md pt-md mt-lg grid grid-cols-2 border-t border-current @min-[48rem]/section:grid-cols-4"
				>
					{#each mastheadMeta as item (item.label)}
						<div class="gap-xs flex flex-col">
							<dt class="font-mono text-xs tracking-wider uppercase">{item.label}</dt>
							<dd class="text-sm font-medium">{item.value}</dd>
						</div>
					{/each}
				</dl>
			</div>
			<div class="gen-grid items-center">
				<figure
					class="gen-col gap-sm flex flex-col"
					style:--gen-span={7}
					style:--gen-start={asideStart ? 6 : 1}
					style:--gen-row={1}
				>
					<img
						src={photoOf('architecture', 2)}
						alt="A facade in low winter light, from the cover story of issue 48"
						loading="lazy"
						class="bg-surface-recessed aspect-4/3 w-full rounded-sm object-cover"
					/>
					<figcaption class={micro}>Photograph · Meridian Quarterly No. 48</figcaption>
				</figure>
				<div
					class="gen-col"
					style:--gen-span={5}
					style:--gen-start={asideStart ? 1 : 8}
					style:--gen-row={1}
				>
					{@render signup()}
				</div>
			</div>
		</div>
	{/if}
</SectionShell>

<style>
	.masthead-band {
		container-type: inline-size;
	}
	.masthead-word {
		letter-spacing: -0.05em;
		margin-inline-start: -0.04em;
	}
	@container section (min-width: 36rem) {
		.trio {
			align-items: end;
		}
	}
</style>
