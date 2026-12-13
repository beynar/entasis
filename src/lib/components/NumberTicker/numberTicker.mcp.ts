export const numberTickerDescription = `
# NumberTicker

Display a live count with split-flap or rolling digits.

## Usage

\`\`\`svelte
<script lang="ts">
 import { NumberTicker } from 'entasis/number-ticker';
</script>

<NumberTicker
  label="Live visitors"
  value={12999}
  color="primary"
/>
\`\`\`

## Props

- value is a number or bigint. Pass a new value to animate the digits that change. Null and non-finite readings show the localized unavailable message. label is an optional caption.
- variant styles the digit tiles as 'soft' (default), 'solid' or 'outline'. prefix and suffix are unboxed text.
- split defaults to true. Each changing digit flips around a fixed horizontal hinge and slows as it approaches its target. Shorter runs finish first. On a carry, the flaps turn in sequence from right to left. Decreasing the count reverses the flip. Set split to false for a rolling counter.
- Omit size for fluid digits. 'small', 'normal' and 'large' cap the font at 1.5, 2.5 and 4rem. The line fits smaller containers automatically.
- trend is 'auto', 'up', 'down' or 'nearest'. continuous defaults to false. Enable it for extra turns of the lower wheels on carries, except with nearest.
- duration covers the entire update, including the stagger between flaps, and defaults to 650ms. Set animated to false for instant changes. The underlying AnimatedNumber respects reduced motion and renders one plain text equivalent for assistive technology.
- Theme parts are root, label, number, digit and symbol.
- color accepts Entasis semantic roles and defaults to Theme.defaultColor. density inherits the theme spacing default, or accepts 'compact', 'normal' or 'comfortable'.
- locale defaults to the I18n locale. format accepts Intl.NumberFormat options.
- ref binds the root div. class adds root classes. theme overrides individual parts.

## Example

Leading zeros keep the number of wheels fixed. Disable split to roll the digits.

\`\`\`svelte
<NumberTicker
  label="Tickets issued"
  value={42}
  variant="solid"
  color="neutral"
  split={false}
  density="compact"
  format={{ minimumIntegerDigits: 6, useGrouping: false }}
/>
\`\`\`
`;
