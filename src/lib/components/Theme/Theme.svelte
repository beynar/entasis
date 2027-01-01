<script
	lang="ts"
	generics="ThemeName extends string = string, T extends readonly ThemeName[] = readonly ThemeName[]"
>
	import BeforeHydratation from '../Utils/BeforeHydratation.svelte';
	import { Theme as SvelteTheme } from 'svelte-themes';
	import { ThemeState, loadThemeTransition } from './theme.state.svelte.js';
	import { compileThemeBlockingScript, compileViewportScript, disableAnimation } from './helper.js';
	import type { ThemeProps } from './theme.props.js';
	import { portal } from '$lib/attachments/portal.js';
	import { FLOATING_WINDOW_LAYER_Z_INDEX } from './theme.layers.js';
	import {
		compileThemeDesignTokens,
		resolveDefaultDensity,
		isThemeDensity,
		type ThemeDesignTokens
	} from './theme.designTokens.js';
	import type { Density } from '$lib/types/theme.js';
	import { mergeMotionTokens } from '$lib/tailwind/scales.js';
	import { REDUCED_MOTION_ATTRIBUTE, REDUCED_MOTION_QUERY } from '$lib/utils/motion.svelte.js';
	import { onMount, untrack } from 'svelte';
	import { beforePaint } from '$lib/utils/layoutPhase.js';
	import { DEV } from 'esm-env';
	import { createThemeMerge } from '$lib/utils/cva/merge.js';
	import { componentThemeSlots } from '$lib/generated/componentThemeSlots.js';
	import { installFocusHistory } from '$lib/utils/focusHistory.js';

	let {
		children,
		forcedTheme = undefined,
		transitionOnChange = true,
		systemTheme = true,
		syncColorScheme = true,
		storageKey = 'theme',
		themes,
		defaultTheme = systemTheme ? 'system' : 'light',
		attribute = 'data-theme',
		value = undefined,
		spinnerVariant = 'default',
		popover,
		designTokens,
		transition,
		colorScheme,
		reduceMotion,
		motion,
		components,
		classGroups,
		nonce,
		portalContainer,
		webmcp
	}: ThemeProps<T> = $props();

	const validatedDefaultTheme = (() => {
		const defaultThemes = ['light', 'dark'];
		const currentThemes = (themes && themes.length > 0 ? themes : defaultThemes) as string[];
		const finalThemes =
			systemTheme && !currentThemes.includes('system')
				? currentThemes.concat('system')
				: currentThemes;

		// If defaultTheme is not in the themes array, fall back to first theme
		return finalThemes.includes(defaultTheme) ? defaultTheme : finalThemes[0];
	})();
	const theme = new SvelteTheme({
		get forcedTheme() {
			return forcedTheme;
		},
		get themes() {
			const defaultThemes = ['light', 'dark'];
			const currentThemes = (themes && themes.length > 0 ? themes : defaultThemes) as string[];
			if (systemTheme && !currentThemes.includes('system')) {
				return currentThemes.concat('system');
			}
			return currentThemes;
		},
		// svelte-themes spells these `enableSystem` / `enableColorScheme`; entasis's prop
		// vocabulary bans the `enable` prefix, so the mapping lives here.
		get enableSystem() {
			return systemTheme;
		},

		get enableColorScheme() {
			return syncColorScheme;
		},
		get colorScheme() {
			return colorScheme;
		},

		get defaultTheme() {
			return validatedDefaultTheme;
		},
		get attribute() {
			return attribute;
		},
		get value() {
			return value;
		},
		get storageKey() {
			return storageKey;
		},
		// svelte-themes would inject its transition-suppressing style element without a nonce; the
		// effects below do that part with the Theme `nonce`, around the same DOM update.
		disableTransitionOnChange: false
	});

	// `transitionOnChange={false}` suppresses CSS transitions for the swap. The pre effect runs
	// before svelte-themes applies the resolved theme (its effect was created first, in the
	// constructor above) and the effect after it, so the style brackets the DOM update.
	let restoreTransitions: (() => void) | null = null;
	let shown: string | undefined;
	$effect.pre(() => {
		const next = theme.resolvedTheme;
		// The first theme is no swap: the blocking script has applied it. Suppressing transitions
		// there restyles the whole page twice while it mounts.
		const swaps = shown !== undefined && next !== shown;
		shown = next;
		if (!swaps) return;
		// `transitionOnChange` is read untracked: this effect must only re-run with a theme swap,
		// because only the post effect below (which follows `resolvedTheme` alone) releases the
		// style. Re-running on the prop would leave `*{transition:none!important}` in the head.
		untrack(() => {
			if (transitionOnChange) return;
			restoreTransitions?.();
			restoreTransitions = disableAnimation(nonce);
		});
	});
	$effect(() => {
		void theme.resolvedTheme;
		restoreTransitions?.();
		restoreTransitions = null;
	});

	// Resolve once per theme, including SSR. System mode uses light until the browser resolves it.
	const tokenDensity = $derived.by(() => {
		const name = theme.resolvedTheme ?? validatedDefaultTheme;
		const tokens = designTokens as Record<string, ThemeDesignTokens | undefined> | undefined;
		return resolveDefaultDensity(tokens?.[name === 'system' ? 'light' : name]);
	});
	// When spacing is set only at build time, the Tailwind plugin publishes its density on html.
	let baseDensity = $state<Density>('normal');
	$effect(() => {
		if (tokenDensity !== undefined) return;
		return beforePaint(() => {
			const density = getComputedStyle(document.documentElement)
				.getPropertyValue('--default-density')
				.trim();
			return () => {
				baseDensity = isThemeDensity(density) ? density : 'normal';
			};
		});
	});

	// One merge engine per configuration. No process-wide registration or SSR state.
	const classMerge = $derived(classGroups && createThemeMerge(classGroups));

	// Names are kebab-case (`button-group`), and `buttonGroup` is the same component.
	const componentThemes = $derived(
		components &&
			Object.fromEntries(
				Object.entries(components).map(([name, theme]) => [
					name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
					theme
				])
			)
	);

	if (DEV) {
		$effect(() => {
			for (const [key, theme] of Object.entries(componentThemes ?? {})) {
				const slots = componentThemeSlots[key];
				if (!Object.hasOwn(componentThemeSlots, key)) {
					console.warn(`[entasis] Unknown theme component "${key}".`);
					continue;
				}
				for (const slot of Object.keys(theme ?? {})) {
					if (slot !== 'override' && !slots.includes(slot))
						console.warn(
							`[entasis] Unknown theme part "${key}.${slot}". Available parts include ${slots.join(', ')}.`
						);
				}
			}
		});
	}

	const entasisTheme = new ThemeState(
		{
			get spinnerVariant() {
				return spinnerVariant;
			},
			get popover() {
				return popover;
			},
			get themeTransition() {
				return transition;
			},
			get reduceMotion() {
				return reduceMotion;
			},
			get motionTokens() {
				// The active theme's `designTokens.motion` block layers over the `motion` prop,
				// so `ThemeState.motion` matches the `--duration-*` / `--ease-*` the same theme
				// emits — one scale for CSS utilities and Svelte/WAAPI transitions alike.
				const resolved = theme.resolvedTheme;
				const themeMotion =
					resolved && designTokens
						? (designTokens as Record<string, ThemeDesignTokens | undefined>)[resolved]?.motion
						: undefined;
				return mergeMotionTokens(motion, themeMotion);
			},
			get classMerge() {
				return classMerge;
			},
			get componentThemes() {
				return componentThemes;
			},
			get nonce() {
				return nonce;
			},
			get portalContainer() {
				return portalContainer;
			},
			get webmcp() {
				return webmcp;
			},
			get defaultColor() {
				const resolved = theme.resolvedTheme;
				if (!resolved || !designTokens) return 'neutral';
				return (
					(designTokens as Record<string, ThemeDesignTokens | undefined>)[resolved]?.defaultColor ??
					'neutral'
				);
			},
			get defaultDensity() {
				return tokenDensity ?? baseDensity;
			},
			get selectedColor() {
				const resolved = theme.resolvedTheme;
				if (!resolved || !designTokens) return undefined;
				return (designTokens as Record<string, ThemeDesignTokens | undefined>)[resolved]
					?.selectedColor;
			},
			get designTokens() {
				return designTokens;
			}
		},
		theme
	);

	// Hosts registered from the browser only are not in the server markup, so they wait for
	// hydration to finish before they mount.
	let hydrated = $state(false);
	onMount(() => {
		hydrated = true;
	});

	// The transition code is loaded on demand; an app that sets one gets it ahead of the first
	// theme change.
	$effect(() => {
		if (transition) void loadThemeTransition();
	});

	// Remember where focus has been, so a dialog whose opener left the page (a menu item) can hand
	// focus to the last element that is still there.
	$effect(() => installFocusHistory(document));

	// Mirror the resolved preference onto <html> so CSS-only animations (Marquee, Code)
	// can honour it. The blocking script below sets it before hydration so a
	// reduced-motion user never sees a first frame of animation.
	$effect(() => {
		document.documentElement.toggleAttribute(
			REDUCED_MOTION_ATTRIBUTE,
			entasisTheme.preferReducesMotion
		);
		return () => document.documentElement.removeAttribute(REDUCED_MOTION_ATTRIBUTE);
	});
	const reduceMotionScript = $derived(/* js */ `(() => {
			if (${reduceMotion === undefined ? `window.matchMedia(${JSON.stringify(REDUCED_MOTION_QUERY)}).matches` : String(reduceMotion)})
				document.documentElement.setAttribute(${JSON.stringify(REDUCED_MOTION_ATTRIBUTE)}, '');
		})();`);

	const designTokenCss = $derived(
		compileThemeDesignTokens({
			designTokens,
			attribute,
			value,
			colorScheme,
			motion
		})
	);

	const themeScript = $derived(
		compileThemeBlockingScript({
			value,
			colorScheme,
			themes,
			validThemes: theme.themes,
			storageKey,
			systemTheme,
			syncColorScheme,
			forcedTheme,
			defaultTheme: validatedDefaultTheme,
			attribute,
			nonce
		})
	);
</script>

<BeforeHydratation
	immediate
	once
	scripts={[compileViewportScript(), reduceMotionScript]}
	css={[designTokenCss]}
	{nonce}
/>

<svelte:head>
	<!-- The blocking no-flash boot script, serialized by `compileThemeBlockingScript` from this
	     component's own props; it must reach `<head>` as a real `<script>` element, which is the
	     one thing Svelte markup cannot express. -->
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html themeScript}
</svelte:head>

<div
	{@attach portal()}
	{@attach entasisTheme.floatingWindows.layer}
	data-slot="floating-window-layer"
	class="pointer-events-none fixed inset-0"
	style:z-index={FLOATING_WINDOW_LAYER_Z_INDEX}
></div>

{@render children(entasisTheme)}

<!-- The dialog backdrop, the tooltip surface: each is brought by the component that needs it. -->
{#each entasisTheme.hosts as Host (Host)}
	<Host />
{/each}
{#if hydrated}
	{#each entasisTheme.clientHosts as Host (Host)}
		<Host />
	{/each}
{/if}

<style>
	:global(html[data-entasis-theme-transition]::view-transition-old(root)),
	:global(html[data-entasis-theme-transition]::view-transition-new(root)) {
		animation: none;
		mix-blend-mode: normal;
	}

	:global(html[data-entasis-theme-transition]::view-transition-old(root)) {
		z-index: 0;
	}

	:global(html[data-entasis-theme-transition]::view-transition-new(root)) {
		z-index: 1;
	}
</style>
