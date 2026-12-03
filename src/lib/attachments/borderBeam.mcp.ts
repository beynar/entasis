export const borderBeamDescription = `
# Border beam

Import from \`entasis/border-beam\`.

\`borderBeam(options?)\` creates a Svelte attachment that sends a light around its element's border, with a soft glow inside the border. Attach it to the element that draws the border, or to a component that passes attachments to its root (Card, Button, Stat…): \`<Card {@attach borderBeam()}>\`. It adds an \`aria-hidden\` layer (\`data-slot="border-beam"\`) as the element's last child and takes nothing else from the page.

The light is a set of coloured blobs pinned around the border, shown through a wide window that turns around the element, so its colour changes as it travels. The window is laid out along the border by distance, not by angle, so every part of the light keeps one speed on every side, whatever the element's proportions. Three layers carry it: the stroke on the border, a glow along the inside of the border, and a blurred streak at the head of the light. On an element under 48px tall (a button), the blobs are drawn at its scale.

Options (\`BorderBeamOptions\`):
- \`variant\`: 'rotate' (default), the light around the whole border; or 'line', a light sliding along the bottom edge and breathing, for a search field or an input.
- \`colors\`: 'rainbow' (default), one semantic role (\`'primary'\`), or several (\`['primary', 'info']\`) taken in turn around the border. The rainbow sways slowly through nearby hues; roles keep theirs and follow the theme.
- \`speed\`: laps per lap time (1.96 s; 3.1 s for 'line'), default 1. 2 runs twice as fast, 0 holds the light still. A new speed keeps the light where it is in its lap.
- \`intensity\`: 0 to 1 (default 0.5), how strongly the whole beam shows: 0.25 is a faint light (the level of the library this is adapted from), 1 a vivid one.
- \`glow\`: 0 to 1 (default 0.5), how much the light glows inside the border and how wide its streak blurs. 0 keeps it to the border.
- \`width\`: the stroke width in px. Defaults to the element's border width, and 1 when it has none.
- \`colorScheme\`: 'auto' (default), 'light' or 'dark': the surface the beam is drawn for. A dark surface gets white highlights, a light one dark ones and stronger colour. \`auto\` reads the element's text colour: light text means a dark surface.
- \`active\`: false fades the beam out and removes its layer; true fades it back in (default true).
- \`class\`: classes added to the beam layer.

The beam covers the element's border box and is clipped to its rounded corners, so it rides the border itself and glows only inside the element. A static element is made \`relative\` while the beam is on, to anchor it, and given back its position after. An element that clips its overflow (\`overflow-hidden\`) would cut a beam on its border: there the beam runs just inside the border. Changing an option does not restart the beam. Reduced motion (the OS setting or the Theme \`reduceMotion\` prop) holds the light still and skips the fades. Forced colours hide it.

The light's position lives in registered custom properties on the layer. One is animated with the Web Animations API: \`--border-beam-turn\`, how far the light has gone around the border (360deg is a lap). From it and the element's proportions (\`--border-beam-span\`), CSS works out where the gradients start (\`--border-beam-angle\`) and the angle of each of their stops (\`--border-beam-at-*\`). A browser without CSS trigonometry and \`mod()\` turns the light as a wheel instead, which is faster across the short sides of a long element. 'line' animates \`--border-beam-x\`, \`-w\`, \`-h\`, \`-spike\`, \`-spike2\` and \`-edge\`.

\`setBorderBeamTheme\` and \`useBorderBeamTheme\` customize its parts: \`beam\` (the layer), \`inner\` (the glow inside the border), \`stroke\` (the light on the border) and \`bloom\` (the streak).

Adapted from border-beam by Jakub Antalik (MIT).

\`\`\`svelte
<script lang="ts">
	import { borderBeam } from 'entasis/border-beam';
	import { Card } from 'entasis/card';

	let thinking = $state(true);
</script>

<Card title="Assistant" {@attach borderBeam({ active: thinking, speed: 1.5, glow: 0.8 })}>…</Card>

<label class="flex items-center rounded-full border" {@attach borderBeam({ variant: 'line', colors: ['primary', 'info'] })}>
	<input placeholder="Search" />
</label>
\`\`\`
`;
