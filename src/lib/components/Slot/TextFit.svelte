<script lang="ts">
	import type { Snippet } from 'svelte';
	import { useTextFit } from '$lib/utils/useTextFit.js';

	let {
		children,
		compact,
		compactTitle,
		class: className,
		baseline = false
	}: {
		children: Snippet;
		compact?: string;
		compactTitle?: string;
		class?: string;
		baseline?: boolean;
	} = $props();
	let tight = $state(false);
	const shortened = $derived(tight && !!compact);
	const measure = (node: HTMLElement) =>
		useTextFit(node, (next) => {
			tight = next;
		});
</script>

<span
	class="relative inline-flex min-w-0 justify-center overflow-clip {className ?? 'max-w-full'}"
	title={shortened ? compactTitle : undefined}
>
	<span
		class={['w-max shrink-0 whitespace-nowrap', baseline && 'origin-[50%_85%]']}
		class:invisible={shortened}
		{@attach measure}
	>
		{@render children()}
	</span>{#if shortened}
		<!-- Keep measuring the unabridged line so widening the container restores it. -->
		<span class="absolute inset-0 flex justify-center">
			<span class="w-max shrink-0 whitespace-nowrap" {@attach useTextFit}>{compact}</span>
		</span>
	{/if}
</span>
