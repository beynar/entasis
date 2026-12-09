import type { OpenChangeDetails, OpenChangeReason } from './openChange.js';

export const DISMISS_GESTURES = [
	'escape-key',
	'outside-press',
	'close-watcher',
	'swipe',
	'focus-out'
] as const satisfies readonly OpenChangeReason[];

export type DismissGesture = (typeof DISMISS_GESTURES)[number];

export const isDismissGesture = (reason: OpenChangeReason): reason is DismissGesture =>
	(DISMISS_GESTURES as readonly OpenChangeReason[]).includes(reason);

export function refuseDismissal(
	nextOpen: boolean,
	details: OpenChangeDetails,
	dismissible: boolean | undefined,
	onDismissAttempt: ((details: OpenChangeDetails) => void) | undefined
): boolean {
	if (nextOpen || dismissible !== false || !isDismissGesture(details.reason)) return false;
	onDismissAttempt?.(details);
	return true;
}
