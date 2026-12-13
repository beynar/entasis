export const gaugeDescription = `
# Gauge

Use a semicircular meter for a current reading on a known scale. Use ProgressCircle for task progress.

## Usage

\`\`\`svelte
<script lang="ts">
	import { Gauge } from 'entasis/gauge';
</script>

<Gauge label="Battery" value={26} variant="bands" color="danger"
	showIndicatorAs="percentage"
	thresholds={[{ value: 30, color: 'warning' }, { value: 60, color: 'success' }]} />
\`\`\`

## Props

- indicatorStyle changes the progress independently of the track. 'subtle' (default) fades toward a stronger tip, 'striped' uses diagonal strokes and 'solid' keeps the full color. In bands mode the subtle style softens all bands equally and leaves the marker at full contrast.

- value is a number or null. The position and aria-valuenow stay within min (0) and max (100). The text keeps the real value or percentage, with a note for overflow. Null and non-finite values have no pointer or numeric meter.
- label is the caption and accessible name of the meter. Provide a meaningful label for each reading.
- variant defaults to 'fill'. The filled arc takes the current color. 'bands' shows the complete scale and draws a pointer for every available reading.
- color defaults to Theme.defaultColor. Each GaugeThreshold in thresholds starts a new semantic color at its inclusive value in scale units. Order is optional. The last duplicate wins. A threshold label is optional and appears with the reading and its spoken equivalent.
- Omit size to fill the parent width. An explicit 'small', 'normal' or 'large' caps the width at 10, 15 or 20rem.
- trackVariant selects 'rounded' (default, thin), 'soft' (medium with softened corners) or 'flat' (thick with straight ends).
- pointerType selects 'ring' (default), 'pill' or 'line'. Combine any pointer with either fill mode and any track.
- showPointer and showLimits default to true. tickCount adds up to 50 interior ticks (default 0).
- animatedNumber defaults to true. AnimatedNumber animates the center reading except under reduced motion. Set it to false for immediate plain text. The limits stay static.
- showIndicatorAs defaults to 'value'. Pass Intl.NumberFormat options through format for the reading and limits. 'percentage' shows the share of the range instead. locale defaults to I18n.
- The reading and limits fit on one line. If an unformatted number of magnitude 1,000 or more would become too small, Gauge uses localized compact notation and keeps the original accessible reading. Only abbreviated numbers have a native title showing the full amount. Supply format={{ notation: 'standard' }} to always show the complete number.
- getAriaValueText receives { value, formattedValue, min, max } and returns the spoken reading. It receives the original finite value and replaces the whole default description. Include status here when color communicates meaning.
- ref binds the root. class adds root classes. theme overrides root, dial, svg, track, indicator, band, tick, pointer, outline, value, footer, label, limit and status.
`;
