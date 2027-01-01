<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = { loadingMap: en.loadingMap };
</script>

<script lang="ts">
	import Skeleton from '../Skeleton/Skeleton.svelte';

	const t = $derived(useScopedI18n(I18N));
</script>

<div
	data-slot="map-skeleton"
	role="status"
	aria-label={t.loadingMap}
	class="pointer-events-none absolute inset-0 z-10"
>
	<Skeleton class="h-full w-full rounded-none" />
</div>
