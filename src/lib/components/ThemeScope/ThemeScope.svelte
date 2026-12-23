<script lang="ts">
	import { radiusVariables } from '$lib/tailwind/scales.js';
	import { scopedRadiusVariables } from '../Theme/theme.componentTokens.js';
	import { getThemeScope, setThemeScope } from '../Theme/theme.scope.js';
	import type { ThemeScopeProps } from './themeScope.props.js';

	let {
		radius,
		density,
		as = 'div',
		ref = $bindable(null),
		class: className,
		style,
		children,
		...attributes
	}: ThemeScopeProps = $props();

	const outer = getThemeScope();
	// `initial` empties a corner token the theme pins on `html`, so the component falls back to the
	// radius scale, which is the scope's here.
	const own = $derived<Record<string, string>>({
		...(radius === undefined
			? {}
			: {
					...radiusVariables(radius),
					...Object.fromEntries(scopedRadiusVariables.map((name) => [name, 'initial']))
				}),
		...(density === undefined ? {} : { '--default-density': density })
	});
	setThemeScope({
		get density() {
			return density ?? outer?.density;
		},
		get variables() {
			return { ...outer?.variables, ...own };
		}
	});

	const css = $derived(
		[style, ...Object.entries(own).map(([name, value]) => `${name}:${value}`)]
			.filter(Boolean)
			.join(';')
	);
</script>

<svelte:element
	this={as}
	bind:this={ref}
	data-slot="theme-scope"
	class={className}
	style={css || undefined}
	{...attributes}
>
	{@render children()}
</svelte:element>
