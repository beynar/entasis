import { onDestroy, untrack } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import { on } from 'svelte/events';

export const PRESS_AND_HOLD_DELAY = 400;
export const PRESS_AND_HOLD_INTERVAL = 60;
const SCROLL_DISTANCE = 8;
const TOUCH_INTENT_MS = 50;
const MAX_TOUCH_INTENT_MOVES = 3;

type Timer = ReturnType<typeof setTimeout>;

export type PressAndHoldOptions = {
	onStep: (event: Event) => boolean | void;
	disabled?: () => boolean;
	delay?: number;
	interval?: number;
	scrollDistance?: number;
	onStop?: () => void;
};

export const usePressAndHold = (options: PressAndHoldOptions) => {
	let pressed = false;
	let pointerType = '';
	let ignoreClick = false;
	let downX = 0;
	let downY = 0;
	let touchMoves = 0;
	let intentTimer: Timer | null = null;
	let stepTimer: Timer | null = null;
	let offContextMenu: (() => void) | null = null;
	let offRelease: (() => void) | null = null;

	const isTouch = (t: string) => t === 'touch';
	const isDisabled = () => options.disabled?.() === true;

	const stopRepeating = () => {
		if (stepTimer !== null) clearTimeout(stepTimer);
		stepTimer = null;
		offContextMenu?.();
		offContextMenu = null;
	};

	const clearIntent = () => {
		if (intentTimer !== null) clearTimeout(intentTimer);
		intentTimer = null;
		touchMoves = 0;
	};

	const reset = () => {
		clearIntent();
		stopRepeating();
		offRelease?.();
		offRelease = null;
		pressed = false;
	};

	const start = (event: Event) => {
		stopRepeating();
		if (isDisabled()) return;
		offContextMenu = on(window, 'contextmenu', (e) => e.preventDefault());
		if (options.onStep(event) === false) return stopRepeating();
		const interval = options.interval ?? PRESS_AND_HOLD_INTERVAL;
		const repeat = () => {
			stepTimer = null;
			if (isDisabled() || options.onStep(event) === false) return stopRepeating();
			stepTimer = setTimeout(repeat, interval);
		};
		stepTimer = setTimeout(
			() => (stepTimer = setTimeout(repeat, interval)),
			options.delay ?? PRESS_AND_HOLD_DELAY
		);
	};

	const release = () => {
		if (!pressed && offRelease === null) return;
		reset();
		options.onStop?.();
	};

	const down = (event: PointerEvent) => {
		if (event.defaultPrevented || event.button !== 0 || isDisabled()) return;
		release();
		pressed = true;
		pointerType = event.pointerType;
		ignoreClick = false;
		downX = event.clientX;
		downY = event.clientY;
		const offUp = on(window, 'pointerup', release);
		const offCancel = on(window, 'pointercancel', release);
		offRelease = () => {
			offUp();
			offCancel();
		};
		if (!isTouch(event.pointerType)) {
			event.preventDefault();
			return start(event);
		}
		clearIntent();
		intentTimer = setTimeout(() => {
			const moves = touchMoves;
			clearIntent();
			if (!pressed || moves > MAX_TOUCH_INTENT_MOVES) return;
			start(event);
			ignoreClick = true;
		}, TOUCH_INTENT_MS);
	};

	const move = (event: PointerEvent) => {
		if (!pressed || !isTouch(event.pointerType)) return;
		touchMoves++;
		if (
			Math.hypot(event.clientX - downX, event.clientY - downY) >
			(options.scrollDistance ?? SCROLL_DISTANCE)
		) {
			clearIntent();
			stopRepeating();
		}
	};

	$effect(() => {
		if (isDisabled()) untrack(stopRepeating);
	});
	onDestroy(reset);

	const attachment: Attachment<HTMLElement> = (node) =>
		untrack(() => {
			const offs = [
				on(node, 'pointerdown', down),
				on(node, 'pointermove', move),
				on(node, 'pointerup', release),
				on(node, 'pointerleave', (e) => {
					if (pressed && !isTouch(e.pointerType)) stopRepeating();
				}),
				on(node, 'pointerenter', (e) => {
					if (!pressed || isTouch(e.pointerType) || isTouch(pointerType)) return;
					if ((e.buttons & 1) === 0) return release();
					start(e);
				})
			];
			return () => {
				for (const off of offs) off();
				reset();
			};
		});

	const shouldSkipClick = (event: MouseEvent): boolean => {
		if (event.defaultPrevented) return true;
		if (event.detail === 0) return false;
		if (!isTouch(pointerType)) return true;
		const skip = ignoreClick;
		ignoreClick = false;
		return skip;
	};

	return { attachment, shouldSkipClick, stop: release };
};
