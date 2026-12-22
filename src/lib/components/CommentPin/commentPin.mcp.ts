export const commentPinDescription = `
# CommentPin

Anchor discussions to points on an image, document or other positioned surface.

## Usage

\`\`\`svelte
<script lang="ts">
  import { CommentPin } from 'entasis/comment-pin';
  const items = [{ id: 'intro', label: 'Cover', x: 25, y: 30, unread: 2 }];
</script>

<div class="relative h-64">
  <CommentPin {items} presentation="popover">
    {#snippet children({ item, close })}
      <strong>{item.label}</strong>
      <button type="button" onclick={close}>Close</button>
    {/snippet}
  </CommentPin>
</div>
\`\`\`

## Props

- Render in a positioned parent. Each item has a unique id, an accessible label and physical x and y percentages from the top left. Optional author takes an AvatarItem. Use unread, resolved, disabled and color per marker. The marker snippet receives its item.
- presentation defaults to 'popover'. 'dialog' opens a modal. All markers share one overlay. children receives the active item and close. The application stores discussions and implements replies and resolution.
- Pass onMove({ item, x, y }) to let users drag individual markers across the surface (Escape cancels a drag; arrow keys nudge a focused marker by 1%, or 5% with Shift). draggable defaults to true when onMove is set and can be set to false to lock positions temporarily. Grouped cluster markers and disabled markers stay fixed.
- Pass clusterRadius in CSS pixels to group nearby enabled threads when the surface resizes. A grouped marker opens a list of its threads. Omit it to keep markers separate.
- The popover accepts position, arrow, collisionBoundary, shiftBoundary and mobileSheet. It respects the theme arrow setting and otherwise uses a tail.
- Bind open or set defaultOpen. onOpenChange(open, details) runs before a user change and supports details.cancel(). onAfterOpen and onAfterClose run after transitions. With bind:this, call openPin(id) after the marker mounts to open a newly placed discussion. Support keyboard placement in the parent, for example with an Add at center button.
- size accepts 'small', 'normal' and 'large'. color accepts a semantic role and inherits the default theme color. Pass theme to style individual parts and i18n to override the active locale.

## Styling hooks

The typed maps commentPinDataAttributes and commentPinCssVariables document the styling hooks. Markers expose data-pin-id, data-cluster-size, data-resolved, data-unread, data-disabled, data-dragging and data-selected. The shared popup exposes data-open, data-closed, data-entering, data-exiting, data-side, data-align, data-anchor-hidden, data-modality, data-arrow, data-uncentered, data-popup-open and data-popup-side, with --available-width, --available-height, --anchor-width, --anchor-height and --transform-origin. The dialog exposes data-open, data-closed, data-entering, data-exiting, data-type, data-modal, data-covered, data-popup-open, data-dialog-open, --dialog-depth, --drawer-inset and --drawer-edge-radius.
`;
