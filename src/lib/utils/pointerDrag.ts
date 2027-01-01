import type { Attachment } from 'svelte/attachments';
import { on } from 'svelte/events';
import { untrack } from 'svelte';

export type PointerDragPayload<Node extends HTMLElement = HTMLElement> = {
	event: PointerEvent;
	node: Node;
	pointerId: number;
	startX: number;
	startY: number;
	startTarget: EventTarget | null;
	x: number;
	y: number;
	deltaX: number;
	deltaY: number;
	hasMoved: boolean;
};

export type PointerDragActivation = Readonly<{
	distancePx: number;
	touchDelayMs: number;
	touchTolerancePx: number;
}>;

export type PointerDragOptions<Node extends HTMLElement = HTMLElement> = {
	disabled?: () => boolean;
	canStart?: (event: PointerEvent) => boolean;
	moveTolerance?: number;
	activation?: () => PointerDragActivation | undefined;
	capture?: 'immediate' | 'on-activate';
	shouldActivate?: (payload: PointerDragPayload<Node>) => boolean;
	axis?: () => 'x' | 'y' | undefined;
	axisSlopPx?: number;
	preventTouchMove?: boolean;
	onDown?: (payload: PointerDragPayload<Node>) => void;
	frameCoalesced?: boolean;
	stopPropagation?: boolean;
	/** Escape cancels a drag under way, and goes no further. */
	escape?: boolean;
	/** The click a drag ends with is not a press: nothing hears it. */
	suppressClick?: boolean;
	onStart?: (payload: PointerDragPayload<Node>) => boolean | void;
	onMove?: (payload: PointerDragPayload<Node>) => void;
	onEnd?: (payload: PointerDragPayload<Node>) => void;
	onCancel?: (payload: PointerDragPayload<Node>) => void;
};

type Session<Node extends HTMLElement> = {
	node: Node;
	pointerId: number;
	startX: number;
	startY: number;
	startTarget: EventTarget | null;
	lastEvent: PointerEvent;
	hasMoved: boolean;
	isActive: boolean;
	usesActivation: boolean;
	activationTimer: number | null;
	detachWindowEnd: (() => void) | null;
	attribution: 'pending' | 'attributed' | 'spent';
};

export const createPointerDrag = <Node extends HTMLElement = HTMLElement>(
	options: PointerDragOptions<Node>
): Attachment<Node> & { cancel: () => void } => {
	let session: Session<Node> | null = null;
	let moveFrame: number | null = null;
	let pendingMove: PointerDragPayload<Node> | null = null;
	let offEscape: (() => void) | null = null;
	/** The press under way became a drag: the click it ends with, even after Escape, is no press. */
	let dragged = false;

	const cancelPendingMove = () => {
		if (moveFrame !== null) cancelAnimationFrame(moveFrame);
		moveFrame = pendingMove = null;
	};

	const dispatchMove = (payload: PointerDragPayload<Node>) => {
		if (!options.frameCoalesced) return options.onMove?.(payload);
		pendingMove = payload;
		if (moveFrame !== null) return;
		moveFrame = requestAnimationFrame(() => {
			moveFrame = null;
			const latest = pendingMove;
			pendingMove = null;
			if (latest) options.onMove?.(latest);
		});
	};

	const getPayload = (event: PointerEvent, s: Session<Node>): PointerDragPayload<Node> => {
		const deltaX = event.clientX - s.startX;
		const deltaY = event.clientY - s.startY;
		const tol = options.moveTolerance ?? 2;
		s.hasMoved ||= Math.abs(deltaX) > tol || Math.abs(deltaY) > tol;
		s.lastEvent = event;
		return {
			event,
			node: s.node,
			pointerId: s.pointerId,
			startX: s.startX,
			startY: s.startY,
			startTarget: s.startTarget,
			x: event.clientX,
			y: event.clientY,
			deltaX,
			deltaY,
			hasMoved: s.hasMoved
		};
	};

	const clearTimer = (s: Session<Node>) => {
		if (s.activationTimer === null) return;
		window.clearTimeout(s.activationTimer);
		s.activationTimer = null;
	};

	const finish = (s: Session<Node>) => {
		cancelPendingMove();
		clearTimer(s);
		offEscape?.();
		offEscape = null;
		s.detachWindowEnd?.();
		s.detachWindowEnd = null;
		if (session === s) session = null;
		if (s.node.hasPointerCapture?.(s.pointerId)) s.node.releasePointerCapture(s.pointerId);
	};

	const cancel = (event: PointerEvent, s: Session<Node>) => {
		const payload = getPayload(event, s);
		finish(s);
		options.onCancel?.(payload);
	};

	const activate = (event: PointerEvent, s: Session<Node>): boolean => {
		if (s.isActive) return true;
		clearTimer(s);
		if (options.onStart?.(getPayload(event, s)) === false) return false;
		s.isActive = true;
		if (options.escape)
			offEscape = on(
				window,
				'keydown',
				(event) => {
					if (event.key !== 'Escape' || event.defaultPrevented) return;
					event.preventDefault();
					event.stopPropagation();
					cancel(s.lastEvent, s);
				},
				{ capture: true }
			);
		if (options.capture === 'on-activate') {
			try {
				s.node.setPointerCapture(s.pointerId);
			} catch {
				// Best-effort capture for synthetic events.
			}
		}
		if (options.stopPropagation) event.stopPropagation();
		event.preventDefault();
		return true;
	};

	const promote = (event: PointerEvent, s: Session<Node>) => {
		if (!activate(event, s)) return cancel(event, s);
		const payload = getPayload(event, s);
		dragged = s.hasMoved;
		dispatchMove(payload);
	};

	const end = (event: PointerEvent) => {
		if (!session || event.pointerId !== session.pointerId) return;
		const s = session;
		const payload = getPayload(event, s);
		finish(s);
		if (s.isActive) options.onEnd?.(payload);
		else options.onCancel?.(payload);
	};

	const abort = (event: PointerEvent) => {
		if (!session || event.pointerId !== session.pointerId) return;
		if (!session.usesActivation && !options.onCancel) end(event);
		else cancel(event, session);
	};

	const attachment: Attachment<Node> = (node) =>
		untrack(() => {
			const start = (event: PointerEvent) => {
				if (
					session ||
					event.button !== 0 ||
					options.disabled?.() ||
					options.canStart?.(event) === false
				) {
					return;
				}
				const next: Session<Node> = {
					node,
					pointerId: event.pointerId,
					startX: event.clientX,
					startY: event.clientY,
					startTarget: event.target,
					lastEvent: event,
					hasMoved: false,
					isActive: false,
					usesActivation: false,
					activationTimer: null,
					detachWindowEnd: null,
					attribution: 'pending'
				};
				const deferCapture = options.capture === 'on-activate';
				if (!deferCapture) node.setPointerCapture(event.pointerId);
				session = next;
				if (deferCapture) {
					const offUp = on(window, 'pointerup', end);
					const offCancel = on(window, 'pointercancel', abort);
					next.detachWindowEnd = () => {
						offUp();
						offCancel();
					};
				}
				options.onDown?.(getPayload(event, next));
				const act = options.activation?.();
				if (!act && !options.shouldActivate) {
					if (!activate(event, next)) cancel(event, next);
					return;
				}
				next.usesActivation = true;
				if (!act || event.pointerType !== 'touch') return;
				next.activationTimer = window.setTimeout(() => {
					if (session === next) promote(next.lastEvent, next);
				}, act.touchDelayMs);
			};

			const isAttributed = (payload: PointerDragPayload<Node>, s: Session<Node>) => {
				if (s.attribution !== 'pending') return s.attribution === 'attributed';
				const axis = options.axis?.();
				if (!axis) return true;
				const along = Math.abs(axis === 'x' ? payload.deltaX : payload.deltaY);
				const across = Math.abs(axis === 'x' ? payload.deltaY : payload.deltaX);
				if (Math.max(along, across) < (options.axisSlopPx ?? 6)) return false;
				if (across > along) {
					s.attribution = 'spent';
					clearTimer(s);
					return false;
				}
				s.attribution = 'attributed';
				return true;
			};

			const move = (event: PointerEvent) => {
				if (!session || event.pointerId !== session.pointerId) return;
				if (event.pointerType === 'mouse' && (event.buttons & 1) === 0)
					return end(session.lastEvent);
				const s = session;
				const payload = getPayload(event, s);
				if (!s.isActive && !isAttributed(payload, s)) return;
				if (options.shouldActivate && !s.isActive) {
					if (options.shouldActivate(payload)) promote(event, s);
					return;
				}
				const act = options.activation?.();
				if (!act || s.isActive) {
					event.preventDefault();
					dragged = s.hasMoved;
					dispatchMove(payload);
					return;
				}
				const dist = Math.hypot(payload.deltaX, payload.deltaY);
				if (event.pointerType === 'touch') {
					if (dist > act.touchTolerancePx) cancel(event, s);
				} else if (dist >= act.distancePx) {
					promote(event, s);
				}
			};

			const offs = [
				on(node, 'pointerdown', start),
				on(node, 'pointermove', move),
				on(node, 'pointerup', end),
				on(node, 'pointercancel', abort),
				on(node, 'lostpointercapture', (e) => {
					if (e.target === node) abort(e);
				}),
				options.preventTouchMove !== false
					? on(
							node,
							'touchmove',
							(e) => {
								if (session?.node === node && session.isActive) e.preventDefault();
							},
							{ passive: false }
						)
					: undefined,
				...(options.suppressClick
					? [
							on(node, 'pointerdown', () => (dragged &&= !!session), { capture: true }),
							on(
								node,
								'click',
								(event) => {
									// A click made by a key has no detail.
									if (!dragged || event.detail === 0) return;
									dragged = false;
									event.preventDefault();
									event.stopImmediatePropagation();
								},
								{ capture: true }
							)
						]
					: [])
			];

			return () => {
				if (session?.node === node) {
					const s = session;
					if (s.isActive && !s.usesActivation && !options.onCancel) end(s.lastEvent);
					else cancel(s.lastEvent, s);
				}
				for (const off of offs) off?.();
			};
		});
	return Object.assign(attachment, {
		cancel: () => {
			if (session) cancel(session.lastEvent, session);
		}
	});
};
