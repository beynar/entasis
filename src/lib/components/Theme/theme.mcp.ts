export const themeDescription = `
# Theme

\`Theme\` owns global theme selection, runtime design tokens, shared overlay state, and theme
transitions. Wrap the application once and use the \`ThemeState\` received by the children snippet.
Components below it read the same state with \`useTheme()\` from \`entasis/theme\`, called during
component initialisation; it throws when no \`Theme\` is above. For a palette computed at runtime,
see \`generateColorPalette\` in \`entasis/color-palette\`.

## Runtime design tokens

\`\`\`svelte
<script lang="ts">
	import { Theme, type ThemeDesignTokenMap } from 'entasis/theme';

	let spacing = $state<'small' | 'normal' | 'large'>('normal');
	const designTokens = $derived({
		light: {
			spacing,
			spacingScale: { xs: 1, sm: 1.5, md: 2, lg: 3, xl: 4 },
			radius: 'normal',
			typeScale: 'default',
			raisedWithBorder: true,
			defaultColor: 'neutral'
		},
		dark: {
			spacing,
			spacingScale: { xs: 1, sm: 1.5, md: 2, lg: 3, xl: 4 },
			radius: 'small',
			typeScale: 'compact',
			raisedWithBorder: false,
			defaultColor: 'neutral'
		}
	} satisfies ThemeDesignTokenMap<readonly ['light', 'dark']>);
</script>

<Theme {designTokens} transition="radial-top-right">
	{#snippet children(theme)}
		<button onclick={() => (spacing = spacing === 'small' ? 'large' : 'small')}>
			Change spacing
		</button>
		<button onclick={() => (theme.theme = theme.resolvedTheme === 'dark' ? 'light' : 'dark')}>
			Toggle color scheme
		</button>
	{/snippet}
</Theme>
\`\`\`

\`designTokens\` is keyed by logical theme name and respects the \`attribute\` and \`value\` props.
Eleven presets ship as \`themePresets\` (\`dense\`, \`compact\`, \`balanced\`, \`comfortable\`, \`spacious\`,
\`sharp\`, \`rounded\`, \`display\`, \`editorial\`, \`glass\`, \`terminal\`): \`designTokens={{ light: themePresets.glass.tokens, dark: themePresets.glass.tokens }}\`.
Changing the controlled object updates already-rendered Tailwind utilities without rebuilding CSS.

Four complete looks ship as \`themeBrandPresets\` (\`linear\`, \`shopify\`, \`vercel\`, \`cloudflare\`):
colours, fonts, exact type sizes, control heights, radii and shadows after those products, for
the light and the dark scheme. Spread one into the prop: \`const { light, dark } =
themeBrandPresets.vercel\` then \`designTokens={{ light, dark }}\`. The app loads the fonts the
stacks name; \`googleFonts\` lists the families Google Fonts serves (Cloudflare's stack is the
system font). Each preset's \`layout\` (\`ThemeBrandLayout\`) is how that product arranges its
frame: the \`AppShell\` \`variant\`, whether the sidebar has an icon rail (\`activityBar\`), and the
sidebar's \`size\`, \`density\` and \`activeVariant\`. Tokens cannot set props, so pass these to
\`AppShell\` yourself.

### ThemeDesignTokens

- \`spacing\`: \`'small' | 'normal' | 'large' | number\`. Scales the base spacing unit, including control heights.
- \`spacingScale\`: partial overrides for the strictly increasing \`xs\`, \`sm\`, \`md\`, \`lg\`,
  and \`xl\` spacing multipliers. Defaults to 1/1.5/2/3/4.
- \`radius\`: \`'none' | 'subtile' | 'small' | 'normal' | 'large' | 'round' | number\`.
  Controls take the full multiplier; surface steps (\`lg\` and up) stop at \`large\` (1.5×).
- \`typeScale\`: \`'compact' | 'default' | 'comfortable' | 'large' | TypeScaleOptions\`.
- \`raisedWithBorder\`: toggles the border used by \`raised-*\` utilities.
- \`defaultColor\`: \`Colors\` role kit chrome inherits when a control omits \`color\`.
  Defaults to \`neutral\`. Set \`primary\` to restore an accent-colored kit. Compiles the
  current-color family (\`--color\`, \`--color-readable\`, muted/contrast/light/dark variants)
  and \`--default-color\` onto the theme selector. Do not set \`data-color\` on \`html\`.
- \`defaultDensity\` optionally pins \`'compact' | 'normal' | 'comfortable'\`. By default, density
  follows \`spacing\`. Small (or a factor up to 0.9) selects compact, large (or 1.1 and above)
  selects comfortable, and the middle range selects normal. The component's \`density\` prop
  always wins, even \`density="normal"\`. The spacing unit still scales with \`spacing\`.
  Server rendering uses the forced or default theme, with light for system mode. If spacing
  is only set in the Tailwind plugin, the browser resolves it after mounting.
- \`focusColor\`, \`selectedColor\`, \`hoverColor\`, \`pressedColor\`: the four \`Colors\` **state
  roles**. They pin, for the whole theme, what a focus ring, a persistent selection and the
  transient hover/pressed layer look like, independently of the role of the control the state
  lands on. They compile \`--color-focus\`, \`--color-selected\` (plus its \`-contrast\`,
  \`-readable\` and \`-muted-readable\` companions), \`--color-hover\` and
  \`--color-pressed\` onto the theme selector. There is no \`--color-selected-muted\`: the soft
  fill is a translucent tint of \`--color-selected\` at \`--state-selected-opacity\`, so it reads
  on any surface. None is declared at \`:root\`: every use site
  falls back to the matching current role (\`ring-focus\` is
  \`var(--color-focus, var(--color))\`, \`bg-selected-muted\` tints
  \`var(--color-selected, var(--color))\`, the state layer is
  \`var(--color-hover, currentColor)\` and on \`:active\`
  \`var(--color-pressed, var(--color-hover, currentColor))\`), so leaving them unset changes
  nothing and \`data-color\` keeps moving the states with \`--color\`. Theme-level only: there is
  no per-component override. An unknown role throws.
- \`colors\`: the theme's palette, written over the Tailwind plugin's for that theme only.
  \`surface\`, \`surfaceRecessed\`, \`surfaceCanvas\`, \`surfaceRaised\`, \`surfaceFloating\` set the
  surface ladder; each of the seven roles takes one colour (its other steps are mixed from it in
  CSS) or \`{ base, light, lighter, dark, muted, contrast, readable, mutedReadable }\` to pin
  steps exactly (\`neutral.base\` is the text colour, \`neutral.muted\` the hairline);
  \`hoverOpacity\`, \`pressedOpacity\`, \`selectedOpacity\` (0 to 1) set the state layers.
- \`fonts\`: \`{ sans, mono, serif }\` stacks for \`--font-sans\`, \`--font-mono\`, \`--font-serif\`.
- \`components\`: what a look needs past roles and scales, per component, typed and checked (an
  unknown group or token throws). Each token is optional; unset, the component keeps its own
  default. Groups: \`text\` (color, size, lineHeight, weight, headingColor, headingLetterSpacing,
  titleWeight, smoothing), \`button\` (radius, height, heightSmall, heightLarge, paddingX,
  paddingXLarge, borderWidth, backgroundClip, textSizeLarge, radiusLarge, textSize, neutralFill,
  neutralInk, solidShadow, solidImage, solidEdge, neutralEdge, outlineFill, outlineBorder,
  outlineShadow), \`field\` (labelInk, labelSize, labelWeight, labelGap, border, fill,
  placeholder, textSmall), \`select\` (fill, border, shadow, radius), \`checkbox\` (border,
  radius, size, inset, labelStart, markInset, labelSize), \`switch\` (fill, thumb, radius,
  thumbRadius, width, height, offFill, offBorder, offThumb, labelGap), \`alert\` (softStrength,
  softBorder, softIconInk, radius, textSize, lineHeight, paddingX, paddingY, gap), \`chip\`
  (height, paddingX, backgroundClip, softTint, radius, textSize, outlineFill, outlineBorder,
  neutralFill, fill, ink, border), \`card\` (ring, gap), \`stat\` (fill), \`chart\` (fill),
  \`panel\` (radius), \`sidebar\` (fill, itemHeight, itemRadius, itemInk, activeFill, activeInk,
  activeShadow, labelInk, labelSize, labelWeight), \`table\` (fill, headerFill, headerInk,
  headerSize, headerWeight, headerBorder, cellInk, cellPaddingX, cellPaddingY, rowBorder, radius),
  \`pagination\` (radius, currentFill, currentInk, currentBorder). \`componentTokenVariables\` maps each \`group.token\` to the custom
  property the component reads, for a theme written in plain CSS.
- \`variables\`: any other custom properties, written last so they win over everything above:
  exact \`--text-*\` sizes and \`--text-*--line-height\`, \`--font-weight-*\`, \`--tracking-*\`,
  \`--control-height-*\`, \`--row-height-*\`, \`--radius-*\`, \`--elevation-1\`…\`5\` and
  \`--elevation-tint-*\`. A key that is not a custom property throws.

A component's resolved density selects utility classes. The global spacing token sets the
size of each spacing unit.

Generated interfaces should use the public \`xs | sm | md | lg | xl\` vocabulary through component
props and named gap/padding utilities. \`micro\` and \`layout-*\` are internal recipe tokens. Prefer
parent-owned gaps over child margins; do not emit arbitrary spacing or unsupported radius values.

## Theme selection

The selection props wrap \`svelte-themes\`: \`themes\`, \`defaultTheme\`, \`forcedTheme\`,
\`systemTheme\`, \`syncColorScheme\`, \`transitionOnChange\`, \`storageKey\`, \`attribute\`,
\`value\`, and \`colorScheme\`. The default themes are light and dark, with system selection
enabled. \`systemTheme\`, \`syncColorScheme\`, and \`transitionOnChange\` all default to
\`true\`; they map onto the library's \`enableSystem\`, \`enableColorScheme\`, and
\`disableTransitionOnChange\` options.

\`ThemeState\` exposes \`theme\`, \`resolvedTheme\`, \`themes\`, and \`systemTheme\`. Assign
\`theme.theme\` to switch themes. The optional \`transition\` prop applies a named view transition;
unsupported browsers and reduced-motion users switch instantly. Pass
\`{ type, duration, easing }\` instead of a name to tune its timing, e.g.
\`transition={{ type: 'radial-top-right', duration: 600 }}\` (duration in ms; grid and shutter steps
scale with it).

\`spinnerVariant\` sets the global default spinner animation. The children snippet is required.

## Popover arrows

Set \`popover.arrow\` on Theme once for all colour schemes. Choose \`'triangle'\` (or \`true\`),
\`'rounded'\`, \`'tail'\` or \`false\`. The setting applies to floating Popover, PopupMenu, HoverCard,
LinkPreview, targeted Tour steps and anchored confirmations. Changing it updates open panels.
An explicit \`arrow\` prop wins, including \`false\`. With no setting, targeted tours and anchored
confirmations retain their triangles and the other panels have no pointer.

\`\`\`svelte
<script lang="ts">
	import { Theme } from 'entasis/theme';
	import { Popover } from 'entasis/popover';
</script>

<Theme popover={{ arrow: 'tail' }}>
	<Popover trigger={{ content: 'Message' }}>You have a new reply.</Popover>
	<Popover arrow="rounded" trigger={{ content: 'Status' }}>Saved</Popover>
	<Popover arrow={false} trigger={{ content: 'Details' }}>Last updated today.</Popover>
</Theme>
\`\`\`

Listboxes, tooltips, context menus, submenus and panels with custom positioning skip the
theme default. Inline panels, mobile sheets and centred tour steps have no pointer.
Use \`components.popover.arrow\` for CSS classes on the pointer.

## Motion tokens

Motion is a token scale like spacing and radius: six duration steps, four easing roles and four
shape tokens.
\`motion\` retunes them app-wide; an omitted token keeps its default.

| Duration   | Default |     | Easing role  | Default       |
| ---------- | ------- | --- | ------------ | ------------- |
| \`instant\`  | 0ms     |     | \`standard\`   | \`cubicInOut\`  |
| \`fast\`     | 150ms   |     | \`enter\`      | \`cubicOut\`    |
| \`normal\`   | 200ms   |     | \`exit\`       | \`cubicOut\`    |
| \`moderate\` | 250ms   |     | \`emphasized\` | \`backOut\`     |
| \`slow\`     | 300ms   |     |              |               |
| \`slower\`   | 500ms   |     |              |               |

Durations rank surfaces by size: tooltips \`fast\`, menus and popovers \`normal\`, dialogs, toasts
and revealed content \`moderate\`, drawers and sheets \`slow\`. A surface takes \`enter\` on the way
in and \`exit\` on the way out, and leaves in 80% of the time it took to arrive; something moving
between two places takes \`standard\`.

Four shape tokens sit beside them: \`exitRatio\` (0.8, an exit's share of its entrance),
\`surfaceScale\` (0.95, what popovers, menus, tooltips, dialogs and floating windows grow from),
\`pressScale\` (0.97, what a pressed Button or Pagination item shrinks to) and \`stretch\` (1.25, how
far a Switch thumb stretches halfway across). Each is also a CSS variable on \`html\`
(\`--motion-exit-ratio\`, \`--motion-surface-scale\`, \`--motion-press-scale\`, \`--motion-stretch\`).

\`\`\`svelte
<script lang="ts">
	import { Theme } from 'entasis/theme';

	let { children } = $props();
</script>

<Theme motion={{ duration: { normal: 150, slow: 260 }, easing: { standard: 'quintOut' } }}>
	{@render children()}
</Theme>
\`\`\`

The Tailwind plugin emits the same scale as CSS variables on \`html\` (\`--duration-normal\`,
\`--ease-standard\`, ...) plus the matching \`duration-*\` / \`ease-*\` utilities, so CSS transitions
and Svelte transitions read one set of numbers. The \`motion\` prop rewrites those variables on
\`html\` at runtime and \`designTokens.motion\` rewrites them again per theme, layered over the prop;
\`ThemeState.motion\` resolves through the same two rungs, so the utilities and the presets never
disagree. \`ThemeState.transition\` is a deprecated alias for its \`normal\` duration and \`standard\`
easing. Reduced motion resolves every duration to 0 and collapses the \`--duration-*\` variables via
the \`data-entasis-reduce-motion\` attribute on \`html\`.

Components keep their own transition in a reserved \`motion\` slot on their theme, so the \`theme\`
prop covers motion as well as classes:

\`\`\`svelte
<script lang="ts">
	import { Dialog } from 'entasis/dialog';
</script>

<Dialog theme={{ motion: { duration: 'fast', easing: 'emphasized' } }} title="Quick">Body</Dialog>
\`\`\`

## Component theme registry

In development, unknown names and part keys in \`components\` produce warnings. To register your own Tailwind utilities, group their literal names by the core or Entasis utility group they replace. This applies only to component classes inside the current Theme. The app supplies their CSS. Modifiers such as \`md:\` form separate groups.

\`\`\`svelte
<Theme
	classGroups={{px:['page-gutter'], p:['page-padding']}}
	components={{
		'page-shell': {
			headerInner:{base:'page-gutter'},
			contentInner:{padding:{normal:'page-padding'}}
		}
	}}
>
	{@render children()}
</Theme>
\`\`\`

For a shared width and side padding, use \`designTokens.light.components.pageShell\` with \`maxWidth\` and \`gutter\`. Both accept CSS lengths.


\`components\` sets app-wide component theme defaults without a wrapper component per component:
it is keyed by theme name (\`dialog\`, \`button\`, ...) and each entry takes the same slots as that
component's \`theme\` prop, the \`motion\` slot included. A \`set<Component>Theme\` call in a subtree
beats the registry, and an instance \`theme\` prop beats both — per slot: each rung layers on the one
below it, so a subtree that restyles one slot keeps the registry's others.

\`\`\`svelte
<script lang="ts">
	import { Theme } from 'entasis/theme';

	let { children } = $props();
</script>

<Theme
	components={{
		dialog: { motion: { duration: 'fast' }, content: { base: 'rounded-2xl' } },
		button: { root: { base: 'tracking-wide' } }
	}}
>
	{@render children()}
</Theme>
\`\`\`

## Reduced motion

\`reduceMotion\` forces reduced motion on (\`true\`) or off (\`false\`) for every entasis animation,
overriding the OS \`prefers-reduced-motion\` setting; omit it to follow the OS. The live result is
exposed as \`ThemeState.preferReducesMotion\` (reactive, so it updates when the OS setting changes)
and mirrored as a \`data-entasis-reduce-motion\` attribute on \`html\` for CSS-only animations.

\`\`\`svelte
<script>
	import { Theme } from 'entasis/theme';

	let { children } = $props();
</script>

<Theme reduceMotion>{@render children()}</Theme>
\`\`\`

## Content Security Policy

\`webmcp\` exposes the interface to AI agents running in the browser: forms, buttons, menus, links, tables and the other components that act or show data become WebMCP tools, described from their existing props. Off by default, experimental, and without effect where the browser has no WebMCP. See \`entasis/webmcp\`.

\`nonce\` is stamped on every \`<script>\` and \`<style>\` the Theme and the components below it
inject: the theme and viewport boot scripts, the design-token stylesheet, the \`transitionOnChange={false}\`
style, and the CDN loaders of PhoneInput, Map and Mermaid (the document print frame and Mermaid's own
svg \`<style>\` too). Drag-and-drop base styles are rules in the Tailwind plugin CSS, so nothing is
injected for them. Generate one nonce per request in \`hooks.server.ts\`, send it through \`locals\` to
\`<Theme nonce>\`, and send the Content-Security-Policy header yourself with that same nonce.
SvelteKit's \`kit.csp\` cannot be used for this: it generates its own nonce per request, exposes it
only as \`%sveltekit.nonce%\` in \`app.html\`, and has no option to take yours, so the header would
carry one nonce while the Theme's tags carry another. Leave \`kit.csp\` unset and put the nonce on
SvelteKit's own inline tags in \`transformPageChunk\`:

\`\`\`ts
// doc-fence: skip (needs nonce declared on the app's App.Locals)
// src/hooks.server.ts
import type { Handle } from '@sveltejs/kit';

export const handle: Handle = async ({ event, resolve }) => {
	const nonce = crypto.randomUUID();
	event.locals.nonce = nonce;
	const response = await resolve(event, {
		// Adds the nonce to SvelteKit's inline <script> and <style> tags; tags that already carry one
		// (the Theme's) are left alone.
		transformPageChunk: ({ html }) =>
			html.replace(/<(script|style)(?=[\\s>])(?![^>]*\\snonce=)/g, \`<$1 nonce="\${nonce}"\`)
	});
	response.headers.set(
		'content-security-policy',
		\`script-src 'self' 'nonce-\${nonce}'; style-src 'self' 'nonce-\${nonce}'; style-src-attr 'unsafe-inline'\`
	);
	return response;
};
\`\`\`

\`\`\`ts
// doc-fence: skip (needs nonce declared on the app's App.Locals)
// src/routes/+layout.server.ts
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals }) => ({ nonce: locals.nonce });
\`\`\`

\`\`\`svelte
<!-- src/routes/+layout.svelte -->
<script lang="ts">
	import { Theme } from 'entasis/theme';

	let { data, children } = $props();
</script>

<Theme nonce={data.nonce}>
	{@render children()}
</Theme>
\`\`\`

Server-rendered \`style\` attributes (\`style:\` directives) are not covered by a nonce: allow them with
\`style-src-attr 'unsafe-inline'\` (as above). \`ThemeState.nonce\` exposes the value to your own injected code.

## Shadow DOM and portal containers

Dialogs, popovers, menus, tooltips and the floating-window layer mount in \`document.body\`. Inside a
shadow root they mount in that root so adopted styles keep applying. \`portalContainer\` overrides both:
an element or shadow root, or a function returning one for a container that is not rendered yet.
A function that reads \`$state\` (as below) moves the floating-window layer in as soon as the container
appears; a function over a plain variable is read each time a panel mounts, so the layer, which mounts
with the Theme, needs the container to exist by then.
Outside presses and Escape are heard on the document a panel lives in, so a panel rendered into an
iframe's document dismisses correctly.

\`\`\`svelte
<script lang="ts">
	import { Theme } from 'entasis/theme';

	let { children } = $props();
	let host = $state<HTMLElement>();
</script>

<div bind:this={host}></div>
<Theme portalContainer={() => host}>
	{@render children()}
</Theme>
\`\`\`

When several Themes are mounted, the most recently mounted one that sets \`portalContainer\` wins.

## Scroll lock and viewport variables

A dialog or popover locks page scroll with a \`data-entasis-scroll-lock\` attribute on \`<html>\` and one
rule in the Tailwind plugin CSS (\`overflow: hidden\`); nothing is written to inline styles, so a lock a
third-party library holds on the same element is neither overwritten nor released early. While
locked, the hidden scrollbar's room is kept with \`scrollbar-gutter: stable\` (the lock measures the
page and pads the scrollbar's width instead where the gutter does not hold) unless the page already reserves a gutter, so there is no double gutter. Two variables
describe the viewport for your own layout:

- \`--entasis-scrollbar-width\`: set on \`<html>\` while locked, the width in px of the scrollbar the
  lock hides (\`0px\` with overlay scrollbars). Add it to \`position: fixed\` bars:
  \`padding-inline-end: var(--entasis-scrollbar-width, 0px)\`.
- \`--keyboard-inset\`: the height in px the on-screen keyboard covers at the bottom of the layout
  viewport, measured from the visual viewport (\`0px\` without a keyboard, while pinch-zoomed, and in
  browsers that resize the layout viewport for the keyboard). Pin a bottom bar above the keyboard with
  \`bottom: var(--keyboard-inset)\`.
- \`--visual-viewport-top\`: how far in px the visible area starts below the top of the layout
  viewport. iOS scrolls it down to bring a focused field above the keyboard, and fixed content then
  starts above the screen; pad it by this to keep it visible (\`0px\` without a keyboard and while
  pinch-zoomed). The layout viewport is the larger of \`innerHeight\` and the root's
  \`clientHeight\`, because iOS 26 shrinks \`innerHeight\` along with the keyboard.

On iOS, the same script adds \`maximum-scale=1\` to the page's \`<meta name="viewport">\` (when it
sets no \`maximum-scale\` of its own). Safari otherwise zooms the page into any text field below
16px when it takes focus and leaves it zoomed. iOS ignores the limit for the user's own pinch zoom,
so the page stays zoomable; other platforms would honour it, so they are left alone.

## Build-time boundary

The Tailwind plugin still generates color palettes and registers utility names, variants,
keyframes, and spinner CSS. Spacing, radius, typography scale, raised borders,
\`defaultColor\` and the four state roles (\`focusColor\`, \`selectedColor\`, \`hoverColor\`,
\`pressedColor\`) belong to \`Theme.designTokens\`; colors remain CSS variables and can be
overridden directly. \`ThemeState.defaultColor\` exposes the active role. Kit chrome should
resolve omitted \`color\` props with \`useDefaultColor\`. Value indicators (Slider, Progress,
ProgressCircle) read \`selectedColor\` first: what is on or filled shares one role.

\`ThemeState.defaultDensity\` and \`--default-density\` expose the active density. In a custom
component, import \`useDefaultDensity\` from \`entasis/theme\` and resolve the optional prop with
\`const density = $derived(useDefaultDensity(densityProp))\` to follow theme changes.

## A layer the app keeps itself

Entasis listens for Escape on \`window\`, so a side panel of your own may hear it first. \`useHasOpenLayer()\` from \`entasis/theme\` returns a reactive function that says whether Escape belongs to an open entasis layer: leave the key alone while it is true.

\`\`\`svelte
<script lang="ts">
	import { useHasOpenLayer } from 'entasis/theme';

	let { onClose }: { onClose: () => void } = $props();
	const hasOpenLayer = useHasOpenLayer();
</script>

<svelte:window
	onkeydown={(event) => {
		if (event.key === 'Escape' && !hasOpenLayer()) onClose();
	}}
/>
\`\`\`
`;
