<script lang="ts">
	// Harness for `useDirection.browser.test.ts`: a page whose I18n sets the direction of the document,
	// with a MiniCalendar, whose chevrons point outward.
	import I18n from '../i18n/I18n.svelte';
	import MiniCalendar from '../components/MiniCalendar/MiniCalendar.svelte';

	let { dir }: { dir: 'ltr' | 'rtl' } = $props();
</script>

<I18n {dir}><MiniCalendar /></I18n>
