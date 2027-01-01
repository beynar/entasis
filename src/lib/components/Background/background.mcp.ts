export const backgroundDescription = `
# Background Component

Import from \`entasis/background\`. A living background in the colors of your theme: a band of colors that follows a shape, made of the texture you choose (grain, halftone, silk, liquid metal, linocut, chalk, mosaic…). It drifts slowly, and holds still for people who ask for less motion.

It works in two steps. The **shape** and its settings lay the gradient down, or an **image** does; the **texture** says what it is made of. Every setting is a number, so the same component gives a quiet page header or a loud poster.

## Basic Usage

\`\`\`svelte
<script>
	import { Background } from 'entasis/background';
	import { Heading } from 'entasis/heading';
</script>

<Background shape="wave" texture="grain" class="rounded-xl p-12">
	<Heading>Ship on Friday</Heading>
</Background>
\`\`\`

The content sits on it and gives it its size. Without content, give it one: \`class="h-80"\`, or \`class="absolute inset-0 -z-10"\` to fill a parent that is \`relative isolate\`.

## Props

### Colors
- **colors**: Array<role | 'surface' | CSS color>, up to ten. The band, from its leading edge to its trailing one. By default the theme's: \`primary\`, \`neutral\`, \`danger\`, \`warning\` on a light base, with the last two swapped on a dark one so that the band always melts into it. A \`base\` written as a hex, \`rgb()\`, \`oklab()\`, \`oklch()\`, black or white says which it is; over any other the color scheme does. Any CSS color works, custom properties included: \`['#1F4BFF', 'var(--brand)', 'warning']\`. A translucent one lies on the base. Roles are read where the background is, so a ThemeScope around it applies, and are followed when the theme changes.
- **base**: role | 'surface' | CSS color (default: 'surface'). The color around the band. \`transparent\` shows what is behind.

### Shape
- **shape**: 'wave' | 'arch' | 'slope' | 'ring' | 'orb' | 'spiral' | 'flow' (default: 'wave').
- **scale**: number (default: 1). How large the shape is: the length of a wave, the size of a ring.
- **amplitude**: number, -1 to 1 (default: 0.5). How far it swings: the height of a wave, the lobes of a ring. Below 0 it swings the other way: a hill becomes a valley. At 0 a wave or a slope only follows \`warp\`; set both to 0 for a straight band. \`flow\` keeps its small forms.
- **breadth**: number (default: 0.6). How much room the band takes: at 1 a wave goes from one side of the box to the other, and the arms of a spiral touch. Up to 1.5 is useful for the other shapes.
- **softness**: 0 to 1 (default: 1). How much the colors melt into each other; 0 gives flat bands.
- **tail**: 0 to 1 (default: 0.5). How much longer the trailing side is than the leading one.
- **warp**: 0 to 1 (default: 0.2). Bends the shape at random.
- **angle**: degrees (default: 0). **x**, **y**: 0 to 1 (default: 0.5), where it is centered.
- **seed**: number (default: 1). Another number, another background; the same settings always start from the same picture.

The shape is laid out from the box, so a composition made in a card holds in a wide header. \`spiral\` and \`flow\` are measured on its shorter side, and grow in a box longer than three to one, so that they still fill it.

### Image
- **image**: string | \`{ src, fit?, ownColors? }\`. A picture in place of the shape. Its tones say where the colors go: the base for those as light (or, on a dark base, as dark) as it is, then \`colors\` in order, up to the last one at the other end. Without \`colors\`, the theme's are put in order of lightness. The textures print it.
  - **fit**: 'cover' | 'contain' (default: 'cover'). \`contain\` shows all of it on the base: for a cut-out or a logo. What is transparent is the base; a logo of one tone takes the last color.
  - **ownColors**: boolean (default: false). Keeps the colors of the picture: only the texture is added, and the base shows between the marks.

The settings of the shape apply to it: \`scale\` is its size, \`x\` and \`y\` place it as \`object-position\` does, \`amplitude\` is its contrast (0.5 as it is, below 0 its negative), \`breadth\` how much of it is colored (0.6 as it is), \`softness={0}\` flattens it into a few tones, \`warp\` makes it sway like water (0 holds it), \`angle\` turns it. \`tail\` does nothing.

\`\`\`svelte
<script>
	import { Background } from 'entasis/background';
</script>

<Background image="/hills.jpg" texture="halftone" class="h-96" />
<Background image="/portrait.jpg" colors={['primary']} texture="linocut" class="h-96" />
<Background image={{ src: '/logo.svg', fit: 'contain' }} scale={0.8} texture="chalk" class="h-96" />
<Background image={{ src: '/hills.jpg', ownColors: true }} texture="mosaic" class="h-96" />
\`\`\`

A picture from another site can only be drawn if that site allows it (CORS, as image CDNs do). Where it cannot be, or without WebGL 2, the picture itself is shown. It is decoration too: one that means something belongs in an \`<img>\` with its \`alt\`.

### Texture
- **texture**: a name, \`{ type, scale?, strength?, angle? }\`, or a list of either. \`scale\` is relative to the texture's own (default: 1). \`strength\` goes from 0, where nothing changes, to 1 (default: 0.5). \`angle\`, in degrees, turns those that have a direction: \`ribbed-glass\`, \`silk\`, \`halftone\`, \`hatching\`, \`chalk\` and \`linocut\`.

| Texture | What it looks like |
| --- | --- |
| \`grain\` | sprayed specks |
| \`dither\` | the squares of an early screen |
| \`halftone\` | the dots of a printed page |
| \`thread\` | fine lines woven along the shape |
| \`pixel\` | large squares of one color each, scattered past a strength of 0.5 |
| \`ribbed-glass\` | seen through fluted glass |
| \`smoke\` | torn and carried like a cloud |
| \`silk\` | laid on folded satin |
| \`liquid-metal\` | poured, and reflected again and again |
| \`hatching\` | pen strokes that cross where it gets darker |
| \`chalk\` | rubbed over the tooth of the paper |
| \`linocut\` | cut with a gouge and printed |
| \`pointillism\` | dabs of pure color side by side |
| \`mosaic\` | small stones, each cut to fit, a few from another color |
| \`low-poly\` | folded into facets that catch the light |
| \`wireframe\` | a net of fine lines |

Several textures stack: each goes over the one before it, and all of them show. What bends (\`ribbed-glass\`, \`smoke\`, \`silk\`, \`liquid-metal\`) bends everything listed before it, so \`['halftone', 'silk']\` creases the dots and \`['silk', 'halftone']\` prints round dots on creased colors. Pieces (\`pixel\`, \`mosaic\`, \`low-poly\`) cut each other up. Marks (\`hatching\`, \`chalk\`, \`linocut\`, \`pointillism\`) over marks leave what both cover. \`wireframe\` is cast over the colors instead of standing on the bare base. Two are usually enough; \`grain\` and \`wireframe\` go with anything, \`dither\` with \`halftone\` is the one to avoid.

\`hatching\`, \`chalk\`, \`linocut\`, \`pointillism\` and \`wireframe\` leave the base bare between their marks. They read best with one or two strong colors on a pale base: \`colors={['primary']}\`.

\`\`\`svelte
<script>
	import { Background } from 'entasis/background';
</script>

<Background
	shape="slope"
	colors={['info', 'neutral', 'warning']}
	texture={[{ type: 'silk', scale: 1.4 }, { type: 'grain', strength: 0.3 }]}
	class="h-96"
/>
\`\`\`

### Motion
- **speed**: number (default: 1). 0 holds it still once it is in.
- **paused**: boolean. Holds it as it is.
- **entrance**: boolean | 'draw' | 'grow' | 'fade' | \`{ type?, duration?, delay?, easing?, from? }\` (default: true). How it comes in, once, when it is first in view. \`true\` picks the one that suits the shape, \`false\` has it there at once.

| Entrance | What happens |
| --- | --- |
| \`draw\` | a stroke runs along the shape: a band unrolls across the box, a ring closes, a spiral winds out from its heart. For \`wave\`, \`slope\`, \`ring\` and \`spiral\` by default |
| \`grow\` | everywhere at once: a band opens from a line and takes its curve, an orb spreads from its center, free forms swell out of the base. For \`arch\`, \`orb\`, \`flow\` and an \`image\` by default |
| \`fade\` | in place, out of the base |

An \`image\` develops as a print does, its strongest tones first: from one side to the other with \`draw\`, everywhere at once with \`grow\`. The textures take part: a halftone grows dot by dot, a dither square by square, metal fills with its reflections.

- **duration**: Theme duration token or milliseconds (default: 2000). **delay**: milliseconds (default: 0).
- **easing**: Theme easing role or easing name (default: 'enter').
- **from**: 'start' | 'center' | 'end' (default: 'start'). Where a \`draw\` starts. A ring and an orb start from the top, clockwise.

\`\`\`svelte
<script>
	import { Background } from 'entasis/background';
</script>

<Background shape="wave" texture="silk" class="h-96" />
<Background shape="arch" entrance="fade" class="h-96" />
<Background shape="ring" entrance={{ from: 'center', duration: 3000, easing: 'sineInOut' }} class="h-96" />
<Background shape="orb" entrance={false} class="h-96" />
\`\`\`

Until it comes in only the base shows, server rendering included, so nothing flashes before it. With \`entrance={false}\` the server sends a picture of the background instead: choose it where it has to be there from the first moment, or without scripts. There is no entrance under reduced motion nor while \`paused\`: the background is there at once. To play it again, wrap it in \`{#key}\`. A panel that is on screen but hidden with \`visibility\` or \`opacity\` counts as in view: put the background in an \`{#if}\` to see it come in as the panel opens.

- **interactive**: boolean | \`{ scale?, strength? }\` (default: false). Follows the pointer: the colors around it are pulled along and swing back, like a liquid. A finger does it too, also while it scrolls the page, which it never holds up. \`scale\` is how far around the pointer it is felt (default: 1), \`strength\` how much, from 0 to 1 (default: 0.5). It works under content and with \`speed={0}\`, and rests while \`paused\`.

\`\`\`svelte
<script>
	import { Background } from 'entasis/background';
</script>

<Background shape="orb" texture="halftone" interactive class="h-96" />
<Background texture="silk" interactive={{ scale: 1.5, strength: 0.8 }} class="h-96" />
\`\`\`

It never moves under reduced motion, and it stops drawing off screen and in a hidden tab.

### Content and styling
- **children**: Snippet. What sits on the background.
- **ref** (bindable, the root), **class**, **style**, **theme** (\`root\`, \`still\`, \`image\`, \`canvas\`) and native attributes.

The root carries \`data-slot="background"\`, \`data-shape\` (\`image\` for a picture), \`data-texture\`, and \`data-painted\` once the drawing is up.

## Good to know

- It is decoration: hidden from assistive technology, and it carries no meaning.
- One that moves next to content people read needs a way to stop it: bind a pause button to \`paused\`, or set \`speed={0}\`.
- Text on it needs care. Keep the band away from the words (\`y\`, \`breadth\`), or put them on a Card.
- With \`entrance={false}\` or \`paused\`, the server sends the same shape and colors as the first picture the browser draws, as an SVG that follows the theme, so nothing jumps when scripts start. It has no texture yet, so one that bends the shape (\`silk\`, \`smoke\`, \`ribbed-glass\`, \`pixel\`, \`liquid-metal\`, \`mosaic\`, \`low-poly\`) moves away from it: those come up from it in a little over a second. It weighs 1 to 3 kB compressed for most settings, 5 to 6 kB for \`spiral\` and \`flow\`, and up to 18 kB for the most detailed ones. A \`spiral\` or a \`flow\` with too many forms to send, most often one with a small \`scale\`, starts from its base and fades in.
- With an \`image\`, the server sends it as it is where it keeps its own colors; in the theme's it can only be there once the browser has drawn it, so it fades in from the base.
- For that picture the theme's roles are opaque, unless the \`designTokens\` of \`<Theme>\` say otherwise. With a translucent one set in CSS only, write it out: \`base="var(--color-surface)"\`.
- Without WebGL 2 that picture stays; where the server sent none, a CSS gradient of the same colors stands in.
- All the backgrounds of a page share one WebGL context, so a list of them is fine. A full-page one with \`smoke\`, \`silk\`, \`liquid-metal\`, \`pointillism\` or \`wireframe\` costs the most; \`speed={0}\` makes any of them free once drawn.
`;
