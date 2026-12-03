<script lang="ts">
	import Theme from '$lib/components/Theme/Theme.svelte';
	import { borderBeam, type BorderBeamOptions } from './borderBeam.svelte.js';

	let {
		options = {},
		clip = false,
		height = 120,
		reduceMotion = false
	}: {
		options?: BorderBeamOptions;
		clip?: boolean;
		height?: number;
		reduceMotion?: boolean;
	} = $props();
</script>

<Theme {reduceMotion}>
	<div
		data-testid="host"
		class={clip ? 'overflow-hidden' : undefined}
		style="width: 240px; height: {height}px; margin: 40px; border: 2px solid gray; border-radius: 12px; color: white; background: #111;"
		{@attach borderBeam(options)}
	>
		Content
	</div>
</Theme>
