import { untrack } from 'svelte';
import { on } from 'svelte/events';

// The trigger's press listeners (pointerdown, click) are plain ones. `on()` from svelte/events runs
// Svelte's delegated propagation from the trigger and marks the event handled there: for a trigger
// outside the app's root (a toolbar in a popover's top-layer dialog) the document fallback then
// skipped the trigger's own `onclick`, so a press on its icon did nothing while a press on its
// padding worked. Focus listeners keep `on()`: a blur that removing the DOM fires synchronously
// must run outside the current reaction, which `on()` ensures.
const listen = <K extends keyof HTMLElementEventMap>(
	node: HTMLElement,
	type: K,
	handler: (event: HTMLElementEventMap[K]) => void
) => {
	node.addEventListener(type, handler);
	return () => node.removeEventListener(type, handler);
};
import { useTheme } from '../Theme/theme.state.svelte.js';
import { getDeepActiveElement } from '$lib/utils/focus.js';
import type { OpenChangeInit } from '$lib/utils/openChange.js';
import { useHoverAction } from '$lib/utils/useHoverAction.svelte.js';
import { isRestoringFocus } from '$lib/utils/useFocusScope.svelte.js';
import { inputModality } from '$lib/utils/inputModality.js';
import type { TooltipOptions } from './tooltip.props.js';
import { requestTooltipChange, watchTooltipContentHover } from './tooltip.surface.js';
import TooltipHost from './TooltipHost.svelte';

const FOCUSABLE =
	'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable]:not([contenteditable="false"])';

/**
 * Least time, in milliseconds, a tooltip with hoverable content stays open after the pointer
 * leaves its trigger, so the pointer can cross the gap to the content.
 */
export const TOOLTIP_CONTENT_GRACE = 100;

// Follow the input kind from load on: a tooltip mounted by a tap (a drawer's items) must already
// know that a tap came before the focus it receives.
if (typeof document !== 'undefined') inputModality(document);

/** Whether the focus that just arrived shows a focus ring (keyboard focus, not a click or a tap). */
const showsFocusRing = (target: EventTarget | null) => {
	if (!(target instanceof Element)) return true;
	// After a tap, focus a script moves (a drawer opening on its first item) is no keyboard focus,
	// though Safari, which never focused the tapped button, shows it a ring.
	if (inputModality(target.ownerDocument) === 'touch') return false;
	try {
		return target.matches(':focus-visible');
	} catch {
		// An engine without `:focus-visible` gets the tooltip on any focus, as it always did.
		return true;
	}
};

const INTENTS = ['pointerenter', 'mouseenter', 'focusin', 'pointerdown'] as const;

/**
 * A tooltip nobody has reached for is four listeners: a table has one in every row. The first
 * pointer or focus on its trigger builds the rest, in the same event.
 */
export const tooltip = (props: TooltipOptions) => {
	const theme = useTheme();
	// The first tooltip of the page brings the shared surface: `<Theme>` renders it once. In the
	// browser only: an attachment written in a template is not evaluated on the server.
	theme.mountHost(TooltipHost, { clientOnly: true });
	const attach = (ref: HTMLElement, onwake?: (ref: HTMLElement) => void) => {
		let stop: (() => void) | undefined;
		const sleep = () => {
			for (const type of INTENTS) ref.removeEventListener(type, wake, true);
		};
		const wake = () => {
			if (stop) return;
			sleep();
			// The trigger's own listeners are there at once: they hear the event that woke this one.
			stop = $effect.root(() => {
				onwake?.(ref);
				return createTooltip(props, theme)(ref);
			});
		};
		// Keyboard users reach the tooltip by focusing its trigger, so an element the browser
		// cannot focus (an icon, a badge, a truncated label) joins the tab order.
		if (!ref.matches(FOCUSABLE)) ref.tabIndex = 0;
		for (const type of INTENTS) ref.addEventListener(type, wake, true);
		attach.wake = wake;
		return () => {
			sleep();
			stop?.();
		};
	};
	attach.wake = () => {};
	return attach;
};

const createTooltip = (props: TooltipOptions, theme: ReturnType<typeof useTheme>) => {
	let refElement: HTMLElement | null = null;
	// A press closes the tooltip and keeps it closed until the pointer leaves or focus moves on.
	let pressed = false;
	// Focus that comes back with the window is not the user moving focus onto the trigger.
	let windowReturning = false;
	let overContent = false;
	let hideTimer: ReturnType<typeof setTimeout> | null = null;

	const clearHideTimer = () => {
		if (hideTimer !== null) clearTimeout(hideTimer);
		hideTimer = null;
	};

	// A tooltip opened by hover closes when the pointer leaves, but `mouseleave` is not guaranteed:
	// a trigger re-rendered, moved or removed under the pointer (a navigation that updates the
	// active item of a rail, say) may never send one. While such a tooltip shows, every pointer move
	// that lands on neither the trigger nor the tooltip's content closes it after the usual grace.
	let offStrayPointer: (() => void) | null = null;
	let strayTimer: ReturnType<typeof setTimeout> | null = null;
	const clearStrayTimer = () => {
		if (strayTimer !== null) clearTimeout(strayTimer);
		strayTimer = null;
	};
	const stopWatchingPointer = () => {
		offStrayPointer?.();
		offStrayPointer = null;
		clearStrayTimer();
	};
	const isOnTooltip = (ref: HTMLElement, target: EventTarget | null) => {
		if (!(target instanceof Node)) return false;
		if (ref.isConnected && ref.contains(target)) return true;
		const surface = theme.tooltipId ? ref.ownerDocument.getElementById(theme.tooltipId) : null;
		return props.hoverable !== false && !!surface?.contains(target);
	};
	const watchPointer = (ref: HTMLElement) => {
		if (offStrayPointer) return;
		offStrayPointer = on(
			ref.ownerDocument,
			'pointermove',
			(event) => {
				if (event.pointerType === 'touch') return;
				if (theme.tooltip?.ref !== ref) {
					stopWatchingPointer();
					return;
				}
				const target = event.composedPath?.()[0] ?? event.target;
				if (isOnTooltip(ref, target)) {
					clearStrayTimer();
					return;
				}
				if (strayTimer !== null) return;
				const closeDelay = Math.max(0, props.closeDelay ?? 0);
				const delay =
					props.hoverable === false ? closeDelay : Math.max(closeDelay, TOOLTIP_CONTENT_GRACE);
				strayTimer = setTimeout(() => {
					strayTimer = null;
					// The hover the trigger still believes in is stale; drop it so a later enter starts fresh.
					hoverAction.cancel();
					hide({ reason: 'trigger-hover', event, interaction: 'mouse' });
				}, delay);
			},
			{ capture: true, passive: true }
		);
	};

	const show = (init: OpenChangeInit) => {
		const ref = refElement;
		clearHideTimer();
		if (!ref || props.disabled || pressed) return;
		if (requestTooltipChange(theme, { ...props, ref }, init) && init.interaction === 'mouse') {
			watchPointer(ref);
		}
	};
	const hide = (init: OpenChangeInit) => {
		clearHideTimer();
		stopWatchingPointer();
		// The content goes away with the tooltip, without telling the trigger the pointer left it.
		overContent = false;
		const ref = refElement;
		if (!ref || theme.tooltip?.ref !== ref) return;
		requestTooltipChange(theme, null, init);
	};

	// The pointer left the trigger or its content. Content that can be hovered keeps the tooltip
	// open for a moment so the pointer can reach it; a re-entry or the next tooltip cancels or
	// replaces the close, and the warm-up window for the next hover starts right now.
	const scheduleHide = (init: OpenChangeInit) => {
		clearHideTimer();
		const ref = refElement;
		if (!ref || theme.tooltip?.ref !== ref) return;
		theme.hoverIntent.markClosed();
		const closeDelay = Math.max(0, props.closeDelay ?? 0);
		const delay =
			props.hoverable === false ? closeDelay : Math.max(closeDelay, TOOLTIP_CONTENT_GRACE);
		if (delay === 0) {
			hide(init);
			return;
		}
		hideTimer = setTimeout(() => {
			hideTimer = null;
			if (overContent || hoverAction.isHovered) return;
			hide(init);
		}, delay);
	};

	const hoverAction = useHoverAction({
		isActive: () => !props.disabled,
		onMouseEnter: (event) => {
			show({ reason: 'trigger-hover', event, interaction: 'mouse' });
		},
		onMouseLeave: (event) => {
			pressed = false;
			scheduleHide({ reason: 'trigger-hover', event, interaction: 'mouse' });
		},
		get delay() {
			return props.delay ?? 400;
		},
		// Right after another tooltip, hover card or hover popover, the next tooltip shows at once.
		// TooltipHost reports the shared surface's closes to the group.
		group: () => theme.hoverIntent,
		// A tooltip often explains why its trigger is disabled.
		skipDisabled: false
	});

	return (ref: HTMLElement) => {
		refElement = ref;
		const off = hoverAction.reference?.(ref);
		const press = (event: Event) => {
			if (props.closeOnClick === false) return;
			pressed = true;
			hoverAction.cancel();
			hide({ reason: 'trigger-press', event });
		};
		const win = ref.ownerDocument.defaultView;
		// Follow the input kind of the trigger's document too (an iframe, a popup window).
		inputModality(ref.ownerDocument);
		let windowFocusTimer: ReturnType<typeof setTimeout> | null = null;
		const offs = [
			// A new hover on the trigger ends the wait to close and the press that closed it.
			on(ref, 'mouseenter', () => {
				clearHideTimer();
			}),
			on(ref, 'pointerenter', (event) => {
				if (event.pointerType !== 'touch') pressed = false;
			}),
			listen(ref, 'pointerdown', (event) => {
				// A touch never opens a tooltip, so there is nothing to close, and the press that
				// follows is not a pointer leaving.
				if (event.pointerType === 'touch' || event.button !== 0) return;
				press(event);
			}),
			// Enter or Space on a focused trigger: a click with no pointer behind it.
			// A click from code, or from Enter in a form field, reaches a trigger nobody focused.
			listen(ref, 'click', (event) => {
				if (event.detail === 0 && getDeepActiveElement(ref.ownerDocument) === ref) press(event);
			}),
			// Keyboard users get the tooltip on focus when the focus ring shows; a click, a tap, focus
			// the page gave back (a closing dialog) or the window returning do not open it. Screen
			// readers get the text through aria-describedby.
			on(ref, 'focusin', (event) => {
				if (windowReturning || isRestoringFocus() || !showsFocusRing(event.target)) return;
				show({ reason: 'trigger-focus', event, interaction: 'keyboard' });
			}),
			on(ref, 'focusout', (event) => {
				pressed = false;
				hide({ reason: 'trigger-focus', event, interaction: 'keyboard' });
			}),
			watchTooltipContentHover(ref, (inside, event) => {
				overContent = inside;
				if (inside) clearHideTimer();
				else if (!hoverAction.isHovered)
					scheduleHide({ reason: 'trigger-hover', event, interaction: 'mouse' });
			})
		];
		if (win) {
			offs.push(
				on(win, 'blur', () => {
					if (getDeepActiveElement(ref.ownerDocument) === ref) windowReturning = true;
				}),
				on(win, 'focus', () => {
					// The trigger's own `focusin` for the return arrives around this event.
					if (windowFocusTimer !== null) clearTimeout(windowFocusTimer);
					windowFocusTimer = setTimeout(() => {
						windowFocusTimer = null;
						windowReturning = false;
					});
				})
			);
		}
		$effect(() => {
			if (!props.disabled) return;
			untrack(() => {
				pressed = false;
				hide({ reason: 'imperative-action' });
			});
		});
		$effect(() => {
			const active = theme.tooltip?.ref === ref && theme.tooltipId;
			if (!active) return;
			const previous = ref.getAttribute('aria-describedby');
			ref.setAttribute('aria-describedby', theme.tooltipId!);
			return () => {
				if (previous === null) ref.removeAttribute('aria-describedby');
				else ref.setAttribute('aria-describedby', previous);
			};
		});
		return () => {
			off?.();
			offs.forEach((stop) => stop());
			clearHideTimer();
			stopWatchingPointer();
			if (windowFocusTimer !== null) clearTimeout(windowFocusTimer);
			hoverAction.destroy();
			if (theme.tooltip?.ref === ref) theme.tooltip = null;
			if (refElement === ref) refElement = null;
		};
	};
};
