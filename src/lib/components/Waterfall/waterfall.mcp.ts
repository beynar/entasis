export const waterfallDescription = `
# Waterfall

Trace how gains and losses turn an opening balance into a total.

## Usage

\`\`\`svelte
<script lang="ts">
 import { Waterfall } from 'entasis/waterfall';
</script>

<Waterfall
  label="Monthly revenue"
  color="primary"
  data={[
    { id: 'open', label: 'Start', value: 40 },
    { id: 'sales', label: 'Sales', value: 24 },
    { id: 'upsell', label: 'Upsell', value: 12 },
    { id: 'churn', label: 'Churn', value: -16 },
    { id: 'close', label: 'Total', type: 'total' }
  ]}
/>
\`\`\`

## Props

- label names the chart. data is a readonly WaterfallItem array with a unique string or number id, label and optional color per step.
- An amount uses value and optional type. The first step defaults to 'absolute' and the rest to 'change'. An absolute resets the running balance. A change adds its signed value. Null and non-finite amounts break the connectors and make the balance unavailable until the next known absolute. A later known change still displays its amount. A numeric zero leaves the balance unchanged. A 'total' takes no value and displays the running balance without changing it.
- orientation is 'auto' (default), 'vertical' or 'horizontal'. Auto switches to rows below 72px per step. Omit size for a fluid height or choose 'small', 'normal' or 'large'. Width always follows the parent.
- variant is 'soft' (default), 'striped' or 'solid'. shape is 'soft' (default), 'rounded' or 'flat'. color controls totals and absolute amounts. increaseColor defaults to success and decreaseColor to danger. Item colors take priority.
- showConnectors and showValues default to true. showBalance (default false) adds the resulting balance under each change. An unknown balance is always identified. Changes show their sign unless format.signDisplay overrides it.
- tooltip defaults to true. Set false to disable or pass a semantic color. Changes show the balance before and after the step. Absolute amounts and totals have a detail only when showValues is false. Within Theme, hover or focus to inspect it. Arrow keys, Home and End skip steps with no extra information. Tap to toggle a persistent detail.
- Theme parts are root, list, step, plot, bar, connector, baseline, label, value, missing, missingValue and balance.
- color accepts Entasis semantic roles and defaults to Theme.defaultColor. density inherits the theme spacing default, or accepts 'compact', 'normal' or 'comfortable'.
- locale defaults to the I18n locale. format accepts Intl.NumberFormat options.
- ref binds the root div. class adds root classes. theme overrides individual parts.

## Example

A subtotal shows the balance without adding to it. Override one bar to highlight a particular expense.

\`\`\`svelte
<Waterfall
  label="Cash balance"
  color="primary"
  variant="striped"
  orientation="horizontal"
  shape="rounded"
  format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
  data={[
    { id: 1, label: 'Opening', value: 2400 },
    { id: 2, label: 'Rent', value: -3200, color: 'warning' },
    { id: 3, label: 'After rent', type: 'total' },
    { id: 4, label: 'Invoices', value: 4600 },
    { id: 5, label: 'Closing', type: 'total' }
  ]}
/>
\`\`\`
`;
