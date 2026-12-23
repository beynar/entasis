<script lang="ts">
	// Harness for `popover.outOfSight.browser.test.ts`: something open near an edge of the page or
	// of a scroll container (`shell`, sized like an app shell on `--window-height`), whose trigger
	// the test puts out of sight. A popover holds a text field; an Autocomplete is one, with its
	// list in a panel.
	import Autocomplete from '../Form/Autocomplete/Autocomplete.svelte';
	import Theme from '../Theme/Theme.svelte';
	import Popover from './Popover.svelte';

	let {
		kind,
		top,
		shell
	}: { kind: 'popover' | 'morph' | 'autocomplete'; top: number; shell?: number } = $props();
</script>

<Theme reduceMotion>
	<div
		data-testid="shell"
		style={shell
			? `position: fixed; inset: 0 0 auto; height: ${shell}px; overflow: auto`
			: 'display: contents'}
	>
		<div style="position: absolute; top: {top}px; left: 40px; width: 200px">
			{#if kind === 'autocomplete'}
				<Autocomplete label="City" items={['Lyon', 'Lille', 'Lens']} />
			{:else}
				<Popover
					morph={kind === 'morph'}
					position="top-start"
					lockScroll={false}
					label="Panel"
					trigger={{ content: 'Open' }}
				>
					<div style="width: 200px; height: 100px">
						<button type="button">Inside</button>
						<input aria-label="Field" />
					</div>
				</Popover>
			{/if}
		</div>
		<div style="height: 4000px"></div>
	</div>
</Theme>
