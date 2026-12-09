import { isAgentAction } from './webmcp/webmcp.agent.js';

/** Why an overlay asked to open or close. One shared list for every component. */
export type OpenChangeReason =
	/** A press (click, tap, Enter or Space) on the trigger. */
	| 'trigger-press'
	/** The pointer entered the trigger, or left the trigger and popup (hover close). */
	| 'trigger-hover'
	/** Focus moved onto the trigger. */
	| 'trigger-focus'
	/** A press outside the overlay. */
	| 'outside-press'
	/** The Escape key. */
	| 'escape-key'
	/** The browser's CloseWatcher fired (Android back button, Escape where supported). */
	| 'close-watcher'
	/** A close button inside the overlay. */
	| 'close-press'
	/** An item inside the overlay was chosen (a menu item). */
	| 'item-press'
	/** Arrow-key navigation opened or closed it (a submenu, a listbox). */
	| 'list-navigation'
	/** Typing in the input of a combobox opened or closed its list. */
	| 'input-change'
	/** Focus left the overlay. */
	| 'focus-out'
	/** A swipe gesture dismissed it. */
	| 'swipe'
	/** The trigger it was anchored to left the document. */
	| 'trigger-unmount'
	/** The browser's find-in-page, a text fragment or a `#id` link reached content a disclosure hides. */
	| 'find-in-page'
	/** A Skip button ended a walkthrough (a Tour) before its last step. */
	| 'skip-press'
	/** A guided flow finished on its final step. */
	| 'complete'
	/** A Tour's target could not be found. */
	| 'target-missing'
	/** Code called `open()`, `close()`, `toggle()` or `setOpen()` with no user event behind it. */
	| 'imperative-action';

/** The input modality behind an open-state change. */
export type OpenChangeInteraction =
	'mouse' | 'touch' | 'pen' | 'keyboard' | 'programmatic' | 'agent';

/** The second argument of every `onOpenChange`. */
export interface OpenChangeDetails {
	/** Why the change was requested. */
	readonly reason: OpenChangeReason;
	/** The DOM event that caused it, when there is one. */
	readonly event?: Event;
	/** The trigger element involved, when a trigger caused it. */
	readonly trigger?: HTMLElement;
	/** The input modality behind the change. */
	readonly interaction: OpenChangeInteraction;
	/** Refuses the change when cancelable; leaves state and originating event untouched. */
	cancel(): void;
	/** Whether `cancel()` took effect. */
	readonly isCanceled: boolean;
}

/** `onOpenChange` as every overlay declares it. */
export type OpenChangeHandler = (open: boolean, details: OpenChangeDetails) => void;

/** What a caller knows about a change; the rest is inferred. */
export interface OpenChangeInit {
	reason?: OpenChangeReason;
	event?: Event;
	trigger?: HTMLElement;
	interaction?: OpenChangeInteraction;
	/** `false` when the request cannot be refused: `cancel()` then does nothing. Default `true`. */
	cancelable?: boolean;
}

const BRAND = Symbol('entasis:open-change-details');
const isPointerKind = (v: unknown): v is 'mouse' | 'touch' | 'pen' =>
	v === 'mouse' || v === 'touch' || v === 'pen';

export function getInteractionType(
	event?: Event | null,
	pointerType?: string | null
): OpenChangeInteraction {
	if (isAgentAction()) return 'agent';
	if (!event) return 'programmatic';
	if (typeof KeyboardEvent !== 'undefined' && event instanceof KeyboardEvent) return 'keyboard';
	if (typeof MouseEvent !== 'undefined' && event instanceof MouseEvent) {
		const own = (event as Partial<PointerEvent>).pointerType;
		if (isPointerKind(own)) return own;
		if (event.type === 'click' && event.detail === 0) return 'keyboard';
		return isPointerKind(pointerType) ? pointerType : 'mouse';
	}
	if (typeof TouchEvent !== 'undefined' && event instanceof TouchEvent) return 'touch';
	if (typeof FocusEvent !== 'undefined' && event instanceof FocusEvent) return 'keyboard';
	return 'programmatic';
}

export function createOpenChangeDetails(init: OpenChangeInit = {}): OpenChangeDetails {
	let canceled = false;
	const cancelable = init.cancelable ?? true;
	return {
		[BRAND]: true,
		reason: init.reason ?? 'imperative-action',
		event: init.event,
		trigger: init.trigger,
		interaction: isAgentAction() ? 'agent' : (init.interaction ?? getInteractionType(init.event)),
		cancel() {
			if (cancelable) canceled = true;
		},
		get isCanceled() {
			return canceled;
		}
	} as OpenChangeDetails;
}

export const isOpenChangeDetails = (value: unknown): value is OpenChangeDetails =>
	typeof value === 'object' && value !== null && BRAND in value;

export function resolveOpenChangeDetails(
	init?: OpenChangeDetails | OpenChangeInit | Event | null,
	fallback?: OpenChangeInit
): OpenChangeDetails {
	if (isOpenChangeDetails(init)) return init;
	if (typeof Event !== 'undefined' && init instanceof Event) {
		return createOpenChangeDetails({ ...fallback, event: init });
	}
	return createOpenChangeDetails({ ...fallback, ...(init ?? {}) });
}

export function requestOpenChange(
	onOpenChange: OpenChangeHandler | undefined,
	open: boolean,
	details: OpenChangeDetails
): boolean {
	onOpenChange?.(open, details);
	return !details.isCanceled;
}
