<script lang="ts">
	import { resolveLink } from './appNavigation.js';
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import Tabbar from '$lib/components/Tabbar/Tabbar.svelte';
	import { componentInventory } from '$lib/generated/componentContract.js';
	import { Code } from '$lib/components/Code/index.js';
	import PropsTable from './PropsTable.svelte';
	import StructureSchema from './StructureSchema.svelte';
	import ThemeSchema from './ThemeSchema.svelte';

	let {
		title,
		subtitle,
		component,
		requires,
		relatedComponents = [],
		features,
		children,
		examples
	}: {
		title: string;
		subtitle?: string;
		/** Optional peer dependencies this component needs, as the exact install command. */
		requires?: string;
		/** Component key for the props table + structure schema (e.g. "Button"). */
		component?: string;
		/** Secondary public components documented on the same package page. */
		relatedComponents?: string[];
		/** 2-6 highlights: accessibility, underlying library, ergonomics. */
		/** Plain strings are informational; `{ label, test }` chips are verified by the named test. */
		features?: (string | { label: string; test: string })[];
		/** Usage tab: a simple demo of the component. */
		children: Snippet;
		/** Examples tab: every meaningful variation. */
		examples?: Snippet;
	} = $props();

	const tabs = ['Usage', 'Examples', 'Structure'];
	let tabValue = $state('Usage');
	const contractEntry = $derived(
		componentInventory.find((entry) => entry.docs.some((doc) => doc.route === page.url.pathname))
	);
	const relatedEntries = $derived(
		(contractEntry?.relatedComponents ?? [])
			.map((id) =>
				componentInventory.find(
					(entry) => entry.id === id || entry.docs.some((doc) => doc.id === id)
				)
			)
			.map((entry) => entry?.docs[0])
			.filter((entry) => entry !== undefined)
	);
</script>

<svelte:head>
	<title>{title} · entasis</title>
</svelte:head>

<article class="mx-auto w-full max-w-6xl">
	<header class="mb-4 sm:mb-6">
		<h1 class="text-neutral text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
		{#if subtitle}
			<p class="text-neutral/70 mt-1 text-sm sm:mt-2 sm:text-base">{subtitle}</p>
		{/if}
	</header>

	{#if requires}
		<section
			class="border-neutral-muted bg-surface mb-6 rounded-md border p-3 sm:mb-8 sm:p-4"
			aria-label="Requires"
		>
			<h2 class="text-neutral text-sm font-semibold">Requires</h2>
			<p class="text-neutral/70 mt-1 mb-3 text-sm">
				This component needs optional peer dependencies. Install them alongside <code>
					entasis
				</code>:
			</p>
			<Code code={requires} language="bash" />
		</section>
	{/if}

	{#if features && features.length}
		<!-- One row that scrolls sideways on phones, wrapping from sm up. -->
		<ul
			class="scrollbar -mx-4 mb-6 flex scrollbar-none gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:mb-8 sm:flex-wrap sm:gap-2 sm:overflow-visible sm:px-0"
		>
			{#each features as feature (typeof feature === 'string' ? feature : feature.test)}
				{@const verified = typeof feature !== 'string'}
				<li
					class="border-neutral-muted bg-surface text-neutral/80 inline-flex shrink-0 items-center gap-1.5 rounded-full border py-1 pr-3 pl-2 text-xs whitespace-nowrap sm:shrink sm:whitespace-normal"
					title={verified ? `Verified by test ${feature.test}` : undefined}
				>
					{#if verified}
						<svg
							class="text-primary-readable size-3.5 shrink-0"
							viewBox="0 0 20 20"
							fill="currentColor"
							aria-hidden="true"
						>
							<path
								fill-rule="evenodd"
								d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 0 1 1.4-1.4l3.8 3.8 6.8-6.8a1 1 0 0 1 1.4 0Z"
								clip-rule="evenodd"
							/>
						</svg>
					{:else}
						<span class="bg-neutral/40 size-1.5 shrink-0 rounded-full" aria-hidden="true"></span>
					{/if}
					{typeof feature === 'string' ? feature : feature.label}
				</li>
			{/each}
		</ul>
	{/if}

	<Tabbar items={tabs} bind:value={tabValue} />

	<div class="mt-4 sm:mt-8">
		{#if tabValue === 'Usage'}
			<div class="grid gap-6 sm:gap-10">
				{@render children()}
			</div>
			{#if component}
				<PropsTable {component} />
			{/if}
			{#each relatedComponents as relatedComponent (relatedComponent)}
				<section class="mt-12">
					<h2 class="text-neutral text-xl font-semibold">{relatedComponent}</h2>
					<PropsTable component={relatedComponent} />
				</section>
			{/each}
		{:else if tabValue === 'Examples'}
			{#if examples}
				<div class="grid gap-6 sm:gap-10">
					{@render examples()}
				</div>
			{:else}
				<p class="text-neutral/70 text-sm">No examples yet for this component.</p>
			{/if}
		{:else if component}
			<div class="grid gap-8">
				<StructureSchema {component} />
				<ThemeSchema {component} />
			</div>
		{:else}
			<p class="text-neutral/70 text-sm">No structural schema for this component.</p>
		{/if}
	</div>

	{#if relatedEntries.length}
		<nav class="border-neutral-muted mt-xl pt-xl border-t" aria-label="Related components">
			<h2 class="text-neutral text-lg font-semibold">Related components</h2>
			<div class="mt-sm gap-sm flex flex-wrap">
				{#each relatedEntries as entry (entry.id)}
					<a
						class="border-neutral-muted text-primary-readable hover:border-primary/50 px-md py-sm rounded-sm border text-sm font-medium"
						href={resolveLink(entry.route)}
					>
						{entry.label}
					</a>
				{/each}
			</div>
		</nav>
	{/if}
</article>
