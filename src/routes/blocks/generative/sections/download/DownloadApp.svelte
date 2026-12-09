<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { QRCode } from 'entasis/qr-code';
	import { Tabbar } from 'entasis/tabbar';
	import { appleLogoIconFill } from 'entasis/icons/appleLogo';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { googlePlayLogoIconFill } from 'entasis/icons/googlePlayLogo';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import CopyButton from '../code-example/CopyButton.svelte';
	import PhoneFrame from './PhoneFrame.svelte';
	import { appHeader, appSteps, packageManagers, terminalSession } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	const uid = $props.id();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const subject = $derived(params.subject as 'mobile' | 'cli');
	const split = $derived(params.layout === 'split');
	const media = $derived(params.media as 'phones' | 'qr' | 'terminal');
	const badges = $derived(params.stores === 'badges');
	const steps = $derived(params.steps === 3);
	const mediaFirst = $derived(params.mediaSide === 'start');
	const header = $derived(appHeader[subject]);
	const stepList = $derived(appSteps[subject]);

	let manager = $state(packageManagers[0].id);
	const managerIndex = $derived(
		Math.max(
			0,
			packageManagers.findIndex((item) => item.id === manager)
		)
	);
	const installLine = $derived(packageManagers[managerIndex].line);
	const stores = [
		{ id: 'apple', icon: appleLogoIconFill, over: 'Download on the', name: 'App Store' },
		{ id: 'google', icon: googlePlayLogoIconFill, over: 'Get it on', name: 'Google Play' }
	];
	// The step number and QR card step off the band they sit on.
	const raised = $derived(tone === 'tint' ? 'bg-surface' : 'bg-primary-muted');
</script>

{#snippet command(line: string)}
	<div
		class="bg-surface ring-neutral-muted ps-md pe-xs py-xs gap-sm flex w-full max-w-md items-center rounded-md text-start font-mono text-sm shadow-xs ring-1"
	>
		<span class="text-primary-readable" aria-hidden="true">$</span>
		<code class="min-w-0 flex-1 truncate">{line}</code>
		<CopyButton text={line} size={kit.step(-1)} />
	</div>
{/snippet}

{#snippet actions()}
	{#if subject === 'mobile'}
		{#if badges}
			<div class="gap-sm flex flex-wrap {split ? '' : 'justify-center'}">
				{#each stores as store (store.id)}
					<a
						href={resolve('/blocks/generative')}
						class="bg-neutral text-surface ps-md pe-lg py-xs gap-sm focus-visible:ring-primary inline-flex items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
					>
						<span class="flex text-2xl" aria-hidden="true">{@render store.icon()}</span>
						<span class="flex flex-col leading-tight">
							<span class="text-[0.625rem]">{store.over}</span>
							<span class="text-base font-semibold tracking-tight">{store.name}</span>
						</span>
					</a>
				{/each}
			</div>
		{:else}
			<div class="gap-sm flex flex-wrap {split ? '' : 'justify-center'}">
				<Button
					href={resolve('/blocks/generative')}
					size={kit.step(1)}
					{...kit.action()}
					prefix={appleLogoIconFill}
				>
					App Store
				</Button>
				<Button
					href={resolve('/blocks/generative')}
					size={kit.step(1)}
					{...kit.quiet()}
					prefix={googlePlayLogoIconFill}
				>
					Google Play
				</Button>
			</div>
		{/if}
	{:else if badges}
		<div class="gap-sm flex w-full flex-col {split ? 'items-start' : 'items-center'}">
			<Tabbar
				id={uid}
				controlsPanels={(index) => (index === managerIndex ? `${uid}-panel-${index}` : undefined)}
				label="Package manager"
				items={packageManagers.map((item) => item.id)}
				value={manager}
				onValueChange={({ value }) => (manager = value)}
				variant="pill"
				size={kit.step(-1)}
				color={kit.accent}
			/>
			<div
				id="{uid}-panel-{managerIndex}"
				role="tabpanel"
				aria-labelledby="{uid}-tab-{managerIndex}"
				class="flex w-full {split ? '' : 'justify-center'}"
			>
				{@render command(installLine)}
			</div>
		</div>
	{:else}
		<div class="gap-md flex w-full flex-col {split ? 'items-start' : 'items-center'}">
			{@render command(packageManagers[0].line)}
			<Button
				href={resolve('/blocks/generative')}
				size={kit.step(1)}
				{...kit.action()}
				suffix={arrowRightIcon}
			>
				Read the CLI docs
			</Button>
		</div>
	{/if}
{/snippet}

{#snippet stepsList(row: boolean)}
	<!-- Beside the media the steps read down the copy column; under a centred heading each step
	     centres on its column, the disc above its title, so the row sits on the heading's axis. -->
	<ol
		class={row ? 'gen-items w-full max-w-4xl' : 'gap-md flex flex-col'}
		data-cols={row ? 3 : undefined}
	>
		{#each stepList as step, index (step.title)}
			<li class={row ? 'gap-sm flex flex-col items-center' : 'gap-md flex items-start'}>
				<!-- Beside its text, the disc centres on the title's first line (both set at text-sm). -->
				<span
					class="text-primary-muted-readable grid size-8 shrink-0 place-items-center rounded-full font-mono text-sm font-semibold {raised} {row
						? ''
						: 'mt-[calc((1lh_-_var(--spacing)_*_8)_/_2)]'}"
					aria-hidden="true"
				>
					{index + 1}
				</span>
				<div class="flex flex-col">
					<span class="text-sm font-semibold">{step.title}</span>
					<span class="text-neutral/70 text-sm text-pretty {subject === 'cli' ? 'font-mono' : ''}">
						{step.body}
					</span>
				</div>
			</li>
		{/each}
	</ol>
{/snippet}

{#snippet terminal()}
	<div
		class="bg-surface border-neutral-muted w-full max-w-2xl overflow-hidden rounded-lg border text-start font-mono text-xs shadow-xl @min-[36rem]/section:text-sm"
		role="img"
		aria-label="A terminal session: meridian init signs in, lists the Q3 milestones, and moves Billing v2 to June 10."
	>
		<div
			class="border-neutral-muted bg-surface-raised px-md py-sm grid grid-cols-[1fr_auto_1fr] items-center border-b"
			aria-hidden="true"
		>
			<span class="gap-xs flex">
				<span class="bg-neutral/20 size-2.5 rounded-full"></span>
				<span class="bg-neutral/20 size-2.5 rounded-full"></span>
				<span class="bg-neutral/20 size-2.5 rounded-full"></span>
			</span>
			<span class="text-neutral/70 text-xs">zsh — meridian</span>
			<span></span>
		</div>
		<div class="p-lg gap-xs flex flex-col overflow-x-auto" aria-hidden="true">
			{#each terminalSession as line, index (index)}
				{#if line.kind === 'command'}
					<span class={index > 0 ? 'pt-sm' : ''}>
						<span class="text-primary-readable">~/northwind ❯</span>
						{line.text}
					</span>
				{:else if line.kind === 'ok'}
					<span class="text-success-readable">✓ <span class="text-neutral">{line.text}</span></span>
				{:else}
					<span class="text-neutral/70 whitespace-pre">{line.text}</span>
				{/if}
			{/each}
			<span>
				<span class="text-primary-readable">~/northwind ❯</span> <span class="cursor"></span>
			</span>
		</div>
	</div>
{/snippet}

{#snippet qrCard()}
	<Card
		variant="solid"
		elevation={3}
		density="compact"
		class="w-36 shrink-0 @min-[36rem]/section:w-44"
	>
		<div class="gap-sm flex flex-col items-center text-center">
			<span class="bg-surface p-xs rounded-md">
				<QRCode
					value="https://meridian.app/mobile"
					size="small"
					label="QR code linking to the Meridian app"
				/>
			</span>
			<span class="text-xs font-semibold">Scan to get the app</span>
		</div>
	</Card>
{/snippet}

{#snippet visual()}
	{#if media === 'terminal'}
		<div class="flex w-full justify-center">{@render terminal()}</div>
	{:else if media === 'phones'}
		<div class="py-lg flex items-start justify-center" aria-hidden="true">
			<!-- On a phone the front screen keeps the width its rows are set for, so no title truncates;
			     the digest behind it gives way. -->
			<PhoneFrame screen="digest" class="mt-layout-md w-40 -rotate-6 @min-[36rem]/section:w-52" />
			<PhoneFrame
				screen="today"
				class="relative -ms-14 w-52 rotate-3 @min-[36rem]/section:-ms-12 @min-[36rem]/section:w-56"
			/>
		</div>
	{:else}
		<div class="relative flex items-end justify-center">
			<PhoneFrame screen="today" class="w-48 @min-[36rem]/section:w-56" />
			<div class="mb-lg relative -ms-16">{@render qrCard()}</div>
		</div>
	{/if}
{/snippet}

<SectionShell {tone} {density} label="Download the app">
	{#if split}
		<div class="gen-grid items-center">
			<div
				class="gen-col gap-layout-md flex flex-col items-start"
				style:--gen-span={5}
				style:--gen-start={mediaFirst ? 8 : 1}
				style:--gen-row={1}
			>
				<SectionHeader
					headline={params.headline as Headline}
					eyebrow={header.eyebrow}
					title={header.title}
					body={header.body}
				/>
				{@render actions()}
				{#if steps}{@render stepsList(false)}{/if}
			</div>
			<div
				class="gen-col"
				style:--gen-span={6}
				style:--gen-start={mediaFirst ? 1 : 7}
				style:--gen-row={1}
			>
				{@render visual()}
			</div>
		</div>
	{:else}
		<div class="gen-flow items-center text-center">
			<SectionHeader
				align="center"
				headline={params.headline as Headline}
				eyebrow={header.eyebrow}
				title={header.title}
				body={header.body}
			/>
			{@render actions()}
			{#if steps}{@render stepsList(true)}{/if}
			{@render visual()}
		</div>
	{/if}
</SectionShell>

<style>
	.cursor {
		display: inline-block;
		width: 0.55em;
		height: 1.1em;
		vertical-align: text-bottom;
		background: currentColor;
		animation: blink 1.1s steps(1) infinite;
	}
	@keyframes blink {
		50% {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.cursor {
			animation: none;
		}
	}
</style>
