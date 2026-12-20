<script lang="ts">
	import { untrack } from 'svelte';
	import { Card } from 'entasis/card';
	import { Theme } from 'entasis/theme';
	import {
		createRuntimeThemePlayground,
		type RuntimeThemePlaygroundSnapshot
	} from '../runtimeThemePlayground.svelte.js';
	import TokenControls from './TokenControls.svelte';

	let { saved }: { saved?: Partial<RuntimeThemePlaygroundSnapshot> } = $props();
	const playground = createRuntimeThemePlayground();
	untrack(() => playground.restore(saved ?? {}));
</script>

<Theme forcedTheme="light" designTokens={playground.designTokens} popover={playground.popover}>
	<TokenControls />
	<Card data-snapshot={JSON.stringify(playground.snapshot)}>Preview</Card>
</Theme>
