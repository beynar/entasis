<script lang="ts">
	import Theme from '../Theme/Theme.svelte';
	import { themeBrandPresets } from '../Theme/theme.brandPresets.js';
	import Popover from './Popover.svelte';

	let { side = 'bottom' }: { side?: 'left' | 'bottom' } = $props();
	const { light, dark } = themeBrandPresets.vercel;
</script>

<!-- With identical fills behind and inside the popup, only its shadow ring is visible. -->
<Theme
	forcedTheme={side === 'bottom' ? 'dark' : 'light'}
	designTokens={{ light, dark }}
	reduceMotion
>
	<div class="bg-surface flex h-screen justify-around pt-20">
		{#each ['triangle', 'rounded', 'tail'] as const as arrow (arrow)}
			<div>
				<Popover
					{arrow}
					open
					lockScroll={false}
					closeOnFocusOut={false}
					position={side}
					class={side === 'left' ? 'p-sm' : undefined}
					trigger={{ content: arrow }}
				>
					Hello
				</Popover>
			</div>
		{/each}
	</div>
</Theme>
