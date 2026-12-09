<script lang="ts">
	import { Accordion } from 'entasis/accordion';
	import { Avatar } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Form } from 'entasis/form';
	import { MultiStepForm } from 'entasis/multi-step-form';
	import { chatCircleTextIcon } from 'entasis/icons/chatCircleText';
	import { checkCircleIcon } from 'entasis/icons/checkCircle';
	import { featherIcon } from 'entasis/icons/feather';
	import { lifebuoyIcon } from 'entasis/icons/lifebuoy';
	import { mapPinIcon } from 'entasis/icons/mapPin';
	import type { Snippet } from 'svelte';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import {
		channels,
		contactFaqs,
		contactHeader,
		contactPhoto,
		offices,
		proof,
		teamSizes,
		topics
	} from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	type Layout = 'split' | 'centered' | 'image' | 'card';
	type Aside = 'channels' | 'offices' | 'map' | 'faq' | 'proof';
	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as Layout);
	const aside = $derived(params.aside as Aside);
	const full = $derived(params.fields === 'full');
	const multi = $derived(Number(params.steps) === 3);
	const formStart = $derived(params.formSide === 'start');
	const size = $derived(kit.step(0));

	const channelIcons: Record<string, Snippet> = {
		chat: chatCircleTextIcon,
		lifebuoy: lifebuoyIcon,
		feather: featherIcon
	};
	// Tiles step off what they sit on; inside the brand pane of the card layout they read on primary.
	const tile = $derived(
		tone === 'tint' ? 'bg-surface text-neutral' : 'bg-primary-muted text-primary-muted-readable'
	);
	// Panels step one rung off the section surface.
	const panel: Record<Tone, string> = {
		plain: 'bg-surface-recessed',
		muted: 'bg-surface',
		tint: 'bg-surface',
		inverse: 'bg-surface-recessed',
		brand: 'bg-surface'
	};

	let sent = $state<string | null>(null);
	const done = (name: unknown) => {
		sent = typeof name === 'string' && name.trim() ? name.trim().split(' ')[0] : 'there';
	};
	// Paired fields share a row once the form has room; in a phone-width form each takes the row.
	const pair = 'col-span-1 @max-md:col-span-2';
	// A lone consent box sits flush with the fields' edge, its label a small gap away, rather than
	// on the indent a list of options takes.
	const flushBox = {
		small: '[--checkbox-inset:0px] [--checkbox-label-start:calc(1rem+var(--space-md))]',
		normal: '[--checkbox-inset:0px] [--checkbox-label-start:calc(1.25rem+var(--space-md))]',
		large: '[--checkbox-inset:0px] [--checkbox-label-start:calc(1.5rem+var(--space-md))]'
	};
	const submit = $derived({ children: 'Send message', fullWidth: true, size, ...kit.action() });
</script>

{#snippet form()}
	{#if sent}
		<div class="gap-md py-layout-md flex flex-col items-start" role="status">
			<span class="text-success-readable text-3xl" aria-hidden="true">
				{@render checkCircleIcon()}
			</span>
			<p class="text-xl font-semibold tracking-tight">Thanks, {sent}. Your message is in.</p>
			<p class="text-neutral/70 text-sm text-pretty">
				A planning lead will write back within one working day. Nothing was sent from this preview.
			</p>
			<Button size={kit.step(-1)} {...kit.quiet()} onclick={() => (sent = null)}>
				Write another message
			</Button>
		</div>
	{:else if multi}
		<MultiStepForm
			showMeter
			meterColor={kit.accent === 'neutral' ? 'neutral' : 'primary'}
			submitText="Send message"
			nextButtonProps={{ size, ...kit.action() }}
			previousButtonProps={{ size, ...kit.quiet() }}
			submitButtonProps={{ size, ...kit.action() }}
			onSubmitForm={(value) => done((value as Record<string, unknown>).name)}
			items={[
				{
					title: 'About you',
					inputs: {
						name: { type: 'text', label: 'Full name', required: true, size },
						email: { type: 'email', label: 'Work email', required: true, size }
					}
				},
				{
					title: 'Your team',
					inputs: {
						company: { type: 'text', label: 'Company', required: true, size },
						team: {
							type: 'select',
							label: 'Team size',
							required: true,
							items: teamSizes,
							size
						}
					}
				},
				{
					title: 'Your message',
					inputs: {
						topic: { type: 'select', label: 'Topic', required: true, items: topics, size },
						message: {
							type: 'textarea',
							label: 'How can we help?',
							required: true,
							rows: 4,
							size
						}
					}
				}
			]}
		/>
	{:else if full}
		<Form
			{size}
			onSubmit={(value) => done(value.first)}
			actions={[{ ...submit, onAction: (state) => state.submit() }]}
			inputs={{
				first: { type: 'text', label: 'First name', required: true, class: pair },
				last: { type: 'text', label: 'Last name', required: true, class: pair },
				email: { type: 'email', label: 'Work email', required: true, class: pair },
				company: { type: 'text', label: 'Company', class: pair },
				team: {
					type: 'select',
					label: 'Team size',
					items: teamSizes,
					placeholder: 'Choose…',
					class: pair
				},
				topic: {
					type: 'select',
					label: 'Topic',
					required: true,
					items: topics,
					placeholder: 'Choose…',
					class: pair
				},
				message: { type: 'textarea', label: 'How can we help?', required: true, rows: 4 },
				consent: {
					type: 'checkbox',
					label: 'I agree to Meridian storing my details to answer me.',
					required: true,
					class: flushBox[size]
				}
			}}
		/>
	{:else}
		<Form
			{size}
			onSubmit={(value) => done(value.name)}
			actions={[{ ...submit, onAction: (state) => state.submit() }]}
			inputs={{
				name: { type: 'text', label: 'Name', required: true, class: pair },
				email: { type: 'email', label: 'Work email', required: true, class: pair },
				message: {
					type: 'textarea',
					label: 'How can we help?',
					required: true,
					rows: 5,
					placeholder: 'A sentence or two about your team and your plan.'
				}
			}}
		/>
	{/if}
{/snippet}

{#snippet formCard(extra = '')}
	<Card variant="solid" elevation={2} {density} class="w-full {extra}">
		{@render form()}
	</Card>
{/snippet}

{#snippet map(wide: boolean)}
	<!-- A drawn map, not a real one: token roads and water, a pin on each office. Run across the
	     whole content width under a centred form, it turns to a band so it never outweighs the form. -->
	<div
		class="map relative aspect-16/9 overflow-hidden rounded-lg {wide
			? '@min-[48rem]/section:aspect-[5/2]'
			: ''} {panel[tone]}"
		aria-hidden="true"
	>
		<span class="map-water absolute"></span>
		<span class="bg-neutral/15 absolute inset-x-0 top-[38%] h-1.5 -rotate-6"></span>
		<span class="bg-neutral/15 absolute inset-y-0 start-[58%] w-1.5 rotate-12"></span>
		<span class="bg-neutral/10 absolute inset-x-0 top-[72%] h-1 rotate-3"></span>
		{#each [{ x: 22, y: 44 }, { x: 54, y: 68 }, { x: 78, y: 38 }] as pin, index (index)}
			<span
				class="absolute flex -translate-x-1/2 -translate-y-full flex-col items-center"
				style:left="{pin.x}%"
				style:top="{pin.y}%"
			>
				<span
					class="bg-surface text-neutral lift-2 px-sm py-xs mb-xs rounded-md text-xs font-medium"
				>
					{offices[index].city}
				</span>
				<span class="text-primary-readable text-2xl">{@render mapPinIcon()}</span>
			</span>
		{/each}
	</div>
{/snippet}

{#snippet asideBlock(cols: boolean, onBrand = false)}
	{@const quiet = onBrand ? 'text-primary-contrast' : 'text-neutral/70'}
	{#if aside === 'channels'}
		<ul class={cols ? 'gen-items' : 'gap-lg flex flex-col'} data-cols="3">
			{#each channels as channel (channel.title)}
				<li class="gap-md flex items-start {cols ? `p-lg rounded-lg ${panel[tone]}` : ''}">
					<span
						class="grid size-10 shrink-0 place-items-center rounded-md text-lg {onBrand
							? 'bg-primary-contrast text-primary'
							: tile}"
						aria-hidden="true"
					>
						{@render channelIcons[channel.icon]()}
					</span>
					<span class="gap-xs flex flex-col">
						<span class="font-semibold">{channel.title}</span>
						<span class="text-sm text-pretty {quiet}">{channel.body}</span>
						<a
							href="mailto:{channel.link}"
							class="text-sm font-medium underline-offset-4 hover:underline {onBrand
								? 'text-primary-contrast'
								: tone === 'tint'
									? 'text-neutral'
									: 'text-primary-readable'}"
						>
							{channel.link}
						</a>
					</span>
				</li>
			{/each}
		</ul>
	{:else if aside === 'offices'}
		<ul class={cols ? 'gen-items' : 'gap-lg flex flex-col'} data-cols="3">
			{#each offices as office (office.city)}
				<li
					class="gap-xs flex flex-col {cols
						? `p-lg rounded-lg ${panel[tone]}`
						: `ps-md border-s-2 ${onBrand ? 'border-primary-contrast' : 'border-primary/40'}`}"
				>
					<span class="font-semibold">{office.city}</span>
					<span class="text-sm {quiet}">{office.address}</span>
					<span class="font-mono text-xs {quiet}">{office.hours}</span>
				</li>
			{/each}
		</ul>
	{:else if aside === 'map'}
		<div class="gap-lg flex flex-col">
			{@render map(cols)}
			<!-- Three captions under the map; on a phone each office takes one line, city then address,
			     rather than three cramped columns of wrapped addresses. -->
			<ul class="gap-sm @min-[30rem]/section:gap-md grid @min-[30rem]/section:grid-cols-3">
				{#each offices as office (office.city)}
					<li
						class="gap-x-sm flex flex-wrap items-baseline @min-[30rem]/section:flex-col @min-[30rem]/section:items-start"
					>
						<span class="text-sm font-semibold">{office.city}</span>
						<span class="text-neutral/70 text-xs">{office.address}</span>
					</li>
				{/each}
			</ul>
		</div>
	{:else if aside === 'faq'}
		<Accordion items={contactFaqs} size={kit.step(0)} {density} headingLevel={3} />
	{:else}
		<div class="gap-lg flex flex-col {cols ? 'items-center text-center' : ''}">
			<figure class="gap-lg flex flex-col {cols ? 'items-center' : ''}">
				<blockquote class="text-lg font-medium tracking-tight text-pretty">
					“{proof.quote}”
				</blockquote>
				<figcaption class="gap-md flex items-center">
					<Avatar size={kit.step(0)} src={proof.portrait} name={proof.name} />
					<span class="flex flex-col text-start">
						<span class="text-sm font-semibold">{proof.name}</span>
						<span class="text-sm {quiet}">{proof.role}</span>
					</span>
				</figcaption>
			</figure>
			<span
				class="gap-x-lg gap-y-sm pt-md flex flex-wrap {cols ? 'justify-center' : ''} {onBrand
					? ''
					: 'border-neutral-muted border-t'}"
			>
				<span class="text-xs {quiet} w-full">Trusted by planning teams at</span>
				{#each proof.logos as logo (logo)}
					<span class="text-base font-semibold tracking-tight {quiet}">{logo}</span>
				{/each}
			</span>
		</div>
	{/if}
{/snippet}

{#snippet header(align: 'start' | 'center' = 'start', onBrand = false)}
	<SectionHeader
		{align}
		{onBrand}
		headline={params.headline as Headline}
		eyebrow={contactHeader.eyebrow}
		title={contactHeader.title}
		body={contactHeader.body}
	/>
{/snippet}

<SectionShell {tone} {density} label="Contact">
	{#if layout === 'split'}
		<div class="gen-grid items-start">
			<div
				class="gen-col gap-layout-md flex flex-col"
				style:--gen-span={5}
				style:--gen-start={formStart ? 8 : 1}
				style:--gen-row={1}
			>
				{@render header()}
				{@render asideBlock(false)}
			</div>
			<div
				class="gen-col"
				style:--gen-span={6}
				style:--gen-start={formStart ? 1 : 7}
				style:--gen-row={1}
			>
				{@render formCard()}
			</div>
		</div>
	{:else if layout === 'centered'}
		<div class="gen-flow items-center">
			{@render header('center')}
			<div class="w-full max-w-2xl">{@render formCard()}</div>
			<div class="w-full {aside === 'faq' || aside === 'proof' ? 'max-w-2xl' : ''}">
				{@render asideBlock(true)}
			</div>
		</div>
	{:else if layout === 'image'}
		<div class="gen-grid items-stretch">
			<div
				class="gen-col relative"
				style:--gen-span={5}
				style:--gen-start={formStart ? 8 : 1}
				style:--gen-row={1}
			>
				<div class="bg-surface-recessed relative h-full min-h-80 overflow-hidden rounded-lg">
					<img
						src={contactPhoto.src}
						alt={contactPhoto.alt}
						loading="lazy"
						class="absolute inset-0 size-full object-cover"
					/>
					{#if aside === 'proof'}
						<figure
							class="bg-surface text-neutral p-lg left-md right-md bottom-md gap-md absolute flex flex-col rounded-lg"
						>
							<blockquote class="text-base font-medium text-pretty">“{proof.quote}”</blockquote>
							<figcaption class="gap-md flex items-center">
								<Avatar size={kit.step(-1)} src={proof.portrait} name={proof.name} />
								<span class="flex flex-col">
									<span class="text-sm font-semibold">{proof.name}</span>
									<span class="text-neutral/70 text-xs">{proof.role}</span>
								</span>
							</figcaption>
						</figure>
					{/if}
				</div>
			</div>
			<div
				class="gen-col gap-layout-md flex flex-col"
				style:--gen-span={6}
				style:--gen-start={formStart ? 1 : 7}
				style:--gen-row={1}
			>
				{@render header()}
				{@render form()}
				{#if aside === 'channels'}
					<div class="border-neutral-muted pt-lg border-t">{@render asideBlock(false)}</div>
				{/if}
			</div>
		</div>
	{:else}
		<!-- One card, two panes: the story on a primary pane, the form beside it. -->
		<Card variant="solid" elevation={3} density="compact" class="overflow-hidden">
			<div class="gen-grid gap-0! @min-[48rem]/section:gap-0!">
				<div
					class="gen-col bg-primary text-primary-contrast p-xl @min-[48rem]/section:p-layout-md gap-layout-md flex flex-col rounded-md"
					style:--gen-span={5}
				>
					{@render header('start', true)}
					{@render asideBlock(false, true)}
				</div>
				<div
					class="gen-col p-xl @min-[48rem]/section:p-layout-md flex flex-col justify-center"
					style:--gen-span={7}
					style:--gen-start={6}
				>
					{@render form()}
				</div>
			</div>
		</Card>
	{/if}
</SectionShell>

<style>
	.map {
		background-image: radial-gradient(
			circle,
			color-mix(in oklab, var(--color-neutral) 18%, transparent) 1px,
			transparent 1.5px
		);
		background-size: 0.875rem 0.875rem;
	}
	.map-water {
		inset: auto -10% -30% 45%;
		height: 70%;
		border-radius: 50%;
		background: color-mix(in oklab, var(--color-primary) 14%, transparent);
	}
</style>
