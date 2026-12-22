<script lang="ts">
	import ImageCropper from './ImageCropper.svelte';
	import type { ImageCropperProps } from './imageCropper.props.js';
	let {
		ready,
		...props
	}: ImageCropperProps & { ready: (cropper: ReturnType<typeof ImageCropper>) => void } = $props();
	let cropper: ReturnType<typeof ImageCropper>;
</script>

<div style="width:480px">
	<ImageCropper {...props} bind:this={cropper} onReady={() => ready(cropper)} />
</div>
