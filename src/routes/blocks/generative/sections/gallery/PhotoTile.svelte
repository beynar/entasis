<script lang="ts">
	import type { GalleryPhoto } from './copy.js';

	/**
	 * One gallery photo as a button that opens the viewer. The caption sits below the frame, on a
	 * panel of the section surface over the photo, or on that panel only while the tile is hovered
	 * or focused (always on touch screens, which have no hover).
	 */
	interface Props {
		photo: GalleryPhoto;
		caption: 'none' | 'below' | 'overlay' | 'hover';
		/** An aspect-ratio class, or `fill` to take the height the layout gives the tile. */
		frame: string;
		index: number;
		onOpen: () => void;
		/** A print: the photo sits in a raised border with its caption inside it (collages). */
		print?: boolean;
		/** Stack the caption below as title over place, so tiles of one height share two lines. */
		stack?: boolean;
		class?: string;
		style?: string;
	}

	let {
		photo,
		caption,
		frame,
		index,
		onOpen,
		print = false,
		stack = false,
		class: className = '',
		style
	}: Props = $props();
	const fill = $derived(frame === 'fill');
	const number = $derived(String(index + 1).padStart(2, '0'));
</script>

<figure
	class="group gap-sm m-0 flex min-w-0 flex-col {fill ? 'h-full' : ''} {print
		? 'bg-surface-raised p-sm lift-2 rounded-md'
		: ''} {className}"
	{style}
>
	<button
		type="button"
		class="focus-visible:outline-primary relative block w-full cursor-zoom-in overflow-hidden rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 {fill
			? 'min-h-0 flex-1'
			: frame} bg-surface-recessed"
		onclick={onOpen}
	>
		<img
			src={photo.src}
			alt={photo.alt}
			loading="lazy"
			class="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
		/>
		{#if caption === 'overlay' || caption === 'hover'}
			<span
				class="bg-surface text-neutral px-md py-sm bottom-sm gap-x-md absolute inset-x-[var(--space-sm)] flex flex-wrap items-baseline justify-between rounded-md text-start transition-opacity duration-300 motion-reduce:transition-none {caption ===
				'hover'
					? '[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100'
					: ''}"
			>
				<span class="min-w-0 text-sm font-medium">{photo.title}</span>
				<span class="text-neutral/70 text-xs">{photo.place}</span>
			</span>
		{/if}
	</button>
	{#if caption === 'below'}
		<figcaption
			class="gap-x-md flex {stack ? 'flex-col' : 'flex-wrap items-baseline justify-between'}"
		>
			<span class="gap-sm flex min-w-0 items-baseline">
				<span class="text-neutral/70 font-mono text-xs tabular-nums">{number}</span>
				<span class="text-sm font-medium">{photo.title}</span>
			</span>
			<span class="text-neutral/70 text-xs">{photo.place}</span>
		</figcaption>
	{/if}
</figure>
