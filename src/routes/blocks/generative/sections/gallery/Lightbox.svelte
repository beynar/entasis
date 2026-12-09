<script lang="ts">
	import { Button } from 'entasis/button';
	import { Dialog } from 'entasis/dialog';
	import { arrowLeftIcon } from 'entasis/icons/arrowLeft';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { useSectionKit } from '../sectionKit.js';
	import type { GalleryPhoto } from './copy.js';

	/**
	 * The photo viewer every gallery opens: an Entasis Dialog with the picture at full width, its
	 * caption, and previous/next buttons (arrow keys too). Focus returns to the tile that opened it.
	 */
	interface Props {
		photos: GalleryPhoto[];
		/** Index of the photo shown, or null when closed. */
		index: number | null;
		onIndexChange: (index: number | null) => void;
	}

	let { photos, index, onIndexChange }: Props = $props();
	const kit = useSectionKit();

	const open = $derived(index !== null);
	const current = $derived(index === null ? null : photos[index]);
	const step = (offset: number) => {
		if (index === null) return;
		onIndexChange((index + offset + photos.length) % photos.length);
	};
</script>

<Dialog
	size="large"
	{open}
	onOpenChange={(next) => {
		if (!next) onIndexChange(null);
	}}
	title={current?.title ?? 'Photo'}
	description={current ? `${current.place} · ${(index ?? 0) + 1} of ${photos.length}` : undefined}
>
	{#if current}
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
		<figure
			class="gap-md flex flex-col"
			onkeydown={(event) => {
				if (event.key === 'ArrowRight') step(1);
				if (event.key === 'ArrowLeft') step(-1);
			}}
		>
			<div class="bg-surface-recessed aspect-3/2 overflow-hidden rounded-md">
				<img src={current.src} alt={current.alt} class="size-full object-cover" />
			</div>
			<figcaption class="gap-md flex items-center justify-between">
				<span class="text-neutral/70 text-sm">{current.alt}</span>
				<span class="gap-sm flex shrink-0">
					<Button
						size={kit.step(-1)}
						{...kit.quiet()}
						squared
						label="Previous photo"
						onclick={() => step(-1)}
					>
						{@render arrowLeftIcon()}
					</Button>
					<Button
						size={kit.step(-1)}
						{...kit.quiet()}
						squared
						label="Next photo"
						onclick={() => step(1)}
					>
						{@render arrowRightIcon()}
					</Button>
				</span>
			</figcaption>
		</figure>
	{/if}
</Dialog>
