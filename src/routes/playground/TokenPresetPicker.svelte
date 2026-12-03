<script lang="ts">
	import {
		themeBrandPresetNames,
		themeBrandPresets,
		type ThemeBrandPresetName
	} from '$lib/components/Theme/theme.brandPresets.js';
	import type { ThemeColorTokens } from '$lib/components/Theme/theme.colorTokens.js';
	import { useRuntimeThemePlayground } from '../runtimeThemePlayground.svelte.js';

	const playground = useRuntimeThemePlayground();
	const isDefault = $derived(playground.selectedPreset === 'balanced');
	const isCustom = $derived(!isDefault && !playground.selectedBrand);

	// A swatch strip read from the preset itself: page, card, hairline, text, accent and brand.
	const swatches = (name: ThemeBrandPresetName) => {
		const colors: ThemeColorTokens = themeBrandPresets[name].light.colors;
		const base = (role: unknown) =>
			typeof role === 'string' ? role : (role as { base?: string } | undefined)?.base;
		const neutral = colors.neutral;
		return [
			colors.surfaceCanvas ?? colors.surface,
			colors.surfaceRaised ?? colors.surface,
			typeof neutral === 'object' ? neutral.muted : undefined,
			base(neutral),
			base(colors.primary),
			base(colors.secondary)
		].filter(Boolean) as string[];
	};
	const fontName = (stack: string | undefined) =>
		stack?.split(',')[0]?.replaceAll(/["']/g, '').trim() ?? 'System';
</script>

<div class="gap-md grid">
	<div class="gap-lg flex items-center justify-between">
		<span class="text-sm font-medium">Presets</span>
		{#if isCustom}
			<span class="text-primary-readable text-xs font-medium">Custom</span>
		{/if}
	</div>
	<div class="gap-md grid grid-cols-2">
		<button
			type="button"
			aria-pressed={isDefault}
			class="state-layer border-neutral-muted gap-micro p-lg aria-pressed:border-primary aria-pressed:text-primary-readable grid min-w-0 rounded-md border text-left transition-colors"
			onclick={() => playground.reset()}
		>
			<strong class="text-sm">Default</strong>
			<span class="text-neutral/70 text-xs">The engine's own palette and scales.</span>
			<span class="mt-xs gap-sm text-neutral/70 flex items-center text-xs">Noto Sans</span>
		</button>
		{#each themeBrandPresetNames as name (name)}
			{@const preset = themeBrandPresets[name]}
			<button
				type="button"
				aria-pressed={playground.selectedBrand === name}
				class="state-layer border-neutral-muted gap-micro p-lg aria-pressed:border-primary aria-pressed:text-primary-readable grid min-w-0 rounded-md border text-left transition-colors"
				onclick={() => playground.applyBrand(name)}
			>
				<strong class="text-sm">{preset.label}</strong>
				<span class="text-neutral/70 text-xs">{preset.description}</span>
				<span class="mt-xs gap-sm flex items-center text-xs">
					<span class="border-neutral-muted flex overflow-hidden rounded-full border">
						{#each swatches(name) as color, index (index)}
							<span class="h-2.5 w-2" style:background={color}></span>
						{/each}
					</span>
					<span class="text-neutral/70 truncate">{fontName(preset.light.fonts?.sans)}</span>
				</span>
			</button>
		{/each}
	</div>
</div>
