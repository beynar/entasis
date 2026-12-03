<script lang="ts">
	import { compileThemeDesignTokens } from '$lib/components/Theme/theme.designTokens.js';
	import { useRuntimeThemePlayground } from '../../../runtimeThemePlayground.svelte.js';

	/**
	 * An inverse section flips its colour scheme with a `.dark` or `.light` class, but the docs'
	 * theme (a brand preset, the sliders) is compiled for `html[data-theme=…]`, so a flipped
	 * section fell back to the library's default palette for that scheme. This re-declares each
	 * scheme's tokens on the sections that flip to it, so an inverse band shows the current theme's
	 * dark (or light) side instead.
	 */
	const playground = useRuntimeThemePlayground();

	const css = $derived(
		compileThemeDesignTokens({
			designTokens: playground.designTokens,
			attribute: 'class',
			value: { light: 'gen-scope-light', dark: 'gen-scope-dark' }
		})
			.split('\n')
			.filter((block) => !block.startsWith('html{'))
			.join('\n')
			.replaceAll('html.gen-scope-light', '.gen-section.light')
			.replaceAll('html.gen-scope-dark', '.gen-section.dark')
	);
</script>

<svelte:head>
	{#if css}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- compiled from the docs' own theme tokens, never from user input -->
		{@html `<s${'tyle'}>${css}</s${'tyle'}>`}
	{/if}
</svelte:head>
