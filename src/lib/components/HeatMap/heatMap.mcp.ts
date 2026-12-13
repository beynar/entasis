export const heatMapDescription = `
# HeatMap

Compare values across rows and columns by color intensity.

## Usage

\`\`\`svelte
<script lang="ts">
 import { HeatMap } from 'entasis/heat-map';
</script>

<HeatMap label="Support requests by shift" columnLabels={['Mon','Tue','Wed','Thu','Fri','Sat','Sun']}
 rowLabels={['06:00','10:00','14:00','18:00','22:00']}
 data={[[3,5,4,8,2,0,1],[9,17,14,19,6,3,2],[13,10,19,11,9,4,5],[6,9,8,6,10,2,4],[1,2,5,2,1,null,0]]}
color="primary"
variant="square"
showLegend={true} />
\`\`\`

## Props

- tooltip defaults to true. Pass false to disable it or a semantic color to style the surface. Hover a tile or use the arrow keys to inspect a cell and its coordinates. Active rows and columns are highlighted across groups. Tap a cell to toggle its detail without blocking scrolling. With tooltip off, values remain accessible in the table.

- thresholds accepts { value, color, label? } lower bounds in the same units as data. Each step uses its full color. The legend labels each lower bound. A supplied label also accompanies the accessible value and the detail. Below the first step, color is used. Without thresholds the map uses continuous intensity.
- center sets the neutral point of a continuous diverging scale. belowColor (default danger) colors the lower side and color the upper side. Thresholds take precedence. Choose a center inside explicit bounds.
- density inherits theme spacing and controls spacing independently of size ('compact', 'normal' or 'comfortable').
- data is a row-major array of arrays of numbers or null. A dash denotes null, a non-finite value or a missing cell. Zero remains a measured value.
- min and max default to the observed range. Fixed bounds keep maps comparable. Values outside the scale keep their actual text. A constant series uses one shade. A one-sided bound beyond all measurements produces a matching saturation key. For large time series, slice data and columnLabels together and keep min and max fixed across windows.
- label names the table. rowLabels and columnLabels are optional arrays of strings. Cell tooltips contain both coordinates and the localized reading.
- variant is 'square' (soft corners, default), 'flat', 'circle' or 'diamond'. showLegend defaults to true.
- Theme parts are root, viewport, grid, measure, column, row, cell, svg, tile, gap, legend, ramp, step and swatch.
- Omit size to fill the container with square tiles. Explicit 'small', 'normal' and 'large' sizes cap the tiles at 1, 1.5 and 2rem respectively, with extra space for column labels. color inherits Theme.defaultColor unless set.
- wrap defaults to true. A narrow parent splits consecutive columns into balanced groups. Row labels repeat, the color scale and legend are shared, and arrow keys follow the original matrix. Set wrap to false to keep a single horizontally scrollable table.
- format accepts Intl.NumberFormat options. locale defaults to I18n.
- ref binds the root div. class adds root classes. theme overrides individual parts.
`;
