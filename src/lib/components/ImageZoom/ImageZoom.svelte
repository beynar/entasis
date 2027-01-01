<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';
	import { IMAGE_ZOOM_I18N } from './imageZoom.state.svelte.js';

	const I18N = { ...IMAGE_ZOOM_I18N, closeImageZoom: en.closeImageZoom, zoomImage: en.zoomImage };
</script>

<script lang="ts">
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	// The stylesheets load through a JavaScript module, which keeps them out of the emitted declaration.
	import './imageZoom.styles.js';
	import Slot from '../Slot/Slot.svelte';
	import { magnifyingGlassPlusIcon } from '../Icons/magnifyingGlassPlus.js';
	import { ImageZoomState } from './imageZoom.state.svelte.js';
	import type { ImageZoomProps } from './imageZoom.props.js';
	import { useImageZoomMotion, useImageZoomTheme } from './imageZoom.theme.js';

	let {
		id: customId,
		src,
		alt,
		zoomSrc,
		zoomWidth,
		zoomHeight,
		defaultOpen = false,
		open = $bindable(),
		disabled = false,
		width,
		height,
		srcset,
		sizes,
		loading = 'lazy',
		decoding = 'async',
		zoomMargin = 40,
		closeOnClickOutside = true,
		closeOnEscape = true,
		closeOnScroll = true,
		lockScroll = false,
		buttonLabel,
		closeLabel,
		backgroundColor = 'var(--color-surface)',
		licenseKey = '0000-0000-000-0000',
		showIndicator = true,
		indicatorPosition = 'top-right',
		class: className,
		onOpenChange,
		onAfterOpen,
		onAfterClose,
		theme,
		children,
		caption,
		indicator,
		...attachments
	}: ImageZoomProps = $props();
	const openState = createBindableValue(
		() => open,
		(nextOpen) => (open = nextOpen),
		() => defaultOpen
	);

	const generatedId = $props.id();
	const id = $derived(customId || generatedId);
	const classes = $derived(useImageZoomTheme(theme));
	const t = $derived(useScopedI18n(I18N));
	// Zoom duration from `imageZoomTheme.motion`, through the override ladder
	// (registry → `setImageZoomTheme` → instance `theme.motion`).
	const resolveMotion = useImageZoomMotion();
	const transitionDuration = $derived(
		resolveMotion(undefined, { motion: theme?.motion }).in.duration ?? 0
	);
	const state = new ImageZoomState({
		get src() {
			return src;
		},
		get alt() {
			return alt;
		},
		get zoomSrc() {
			return zoomSrc;
		},
		get zoomWidth() {
			return zoomWidth;
		},
		get zoomHeight() {
			return zoomHeight;
		},
		get isOpen() {
			return openState.value;
		},
		set isOpen(value) {
			openState.value = value;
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
		get closeOnClickOutside() {
			return closeOnClickOutside;
		},
		get closeOnEscape() {
			return closeOnEscape;
		},
		get closeOnScroll() {
			return closeOnScroll;
		},
		get lockScroll() {
			return lockScroll;
		},
		get closeLabel() {
			return closeLabel ?? t.closeImageZoom;
		},
		get messages() {
			return t;
		},
		get backgroundColor() {
			return backgroundColor;
		},
		get licenseKey() {
			return licenseKey;
		},
		get onOpenChange() {
			return onOpenChange;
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
		src,
		alt,
		zoomSrc,
		zoomWidth,
		zoomHeight,
		disabled,
		zoomMargin,
		transitionDuration,
		closeOnClickOutside,
		closeOnEscape,
		closeOnScroll,
		lockScroll,
		closeLabel: closeLabel ?? t.closeImageZoom,
		backgroundColor,
		licenseKey
	})}
	{id}
	class={classes.root({ className })}
	data-image-zoom-root
	{...attachments}
>
	<button
		type="button"
		class={classes.trigger()}
		{disabled}
		aria-label={buttonLabel ?? t.zoomImage}
		aria-haspopup="dialog"
		aria-expanded={openState.value}
		data-image-zoom-trigger
		data-src={zoomSrc || src || undefined}
	>
		{#if children}
			<Slot render={children} payload={state.payload} />
		{:else if src}
			<img
				{src}
				alt={alt ?? ''}
				{width}
				{height}
				{srcset}
				{sizes}
				{loading}
				{decoding}
				class={classes.image()}
			/>
		{/if}

		{#if showIndicator}
			<span aria-hidden="true" class={classes.indicator({ position: indicatorPosition })}>
				{#if indicator}
					<Slot render={indicator} payload={state.payload} />
				{:else}
					{@render magnifyingGlassPlusIcon({ size: 18 })}
				{/if}
			</span>
		{/if}
	</button>
</div>

{#if openState.value && caption}
	<!-- In LightGallery's own container, beside its overlay: rendered where the component sits,
	     inside a Dialog the caption's z-index only ranked it within the dialog, under the overlay. -->
	<div class="contents" {@attach captionHost}>
		<Slot render={caption} payload={state.payload} class={classes.caption()} />
	</div>
{/if}
