<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';
	import { IMAGE_GALLERY_I18N } from './imageGallery.state.svelte.js';

	const I18N = {
		...IMAGE_GALLERY_I18N,
		closeImageGallery: en.closeImageGallery,
		nextImage: en.nextImage,
		openImageGallery: en.openImageGallery,
		previousImage: en.previousImage
	};
</script>

<script lang="ts">
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	// The stylesheets load through a JavaScript module, which keeps them out of the emitted declaration.
	import './imageGallery.styles.js';
	import Slot from '../Slot/Slot.svelte';
	import { ImageGalleryState } from './imageGallery.state.svelte.js';
	import type { ImageGalleryProps } from './imageGallery.props.js';
	import { easingBezierStrings } from '$lib/transitions/easingFunctions.js';
	import { useImageGalleryMotion, useImageGalleryTheme } from './imageGallery.theme.js';

	let {
		id: customId,
		defaultOpen = false,
		open = $bindable(),
		activeIndex = $bindable(0),
		imageSelector = 'img',
		disabled = false,
		zoomMargin = 32,
		closeOnClickOutside = true,
		closeOnEscape = true,
		lockScroll = true,
		buttonLabel,
		closeLabel,
		previousLabel,
		nextLabel,
		licenseKey = '0000-0000-000-0000',
		class: className,
		onOpenChange,
		onIndexChange,
		onAfterOpen,
		onAfterClose,
		theme,
		children,
		caption,
		...attachments
	}: ImageGalleryProps = $props();
	const openState = createBindableValue(
		() => open,
		(nextOpen) => (open = nextOpen),
		() => defaultOpen
	);

	const generatedId = $props.id();
	const id = $derived(customId || generatedId);
	const classes = $derived(useImageGalleryTheme(theme));
	const t = $derived(useScopedI18n(I18N));
	// Lightbox timing from `imageGalleryTheme.motion`, through the override ladder
	// (registry → `setImageGalleryTheme` → instance `theme.motion`).
	const resolveMotion = useImageGalleryMotion();
	const galleryMotion = $derived(resolveMotion(undefined, { motion: theme?.motion }).in);
	const transitionDuration = $derived(galleryMotion.duration ?? 0);
	const transitionEasing = $derived(easingBezierStrings[galleryMotion.easing ?? 'cubicOut']);
	const state = new ImageGalleryState({
		get imageSelector() {
			return imageSelector;
		},
		get isOpen() {
			return openState.value;
		},
		set isOpen(value) {
			openState.value = value;
		},
		get activeIndex() {
			return activeIndex;
		},
		set activeIndex(value) {
			activeIndex = value;
		},
		get disabled() {
			return disabled;
		},
		get zoomMargin() {
			return zoomMargin;
		},
		get transitionDuration() {
			return transitionDuration;
		},
		get transitionEasing() {
			return transitionEasing;
		},
		get closeOnClickOutside() {
			return closeOnClickOutside;
		},
		get closeOnEscape() {
			return closeOnEscape;
		},
		get lockScroll() {
			return lockScroll;
		},
		get buttonLabel() {
			return buttonLabel ?? t.openImageGallery;
		},
		get closeLabel() {
			return closeLabel ?? t.closeImageGallery;
		},
		get previousLabel() {
			return previousLabel ?? t.previousImage;
		},
		get nextLabel() {
			return nextLabel ?? t.nextImage;
		},
		get messages() {
			return t;
		},
		get licenseKey() {
			return licenseKey;
		},
		get hasCustomCaption() {
			return caption !== undefined;
		},
		get onOpenChange() {
			return onOpenChange;
		},
		get onIndexChange() {
			return onIndexChange;
		},
		get onAfterOpen() {
			return onAfterOpen;
		},
		get onAfterClose() {
			return onAfterClose;
		}
	});

	// Moves the caption into the lightbox's container once it exists, and out with it.
	const captionHost = (node: HTMLElement) => {
		const container = state.lightboxContainer;
		if (!container) return;
		container.append(node);
		return () => node.remove();
	};
</script>

<div
	{@attach state.attachRoot({
		imageSelector,
		disabled,
		zoomMargin,
		transitionDuration,
		transitionEasing,
		closeOnClickOutside,
		closeOnEscape,
		lockScroll,
		buttonLabel: buttonLabel ?? t.openImageGallery,
		closeLabel: closeLabel ?? t.closeImageGallery,
		previousLabel: previousLabel ?? t.previousImage,
		nextLabel: nextLabel ?? t.nextImage,
		licenseKey,
		hasCustomCaption: caption !== undefined
	})}
	{id}
	class={classes.root({ className })}
	data-image-gallery-root
	{...attachments}
>
	<Slot render={children} payload={state.payload} />
</div>

{#if openState.value && caption}
	<!-- In LightGallery's own container, beside its overlay: rendered where the component sits,
	     inside a Dialog the caption's z-index only ranked it within the dialog, under the overlay. -->
	<div class="contents" {@attach captionHost}>
		<Slot render={caption} payload={state.payload} class={classes.caption()} />
	</div>
{/if}

<style>
	:global(.entasis-image-gallery .lg-outer) {
		box-sizing: border-box;
		padding-inline: var(--image-gallery-margin, 32px);
	}

	:global(.entasis-image-gallery .lg-content) {
		margin-inline: var(--image-gallery-margin, 32px);
	}
</style>
