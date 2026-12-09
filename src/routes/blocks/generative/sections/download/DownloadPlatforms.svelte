<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Code } from 'entasis/code';
	import { Tabbar } from 'entasis/tabbar';
	import { downloadSimpleIcon } from 'entasis/icons/downloadSimple';
	import { infoIcon } from 'entasis/icons/info';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import CodeScope from '../code-example/CodeScope.svelte';
	import { platforms, platformsHeader, previousVersions, release, type Platform } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	const uid = $props.id();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'grid' | 'matrix' | 'primary');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const center = $derived(params.align === 'center');
	const detail = $derived(params.detail as 'none' | 'requirements' | 'versions');
	const shown = $derived(platforms.slice(0, Number(params.platforms)));
	const lead = $derived(shown[0]);
	// Platform tiles step off what they sit on, like the integration marks.
	const tile = $derived(
		cards === 'solid'
			? 'bg-surface-recessed'
			: tone === 'tint' || cards === 'soft'
				? 'bg-surface'
				: 'bg-primary-muted text-primary-muted-readable'
	);
	const cellPad = $derived(
		density === 'compact' ? 'py-sm' : density === 'comfortable' ? 'py-lg' : 'py-md'
	);

	// Terminal installs: one per desktop platform shown.
	const installs = $derived(
		shown
			.filter((platform) => platform.id !== 'mobile')
			.map((platform) => ({ id: platform.id, ...platform.command, name: platform.name }))
	);
	let chosenInstall = $state('mac');
	const installIndex = $derived(
		Math.max(
			0,
			installs.findIndex((item) => item.id === chosenInstall)
		)
	);
</script>

{#snippet icon(platform: Platform, size: 'normal' | 'large')}
	<span
		class="grid shrink-0 place-items-center rounded-lg *:size-3/5 {size === 'large'
			? 'size-16'
			: 'size-12'} {tile}"
		aria-hidden="true"
	>
		{@render platform.icon()}
	</span>
{/snippet}

{#snippet detailLine(platform: Platform)}
	{#if detail === 'requirements'}
		<span class="text-neutral/70 text-sm text-balance">{platform.requirement}</span>
	{:else if detail === 'versions'}
		<span class="text-neutral/70 font-mono text-xs">
			v{release.version} · {platform.size} · {release.date}
		</span>
	{/if}
{/snippet}

{#snippet gridCard(platform: Platform, index: number)}
	<div class="gap-lg flex h-full flex-col {center ? 'items-center text-center' : ''}">
		{@render icon(platform, 'normal')}
		<div class="gap-xs flex flex-col">
			<h3 class="text-base font-semibold tracking-tight">{platform.name}</h3>
			{@render detailLine(platform)}
		</div>
		<div class="gap-sm mt-auto flex w-full flex-col {center ? 'items-center' : ''}">
			<Button
				href={resolve('/blocks/generative')}
				size={kit.size}
				fullWidth
				prefix={downloadSimpleIcon}
				{...index === 0 ? kit.action() : kit.quiet()}
			>
				{platform.cta}
			</Button>
			<span class="text-neutral/70 text-xs">
				Also: {#each platform.alternates as alternate, altIndex (alternate)}<a
						class="text-neutral underline-offset-4 hover:underline"
						href={resolve('/blocks/generative')}
					>
						{alternate}
					</a>{altIndex < platform.alternates.length - 1 ? ' · ' : ''}{/each}
			</span>
		</div>
	</div>
{/snippet}

{#snippet grid()}
	<ul class="gen-items" data-cols={shown.length}>
		{#each shown as platform, index (platform.id)}
			<li class="flex">
				{#if cards === 'ghost'}
					<div class="w-full">{@render gridCard(platform, index)}</div>
				{:else}
					<Card
						variant={cards}
						{density}
						class="w-full"
						elevation={index === 0 ? 2 : 1}
						theme={{ content: { base: 'flex flex-1 flex-col' } }}
					>
						{@render gridCard(platform, index)}
					</Card>
				{/if}
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet matrix()}
	<table class="w-full border-separate border-spacing-0 text-start text-sm">
		<caption class="sr-only">Meridian {release.version} downloads by platform</caption>
		<thead>
			<tr class="text-neutral/70 font-mono text-xs tracking-widest uppercase">
				<th scope="col" class="pb-sm pe-md text-start font-normal">Platform</th>
				<th scope="col" class="pb-sm px-md gen-mobile-hidden text-start font-normal">Version</th>
				<th scope="col" class="pb-sm px-md gen-mobile-hidden text-start font-normal">Size</th>
				{#if detail === 'requirements'}
					<th scope="col" class="pb-sm px-md gen-mobile-hidden text-start font-normal">Requires</th>
				{:else if detail === 'versions'}
					<th scope="col" class="pb-sm px-md gen-mobile-hidden text-start font-normal">Released</th>
				{/if}
				<th scope="col" class="pb-sm ps-md text-end font-normal">
					<span class="sr-only">Download</span>
				</th>
			</tr>
		</thead>
		<tbody>
			{#each shown as platform, index (platform.id)}
				<tr>
					<th
						scope="row"
						class="border-neutral-muted pe-md border-t text-start font-normal {cellPad}"
					>
						<span class="gap-md flex items-center">
							<span
								class="grid size-9 shrink-0 place-items-center rounded-md *:size-3/5 {tile}"
								aria-hidden="true"
							>
								{@render platform.icon()}
							</span>
							<span class="flex min-w-0 flex-col">
								<span class="font-semibold">{platform.name}</span>
								<span class="text-neutral/70 gen-mobile-hidden font-mono text-xs">
									{platform.file}
								</span>
								<span class="text-neutral/70 gen-desktop-hidden font-mono text-xs">
									v{release.version} · {platform.size}
								</span>
							</span>
						</span>
					</th>
					<td
						class="border-neutral-muted px-md gen-mobile-hidden border-t font-mono tabular-nums {cellPad}"
					>
						{release.version}
					</td>
					<td class="border-neutral-muted px-md gen-mobile-hidden border-t tabular-nums {cellPad}">
						{platform.size}
					</td>
					{#if detail === 'requirements'}
						<td
							class="border-neutral-muted px-md gen-mobile-hidden text-neutral/70 border-t text-sm text-pretty {cellPad}"
						>
							{platform.requirement}
						</td>
					{:else if detail === 'versions'}
						<td class="border-neutral-muted px-md gen-mobile-hidden border-t {cellPad}">
							{release.date}
						</td>
					{/if}
					<td class="border-neutral-muted ps-md border-t text-end {cellPad}">
						<Button
							href={resolve('/blocks/generative')}
							size={kit.step(-1)}
							prefix={downloadSimpleIcon}
							{...index === 0 ? kit.action() : kit.quiet()}
						>
							<span class="@max-[36rem]/section:sr-only">Download</span><span class="sr-only">
								for {platform.name}
							</span>
						</Button>
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/snippet}

{#snippet primary()}
	<div class="gap-layout-md flex flex-col {center ? 'items-center text-center' : 'items-start'}">
		<div class="gap-lg flex flex-col {center ? 'items-center' : 'items-start'}">
			{@render icon(lead, 'large')}
			<Button
				href={resolve('/blocks/generative')}
				size={kit.step(1)}
				prefix={downloadSimpleIcon}
				{...kit.action()}
			>
				{lead.cta}
			</Button>
			<!-- The file name keeps a line of its own, so a phone never splits it from its separator. -->
			<span
				class="text-neutral/70 flex flex-col font-mono text-xs {center
					? 'items-center'
					: 'items-start'}"
			>
				<span>v{release.version} · {lead.size}</span>
				<span>{lead.file}</span>
			</span>
			{#if detail === 'requirements'}
				<span class="text-neutral/70 gap-xs flex items-center text-sm">
					<span class="flex" aria-hidden="true">{@render infoIcon()}</span>{lead.requirement}
				</span>
			{/if}
		</div>
		{#if detail === 'versions'}
			<div class="gap-sm flex w-full max-w-md flex-col text-start">
				<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase">
					Previous versions
				</span>
				<ul class="flex flex-col">
					{#each previousVersions as version (version.version)}
						<li
							class="border-neutral-muted py-sm flex items-center justify-between border-t text-sm"
						>
							<span class="font-mono">v{version.version}</span>
							<span class="text-neutral/70">{version.date}</span>
							<a
								class="font-medium underline-offset-4 hover:underline"
								href={resolve('/blocks/generative')}
							>
								Notes<span class="sr-only"> for {version.version}</span>
							</a>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
		<div class="gap-sm flex flex-col {center ? 'items-center' : 'items-start'}">
			<span class="text-neutral/70 text-xs">Also available for</span>
			<div class="gap-sm flex flex-wrap {center ? 'justify-center' : ''}">
				{#each shown.slice(1) as platform (platform.id)}
					<Button
						href={resolve('/blocks/generative')}
						size={kit.size}
						prefix={platform.icon}
						{...kit.quiet()}
					>
						{platform.name}
					</Button>
				{/each}
			</div>
		</div>
	</div>
{/snippet}

{#snippet terminal()}
	<div class="gap-md flex w-full max-w-2xl flex-col {center ? 'mx-auto items-center' : ''}">
		<span class="text-neutral/70 text-sm">Or install from the terminal</span>
		<Tabbar
			id={uid}
			controlsPanels={(index) => (index === installIndex ? `${uid}-panel-${index}` : undefined)}
			label="Installer"
			items={installs.map((item) => ({ value: item.id, label: item.manager }))}
			value={installs[installIndex].id}
			onValueChange={({ value }) => (chosenInstall = value)}
			variant="pill"
			size={kit.step(-1)}
			color={kit.accent}
		/>
		<div
			id="{uid}-panel-{installIndex}"
			role="tabpanel"
			aria-labelledby="{uid}-tab-{installIndex}"
			class="w-full text-start"
		>
			<Code
				code={installs[installIndex].line}
				language="bash"
				title={installs[installIndex].name}
				class="my-0"
			/>
		</div>
	</div>
{/snippet}

<SectionShell {tone} {density} label="Download">
	<CodeScope>
		<div class="gen-flow">
			<SectionHeader
				align={center ? 'center' : 'start'}
				headline={params.headline as Headline}
				eyebrow={platformsHeader.eyebrow}
				title={platformsHeader.title}
				body={platformsHeader.body}
			/>
			{#if layout === 'grid'}
				{@render grid()}
			{:else if cards === 'ghost'}
				<div class="w-full">
					{#if layout === 'matrix'}{@render matrix()}{:else}{@render primary()}{/if}
				</div>
			{:else}
				<!-- A primary download is one column of content: its card keeps that measure instead of
				     spanning the section around an empty middle. -->
				<Card
					variant={cards}
					{density}
					elevation={2}
					class={layout === 'primary'
						? `w-full max-w-2xl ${center ? 'self-center' : 'self-start'}`
						: ''}
				>
					{#if layout === 'matrix'}{@render matrix()}{:else}{@render primary()}{/if}
				</Card>
			{/if}
			{#if params.snippet}{@render terminal()}{/if}
		</div>
	</CodeScope>
</SectionShell>
