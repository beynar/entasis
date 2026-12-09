<script lang="ts">
	import { AvatarGroup } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { Checkbox } from 'entasis/checkbox';
	import { TextInput } from 'entasis/text-input';
	import { checkCircleIcon } from 'entasis/icons/checkCircle';
	import { envelopeSimpleIcon } from 'entasis/icons/envelopeSimple';
	import { isOnColor, type Headline, type SectionDensity, type Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf, team } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { inlineCopy, perkList } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	const tone = $derived(params.tone as Tone);
	const onBrand = $derived(isOnColor(tone));
	const layout = $derived(params.layout as 'inline' | 'stacked' | 'band');
	const boxed = $derived(params.arrangement === 'boxed');
	const center = $derived(layout === 'stacked' && params.align === 'center');
	// A boxed band paints the whole strip as a panel; a boxed form paints the form alone.
	const bandPanel = $derived(layout === 'band' && boxed);
	const formPanel = $derived(layout !== 'band' && boxed);
	// Copy and form read the brand colour only where they sit on the section itself.
	const headerOnBrand = $derived(onBrand && !bandPanel);
	const formOnBrand = $derived(onBrand && !boxed);
	const quiet = $derived(formOnBrand ? 'text-primary-contrast' : 'text-neutral/70');
	// The panel steps one rung off the section surface it sits on.
	const panelSurface: Record<Tone, string> = {
		plain: 'bg-surface-recessed',
		muted: 'bg-surface',
		tint: 'bg-surface',
		inverse: 'bg-surface-recessed',
		brand: 'bg-surface'
	};
	// Beside the copy, the form ends on the content edge rather than a few pixels short of it.
	const edge = $derived(layout === 'inline' ? '@min-[48rem]/section:ms-auto' : '');
	const readers = team
		.slice(0, 4)
		.map((member, index) => ({ name: member.name, src: photoOf('portrait', index) }));
	let submitted = $state(false);
	// The checkbox’s own size plus the label gap: where its label starts.
	const boxStart = {
		small: 'calc(1rem + var(--space-md))',
		normal: 'calc(1.25rem + var(--space-md))',
		large: 'calc(1.5rem + var(--space-md))'
	};
</script>

{#snippet perks(centered: boolean, brand: boolean, column = false)}
	<!-- One line under a stacked form; a short column beside the form, where a row would orphan
	     its last perk. -->
	<!-- Centred, a row that wraps would centre each perk on its own line and stagger the ticks: on a
	     phone the perks stack as one centred block with a shared start edge. -->
	<ul
		class="gap-x-lg gap-y-sm flex text-sm {column
			? 'flex-col'
			: centered
				? 'mx-auto w-fit flex-col @min-[36rem]/section:w-auto @min-[36rem]/section:flex-row @min-[36rem]/section:flex-wrap @min-[36rem]/section:justify-center'
				: 'flex-wrap'}"
	>
		{#each perkList as perk (perk)}
			<li class="gap-sm flex items-center">
				<span class={brand ? '' : 'text-primary-readable'} aria-hidden="true">
					{@render checkCircleIcon()}
				</span>
				{perk}
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet signup()}
	<form
		class="gap-md flex w-full flex-col {center ? 'items-center text-center' : 'items-start'}"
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
			<Button type="submit" size={kit.step(1)} {...kit.action(formOnBrand)}>Subscribe</Button>
		</div>
		{#if submitted}
			<p role="status" class="text-sm font-medium">
				You’re on the list. Check your inbox to confirm.
			</p>
		{/if}
		{#if params.consent}
			<!-- The box sits flush with the field's edge and a small gap from its label, like the fine
			     print beside it, rather than on the indent a list of options takes. -->
			<div style:--checkbox-inset="0px" style:--checkbox-label-start={boxStart[kit.step(-1)]}>
				<Checkbox size={kit.step(-1)} label="I agree to receive emails from Meridian." />
			</div>
		{/if}
		{#if params.proof === 'avatars'}
			<div class="gap-md flex items-center">
				<AvatarGroup size={kit.stack(-1)} items={readers} />
				<span class="text-sm {quiet}">Join 12,000 readers</span>
			</div>
		{:else if params.proof === 'count'}
			<p class="text-sm {quiet}">
				<span class="font-semibold tabular-nums {formOnBrand ? '' : 'text-neutral'}">12,000</span>
				product people read it every Monday
			</p>
		{:else if !params.consent && !submitted}
			<p class="text-xs {quiet}">One email a week. Unsubscribe anytime.</p>
		{/if}
	</form>
{/snippet}

{#snippet form()}
	{#if formPanel}
		<div
			class="text-neutral p-xl @min-[48rem]/section:p-layout-md w-full max-w-md rounded-lg {edge} {panelSurface[
				tone
			]}"
		>
			{@render signup()}
		</div>
	{:else}
		<div class="w-full max-w-md {edge}">{@render signup()}</div>
	{/if}
{/snippet}

<SectionShell {tone} density={params.density as SectionDensity} label="Newsletter">
	{#if layout === 'band'}
		<!-- One strip: a mark, a short title and one line, then the form at the end of the row. -->
		<div
			class="gen-grid items-center {bandPanel
				? `text-neutral p-xl @min-[48rem]/section:p-layout-md rounded-lg ${panelSurface[tone]}`
				: 'border-neutral-muted py-xl border-y'}"
		>
			<div class="gen-col" style:--gen-span={7} style:--gen-row={1}>
				<div class="gap-lg flex items-start @min-[48rem]/section:items-center">
					<span
						class="grid size-12 shrink-0 place-items-center rounded-full text-xl {headerOnBrand
							? 'bg-primary-contrast text-primary'
							: 'bg-primary-muted text-primary-muted-readable'}"
						aria-hidden="true"
					>
						{@render envelopeSimpleIcon()}
					</span>
					<SectionHeader
						headline={params.headline as Headline}
						title={inlineCopy.bandTitle}
						body={inlineCopy.bandBody}
						onBrand={headerOnBrand}
						class="gap-sm"
					/>
				</div>
			</div>
			<div class="gen-col" style:--gen-span={5} style:--gen-start={8} style:--gen-row={1}>
				<div class="w-full">{@render signup()}</div>
			</div>
		</div>
	{:else if layout === 'inline'}
		<div class="gen-grid items-center">
			<div class="gen-col" style:--gen-span={6} style:--gen-row={1}>
				<SectionHeader
					headline={params.headline as Headline}
					title={inlineCopy.title}
					body={inlineCopy.body}
					{onBrand}
				>
					{#if params.perks}<div class="pt-sm">{@render perks(false, onBrand, true)}</div>{/if}
				</SectionHeader>
			</div>
			<div class="gen-col" style:--gen-span={5} style:--gen-start={8} style:--gen-row={1}>
				{@render form()}
			</div>
		</div>
	{:else}
		<SectionHeader
			align={center ? 'center' : 'start'}
			headline={params.headline as Headline}
			title={inlineCopy.title}
			body={inlineCopy.body}
			{onBrand}
		>
			<div class="pt-sm flex w-full {center ? 'justify-center' : ''}">
				{@render form()}
			</div>
			<!-- Perks run under the form at the content width, so three of them hold one line. -->
			{#if params.perks}{@render perks(center, onBrand)}{/if}
		</SectionHeader>
	{/if}
</SectionShell>
