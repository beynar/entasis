export const imageCropperDescription = `
# ImageCropper

Crop a local file or image URL using edge and corner handles, pinch zoom and quarter-turn rotation.

## Usage

\`\`\`svelte
<script lang="ts">
  import { ImageCropper, type ImageCrop } from 'entasis/image-cropper';
  let crop = $state<ImageCrop | null>(null);
  let editor: ReturnType<typeof ImageCropper>;
  let ready = $state(false);
  async function save() {
    const avatar = await editor.toFile('avatar.png', { maxWidth: 512 });
    console.log(avatar);
  }
</script>

<ImageCropper src="/portrait.jpg" alt="Profile photo" shape="circle"
  bind:this={editor} bind:value={crop} onReady={() => ready = true} />
<button type="button" disabled={!ready} onclick={save}>Save avatar</button>
\`\`\`

## Props

- src accepts a URL, Blob or File. Supply alt and optionally crossorigin. For cross-origin export, set crossorigin="anonymous" and serve the asset with CORS enabled. onReady receives the first usable crop. onerror receives native load errors.
- value contains x, y, width and height in original unrotated image pixels plus clockwise rotation in degrees (0, 90, 180 or 270). defaultValue initializes the crop. onValueChange reports accepted edits. Use null to start with an automatic frame.
- shape defaults to 'rectangle'. An optional positive aspectRatio locks the output width divided by height. 'circle' enforces a square frame and masks the corners on export. PNG preserves transparency.
- Move the center or drag any of eight handles. Pinch to zoom. The keyboard arrows move by one pixel, or ten with Shift. Plus and minus zoom. Set toolbar to false when providing your own controls. disabled blocks interaction. readOnly preserves focus and prevents edits.
- bind:this exposes getCrop(), reset(), rotate(), zoomBy(factor), toBlob(options) and toFile(name, options). Export after onReady. Options include maxWidth, maxHeight, quality and type ('image/png', 'image/jpeg' or 'image/webp'). Export scales down to fit both bounds and creates a canvas only on request.
- Pass theme to style individual parts and i18n to override the active locale.

## Styling hooks

The typed maps imageCropperDataAttributes and imageCropperCssVariables document the styling hooks. Use data-shape, data-handle, data-disabled, data-readonly and data-dragging. The stage publishes --crop-left, --crop-top, --crop-width and --crop-height.
`;
