export const wheelPickerDescription = `
# WheelPicker

Pick a string or number on a vertical drum. Only the visible rows mount. Combine wheels side by side for independent segments, or use TimeInput for a masked time field.

## Import

\`\`\`svelte
<script lang="ts">
  import { WheelPicker } from 'entasis/wheel-picker';
</script>
\`\`\`

## Usage

\`\`\`svelte
<script lang="ts">
  let value = $state(10);
  const items = [5, 10, 15, 20, 25, 30].map(value => ({ value, label: value + ' min' }));
</script>

<WheelPicker label="Duration" {items} bind:value />
\`\`\`

## Props

- **label** (required) names this wheel for assistive technology.
- **items** (required) is a readonly array of unique strings, numbers, or { value, label } objects. A label is a string.
- **value** is bindable. Pass null to show the first option without choosing it.
- **defaultValue** initializes an omitted value, otherwise the first item is used.
- **onValueChange** receives a user-selected value as the wheel rolls. Parent updates are silent.
- **visibleCount** defaults to 7. Use an odd number from 3 to 11.
- **loop** wraps at both ends when more items exist than visible rows. Off by default.
- **size** is small, normal (default) or large.
- **variant** is soft (default) or outline.
- **color** is a semantic color, inherited from the theme by default.
- **readOnly** keeps focus and prevents edits. **disabled** also removes the wheel from Tab order.
- **class** styles the root. **theme** overrides root, indicator and item.

## Interaction

Drag or flick the wheel, scroll, or tap a row to select it. Each wheel is one listbox with a single tab stop. Up and Down move one row, Page Up and Page Down move a window, Home and End reach the limits. Type to find a label. Enter or Space accepts the highlighted row. Reduced motion removes coasting and animated settling.

## Styling hooks

The wheel exposes \`data-disabled\`, \`data-readonly\` and \`data-dragging\`. Options expose \`data-highlighted\` and \`data-selected\`. The CSS variable \`--wheel-row-height\` controls the row and band height. See wheelPickerDataAttributes and wheelPickerCssVariables.
`;
