<script lang="ts" generics="Payload = unknown">
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	import { getPopoverDialogTheme } from './popover.dialog.theme.js';
	import type { PopoverProps } from './popover.props.js';
	import { usePopoverTheme } from './popover.theme.js';
	import { PopoverState } from './popover.state.svelte.js';
	import PopoverSession from './PopoverSession.svelte';
	import Button from '../Button/Button.svelte';
	import Dialog from '../Dialog/Dialog.svelte';
	import { fso } from '$lib/transitions/transition.js';
	import { portal } from '$lib/attachments/portal.js';
	import { transitionSize } from '$lib/attachments/transitionSize.js';
	import { composeHandlers } from '$lib/utils/handlers.js';
	import type { Attachment } from 'svelte/attachments';
	import { SAFE_AREA_CLOSE_DELAY } from '$lib/utils/safeArea.svelte.js';
	import { useI18n } from '$lib/i18n/context.svelte.js';

	let {
		id: customId,
		position,
		ref,
		onOpenChange,
		onAfterOpen,
		onAfterClose,
		size,
		offset,
		transition,
		children,
		defaultOpen = false,
		open = $bindable(),
		openOnHover = false,
		openOnClick = true,
		delay = 100,
		closeDelay = SAFE_AREA_CLOSE_DELAY,
		closeOnEscape = true,
		closeOnClickOutside = true,
		closeOnMouseLeave = false,
		debugSafeArea = false,
		directedTransition = true,
		lockScroll = true,
		fitTrigger = false,
		positionPanel,
		collisionBoundary = 'visualViewport',
		shiftBoundary,
		fallbackAxisSide = 'none',
		anchorTo = 'box',
		inline = false,
		topLayer = false,
		mobileSheet = false,
		mobileSheetSizeTransition = true,
		focusOnOpen,
		focusOnClose,
		haspopup = 'dialog',
		label,
		labelledBy,
		modal = false,
		tabBridge = true,
		closeOnFocusOut,
		dismissible = true,
		onDismissAttempt,
		arrow = false,
		class: className,
		trigger,
		theme,
		...attachments
	}: PopoverProps<Payload> = $props();
	const openState = createBindableValue(
		() => open,
		(next) => {
			open = next;
		},
		() => defaultOpen
	);

	const id = $props.id();
	const t = $derived(useI18n());
	const popover = new PopoverState<Payload>({
		get id() {
			return customId || id;
		},
		get isOpen() {
			return openState.value;
		},
		set isOpen(value) {
			openState.value = value;
		},
		get onOpenChange() {
			return onOpenChange;
		},
		get onAfterOpen() {
			return onAfterOpen;
		},
		get onAfterClose() {
			return onAfterClose;
		},
		get size() {
			return size;
		},
		get transition() {
			return transition;
		},
		get directedTransition() {
			return directedTransition;
		},
		get position() {
			return position;
		},
		get offset() {
			return offset;
		},
		get externalRef() {
			return ref;
		},
		get fitTrigger() {
			return fitTrigger;
		},
		get positionPanel() {
			return positionPanel;
		},
		get collisionBoundary() {
			return collisionBoundary;
		},
		get shiftBoundary() {
			return shiftBoundary;
		},
		get fallbackAxisSide() {
			return fallbackAxisSide;
		},
		get anchorTo() {
			return anchorTo;
		},
		get mobileSheet() {
			return mobileSheet;
		},
		get inline() {
			return inline;
		},
		get closeOnEscape() {
			return closeOnEscape;
		},
		get lockScroll() {
			return lockScroll;
		},
		get closeOnMouseLeave() {
			return closeOnMouseLeave;
		},
		get debugSafeArea() {
			return debugSafeArea;
		},
		get closeOnClickOutside() {
			return closeOnClickOutside;
		},
		get openOnHover() {
			return openOnHover;
		},
		get delay() {
			return delay;
		},
		get closeDelay() {
			return closeDelay;
		},
		get openOnClick() {
			return openOnClick;
		},
		get focusOnOpen() {
			return focusOnOpen;
		},
		get focusOnClose() {
			return focusOnClose;
		},
		get haspopup() {
			return haspopup;
		},
		get label() {
			return label;
		},
		get labelledBy() {
			return labelledBy;
		},
		get modal() {
			return modal;
		},
		get tabBridge() {
			return tabBridge;
		},
		get closeOnFocusOut() {
			return closeOnFocusOut;
		},
		get dismissible() {
			return dismissible;
		},
		get onDismissAttempt() {
			return onDismissAttempt;
		},
		get arrow() {
			return arrow;
		},
		get motion() {
			return theme?.motion;
		}
	});

	// `fitTrigger` panels grow past the trigger only up to the size cap, and a trigger wider than
	// the cap keeps its own width (min-width would otherwise beat the class max-width silently).
	const FIT_TRIGGER_CAP = { small: '16rem', normal: '20rem', large: '24rem' } as const;

	const classes = $derived(usePopoverTheme(theme));

	// Wrapped so the lifecycle knows when the panel's transition plays (and when none does).
	const panelTransition = popover.lifecycle.transition(fso());

	// An inline panel needs no reference element: it renders where the component sits (also on
	// the server). A floating one waits for the mount, so a popover created open still plays its
	// intro: Svelte plays none for a block that is already true when it is created.
	const visible = $derived(
		popover.isOpen &&
			(inline ||
				popover.isMobileSheet ||
				(popover.mounted && (popover.referenceElement || popover.externalRef)))
	);

	// A `topLayer` panel stays where it renders and is promoted to the browser's top layer, shown
	// before it is first placed (floating-ui then places it against the viewport). The attribute is
	// written with the call that shows it, so the panel is never hidden by `[popover]` meanwhile.
	const showInTopLayer: Attachment<HTMLElement> = (node) => {
		if (typeof node.showPopover !== 'function') return;
		node.setAttribute('popover', 'manual');
		node.showPopover();
		return () => {
			if (node.matches(':popover-open')) node.hidePopover();
			node.removeAttribute('popover');
		};
	};

	// Floating panels portal to the body layer, or stay in place in the top layer (`topLayer`);
	// inline ones stay in normal document flow.
	const maybePortal: Attachment<HTMLElement> = $derived(
		inline ? () => {} : topLayer ? showInTopLayer : portal()
	);
	// The browser's `[popover]` styles the wrapper does not already reset (its overflow and colour).
	const topLayerClass = $derived(topLayer && !inline ? 'overflow-visible text-inherit' : undefined);

	// The sheet's Dialog has no title to name it by: the sheet's content names the dialog around it.
	const nameSheet: Attachment<HTMLElement> = (node) => {
		const dialog = node.closest('[role="dialog"]');
		if (!dialog || (!label && !labelledBy)) return;
		if (label) dialog.setAttribute('aria-label', label);
		if (labelledBy) dialog.setAttribute('aria-labelledby', labelledBy);
		return () => {
			dialog.removeAttribute('aria-label');
			dialog.removeAttribute('aria-labelledby');
		};
	};

	const mobileSheetDialogTheme = $derived(
		getPopoverDialogTheme(
			classes.popover({
				size: popover.computedSize,
				mode: 'mobileSheet',
				className
			})
		)
	);
	// The template's top-level blocks are written back to back: whitespace between them would be
	// text nodes beside the trigger, so a popover trigger in running text (a mention opening a
	// HoverCard at the start of a message) would start a space to the right of the line.
</script>

{#snippet emptyCloseButton()}{/snippet}{#if popover.sessionActive}
	<!-- First in the template: what only an open popover needs (its layer, focus scope, safe area)
	     exists before the panel below reads it, and stays until the closing transition ends. -->
	<PopoverSession {popover} />
{/if}{#snippet floatingPanel()}
	<!-- The panel is a child of the wrapper, so it is never re-parented mid-transition (which would
	     break the intro). It carries the visuals, transform-origin, and animation. -->
	<div
		{@attach popover.panel}
		{...popover.panelAttributes}
		class={classes.popover({
			size: popover.computedSize,
			mode: popover.computedMode,
			arrow: arrow && popover.computedMode === 'floating',
			className
		})}
		style:transform-origin={popover.transformOrigin}
		style:min-width={popover.triggerWidth != null ? `${popover.triggerWidth}px` : undefined}
		style:width={popover.triggerWidth != null ? 'max-content' : undefined}
		style:max-width={popover.triggerWidth != null
			? `max(${FIT_TRIGGER_CAP[popover.computedSize]}, ${popover.triggerWidth}px)`
			: undefined}
		in:panelTransition={popover.computedTransition.in}
		out:panelTransition={popover.computedTransition.out}
		onintroend={popover.lifecycle.introEnd}
		onoutroend={popover.lifecycle.outroEnd}
	>
		{#if arrow && popover.computedMode === 'floating'}
			<div {@attach popover.arrowRef} aria-hidden="true" class={classes.arrow()}></div>
		{/if}
		{@render children?.(popover)}
		{#if popover.isModal && (closeOnEscape || closeOnClickOutside)}
			<!-- The page behind a modal panel is inert and its Escape and outside press are no use to
			     a screen reader's virtual cursor: a Close button at the end of the panel is. Out of
			     the Tab order, which the panel's own controls own. -->
			<button
				type="button"
				class="sr-only"
				tabindex="-1"
				data-autofocus-skip
				onclick={(event) => popover.close({ reason: 'close-press', event })}
			>
				{t.close}
			</button>
		{/if}
	</div>
{/snippet}{#if trigger}
	<!-- Trigger first: an inline panel then follows it in the document flow. Floating and
	     mobile-sheet panels portal out, so source order does not reach them. -->
	{#if typeof trigger === 'function'}
		{@render trigger?.(popover)}
	{:else if typeof trigger !== 'boolean'}
		{@const { content, children, onclick, ...buttonProps } = trigger}
		<Button
			{...buttonProps}
			{...popover.triggerProps}
			onclick={composeHandlers(onclick, (event) => {
				if (openOnClick) popover.toggle(event);
			})}
			children={children ?? content}
			{@attach popover.reference}
		/>
	{/if}
{/if}{#if trigger && typeof trigger !== 'boolean' && popover.tabBridgeActive}
	<!-- A screen reader reads a portaled panel straight after its trigger when the trigger's
	     container owns it; the span is out of the layout and names no content of its own. -->
	<span class="sr-only" aria-owns={popover.id}></span>
{/if}{#if popover.isMobileSheet}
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
{:else if visible && popover.isDialogPopup}
	<!-- Dialog content sits in a <dialog>; a menu, listbox, tree or grid gets a plain wrapper
	     (below), so assistive technology does not announce an unnamed dialog around it. Two
	     branches of this one chain rather than a dynamic element: a nested block would stop the
	     panel's local transitions from playing. -->
	<dialog
		{@attach maybePortal}
		{@attach popover.dialog}
		open={true}
		id={popover.id}
		class={classes.root({ mode: popover.computedMode, className: topLayerClass })}
		aria-label={label}
		aria-labelledby={labelledBy}
		aria-modal={popover.isModal ? 'true' : undefined}
		style:visibility={inline ? undefined : 'hidden'}
		style:z-index={inline ? undefined : popover.layer?.zIndex}
		{...attachments}
	>
		{@render floatingPanel()}
	</dialog>
{:else if visible}
	<div
		{@attach maybePortal}
		{@attach popover.dialog}
		id={popover.id}
		class={classes.root({ mode: popover.computedMode, className: topLayerClass })}
		style:visibility={inline ? undefined : 'hidden'}
		style:z-index={inline ? undefined : popover.layer?.zIndex}
		{...attachments}
	>
		{@render floatingPanel()}
	</div>
{/if}
