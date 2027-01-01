<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = {
		cropBottom: en.cropBottom,
		cropBottomLeft: en.cropBottomLeft,
		cropBottomRight: en.cropBottomRight,
		cropKeys: en.cropKeys,
		cropLabel: en.cropLabel,
		cropLeft: en.cropLeft,
		cropLoadFailed: en.cropLoadFailed,
		cropMove: en.cropMove,
		cropRight: en.cropRight,
		cropTop: en.cropTop,
		cropTopLeft: en.cropTopLeft,
		cropTopRight: en.cropTopRight,
		loadingEllipsis: en.loadingEllipsis,
		reset: en.reset,
		rotate: en.rotate,
		zoomIn: en.zoomIn,
		zoomOut: en.zoomOut
	};
</script>

<script lang="ts">
	import { on } from 'svelte/events';
	import { isCompositionKey } from '$lib/utils/keyboard.js';
	import { presence } from '$lib/utils/stateAttributes.js';
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	import { useLiveAnnouncer } from '$lib/utils/useLiveAnnouncer.svelte.js';
	import { arrowClockwiseIcon } from '../Icons/arrowClockwise.js';
	import { arrowCounterClockwiseIcon } from '../Icons/arrowCounterClockwise.js';
	import { magnifyingGlassPlusIcon } from '../Icons/magnifyingGlassPlus.js';
	import { magnifyingGlassMinusIcon } from '../Icons/magnifyingGlassMinus.js';
	import Button from '../Button/Button.svelte';
	import { useImageCropperTheme } from './imageCropper.theme.js';
	import {
		center,
		contains,
		cropFrame,
		directions,
		edges,
		maxZoom,
		move,
		reframe,
		resize,
		sourceCrop,
		type Edge,
		type Rect,
		type Size
	} from './imageCropper.geometry.js';
	import { cropGesture } from './imageCropper.gesture.js';
	import { exportCrop } from './imageCropper.export.js';
	import type {
		CropExportOptions,
		CropRotation,
		ImageCrop,
		ImageCropperProps
	} from './imageCropper.props.js';

	let {
		src,
		alt = '',
		crossorigin,
		value = $bindable(),
		defaultValue = null,
		onValueChange,
		onReady,
		onerror,
		aspectRatio,
		shape = 'rectangle',
		readOnly = false,
		disabled = false,
		toolbar = true,
		theme,
		i18n,
		class: className,
		ref = $bindable(null),
		...attrs
	}: ImageCropperProps = $props();
	const classes = $derived(useImageCropperTheme(theme));
	const t = $derived(useScopedI18n(I18N, i18n));
	const uid = $props.id();
	const announcer = useLiveAnnouncer(uid);
	const selection = createBindableValue<ImageCrop | null>(
		() => value,
		(next) => {
			value = next;
		},
		() => defaultValue
	);
	let object = $state.raw<{ src: Blob; url: string }>();
	const url = $derived(
		typeof src === 'string' ? src : object?.src === src ? object.url : undefined
	);
	let loaded = $state.raw<{ url: string; image: HTMLImageElement; size: Size }>();
	let failed = $state<string>();
	let viewport = $state.raw<Rect>();
	let dragging = $state(false);
	let width = $state(0),
		height = $state(0);
	const ready = $derived(loaded && loaded.url === url ? loaded : undefined);
	const editable = $derived(!!ready && !readOnly && !disabled);
	const ratio = $derived(
		shape === 'circle'
			? 1
			: aspectRatio && aspectRatio > 0 && Number.isFinite(aspectRatio)
				? aspectRatio
				: undefined
	);
	const source = $derived(ready?.size ?? { width: 1, height: 1 });
	const model = $derived(cropFrame(source, selection.value, ratio));
	const { bounds, rotation, frame } = $derived(model);
	const view = $derived(
		viewport && contains(bounds, viewport) && contains(viewport, frame) ? viewport : bounds
	);
	const zoom = $derived(bounds.width / view.width);
	const fit = $derived(Math.min(width / bounds.width, height / bounds.height));
	const scale = $derived(fit * zoom);
	const labels = $derived({
		nw: t.cropTopLeft,
		n: t.cropTop,
		ne: t.cropTopRight,
		e: t.cropRight,
		se: t.cropBottomRight,
		s: t.cropBottom,
		sw: t.cropBottomLeft,
		w: t.cropLeft
	});
	const dimensions = $derived(
		Math.max(1, Math.round(frame.width)) + ' × ' + Math.max(1, Math.round(frame.height)) + ' px'
	);

	$effect(() => {
		if (typeof src === 'string') {
			object = undefined;
			return;
		}
		const url = URL.createObjectURL(src);
		object = { src, url };
		return () => URL.revokeObjectURL(url);
	});

	function observe(image: HTMLImageElement) {
		const key = url;
		if (!key) return;
		let attached = true;
		function load() {
			if (!attached || key !== url || loaded?.image === image) return;
			if (!image.naturalWidth) {
				failed = key;
				return;
			}
			viewport = undefined;
			failed = undefined;
			loaded = {
				url: key!,
				image,
				size: { width: image.naturalWidth, height: image.naturalHeight }
			};
			onReady?.(sourceCrop(frame, source, rotation));
		}
		const stop = on(image, 'load', load);
		// Cached and server-rendered images may have completed before the listener was attached.
		// Wait until bind:this has reached the parent before notifying it.
		if (image.complete) queueMicrotask(load);
		return () => {
			attached = false;
			stop();
			if (loaded?.image === image) loaded = undefined;
		};
	}

	function commit(next: Rect, camera: Rect, angle = rotation) {
		if (!editable) return;
		const crop = sourceCrop(next, source, angle);
		viewport = camera;
		const current = getCrop();
		if (
			current &&
			current.rotation === angle &&
			current.x === crop.x &&
			current.y === crop.y &&
			current.width === crop.width &&
			current.height === crop.height
		)
			return;
		selection.value = crop;
		onValueChange?.({ ...crop });
	}
	function announce() {
		announcer.announce(dimensions + ' · ' + Math.round(zoom * 100) + '%');
	}
	const gesture = cropGesture({
		read: () => ({ frame, view, bounds, ratio }),
		change: commit,
		active: (next) => {
			dragging = next;
			if (!next) announce();
		}
	});

	export function getCrop(): ImageCrop | null {
		return ready ? sourceCrop(frame, source, rotation) : null;
	}
	export function reset() {
		if (!editable) return;
		const initial = cropFrame(source, null, ratio);
		commit(initial.frame, initial.bounds, 0);
		announce();
	}
	export function rotate() {
		if (!editable) return;
		const angle = ((rotation + 90) % 360) as CropRotation;
		const next = cropFrame(
			source,
			{ ...sourceCrop(frame, source, rotation), rotation: angle },
			ratio
		);
		commit(next.frame, next.bounds, angle);
		announce();
	}
	export function zoomBy(factor: number) {
		if (!editable || !(factor > 0 && Number.isFinite(factor))) return;
		const next = reframe(frame, view, bounds, factor, center(frame));
		commit(next.frame, next.view);
		announce();
	}
	export async function toBlob(options?: CropExportOptions): Promise<Blob> {
		const crop = getCrop();
		if (!crop || !ready) throw new Error('Wait for ImageCropper.onReady before exporting.');
		return exportCrop(ready.image, crop, shape, options);
	}
	export async function toFile(name: string, options?: CropExportOptions): Promise<File> {
		const blob = await toBlob(options);
		return new File([blob], name, { type: blob.type });
	}

	function keys(event: KeyboardEvent, handle: 'move' | Edge) {
		if (
			!editable ||
			event.defaultPrevented ||
			isCompositionKey(event) ||
			event.metaKey ||
			event.ctrlKey ||
			event.altKey
		)
			return;
		const key = event.key;
		if (key === '+' || key === '=' || key === '-') {
			event.preventDefault();
			zoomBy(key === '-' ? 1 / 1.2 : 1.2);
			return;
		}
		const unit = event.shiftKey ? 10 : 1;
		const dx = key === 'ArrowLeft' ? -unit : key === 'ArrowRight' ? unit : 0;
		const dy = key === 'ArrowUp' ? -unit : key === 'ArrowDown' ? unit : 0;
		if (!dx && !dy) return;
		event.preventDefault();
		commit(
			handle === 'move' ? move(frame, view, dx, dy) : resize(frame, handle, dx, dy, view, 1, ratio),
			view
		);
		announce();
	}
	// The image's natural origin, after a clockwise quarter-turn, is a different corner.
	const imageX = $derived(rotation === 90 || rotation === 180 ? bounds.width : 0);
	const imageY = $derived(rotation === 180 || rotation === 270 ? bounds.height : 0);
	const position = (direction: number, diagonal: boolean) =>
		50 + direction * (shape === 'circle' && diagonal ? Math.SQRT1_2 : 1) * 50 + '%';
</script>

<div
	{...attrs}
	bind:this={ref}
	data-slot="image-cropper"
	data-shape={shape}
	data-dragging={presence(dragging)}
	data-readonly={presence(readOnly)}
	data-disabled={presence(disabled)}
	class={classes.root({ className })}
>
	<span id={uid + '-keys'} class="sr-only">{t.cropKeys}</span>
	<div role="group" aria-label={t.cropLabel} class={classes.stage()}>
		<div
			class="inset-lg absolute grid place-items-center"
			bind:clientWidth={width}
			bind:clientHeight={height}
		>
			<div
				data-slot="crop-surface"
				class={classes.surface({ editable })}
				style:width={fit * bounds.width + 'px'}
				style:height={fit * bounds.height + 'px'}
				style:--crop-left={((frame.x - view.x) / view.width) * 100 + '%'}
				style:--crop-top={((frame.y - view.y) / view.height) * 100 + '%'}
				style:--crop-width={(frame.width / view.width) * 100 + '%'}
				style:--crop-height={(frame.height / view.height) * 100 + '%'}
				{@attach editable ? gesture : undefined}
			>
				<div class="pointer-events-none absolute inset-0 overflow-hidden">
					{#key url}
						{#if url}
							<img
								src={url}
								{alt}
								{crossorigin}
								draggable="false"
								class="absolute top-0 left-0 max-w-none origin-top-left"
								style:visibility={ready ? 'visible' : 'hidden'}
								style:width={source.width * fit + 'px'}
								style:height={source.height * fit + 'px'}
								style:transform={'translate3d(' +
									(imageX - view.x) * scale +
									'px,' +
									(imageY - view.y) * scale +
									'px,0) rotate(' +
									rotation +
									'deg) scale(' +
									zoom +
									')'}
								{@attach observe}
								onerror={(event) => {
									failed = url;
									onerror?.(event);
								}}
							/>
						{/if}
					{/key}
					{#if ready}
						<div class="crop-window {classes.frame({ shape })}">
							{#if dragging}
								{#each [1, 2] as i (i)}
									<span
										class="absolute top-0 h-full w-px bg-white/50"
										style:left={(i * 100) / 3 + '%'}
									></span>
									<span
										class="absolute left-0 h-px w-full bg-white/50"
										style:top={(i * 100) / 3 + '%'}
									></span>
								{/each}
							{/if}
						</div>
					{/if}
				</div>
				{#if ready}
					<div class="crop-window absolute">
						<button
							type="button"
							class="focus-visible:ring-focus/50 focus-visible:ring-offset-surface absolute inset-0 w-full cursor-move outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
							class:rounded-full={shape === 'circle'}
							data-handle="move"
							aria-label={t.cropMove}
							aria-describedby={uid + '-keys'}
							{disabled}
							aria-disabled={readOnly || undefined}
							onkeydown={(e) => keys(e, 'move')}
						></button>
						{#if editable}
							{#each edges as edge (edge)}
								{@const [sx, sy] = directions[edge]}
								<button
									type="button"
									data-handle={edge}
									aria-label={labels[edge]}
									aria-describedby={uid + '-keys'}
									class="group {classes.handle({ edge })}"
									style:left={position(sx, !!sy)}
									style:top={position(sy, !!sx)}
									onkeydown={(e) => keys(e, edge)}
								>
									<span
										class={classes.grip({
											kind: sx && sy ? 'corner' : sx ? 'vertical' : 'horizontal'
										})}
									></span>
								</button>
							{/each}
						{/if}
					</div>
				{/if}
			</div>
		</div>
		{#if !ready}
			<span role="status" class="text-neutral/70 text-sm">
				{failed && failed === url ? t.cropLoadFailed : t.loadingEllipsis}
			</span>
		{/if}
	</div>
	{#if toolbar}
		<div class={classes.toolbar()}>
			<Button
				tool={false}
				variant="ghost"
				squared
				label={t.zoomOut}
				prefix={magnifyingGlassMinusIcon}
				disabled={!editable || zoom <= 1}
				onclick={() => zoomBy(1 / 1.2)}
			/>
			<Button
				tool={false}
				variant="ghost"
				squared
				label={t.zoomIn}
				prefix={magnifyingGlassPlusIcon}
				disabled={!editable || zoom >= maxZoom(bounds, view, frame)}
				onclick={() => zoomBy(1.2)}
			/>
			<bdi class={classes.dimensions()}>{ready ? dimensions : '—'}</bdi>
			<Button
				tool={false}
				variant="ghost"
				squared
				label={t.rotate}
				prefix={arrowClockwiseIcon}
				disabled={!editable}
				onclick={rotate}
			/>
			<Button
				tool={false}
				variant="ghost"
				squared
				label={t.reset}
				prefix={arrowCounterClockwiseIcon}
				disabled={!editable}
				onclick={reset}
			/>
		</div>
	{/if}
	<span {...announcer.regionAttrs} class="sr-only">{announcer.message}</span>
</div>

<style>
	.crop-window {
		left: var(--crop-left);
		top: var(--crop-top);
		width: var(--crop-width);
		height: var(--crop-height);
	}
</style>
