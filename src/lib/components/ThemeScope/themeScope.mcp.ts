export const themeScopeDescription = `
# ThemeScope Component

Import from \`entasis/theme-scope\`. Gives one part of a page its own corner radius and density, and leaves the rest as the theme set it: square corners and tight rows for a table of invoices, large corners and room for an offer.

What the part opens follows it. A menu, a dialog or a floating window is drawn at the end of the page, outside the scope's markup, and still takes the corners and the density of the scope it was opened from.

## Basic Usage

\`\`\`svelte
<script>
	import { Card } from 'entasis/card';
	import { ThemeScope } from 'entasis/theme-scope';
</script>

<ThemeScope radius="none" density="compact">
	<Card title="Invoices">…</Card>
</ThemeScope>
\`\`\`

## Props

- **radius**: 'none' | 'subtile' | 'small' | 'normal' | 'large' | 'round' | number. The steps of the theme's \`radius\` token, or a number that multiplies them (\`1\` is \`normal\`). Every corner inside follows it: components, and your own \`rounded-md\`. Panels stop at \`large\` so that \`round\` turns buttons and fields into pills, not cards.
- **density**: 'compact' | 'normal' | 'comfortable'. What a component inside takes when it sets no \`density\` itself. It changes the space inside components, not their size or the \`gap\` of your Stack.
- **as**: the element rendered around the content, such as \`section\` (default: \`div\`).
- **class**, **style** and native attributes go on that element. It is a plain block; pass \`class="contents"\` when it must not take part in the layout around it.
- **ref**: HTMLElement | null (bindable).

A prop left out keeps the value of the page, or of the scope around. A component's own \`density\` always wins.

## What stays as it was

- Pills: a Chip, a Switch, an Avatar, a Tooltip and anything \`rounded-full\` keep their shape.
- Corners the theme pins for a component (\`designTokens.components.button.radius\` and the like) are replaced by the scope's when it sets \`radius\`. Those of a Chip and a Switch are kept.
- Toasts, \`confirmation()\` and \`ask()\` belong to the whole app: they are called from code, not from a place in the page, and keep the theme's look.

## Nested scopes

\`\`\`svelte
<script>
	import { TextInput } from 'entasis/text-input';
	import { ThemeScope } from 'entasis/theme-scope';
</script>

<ThemeScope radius="large" density="comfortable">
	<TextInput label="Company" />
	<ThemeScope density="compact">
		<TextInput label="Large corners, tight" />
	</ThemeScope>
</ThemeScope>
\`\`\`

## Styling hooks

The root carries \`data-slot="theme-scope"\`, and \`--default-density\` holds the density for your own CSS. In a component of yours, \`useDefaultDensity(density)\` from \`entasis/theme\` returns it.
`;
