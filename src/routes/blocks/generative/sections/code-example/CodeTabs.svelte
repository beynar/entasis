<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from 'entasis/button';
	import { Chip } from 'entasis/chip';
	import { Code } from 'entasis/code';
	import { SegmentedControl } from 'entasis/segmented-control';
	import { Tabbar } from 'entasis/tabbar';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { arrowsClockwiseIcon } from 'entasis/icons/arrowsClockwise';
	import { codeIcon } from 'entasis/icons/code';
	import { shieldCheckIcon } from 'entasis/icons/shieldCheck';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import CodeScope from './CodeScope.svelte';
	import CopyButton from './CopyButton.svelte';
	import {
		apiPoints,
		bothProtocols,
		languageSnippets,
		matrixSnippets,
		milestoneResponse,
		protocolSnippets,
		tabsHeader,
		webhookResponse
	} from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	const uid = $props.id();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const split = $derived(params.layout === 'split');
	const center = $derived(!split && params.align === 'center');
	const tabsMode = $derived(params.tabs as 'language' | 'protocol' | 'both');
	const windowChrome = $derived(params.chrome === 'window');
	const textCols = $derived(Number(params.textCols));
	const codeFirst = $derived(params.side === 'start');
	const pointIcons = [codeIcon, arrowsClockwiseIcon, shieldCheckIcon];

	let protocol = $state<(typeof bothProtocols)[number]>('REST');
	let chosen = $state(0);
	const snippets = $derived(
		tabsMode === 'language'
			? languageSnippets
			: tabsMode === 'protocol'
				? protocolSnippets
				: matrixSnippets[protocol]
	);
	const index = $derived(Math.min(chosen, snippets.length - 1));
	const active = $derived(snippets[index]);
	const webhook = $derived(
		(tabsMode === 'protocol' && active.label === 'Webhook') ||
			(tabsMode === 'both' && protocol === 'Webhooks')
	);
</script>

{#snippet tabbar()}
	<Tabbar
		id={uid}
		controlsPanels={(tab) => (tab === index ? `${uid}-panel-${tab}` : undefined)}
		label={tabsMode === 'protocol' ? 'Protocol' : 'Language'}
		items={snippets.map((snippet) => snippet.label)}
		value={active.label}
		onValueChange={({ value }) =>
			(chosen = Math.max(
				0,
				snippets.findIndex((snippet) => snippet.label === value)
			))}
		variant="underline"
		size={kit.step(-1)}
		color={kit.accent}
		scrollFade
		class="min-w-0"
	/>
{/snippet}

{#snippet frame()}
	<div
		class="bg-surface border-neutral-muted flex min-w-0 flex-col overflow-hidden rounded-lg border shadow-lg"
	>
		{#if windowChrome}
			<div
				class="border-neutral-muted bg-surface-raised px-md py-sm gap-md grid grid-cols-[1fr_auto_1fr] items-center border-b"
			>
				<span class="gap-xs flex" aria-hidden="true">
					<span class="bg-neutral/20 size-2.5 rounded-full"></span>
					<span class="bg-neutral/20 size-2.5 rounded-full"></span>
					<span class="bg-neutral/20 size-2.5 rounded-full"></span>
				</span>
				<span class="text-neutral/70 truncate font-mono text-xs">{active.file}</span>
				<span class="flex justify-end">
					{#if params.copy}<CopyButton text={active.code} size={kit.step(-1)} />{/if}
				</span>
			</div>
			<div class="border-neutral-muted px-sm border-b">{@render tabbar()}</div>
		{:else}
			<div
				class="border-neutral-muted bg-surface-raised ps-sm pe-sm gap-md flex items-center border-b"
			>
				<div class="min-w-0 flex-1">{@render tabbar()}</div>
				{#if params.copy}<CopyButton text={active.code} size={kit.step(-1)} />{/if}
			</div>
		{/if}
		<div
			id="{uid}-panel-{index}"
			role="tabpanel"
			aria-labelledby="{uid}-tab-{index}"
			class="@min-[48rem]/section:min-h-64"
		>
			<Code
				code={active.code}
				language={active.language}
				showHeader={false}
				copyable={false}
				showLineNumbers={windowChrome}
				class="my-0 rounded-none border-0"
			/>
		</div>
		{#if params.response}
			<div class="border-neutral-muted border-t">
				<div class="px-lg pt-md gap-sm flex items-center">
					<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase">
						{webhook ? 'Delivered payload' : 'Response'}
					</span>
					<Chip size="small" variant="soft" color="success">
						{webhook ? 'Signed' : '201 Created'}
					</Chip>
				</div>
				<Code
					code={webhook ? webhookResponse : milestoneResponse}
					language="json"
					showHeader={false}
					copyable={false}
					maxHeight="16rem"
					class="my-0 rounded-none border-0"
				/>
			</div>
		{/if}
	</div>
{/snippet}

{#snippet code()}
	<div class="gap-md flex min-w-0 flex-col">
		{#if tabsMode === 'both'}
			<div
				class="flex {center ? 'justify-center' : ''}"
				style:--segmented-fill={tone === 'muted' ? 'var(--color-surface)' : undefined}
			>
				<SegmentedControl
					label="Protocol"
					size={kit.size}
					items={bothProtocols.map((value) => ({ value, label: value }))}
					value={protocol}
					onValueChange={(value) => (protocol = value as (typeof bothProtocols)[number])}
				/>
			</div>
		{/if}
		{@render frame()}
	</div>
{/snippet}

{#snippet points(row: boolean)}
	<ul class={row ? 'gen-items' : 'gap-lg flex flex-col'} data-cols={row ? 3 : undefined}>
		{#each apiPoints as point, pointIndex (point.title)}
			<!-- The tile centres on the point title's first line (both set at text-base). -->
			<li class="gap-md flex items-start">
				<span
					class="mt-[calc((1lh_-_var(--spacing)_*_9)_/_2)] grid size-9 shrink-0 place-items-center rounded-md text-base *:size-3/5 {tone ===
					'tint'
						? 'bg-surface text-primary-muted-readable'
						: 'bg-primary-muted text-primary-muted-readable'}"
					aria-hidden="true"
				>
					{@render pointIcons[pointIndex]()}
				</span>
				<div class="gap-xs flex flex-col">
					<span class="text-base font-semibold">{point.title}</span>
					<span class="text-neutral/70 text-sm text-pretty">{point.body}</span>
				</div>
			</li>
		{/each}
	</ul>
{/snippet}

<SectionShell {tone} {density} label="API example">
	<CodeScope>
		{#if split}
			<div class="gen-grid items-center">
				<div
					class="gen-col gap-layout-md flex flex-col"
					style:--gen-span={textCols - 1}
					style:--gen-start={codeFirst ? 14 - textCols : 1}
					style:--gen-row={1}
				>
					<SectionHeader
						headline={params.headline as Headline}
						eyebrow={tabsHeader.eyebrow}
						title={tabsHeader.title}
						body={tabsHeader.body}
					/>
					{@render points(false)}
					<div class="gap-sm flex flex-wrap">
						<Button
							href={resolve('/blocks/generative')}
							size={kit.size}
							{...kit.action()}
							suffix={arrowRightIcon}
						>
							Read the docs
						</Button>
						<Button href={resolve('/blocks/generative')} size={kit.size} {...kit.quiet()}>
							Get an API key
						</Button>
					</div>
				</div>
				<div
					class="gen-col"
					style:--gen-span={12 - textCols}
					style:--gen-start={codeFirst ? 1 : textCols + 1}
					style:--gen-row={1}
				>
					{@render code()}
				</div>
			</div>
		{:else}
			<div class="gen-flow">
				<SectionHeader
					align={center ? 'center' : 'start'}
					headline={params.headline as Headline}
					eyebrow={tabsHeader.eyebrow}
					title={tabsHeader.title}
					body={tabsHeader.body}
				/>
				<!-- The points share the code's measure, so both edges of the block line up. -->
				<div class="gen-flow w-full max-w-4xl {center ? 'mx-auto' : ''}">
					{@render code()}
					{@render points(true)}
				</div>
			</div>
		{/if}
	</CodeScope>
</SectionShell>
