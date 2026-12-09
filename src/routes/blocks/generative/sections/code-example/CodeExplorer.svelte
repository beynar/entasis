<script lang="ts">
	import { Accordion } from 'entasis/accordion';
	import { Card } from 'entasis/card';
	import { Code } from 'entasis/code';
	import { SegmentedControl } from 'entasis/segmented-control';
	import { fileTsIcon } from 'entasis/icons/fileTs';
	import { folderOpenIcon } from 'entasis/icons/folderOpen';
	import { terminalWindowIcon } from 'entasis/icons/terminalWindow';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { useSectionKit } from '../sectionKit.js';
	import CodeScope from './CodeScope.svelte';
	import CopyButton from './CopyButton.svelte';
	import { explorerFiles, explorerHeader, operations, type Operation } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	const uid = $props.id();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'tree' | 'accordion' | 'modes');
	const cards = $derived(params.cards as 'ghost' | 'outline' | 'soft' | 'solid');
	const side = $derived(params.header === 'side');
	const center = $derived(!side && params.align === 'center');
	const output = $derived(params.preview === 'output');
	const lines = $derived(Boolean(params.lines));
	const count = $derived(Number(params.items));

	const files = $derived(explorerFiles.slice(0, count));
	const ops = $derived(operations.slice(0, count));
	let chosenFile = $state(explorerFiles[2].path);
	let chosenOp = $state(operations[0].id);
	const activeFile = $derived(files.find((file) => file.path === chosenFile) ?? files[0]);
	const activeOp = $derived(ops.find((op) => op.id === chosenOp) ?? ops[0]);

	// The tree reads top-down: each folder once, before the first file inside it.
	type TreeRow =
		| { kind: 'folder'; name: string; depth: number; key: string }
		| { kind: 'file'; file: (typeof explorerFiles)[number]; depth: number; key: string };
	const treeRows = $derived.by(() => {
		const rows: TreeRow[] = [];
		const seen: string[] = [];
		for (const file of files) {
			const parts = file.folder ? file.folder.split('/') : [];
			parts.forEach((part, depth) => {
				const path = parts.slice(0, depth + 1).join('/');
				if (!seen.includes(path)) {
					seen.push(path);
					rows.push({ kind: 'folder', name: part, depth, key: path });
				}
			});
			rows.push({ kind: 'file', file, depth: parts.length, key: file.path });
		}
		// Root files come first, as an editor sorts them.
		return [
			...rows.filter((row) => row.kind === 'file' && row.depth === 0),
			...rows.filter((row) => !(row.kind === 'file' && row.depth === 0))
		];
	});
	const accordionVariant = $derived(
		cards === 'outline' ? 'outline' : cards === 'solid' ? 'card' : 'classic'
	);
	const shortLabels: Record<string, string> = {
		create: 'Create',
		move: 'Move',
		decide: 'Decide',
		subscribe: 'Subscribe'
	};
</script>

{#snippet terminal(command: string, out: string[])}
	<div
		class="bg-surface-recessed p-md gap-xs flex flex-col rounded-md font-mono text-xs"
		role="group"
		aria-label="Output"
	>
		<span class="text-neutral/70 gap-sm flex items-center">
			<span class="flex" aria-hidden="true">{@render terminalWindowIcon()}</span>$ {command}
		</span>
		{#each out as line (line)}
			<span
				class={line.startsWith('✓')
					? 'text-success-readable'
					: line.startsWith('!')
						? 'text-warning-readable'
						: 'text-neutral'}
			>
				{line}
			</span>
		{/each}
	</div>
{/snippet}

{#snippet codeBox(code: string, language: string, file: string)}
	<div
		class="border-neutral-muted bg-surface flex min-w-0 flex-col overflow-hidden rounded-lg border"
	>
		<div
			class="border-neutral-muted bg-surface-raised ps-md pe-xs py-xs gap-md flex items-center justify-between border-b"
		>
			<span class="text-neutral/70 gap-sm flex min-w-0 items-center font-mono text-xs">
				<span class="flex" aria-hidden="true">{@render fileTsIcon()}</span>
				<span class="truncate">{file}</span>
			</span>
			<CopyButton text={code} size={kit.step(-1)} />
		</div>
		<Code
			{code}
			{language}
			showHeader={false}
			copyable={false}
			showLineNumbers={lines}
			class="my-0 rounded-none border-0"
		/>
	</div>
{/snippet}

{#snippet tree()}
	<div
		class="gap-md @min-[48rem]/section:gap-lg grid @min-[48rem]/section:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]"
	>
		<nav aria-label="Project files" class="gap-xs flex flex-col">
			<span class="text-neutral/70 px-sm pb-xs font-mono text-xs tracking-widest uppercase">
				meridian-sync
			</span>
			<ul class="flex flex-col">
				{#each treeRows as row (row.key)}
					<li style:padding-inline-start="{row.depth * 0.875}rem">
						{#if row.kind === 'folder'}
							<span class="text-neutral/70 gap-sm px-sm py-xs flex items-center font-mono text-xs">
								<span class="flex" aria-hidden="true">{@render folderOpenIcon()}</span>{row.name}
							</span>
						{:else}
							{@const current = row.file.path === activeFile.path}
							<button
								type="button"
								aria-pressed={current}
								aria-controls="{uid}-file"
								class="gap-sm px-sm py-xs focus-visible:ring-primary flex w-full items-center rounded-md text-start font-mono text-xs outline-none focus-visible:ring-2 {current
									? tone === 'tint' && cards === 'ghost'
										? 'bg-surface text-neutral font-semibold'
										: 'bg-primary-muted text-primary-muted-readable font-semibold'
									: 'text-neutral hover:bg-neutral/5'}"
								onclick={() => (chosenFile = row.file.path)}
							>
								<span class="flex" aria-hidden="true">{@render fileTsIcon()}</span>
								<span class="truncate">{row.file.name}</span>
							</button>
						{/if}
					</li>
				{/each}
			</ul>
		</nav>
		<div id="{uid}-file" class="gap-md flex min-w-0 flex-col" aria-live="polite">
			{@render codeBox(activeFile.code, activeFile.language, activeFile.path)}
			{#if output}{@render terminal(`meridian run ${activeFile.path}`, activeFile.output)}{/if}
		</div>
	</div>
{/snippet}

{#snippet accordionContent({ item }: { item: Operation })}
	<div class="gap-md pb-md flex flex-col">
		{@render codeBox(item.code, item.language, item.file)}
		{#if output}{@render terminal(`node ${item.file}`, item.output)}{/if}
	</div>
{/snippet}

{#snippet accordion()}
	<!-- The description sits inside the operation's heading: it keeps the body face, so a serif kit
	     sets only the title in its display cut. -->
	<Accordion
		items={ops.map((op) => ({ ...op, description: op.body }))}
		content={accordionContent}
		variant={accordionVariant}
		{density}
		size={kit.step(1)}
		headingLevel={3}
		defaultValue={[ops[0].id]}
		theme={{ description: { base: 'font-sans tracking-normal' } }}
	/>
{/snippet}

{#snippet modes()}
	<div class="gap-md flex flex-col">
		<div
			class="flex {center ? 'justify-center' : ''}"
			style:--segmented-fill={tone === 'muted' && cards === 'ghost'
				? 'var(--color-surface)'
				: undefined}
		>
			<SegmentedControl
				label="Operation"
				size={kit.size}
				class="@max-[36rem]/section:w-full"
				items={ops.map((op) => ({ value: op.id, label: shortLabels[op.id] }))}
				value={activeOp.id}
				onValueChange={(value) => (chosenOp = String(value))}
			/>
		</div>
		<div class="gap-md flex flex-col" aria-live="polite">
			<div class="gap-xs flex flex-col {center ? 'items-center text-center' : ''}">
				<h3 class="text-base font-semibold tracking-tight">{activeOp.title}</h3>
				<p class="text-neutral/70 text-sm text-pretty">{activeOp.body}</p>
			</div>
			{@render codeBox(activeOp.code, activeOp.language, activeOp.file)}
			{#if output}{@render terminal(`node ${activeOp.file}`, activeOp.output)}{/if}
		</div>
	</div>
{/snippet}

{#snippet body()}
	{#if layout === 'tree'}{@render tree()}{:else}{@render modes()}{/if}
{/snippet}

{#snippet explorer()}
	{#if layout === 'accordion'}
		{@render accordion()}
	{:else if cards === 'ghost'}
		{@render body()}
	{:else}
		<Card variant={cards} density={density === 'comfortable' ? 'normal' : 'compact'} elevation={2}>
			{@render body()}
		</Card>
	{/if}
{/snippet}

<SectionShell {tone} {density} label="SDK example">
	<CodeScope>
		{#if side}
			<div class="gen-grid">
				<div
					class="gen-col @min-[48rem]/section:top-layout-lg self-start @min-[48rem]/section:sticky"
					style:--gen-span={4}
				>
					<SectionHeader
						headline={params.headline as Headline}
						eyebrow={explorerHeader.eyebrow}
						title={explorerHeader.title}
						body={explorerHeader.body}
					/>
				</div>
				<div class="gen-col" style:--gen-span={7} style:--gen-start={6}>{@render explorer()}</div>
			</div>
		{:else}
			<div class="gen-flow">
				<SectionHeader
					align={center ? 'center' : 'start'}
					headline={params.headline as Headline}
					eyebrow={explorerHeader.eyebrow}
					title={explorerHeader.title}
					body={explorerHeader.body}
				/>
				<div class="w-full {layout === 'tree' ? '' : 'max-w-4xl'} {center ? 'mx-auto' : ''}">
					{@render explorer()}
				</div>
			</div>
		{/if}
	</CodeScope>
</SectionShell>
