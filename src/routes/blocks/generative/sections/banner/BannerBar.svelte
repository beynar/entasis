<script lang="ts">
	import { resolve } from '$app/paths';
	import { AvatarGroup } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { Chip } from 'entasis/chip';
	import { Countdown } from 'entasis/countdown';
	import { TextInput } from 'entasis/text-input';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { checkIcon } from 'entasis/icons/check';
	import { copyIcon } from 'entasis/icons/copy';
	import { xIcon } from 'entasis/icons/x';
	import type { SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import { bannerPeople, barCopy, promoCode, type BarContent } from './copy.js';

	/**
	 * A full-width announcement bar above (or under) the navbar: a release, an offer, a live
	 * session, a maintenance window or the app. It can lead with a badge or faces, count down to
	 * its moment, end on a link, a button, a code to copy or an email field, and be dismissed.
	 */
	let { params }: { params: Params } = $props();
	const kit = useSectionKit();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const content = $derived(params.content as BarContent);
	const copy = $derived(barCopy[content]);
	const centred = $derived(params.layout === 'centered');
	const onBrand = $derived(tone === 'brand');
	const href = resolve('/blocks/generative');
	const softInk = $derived(onBrand ? 'text-primary-contrast' : 'text-neutral/70');
	// The countdown runs to a fixed distance from the moment the bar mounts.
	const until = Date.now() + ((2 * 24 + 7) * 60 + 42) * 60_000;

	let dismissed = $state(false);
	let copied = $state(false);
	let subscribed = $state(false);

	async function copyCode() {
		try {
			await navigator.clipboard.writeText(promoCode);
		} catch {
			// Clipboard access can be refused; the code stays on screen to copy by hand.
		}
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}
	const pad = (value: number) => String(value).padStart(2, '0');
</script>

{#snippet badge()}
	{#if params.badge === 'new'}
		{#if onBrand}
			<span
				class="bg-primary-contrast text-primary px-sm py-micro shrink-0 rounded-full text-xs font-semibold"
			>
				New
			</span>
		{:else}
			<Chip size={kit.step(-1)} variant={kit.chip} color={kit.accent} class="shrink-0">New</Chip>
		{/if}
	{:else if params.badge === 'avatars'}
		<span class="gen-mobile-hidden shrink-0">
			<AvatarGroup size={kit.stack(-1)} items={bannerPeople} />
		</span>
		<!-- On a phone the faces give way to the content's icon, so the line still leads with one. -->
		<span
			class="gen-desktop-hidden shrink-0 {onBrand
				? 'text-primary-contrast'
				: 'text-primary-readable'}"
			aria-hidden="true"
		>
			{@render copy.icon()}
		</span>
	{:else}
		<span
			class="shrink-0 {onBrand ? 'text-primary-contrast' : 'text-primary-readable'}"
			aria-hidden="true"
		>
			{@render copy.icon()}
		</span>
	{/if}
{/snippet}

{#snippet clock()}
	{#if params.countdown}
		<span class="gap-sm gen-mobile-hidden inline-flex shrink-0 items-center text-xs">
			<span class={softInk}>{copy.countdown}</span>
			<Countdown {until}>
				{#snippet children({ days, hours, minutes, seconds })}
					<span class="gap-micro inline-flex items-center font-mono font-medium tabular-nums">
						{#each [[days, 'd'], [hours, 'h'], [minutes, 'm'], [seconds, 's']] as [value, unit] (unit)}
							<span
								class="px-xs py-micro rounded-sm {onBrand
									? 'border-primary-contrast/50 border'
									: 'bg-neutral/8'}"
							>
								{pad(Number(value))}{unit}
							</span>
						{/each}
					</span>
				{/snippet}
			</Countdown>
		</span>
	{/if}
{/snippet}

{#snippet action()}
	{#if params.action === 'link'}
		<a
			{href}
			class="gap-xs inline-flex shrink-0 items-center text-sm font-semibold underline-offset-4 hover:underline {onBrand
				? 'text-primary-contrast'
				: 'text-primary-readable'}"
		>
			{copy.link}<span aria-hidden="true">{@render arrowRightIcon()}</span>
		</a>
	{:else if params.action === 'button'}
		<Button {href} size={kit.step(-1)} {...kit.action(onBrand)} class="shrink-0">
			{copy.button}
		</Button>
	{:else if params.action === 'code'}
		<button
			type="button"
			onclick={copyCode}
			class="gap-sm px-sm inline-flex h-7 shrink-0 items-center rounded-md border border-dashed font-mono text-xs font-semibold tracking-wide transition-colors {onBrand
				? 'border-primary-contrast/60 hover:bg-primary-contrast/10'
				: 'border-neutral/40 hover:bg-surface-recessed'}"
		>
			{promoCode}
			<span aria-hidden="true">{@render (copied ? checkIcon : copyIcon)()}</span>
			<span class="sr-only" aria-live="polite">{copied ? 'Copied' : 'Copy code'}</span>
		</button>
	{:else if subscribed}
		<span
			class="text-sm font-medium {onBrand ? 'text-primary-contrast' : 'text-success-readable'}"
			role="status"
		>
			Done. Watch your inbox.
		</span>
	{:else}
		<form
			class="gap-sm flex shrink-0 items-center"
			onsubmit={(event) => {
				event.preventDefault();
				subscribed = true;
			}}
		>
			<TextInput
				type="email"
				placeholder="you@company.com"
				size={kit.step(-1)}
				class="gen-mobile-hidden w-52"
				required
				inputAttrs={{ 'aria-label': 'Work email' }}
			/>
			<Button type="submit" size={kit.step(-1)} {...kit.action(onBrand)}>{copy.email}</Button>
		</form>
	{/if}
{/snippet}

{#if !dismissed}
	<SectionShell {tone} {density} as="aside" label="Announcement" bar class="text-sm">
		<div
			class="gap-md relative flex items-center justify-between {centred
				? '@min-[48rem]/section:justify-center'
				: ''} {params.dismiss && centred ? '@min-[48rem]/section:px-xl' : ''}"
		>
			<div class="gap-sm flex min-w-0 items-center {centred ? '' : 'flex-1'}">
				{@render badge()}
				<p class="min-w-0 font-medium text-pretty">
					<span class="gen-mobile-hidden">{copy.text}</span>
					<span class="gen-desktop-hidden">{copy.short}</span>
				</p>
			</div>
			<div class="gap-md flex shrink-0 items-center">
				{@render clock()}
				{@render action()}
			</div>
			{#if params.dismiss}
				<button
					type="button"
					onclick={() => (dismissed = true)}
					class="grid size-7 shrink-0 place-items-center rounded-md transition-colors {centred
						? '@min-[48rem]/section:absolute @min-[48rem]/section:end-0 @min-[48rem]/section:top-1/2 @min-[48rem]/section:-translate-y-1/2'
						: ''} {onBrand
						? 'text-primary-contrast hover:bg-primary-contrast/15'
						: 'text-neutral/70 hover:bg-surface-recessed hover:text-neutral'}"
				>
					<span aria-hidden="true">{@render xIcon()}</span>
					<span class="sr-only">Dismiss announcement</span>
				</button>
			{/if}
		</div>
	</SectionShell>
{/if}
