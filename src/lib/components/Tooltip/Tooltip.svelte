<script lang="ts">
	import { untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	import Button from '../Button/Button.svelte';
	import { useTheme } from '../Theme/theme.state.svelte.js';
	import type { TooltipProps } from './tooltip.props.js';
	import { tooltip } from './tooltip.attachment.svelte.js';

	let { trigger, open = $bindable(), defaultOpen = false, ...options }: TooltipProps = $props();

	const theme = useTheme();
	const openState = createBindableValue(
		() => open,
		(next) => {
			open = next;
		},
		() => defaultOpen
	);

	// The primitive owns hover, focus and `aria-describedby`; the component only hands it an
	// element and keeps that element around so `open` can seed the shared surface directly.
	// The rest object from `$props()` stays reactive, so the primitive reads live option values.
	// svelte-ignore state_referenced_locally
	const attachTooltip = tooltip(options);
	const attach: Attachment<HTMLElement> = (node) => {
		const detach = attachTooltip(node, bindSurface);
		// A trigger that comes later may find its tooltip already asked to be open.
		if (untrack(() => openState.value)) untrack(() => attachTooltip.wake());
		return detach;
	};

	// What ties `open` to the surface every tooltip shares, from the first time someone reaches for
	// this one, or its owner opens it.
	const bindSurface = (element: HTMLElement) => {
		// Both derived values are booleans that stay stable while this tooltip owns the surface, so
		// seeding the surface below never re-triggers the effects that seeded it.
		const displayed = $derived(theme.tooltip !== null && theme.tooltip.ref === element);
		const surfaceTaken = $derived(theme.tooltip !== null && theme.tooltip.ref !== element);
		// Hover and focus move the surface without asking, so mirror what it shows back into the
		// controlled state. `onOpenChange` already ran, before the surface changed hands, in the
		// primitive that made the change; the caller's own `open` is never echoed back to it.
		let shown = false;
		$effect(() => {
			const next = displayed;
			if (next === shown) return;
			shown = next;
			untrack(() => {
				if (openState.value === next) return;
				openState.value = next;
			});
		});
		// `open` seeds the shared surface; a tooltip hovered elsewhere keeps it until it closes.
		$effect(() => {
			if (!openState.value || surfaceTaken) return;
			theme.tooltip = { ...options, ref: element };
			return () => {
				if (theme.tooltip?.ref === element) theme.tooltip = null;
			};
		});
	};
	$effect(() => {
		if (openState.value) untrack(() => attachTooltip.wake());
	});
</script>

{#if typeof trigger === 'function'}
	{@render trigger(attach)}
{:else}
	{@const { content: triggerContent, children, ...buttonProps } = trigger}
	<Button {...buttonProps} children={children ?? triggerContent} {@attach attach} />
{/if}
