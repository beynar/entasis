<script lang="ts">
	// A carousel and a plain grid placed under the same heading, side by side in one page, so a
	// browser test can compare where each one's first item starts, and measure the footer row and
	// the progress track against the band the carousel sits on.
	import Carousel from './Carousel.svelte';
	import type { CarouselProps } from './carousel.props.js';
	import type { CarouselState } from './carousel.state.svelte.js';

	type Props = {
		pagination?: CarouselProps['pagination'] | 'snippet';
		navigationButton?: CarouselProps['navigationButton'] | 'snippet';
		/** The colour scheme of the page, as a `.light` / `.dark` scope. */
		scheme?: 'light' | 'dark';
		/** The band the carousel sits on: a surface step, or the opposite scheme. */
		band?: 'surface' | 'recessed' | 'raised' | 'inverse';
		items?: number[];
	};

	let {
		pagination,
		navigationButton,
		scheme = 'light',
		band = 'surface',
		items = [1, 2, 3, 4, 5, 6]
	}: Props = $props();

	const bandClass = $derived(
		band === 'inverse'
			? `${scheme === 'light' ? 'dark' : 'light'} bg-surface`
			: band === 'recessed'
				? 'bg-surface-recessed'
				: band === 'raised'
					? 'bg-surface-raised'
					: 'bg-surface'
	);
</script>

{#snippet customPagination()}
	<div data-custom-pagination class="h-2 flex-1"></div>
{/snippet}

{#snippet customNavigation(
	carousel: CarouselState,
	attributes: { 'aria-controls': string; 'aria-label': string },
	direction: 'prev' | 'next'
)}
	<button
		data-custom-navigation={direction}
		disabled={direction === 'next' ? !carousel.canScrollNext : !carousel.canScrollPrev}
		class="size-8"
		{...attributes}
	></button>
{/snippet}

<div class="{scheme} bg-surface text-neutral" style="width: 640px; padding: 48px;">
	<section data-band class="{bandClass} gap-lg flex flex-col" style="padding: 24px;">
		<h2 data-heading="carousel">Latest stories</h2>
		<Carousel
			{items}
			layout={3}
			pagination={pagination === 'snippet' ? customPagination : pagination}
			navigationButton={navigationButton === 'snippet' ? customNavigation : navigationButton}
		>
			{#snippet children({ index })}
				<div data-slide={index} class="bg-surface-raised h-24 rounded-md shadow-lg">
					<button class="m-sm">Read story {index + 1}</button>
				</div>
			{/snippet}
		</Carousel>
		<p data-after="carousel">After the carousel</p>
	</section>
	<section class="gap-lg flex flex-col" style="padding: 24px;">
		<h2 data-heading="grid">Latest stories</h2>
		<div class="gap-md grid grid-cols-3">
			<div data-grid-item class="h-24 rounded-md shadow-lg"></div>
		</div>
	</section>
</div>
