export const funnelDescription = `
# Funnel

Compare stage counts and conversion rates across a sequence.

## Usage

\`\`\`svelte
<script lang="ts">
 import { Funnel } from 'entasis/funnel';
</script>

<Funnel
  label="Customer journey"
  color="primary"
  data={[
    { id: 'visits', label: 'Visits', value: 2400 },
    { id: 'signup', label: 'Signups', value: 960 },
    { id: 'orders', label: 'Purchases', value: 240 }
  ]}
/>
\`\`\`

## Props

- label names the chart. data is a readonly FunnelItem array in display order. Each item has a unique string or number id, label, value and optional color. Null, negative or non-finite counts are unavailable. A missing or zero stage paints no area. A following positive stage starts at its own width.
- Widths use the largest count. With shape 'tapered' (default), each stage starts at its count and tapers toward the next known adjacent count. The last stage keeps its width. 'rounded' and 'flat' draw bars. align is 'center' (default) or 'start'.
- variant is 'soft' (default), 'striped' or 'solid'. Each stage can override color.
- rate is 'first' (default), 'previous' or 'none'. A zero denominator yields a dash. Conversions may exceed 100%. The detail names the reference and gives the signed count and percentage change from the previous step. A positive count after zero has a known difference and an undefined rate.
- showDelta (default false) adds the signed count change next to the metrics. showValues defaults to true.
- labelPosition is 'auto' (default), 'end' or 'top'. Auto moves the captions above each stage below 21rem. Omit size for fluid height, or choose 'small', 'normal' or 'large'. Width follows the parent.
- tooltip defaults to true. Set false to disable or pass a semantic color. Only stages with hidden counts or comparisons have a detail. Within Theme, hover or focus to inspect it. Arrow keys, Home and End skip stages with no extra information. Tap to toggle a persistent detail.
- Theme parts are root, list, stage, plot, segment, caption, label, metrics, value, delta and rate.
- color accepts Entasis semantic roles and defaults to Theme.defaultColor. density inherits the theme spacing default, or accepts 'compact', 'normal' or 'comfortable'.
- locale defaults to the I18n locale. format accepts Intl.NumberFormat options.
- ref binds the root div. class adds root classes. theme overrides individual parts.

## Example

Compare each stage with its predecessor. Use a different role for the final outcome and align rounded bars to the leading edge.

\`\`\`svelte
<Funnel
  label="Hiring pipeline"
  shape="rounded"
  align="start"
  color="info"
  rate="previous"
  labelPosition="top"
  density="comfortable"
  size="small"
  data={[
    { id: 1, label: 'Applications', value: 320 },
    { id: 2, label: 'Interviews', value: 184 },
    { id: 3, label: 'Offers', value: 65 },
    { id: 4, label: 'Hires', value: 48, color: 'success' }
  ]}
/>
\`\`\`
`;
