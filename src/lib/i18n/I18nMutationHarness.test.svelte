<script lang="ts">
	import { untrack } from 'svelte';
	import { setI18n, useI18n } from './context.svelte.js';
	import { useScopedI18n } from './scoped.svelte.js';

	let { frozen = false }: { frozen?: boolean } = $props();

	const defaults = { previous: 'Previous' };
	const messages = $state({ previous: 'Initial' });
	setI18n(untrack(() => (frozen ? Object.freeze({ next: 'Suivant' }) : messages)));

	const scoped = $derived(useScopedI18n(defaults));
	const merged = $derived(frozen ? useI18n({ previous: 'Local' }) : null);

	export function mutate(next: string) {
		messages.previous = next;
	}
</script>

<span data-testid="mut-probe">
	{merged ? `${merged.previous}|${merged.next}` : scoped.previous}
</span>
