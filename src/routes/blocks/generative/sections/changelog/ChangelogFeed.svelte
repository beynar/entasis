<script lang="ts">
	import { resolve } from '$app/paths';
	import { Avatar } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { Chip } from 'entasis/chip';
	import { TextInput } from 'entasis/text-input';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { envelopeSimpleIcon } from 'entasis/icons/envelopeSimple';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { photoOf } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import ReleaseVignette from './ReleaseVignette.svelte';
	import { changeKinds, changelogHeader, releases, type Release } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	const uid = $props.id();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'rail' | 'timeline' | 'aside' | 'simple');
	const media = $derived(params.media as 'none' | 'shot' | 'photo');
	const dots = $derived(params.tags === 'dots');
	const capture = $derived(params.capture === 'email');
	const entries = $derived(releases.slice(0, Number(params.entries)));
	const href = resolve('/blocks/generative');
	// Hairlines vanish on a tint band: entries are spaced there instead, and the timeline's line
	// takes a stronger neutral ink.
	const ruled = $derived(tone !== 'tint');
	const line = $derived(ruled ? 'bg-neutral-muted' : 'bg-neutral/30');
	// Each entry pads the same step above and below its rule; the first has nothing above it and
	// the last nothing below, so the section's own padding closes the feed.
	const step = $derived(
		density === 'compact' ? 'layout-md' : density === 'comfortable' ? 'layout-xl' : 'layout-lg'
	);
	const pads: Record<string, [string, string]> = {
		'layout-md': ['pt-layout-md', 'pb-layout-md'],
		'layout-lg': ['pt-layout-lg', 'pb-layout-lg'],
		'layout-xl': ['pt-layout-xl', 'pb-layout-xl']
	};
	const pad = (index: number) =>
		[index > 0 ? pads[step][0] : '', index < entries.length - 1 ? pads[step][1] : ''].join(' ');
	const dotInk: Record<string, string> = {
		success: 'bg-success',
		info: 'bg-info',
		warning: 'bg-warning'
	};
	const anchor = (release: Release) => `${uid}-v${release.version.replace('.', '-')}`;
	// A soft chip matches a tint band; there it takes a neutral outline, as the section header does.
	const chipVariant = $derived(tone === 'tint' && kit.chip === 'soft' ? 'outline' : kit.chip);
	const chipColor = $derived(tone === 'tint' && chipVariant === 'outline' ? 'neutral' : kit.accent);
	let submitted = $state(false);
	// Initials sit on a tinted disc so a byline reads as a person, not two loose letters.
	const fill = $derived({
		avatarInitials: {
			base:
				tone === 'tint' ? 'bg-surface text-neutral' : 'bg-primary-muted text-primary-muted-readable'
		}
	});
</script>

{#snippet version(release: Release)}
	<Chip size={kit.step(-1)} variant={chipVariant} color={chipColor}>v{release.version}</Chip>
{/snippet}

{#snippet when(release: Release)}
	<time datetime={release.date} class="text-neutral/70 font-mono text-xs tracking-wide uppercase">
		{release.dateLabel}
	</time>
{/snippet}

{#snippet picture(release: Release)}
	{#if media === 'shot'}
		<ReleaseVignette kind={release.vignette} {tone} />
	{:else if media === 'photo'}
		<div class="bg-surface-recessed relative aspect-[16/7] overflow-hidden rounded-lg">
			<img
				src={photoOf(release.photo.subject, release.photo.index)}
				alt=""
				aria-hidden="true"
				loading="lazy"
				class="absolute inset-0 size-full object-cover"
			/>
		</div>
	{/if}
{/snippet}

{#snippet changes(release: Release)}
	<ul class="gap-sm flex flex-col">
		{#each release.changes as change (change.text)}
			{@const kind = changeKinds[change.kind]}
			<li class="gap-md flex items-baseline text-sm">
				{#if dots}
					<span class="gap-sm inline-flex w-24 shrink-0 items-center font-medium">
						<span class="size-2 rounded-full {dotInk[kind.color]}" aria-hidden="true"></span>
						{kind.label}
					</span>
				{:else}
					<span class="w-24 shrink-0">
						<Chip size="small" variant="soft" color={kind.color}>{kind.label}</Chip>
					</span>
				{/if}
				<span class="text-pretty">{change.text}</span>
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet byline(release: Release)}
	{#if params.author}
		<div class="gap-sm flex items-center">
			<Avatar name={release.author} size={kit.step(-1)} theme={fill} />
			<span class="text-sm">
				<span class="font-medium">{release.author}</span>
				<span class="text-neutral/70">· {release.role}</span>
			</span>
		</div>
	{/if}
{/snippet}

{#snippet body(release: Release, meta: boolean)}
	<div class="gap-lg flex min-w-0 flex-col">
		{#if meta}
			<div class="gap-md flex flex-wrap items-center">
				{@render version(release)}{@render when(release)}
			</div>
		{/if}
		<div class="gap-sm flex flex-col">
			<h3 class="text-xl font-semibold tracking-tight text-balance">{release.title}</h3>
			<p class="text-neutral/70 max-w-2xl text-base text-pretty">{release.summary}</p>
		</div>
		{@render picture(release)}
		{@render changes(release)}
		{@render byline(release)}
	</div>
{/snippet}

{#snippet form(stacked: boolean)}
	<form
		class="gap-sm flex w-full flex-col {stacked ? '' : 'max-w-md'}"
		onsubmit={(event) => {
			event.preventDefault();
			submitted = true;
		}}
	>
		<div class="gap-sm flex {stacked ? 'flex-col' : ''}">
			<TextInput
				type="email"
				placeholder="you@company.com"
				prefix={envelopeSimpleIcon}
				size={kit.step(0)}
				class="min-w-0 flex-1"
				inputAttrs={{ 'aria-label': 'Email address', autocomplete: 'email' }}
			/>
			<Button type="submit" size={kit.step(0)} {...kit.action()}>Subscribe</Button>
		</div>
		<p role="status" class="text-neutral/70 text-xs">
			{submitted ? changelogHeader.captured : changelogHeader.capture}
		</p>
	</form>
{/snippet}

{#snippet header()}
	<!-- In the narrow column the control drops under the heading. -->
	<div
		class="gap-lg flex flex-col items-start {layout === 'simple'
			? ''
			: '@min-[48rem]/section:flex-row @min-[48rem]/section:items-end @min-[48rem]/section:justify-between'}"
	>
		<SectionHeader
			class="max-w-2xl"
			headline={params.headline as Headline}
			eyebrow={changelogHeader.eyebrow}
			title={changelogHeader.title}
			body={changelogHeader.body}
		/>
		{#if capture && layout !== 'aside'}
			{@render form(false)}
		{:else if !capture}
			<Button {href} size={kit.step(0)} suffix={arrowRightIcon} {...kit.quiet()}>
				{changelogHeader.more}
			</Button>
		{/if}
	</div>
{/snippet}

<SectionShell {tone} {density} label="Changelog" width={layout === 'simple' ? 'narrow' : 'content'}>
	<div class="gen-flow">
		{@render header()}
		{#if layout === 'rail'}
			<!-- The version and date hold a sticky rail while the release scrolls past; on a phone they
			     share one line, a step above the release rather than a section gap. -->
			<div class="flex flex-col">
				{#each entries as release, index (release.version)}
					<article
						class="gen-grid {pad(index)} {ruled && index > 0
							? 'border-neutral-muted border-t'
							: ''}"
						style:row-gap="var(--space-lg)"
					>
						<div class="gen-col" style:--gen-span={3}>
							<div
								class="gap-sm flex flex-wrap items-center @min-[48rem]/section:sticky @min-[48rem]/section:top-8 @min-[48rem]/section:flex-col @min-[48rem]/section:items-start"
							>
								{@render version(release)}
								{@render when(release)}
							</div>
						</div>
						<div class="gen-col" style:--gen-span={8} style:--gen-start={4}>
							{@render body(release, false)}
						</div>
					</article>
				{/each}
			</div>
		{:else if layout === 'timeline'}
			<ol class="relative flex flex-col">
				{#each entries as release, index (release.version)}
					<li class="gen-grid relative {index < entries.length - 1 ? 'pb-layout-lg' : ''}">
						<div class="gen-col hidden @min-[48rem]/section:block" style:--gen-span={2}>
							<div class="gap-xs pt-xs flex flex-col items-end text-end">
								{@render when(release)}
								<span class="text-sm font-semibold">v{release.version}</span>
							</div>
						</div>
						<div class="gen-col ps-layout-md relative" style:--gen-span={9} style:--gen-start={3}>
							<!-- The line runs down to the next release; the dot marks this one, its ring a
							     clear step from the copy. -->
							<span
								aria-hidden="true"
								class="absolute start-[5px] top-3 w-px {line}"
								style:bottom={index < entries.length - 1
									? 'calc(var(--layout-space-lg) * -1)'
									: '0'}
							></span>
							<span
								aria-hidden="true"
								class="bg-primary ring-primary-muted absolute start-0 top-1.5 size-[11px] rounded-full ring-4"
							></span>
							<div class="pb-md @min-[48rem]/section:hidden">
								<div class="gap-md flex items-center">
									{@render version(release)}{@render when(release)}
								</div>
							</div>
							{@render body(release, false)}
						</div>
					</li>
				{/each}
			</ol>
		{:else if layout === 'aside'}
			<div class="gen-grid items-start">
				<div class="gen-col flex flex-col" style:--gen-span={8}>
					{#each entries as release, index (release.version)}
						<article
							id={anchor(release)}
							class="scroll-mt-8 {pad(index)} {ruled && index > 0
								? 'border-neutral-muted border-t'
								: ''}"
						>
							{@render body(release, true)}
						</article>
					{/each}
				</div>
				<aside
					class="gen-col gap-xl flex flex-col @min-[48rem]/section:sticky @min-[48rem]/section:top-8"
					style:--gen-span={3}
					style:--gen-start={10}
					aria-label="Releases on this page"
				>
					<nav class="gap-md flex flex-col" aria-label="On this page">
						<span class="text-neutral/70 font-mono text-xs tracking-wide uppercase">
							On this page
						</span>
						<ul
							class="flex flex-col border-s {ruled ? 'border-neutral-muted' : 'border-neutral/30'}"
						>
							{#each entries as release, index (release.version)}
								<li>
									<a
										href="#{anchor(release)}"
										class="ps-md py-xs -ms-px flex flex-col border-s text-sm transition-colors {index ===
										0
											? 'border-primary font-medium'
											: 'text-neutral/70 hover:text-neutral border-transparent'}"
									>
										<span>v{release.version} · {release.title}</span>
										<span class="text-neutral/70 text-xs">{release.dateLabel}</span>
									</a>
								</li>
							{/each}
						</ul>
					</nav>
					{#if capture}
						<div class="gap-md flex flex-col">
							<span class="text-sm font-semibold">Get release notes by email</span>
							{@render form(true)}
						</div>
					{/if}
				</aside>
			</div>
		{:else}
			<div class="flex flex-col">
				{#each entries as release, index (release.version)}
					<article class="{pad(index)} {ruled && index > 0 ? 'border-neutral-muted border-t' : ''}">
						{@render body(release, true)}
					</article>
				{/each}
			</div>
		{/if}
	</div>
</SectionShell>
