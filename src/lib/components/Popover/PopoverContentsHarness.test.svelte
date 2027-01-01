<script lang="ts">
	import type { LazyModule } from '$lib/utils/lazyModule.svelte.js';
	import Theme from '../Theme/Theme.svelte';
	import Popover from './Popover.svelte';

	let {
		contents,
		mobileSheet = false,
		onAfterOpen
	}: { contents: LazyModule<string>; mobileSheet?: boolean; onAfterOpen?: () => void } = $props();
</script>

<Theme>
	<Popover {contents} {mobileSheet} {onAfterOpen} label="Panel" trigger={{ content: 'Open' }}>
		{contents.current}
	</Popover>
</Theme>
