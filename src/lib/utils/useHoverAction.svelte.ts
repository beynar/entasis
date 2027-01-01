/* eslint-disable svelte/prefer-svelte-reactivity -- trigger bookkeeping is non-reactive */
import { untrack } from 'svelte';
import { on } from 'svelte/events';
import type { HoverIntentGroup } from './hoverIntent.js';

type HoverActionHandlerOptions = {
	isActive: () => boolean;
	onMouseEnter?: (event: MouseEvent) => void;
	onMouseLeave?: (event: MouseEvent) => void;
	delay?: number | (() => number | undefined);
	ignorePointerTypes?: readonly string[];
	skipDisabled?: boolean;
	/** A mouse already over the element enters it as it moves: what opens may have come after it. */
	joins?: boolean;
	group?: () => HoverIntentGroup | null | undefined;
	isOpen?: () => boolean;
	contains?: (node: Node) => boolean;
};

type HoverTarget = {
	pointerType: string;
	inside: boolean;
	enterEvent: MouseEvent | null;
	timeout: ReturnType<typeof setTimeout> | null;
	offAwaitMove: (() => void) | null;
};

const DEFAULT_IGNORED: readonly string[] = ['touch'];

let lastPointer: { x: number; y: number } | null = null;
let pointerTrackers = 0;
let offPointerTracking: (() => void) | null = null;

export const trackPointer = () => {
	if (pointerTrackers++ === 0) {
		offPointerTracking = on(
			window,
			'pointermove',
			(e) => (lastPointer = { x: e.clientX, y: e.clientY }),
			{ capture: true, passive: true }
		);
	}
	let active = true;
	return () => {
		if (!active) return;
		active = false;
		if (--pointerTrackers > 0) return;
		offPointerTracking?.();
		offPointerTracking = lastPointer = null;
	};
};

const isResting = (e: MouseEvent) =>
	lastPointer !== null &&
	Math.abs(e.clientX - lastPointer.x) < 1 &&
	Math.abs(e.clientY - lastPointer.y) < 1;

const isDisabled = (el: HTMLElement) => {
	const d = el.getAttribute('data-disabled');
	return (
		el.matches(':disabled') ||
		el.getAttribute('aria-disabled') === 'true' ||
		(d !== null && d !== 'false')
	);
};

export const useHoverAction = (props: HoverActionHandlerOptions) => {
	const targets = new Map<HTMLElement, HoverTarget>();
	const offs = new Set<() => void>();
	let isHovered = $state(false);

	const readDelay = () => (typeof props.delay === 'function' ? props.delay() : props.delay) ?? 0;
	const isIgnored = (t: HoverTarget) =>
		(props.ignorePointerTypes ?? DEFAULT_IGNORED).includes(t.pointerType);
	const isBlocked = (ref: HTMLElement) =>
		!props.isActive() || (props.skipDisabled !== false && isDisabled(ref));

	const stopAwait = (t: HoverTarget) => {
		t.offAwaitMove?.();
		t.offAwaitMove = null;
	};
	const clearPending = (t: HoverTarget) => {
		if (t.timeout !== null) clearTimeout(t.timeout);
		t.timeout = null;
		stopAwait(t);
	};
	const cancel = () => targets.forEach(clearPending);

	const fire = (ref: HTMLElement, t: HoverTarget) => {
		if (!t.inside) return;
		if (!isBlocked(ref) && t.enterEvent) props.onMouseEnter?.(t.enterEvent);
		isHovered = true;
	};

	const arm = (ref: HTMLElement, t: HoverTarget) => {
		const delay = props.group?.()?.isWarm(ref) ? 0 : readDelay();
		if (!delay) return fire(ref, t);
		t.timeout = setTimeout(() => {
			t.timeout = null;
			fire(ref, t);
		}, delay);
	};

	const enter = (ref: HTMLElement, t: HoverTarget, e: MouseEvent) => {
		clearPending(t);
		if (isIgnored(t)) return;
		t.inside = true;
		t.enterEvent = e;
		if (isBlocked(ref)) return;
		if (!isResting(e)) return arm(ref, t);
		t.offAwaitMove = on(ref, 'mousemove', () => {
			stopAwait(t);
			if (t.inside && !isIgnored(t) && !isBlocked(ref)) arm(ref, t);
		});
	};

	const leave = (t: HoverTarget, e: MouseEvent) => {
		clearPending(t);
		if (!t.inside) return;
		t.inside = false;
		t.enterEvent = null;
		if (props.isActive()) props.onMouseLeave?.(e);
		isHovered = false;
	};

	if (props.isOpen) {
		$effect(() => {
			const group = props.group?.();
			if (!group || !props.isOpen?.()) return;
			return untrack(() => group.join({ contains: props.contains }));
		});
	}

	const destroy = () => {
		offs.forEach((off) => off());
		offs.clear();
		cancel();
		isHovered = false;
	};
	$effect(() => destroy);

	return {
		reference: (ref: HTMLElement) =>
			untrack(() => {
				const t: HoverTarget = {
					pointerType: '',
					inside: false,
					enterEvent: null,
					timeout: null,
					offAwaitMove: null
				};
				targets.set(ref, t);
				const recordType = (e: PointerEvent) => (t.pointerType = e.pointerType);
				const listeners = [
					trackPointer(),
					on(ref, 'pointerenter', recordType),
					on(ref, 'pointerdown', recordType),
					on(ref, 'mouseenter', (e) => enter(ref, t, e)),
					on(ref, 'pointermove', (e) => {
						if (!props.joins || t.inside || e.pointerType !== 'mouse') return;
						recordType(e);
						enter(ref, t, e);
					}),
					on(ref, 'mouseleave', (e) => leave(t, e)),
					on(ref, 'mouseout', (e) => {
						if (!(e.relatedTarget instanceof Node && ref.contains(e.relatedTarget))) leave(t, e);
					})
				];
				const off = () => {
					for (const stop of listeners) stop();
					clearPending(t);
					if (targets.get(ref) === t) targets.delete(ref);
					offs.delete(off);
				};
				offs.add(off);
				return off;
			}),
		destroy,
		cancel,
		get isHovered() {
			return isHovered;
		}
	};
};
