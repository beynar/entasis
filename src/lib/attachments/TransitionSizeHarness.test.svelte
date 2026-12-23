<script lang="ts">
	import { untrack } from 'svelte';
	import Theme from '$lib/components/Theme/Theme.svelte';
	import { transitionSize, type TransitionSizeOptions } from './transitionSize.js';

	let {
		options = { duration: 200 },
		mode = 'if',
		reduceMotion = false,
		style = '',
		outer = '',
		startSecond = false
	}: {
		options?: TransitionSizeOptions;
		/** How the second content takes over: a block swap, the `hidden` attribute, or a style. */
		mode?: 'if' | 'hidden' | 'style';
		reduceMotion?: boolean;
		style?: string;
		outer?: string;
		startSecond?: boolean;
	} = $props();
	// Its own state: switching the content leaves the attachment in place, as in an app.
	let second = $state(untrack(() => startSecond));
</script>

<Theme {reduceMotion}>
	<button onclick={() => (second = !second)}>Switch</button>
	<div style={outer}>
		<div data-testid="box" {style} {@attach transitionSize(options)}>
			{#if mode === 'if'}
				{#if second}
					<div data-testid="content" style="height: 240px; width: 300px">Second</div>
				{:else}
					<div data-testid="content" style="height: 80px; width: 120px">First</div>
				{/if}
				<span data-testid="note"></span>
			{:else if mode === 'hidden'}
				<div style="height: 80px" hidden={second}>First</div>
				<div style="height: 240px" hidden={!second}>Second</div>
			{:else}
				<div data-testid="content" style="height: {second ? 240 : 80}px">Loads late</div>
			{/if}
		</div>
	</div>
</Theme>
