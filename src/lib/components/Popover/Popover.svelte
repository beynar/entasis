<script lang="ts" generics="Payload = unknown">
	import { untrack } from 'svelte';
	import type { PopoverProps } from './popover.props.js';
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	import { PopoverState } from './popover.state.svelte.js';
	import PopoverPanel from './PopoverPanel.svelte';
	import Button from '../Button/Button.svelte';
	import type { LazyModule } from '$lib/utils/lazyModule.svelte.js';
	import { composeHandlers } from '$lib/utils/handlers.js';

	let {
		open = $bindable(),
		defaultOpen = false,
		trigger,
		openOnClick = true,
		adopt,
		contents,
		onReady,
		...options
	}: PopoverProps<Payload> & {
		/** @internal A trigger rendered by the owner, which this popover anchors to. */
		adopt?: HTMLElement;
		/** @internal What the panel shows, fetched apart: the panel opens once it is here. */
		contents?: LazyModule<unknown>;
		/** @internal */
		onReady?: (popover: PopoverState<Payload>) => void;
	} = $props();

	const id = $props.id();
	const openState = createBindableValue(
		() => open,
		(next) => {
			open = next;
		},
		() => defaultOpen
	);

	// The state reads the props themselves, with the defaults of `popover.state.svelte.ts`: forty getters
	// written here would be forty closures for each closed popover on the page.
	const popover = new PopoverState<Payload>(options, openState, id, () => contents);
	if (untrack(() => adopt)) {
		$effect(() => popover.reference(adopt!));
	}
	untrack(() => onReady?.(popover));
	// The template's top-level blocks are written back to back: whitespace between them would be
	// text nodes beside the trigger, so a popover trigger in running text (a mention opening a
	// HoverCard at the start of a message) would start a space to the right of the line.
</script>

{#if trigger}
	<!-- Trigger first: an inline panel then follows it in the document flow. Floating and
	     mobile-sheet panels portal out, so source order does not reach them. -->
	{#if typeof trigger === 'function'}
		{@render trigger?.(popover)}
	{:else if typeof trigger !== 'boolean'}
		{@const { content, children, onclick, ...buttonProps } = trigger}
		<Button
			type="button"
			{...buttonProps}
			{...popover.triggerProps}
			onclick={composeHandlers(onclick, (event) => {
				if (openOnClick) popover.toggle(event);
			})}
			children={children ?? content}
			{@attach popover.reference}
		/>
	{/if}
{/if}{#if popover.live}<PopoverPanel
		{...options}
		{trigger}
		{popover}
		attachments={popover.attachments}
	/>{/if}
