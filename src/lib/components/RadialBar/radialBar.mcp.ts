export const radialBarDescription = `
# RadialBar

Compare progress toward several goals in concentric rings.

## Usage

\`\`\`svelte
<script lang="ts">
 import { RadialBar } from 'entasis/radial-bar';
</script>

<RadialBar label="Daily goals" data={[
 {id:'move',label:'Move',value:420,max:500},
 {id:'exercise',label:'Exercise',value:18,max:30,color:'success'},
 {id:'stand',label:'Stand',value:5,max:12,color:'warning'}
 ]}
color="primary"
showIndicatorAs="percentage"
showLegend={true}
showValue={true} />
\`\`\`

## Props

- indicatorStyle changes the progress independently of the track. 'subtle' (default) fades toward a stronger tip, 'striped' uses diagonal strokes and 'solid' keeps the full color.

- tooltip defaults to true. Pass false to disable it or a semantic color to style the surface. Hover a ring or legend entry to inspect its value and range. Focus the dial and use the arrow keys to switch rings.

- variant is 'full' (default) or 'arc' (270 degrees). trackVariant selects 'rounded' (default) or 'flat' ends. thickness is 'thin', 'normal' (default) or 'thick'.
- trackColor sets the unfilled track role (default 'neutral'). Set showTrack to false to hide the tracks.
- data lists { id, label, value, color?, min?, max? } from outside to inside. Give each ring a unique stable id. Bounds default to the chart min and max (0 and 100). color is the fallback for rings.
- label names the group. Every available ring is a meter. Null and non-finite readings are announced as unavailable. Values retain their actual numbers beyond the visible bounds. showLegend and showValue default to true. centerMode defaults to 'first'. Use 'active' to follow hover on a ring or its legend entry, focus and arrow keys, Home, End or a tap. Tap again to dismiss. Matching legend entries and rings are highlighted together.
- Each detail includes the value and percentage. A range with a nonzero minimum is described with both bounds. Prefer a list of BulletChart rows for many series or precise comparisons across different units.
- showIndicatorAs is 'value' (default) or 'percentage' of the individual range.
- Theme parts are root, dial, svg, track, ring, center, value, legend, item and swatch.
- Omit size to fill the available width. The legend moves below the dial when space runs out. An explicit 'small', 'normal' or 'large' caps the dial at 8, 12 or 16rem. color inherits Theme.defaultColor unless set.
- format accepts Intl.NumberFormat options. locale defaults to I18n.
- ref binds the root div. class adds root classes. theme overrides individual parts.
`;
