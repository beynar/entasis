export const timeInputDescription = `
# TimeInput

Masked time entry with a WheelPicker for each segment in the popover. The value is a number
counted from midnight, in the unit chosen by \`as\`.

## Import

\`\`\`svelte
<script lang="ts">
  import { TimeInput } from 'entasis/time-input';
</script>
\`\`\`

## Usage

\`\`\`svelte
<script lang="ts">
  let value = $state<number | null>(null);
</script>

<TimeInput label="Start time" format="HH:MM" bind:value />
\`\`\`

## Props

- **mobileSheet** (default false) opens the picker as a bottom sheet on small screens. Desktop keeps the popover. The wheels use the sheet width and the current time stays bound to the field.

- **as**: 'minuteSinceMidnight' | 'secondSinceMidnight' | 'millisecondSinceMidnight' - Unit of the numeric value; defaults to milliseconds
- **format**: Maskito time mode such as \`HH:MM\` or \`HH:MM:SS\`; controls display and parsing
- **minValues** / **maxValues**: per-segment bounds passed to the time mask
- **placeholder**: string - Defaults to the \`format\` string
- **disabled**: boolean - Disable the input and the picker button; a disabled field leaves Form values and posts nothing
- **readOnly**: boolean - The input stays focusable and is announced as read-only; typing and picker choices are refused, and the value still validates and submits. A read-only Form, FormGroup or fieldset Field makes it read-only too
- **size**: 'small' | 'normal' | 'large' - Input size

A click in the input opens the picker and leaves focus there for typing, like DateInput; focus alone does not. The clock button stays out of the Tab order, so Tab moves to the next field; ArrowDown in the input opens the picker and moves focus to the first wheel. Tab moves between wheels. Escape returns to the input.

Drag, flick, scroll, tap a row or use Up and Down to change a segment. Complete ranges wrap independently. A custom range stops at its bounds. The wheels follow the format, including seconds, milliseconds and AM/PM. Opening an empty picker leaves its value empty until a choice is made. Midnight is zero, clearing the input returns null.

## State contract

- **value**: current bindable editable value.
- **defaultValue**: initial value used only when \`value\` is omitted.
- **onValueChange**: called with the new value when the component changes it.

`;
