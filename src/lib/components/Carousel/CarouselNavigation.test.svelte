<script lang="ts">
	import Theme from '$lib/components/Theme/Theme.svelte';
	import Carousel from '$lib/components/Carousel/Carousel.svelte';
	let {
		dir = 'ltr',
		layout = 3,
		snapAlign = 'start',
		dragFree = false,
		gap = 20,
		partialDelta = 0,
		count = 9
	}: {
		dir?: 'ltr' | 'rtl';
		layout?: number;
		snapAlign?: 'start' | 'center' | 'end';
		dragFree?: boolean;
		gap?: number;
		partialDelta?: number;
		count?: number;
	} = $props();
</script>

<Theme>
	<div {dir} style="width: 660px; margin: 40px">
		<Carousel
			items={Array.from({ length: count }, (_, i) => i + 1)}
			{layout}
			{snapAlign}
			{dragFree}
			{partialDelta}
			gaps={gap}
			pagination={{ variant: 'dots' }}
		>
			{#snippet children({ item })}
				<div style="height: 80px;">
					<input aria-label={'Slide ' + item} value="abc" style="width: 100px" />
				</div>
			{/snippet}
		</Carousel>
	</div>
</Theme>
