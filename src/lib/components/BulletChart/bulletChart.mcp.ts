export const bulletChartDescription = `
# BulletChart

Compare a reading with a target and colored performance bands.

## Usage

\`\`\`svelte
<script lang="ts">
 import { BulletChart } from 'entasis/bullet-chart';
</script>

<BulletChart label="Revenue" format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
 trackColor="neutral" thresholds={[{value:40,color:'info'},{value:80,color:'success'}]}
size="normal"
color="primary"
value={72}
target={85}
showLimits={true} />
\`\`\`

## Props

- indicatorStyle changes the tint or bar independently of the track. 'subtle' (default) increases in intensity toward the reading, 'striped' uses diagonal strokes and 'solid' uses a uniform color.
- variant defaults to 'marker'. A triangle points to the reading above a lightly tinted scale. The goal stays on the scale so both marks remain visible at the same value. Use 'bands' for a classic inset bar or 'fill' for a full-height bar.
- trackVariant sets the corners of the scale and bars to 'soft' (default), 'rounded' or 'flat'.
- trackStyle defaults to 'subtle' for muted tints and thin threshold lines. Use 'striped' for diagonal hatching or 'solid' for the original colored bands.
- trackColor sets the initial band independently of color. targetColor defaults to 'neutral'. pointerType accepts 'line' (default), 'ring' or 'diamond'.
- value and target use the same units as min and max (0 and 100 by default). Text keeps the actual numbers. Positions and aria-valuenow stay within bounds. A range note identifies each overflow. A null or non-finite value or target is unavailable and has no marker.
- showDelta (default false) displays value minus target in the same units. Positive does not necessarily mean better.
- thresholds is a list of { value, color, label? } lower bounds. The active label is displayed and included in the accessible reading. The last duplicate wins. color sets the reading and initial band.
- label names the meter. targetLabel overrides the localized goal caption. showLimits defaults to true.
- Theme parts are root, header, label, value, track, scale, svg, band, threshold, bar (including the tint), marker, target, footer, goal and status.
- size is 'small', 'normal' (default) or 'large'. color inherits Theme.defaultColor unless set.
- format accepts Intl.NumberFormat options. locale defaults to I18n.
- ref binds the root div. class adds root classes. theme overrides individual parts.
`;
