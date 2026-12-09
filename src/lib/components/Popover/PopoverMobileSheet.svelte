<script lang="ts" generics="Payload = unknown">
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import Dialog from '../Dialog/Dialog.svelte';
	import { transitionSize } from '$lib/attachments/transitionSize.js';
	import { getPopoverDialogTheme } from './popover.dialog.theme.js';
	import type { PopoverProps } from './popover.props.js';
	import type { PopoverState } from './popover.state.svelte.js';

	let {
		popover,
		size,
		transition,
		closeOnEscape,
		closeOnClickOutside,
		focusOnClose,
		dismissible,
		onDismissAttempt,
		mobileSheetSizeTransition,
		contentClass,
		nameSheet,
		children,
		attachments
	}: {
		popover: PopoverState<Payload>;
		size: PopoverProps<Payload>['size'];
		transition: PopoverProps<Payload>['transition'];
		closeOnEscape: boolean;
		closeOnClickOutside: boolean;
		focusOnClose: PopoverProps<Payload>['focusOnClose'];
		dismissible: boolean;
		onDismissAttempt: PopoverProps<Payload>['onDismissAttempt'];
		mobileSheetSizeTransition: boolean;
		contentClass: string;
		nameSheet: Attachment<HTMLElement>;
		children: Snippet<[PopoverState<Payload>]> | undefined;
		attachments: Record<string, unknown>;
	} = $props();

	const mobileSheetDialogTheme = $derived(getPopoverDialogTheme(contentClass));
</script>

{#snippet emptyCloseButton()}{/snippet}

<Dialog
	id={popover.id}
	open={popover.isOpen}
	type="drawerBottom"
	responsive={false}
	{size}
	{transition}
	{closeOnEscape}
	{closeOnClickOutside}
	{focusOnClose}
	{dismissible}
	{onDismissAttempt}
	closable={closeOnEscape || closeOnClickOutside}
	swipeToDismiss={closeOnClickOutside}
	thumb={false}
	closeButton={emptyCloseButton}
	theme={mobileSheetDialogTheme}
	onOpenChange={(nextOpen, details) => popover.setOpen(nextOpen, details)}
	onAfterOpen={popover.lifecycle.introEnd}
	onAfterClose={popover.lifecycle.outroEnd}
>
	<div
		{@attach transitionSize({ isActive: () => mobileSheetSizeTransition })}
		{@attach nameSheet}
		{...attachments}
	>
		{@render children?.(popover)}
	</div>
</Dialog>
