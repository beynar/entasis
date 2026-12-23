export const transitionSizeDescription = `
# Transition size

Import from \`entasis/transition-size\`.

\`transitionSize(options?)\` creates a Svelte attachment that animates its element from one size to the next when its content changes, instead of letting it jump: \`<div {@attach transitionSize()}>\`. Attach it to the element that holds the content, or to a component that passes attachments to its root (Card…). It adds no element. Pagination, Calendar, Tooltip and the mobile sheet of Popover use it.

Use it when content is swapped in place: the steps of a form, a sign-in turning into a sign-up, a result replacing a loader, a message that appears. To slide from one panel to the next as well, use \`Stepper\` (\`entasis/stepper\`) or \`Tabs\` (\`entasis/tabs\`), which animate their own height; do not add this to them. To open and close one section, use \`Collapsible\` or \`Accordion\`.

Options (\`TransitionSizeOptions\`):
- \`axis\`: 'height' (default), 'width' or 'both'. The other size follows the content at once. With 'width' and 'both' the content is held at its final width during the travel, so text does not wrap again on the way; give the element a width that hugs its content (\`w-fit\`, \`inline-flex\`), and \`whitespace-nowrap\` when it holds bare text.
- \`duration\`: a duration token of the theme ('fast', 'normal', 'moderate', 'slow'…) or a number of ms. Default 'normal' (200 ms).
- \`easing\`: an easing token of the theme ('standard', 'enter'…) or a named curve ('quintOut'…). Default 'standard'.
- \`enabled\`: \`() => boolean\`, read at each change. Returning false lets the element take its new size at once.

What animates: a change of the content, that is nodes added or removed, text, and the \`class\`, \`hidden\` and \`open\` attributes, on the element or anywhere inside it. The travel starts before the change is painted. A size that changes on its own (the window, a font or an image that loads, an inline \`style\`, an Accordion animating inside) is followed at once. A change during a travel starts from the size on screen; one that keeps the same target leaves the travel alone.

The element keeps its natural size at rest: no height is pinned, so it still follows its container. During the travel its content is cut at the edges that move (\`overflow: clip\` on that axis), and only there; centred content keeps its start in sight until it fits. Reduced motion (the OS setting or the Theme \`reduceMotion\` prop) takes the new size at once. Call it while a component renders, inside \`<Theme>\`.

It animates the element, not its content. For a cross-fade, stack the leaving and the entering content in one grid cell (\`grid *:[grid-area:1/1]\`) so they do not pile up, and keep the exit short: the element shrinks once the leaving content is gone.

\`\`\`svelte
<script lang="ts">
	import { fade } from 'svelte/transition';
	import { transitionSize } from 'entasis/transition-size';
	import { Card } from 'entasis/card';

	let step = $state<'email' | 'code'>('email');
	let status = $state('Saved');
</script>

<Card>
	<div class="grid *:[grid-area:1/1]" {@attach transitionSize({ duration: 'slow' })}>
		{#key step}
			<div in:fade={{ duration: 200, delay: 80 }} out:fade={{ duration: 80 }}>
				{step === 'email' ? 'Your email' : 'The code we sent you, and how to get a new one'}
			</div>
		{/key}
	</div>
</Card>

<span class="inline-flex whitespace-nowrap" {@attach transitionSize({ axis: 'width' })}>{status}</span>
\`\`\`
`;
