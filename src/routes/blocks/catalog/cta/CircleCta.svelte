<script lang="ts">
	import { Button } from 'entasis/button';
	import { Chip } from 'entasis/chip';
	import { Heading } from 'entasis/heading';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
</script>

<section
	class="gap-xl bg-surface-recessed p-xl relative isolate flex min-h-96 flex-col items-center justify-center overflow-hidden text-center"
>
	<div class="rings pointer-events-none absolute inset-0 -z-10" aria-hidden="true"></div>
	<Chip variant="outline">A small beginning</Chip><Heading
		as="h2"
		size="h1"
		weight="bold"
		class="max-w-2xl"
	>
		Make something worth coming back to.
	</Heading>
	<p class="text-neutral/70 max-w-lg">
		Thoughtful components for the moments that turn a useful product into a great experience.
	</p>
	<Button href="/blocks" size="large" suffix={arrowRightIcon}>Find your starting point</Button>
</section>

<style>
	.rings {
		background: repeating-radial-gradient(
			circle at center,
			transparent 0,
			transparent 62px,
			color-mix(in srgb, var(--color-primary) 13%, transparent) 63px,
			transparent 64px
		);
		mask-image: linear-gradient(transparent, black);
	}
</style>
