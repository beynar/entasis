<!--
	Hands a menu the contexts its editor sees: edytor mounts the menus in its overlay with
	`mount()`, which starts a new component tree with none.
-->
<script lang="ts">
	import { setContext, untrack, type Snippet } from 'svelte';

	let { contexts, children }: { contexts: Map<unknown, unknown>; children: Snippet } = $props();

	for (const [key, value] of untrack(() => contexts)) setContext(key, value);
</script>

{@render children()}
