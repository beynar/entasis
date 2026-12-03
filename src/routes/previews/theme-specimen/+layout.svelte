<script lang="ts">
	// Lab pages: a floating bar to switch the brand preset and the colour scheme, and to show the
	// reference the judges compared each preset with: the real library rendered with the same
	// composition, captured in a 1280px wide window. The bar drives the docs playground state, so
	// the choice is kept in its cookie like the footer Theme popover.
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { SegmentedControl } from 'entasis/segmented-control';
	import { themeBrandPresetNames, themeBrandPresets, useTheme } from 'entasis/theme';
	import type { ThemeBrandPresetName } from 'entasis/theme';
	import { useRuntimeThemePlayground } from '../../runtimeThemePlayground.svelte.js';
	import cloudflareDark from './refs/cloudflare-kumo-dark.png';
	import cloudflareLight from './refs/cloudflare-kumo-light.png';
	import linearDark from './refs/linear-login-dark.png';
	import linearLight from './refs/linear-login-light.png';
	import shopifyLight from './refs/shopify-polaris-light.png';
	import vercelDark from './refs/vercel-geist-dark.png';
	import vercelLight from './refs/vercel-geist-light.png';

	type Scheme = 'light' | 'dark';
	type Reference = { source: string; light?: string; dark?: string };

	// Which page each brand was judged on, and what it was judged against.
	const references: Record<string, Partial<Record<ThemeBrandPresetName, Reference>>> = {
		'/previews/theme-specimen': {
			shopify: { source: 'Polaris web components', light: shopifyLight },
			vercel: { source: 'Geist demos from vercel.com/geist', light: vercelLight, dark: vercelDark },
			cloudflare: {
				source: 'Kumo 2.19 with its shipped CSS',
				light: cloudflareLight,
				dark: cloudflareDark
			}
		},
		'/previews/theme-specimen/login': {
			linear: { source: 'linear.app/login', light: linearLight, dark: linearDark }
		}
	};

	let { children }: { children: Snippet } = $props();

	const playground = useRuntimeThemePlayground();
	const theme = useTheme();

	const brandItems = [
		{ value: 'default', label: 'Default' },
		...themeBrandPresetNames.map((name) => ({ value: name, label: themeBrandPresets[name].label }))
	];
	const schemeItems = [
		{ value: 'light', label: 'Light' },
		{ value: 'dark', label: 'Dark' }
	];
	const viewItems = [
		{ value: 'ours', label: 'Ours' },
		{ value: 'reference', label: 'Reference' },
		{ value: 'overlay', label: 'Overlay' }
	];

	let view = $state<'ours' | 'reference' | 'overlay'>('ours');

	const brand = $derived(playground.selectedBrand ?? 'default');
	const scheme = $derived<Scheme>(theme.resolvedTheme === 'dark' ? 'dark' : 'light');
	const reference = $derived(
		playground.selectedBrand
			? references[page.route.id ?? '']?.[playground.selectedBrand]
			: undefined
	);
	const image = $derived(reference?.[scheme]);
	const note = $derived.by(() => {
		if (!playground.selectedBrand) return 'Pick a brand to see its reference';
		const judgedOn = Object.entries(references).find(
			([, brands]) => brands[playground.selectedBrand!]
		);
		if (!reference) return judgedOn ? `Judged on ${judgedOn[0]}` : 'No reference';
		if (!image) return `${reference.source}: no ${scheme} reference`;
		return `Reference: ${reference.source}`;
	});

	const selectBrand = (value: string) => {
		if (value === 'default') playground.reset();
		else playground.applyBrand(value as ThemeBrandPresetName);
	};
</script>

{@render children()}

{#if image && view !== 'ours'}
	<div
		class={[
			'pointer-events-none fixed inset-0 z-40 overflow-hidden',
			view === 'reference' && 'bg-surface-canvas'
		]}
	>
		<img
			src={image}
			alt="{reference?.source} reference"
			width="1280"
			class="absolute top-0 max-w-none"
			style="left: 50%; translate: -640px 0; opacity: {view === 'overlay' ? 0.5 : 1}"
		/>
	</div>
{/if}

<div
	class="gap-sm p-sm raised-3 bg-surface-floating fixed z-50 flex flex-col items-end rounded-lg"
	style="inset-inline-end: 1rem; bottom: 1rem"
>
	<div class="gap-sm flex flex-wrap items-center justify-end">
		<SegmentedControl
			items={brandItems}
			value={brand}
			onValueChange={(value) => selectBrand(String(value))}
			size="small"
		/>
		<SegmentedControl
			items={schemeItems}
			value={scheme}
			onValueChange={(value) => (theme.theme = String(value))}
			size="small"
		/>
	</div>
	<div class="gap-sm flex items-center">
		<span class="text-neutral/70 text-xs">{note}</span>
		<SegmentedControl
			items={viewItems}
			value={view}
			onValueChange={(value) => (view = value as typeof view)}
			size="small"
			disabled={!image}
		/>
	</div>
</div>
