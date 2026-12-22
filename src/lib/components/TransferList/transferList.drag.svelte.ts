import { createPointerDrag, type PointerDragPayload } from '$lib/utils/pointerDrag.js';
import { on } from 'svelte/events';
import type { TransferSide } from './transferList.props.js';

type Drag = { from: TransferSide; ids: ReadonlySet<string>; label: string; node: HTMLElement };
export function transferDrag(options: {
	disabled: () => boolean;
	resolve: (id: string) => Pick<Drag, 'from' | 'ids' | 'label'> | undefined;
	drop: (from: TransferSide, ids: ReadonlySet<string>, rect?: DOMRect) => void;
}) {
	let drag = $state.raw<Drag>();
	let target = $state<TransferSide>();
	let x = $state(0),
		y = $state(0);
	let ghost = $state<HTMLElement>();
	let area = $state.raw<DOMRect>();
	let ignoreClick = false;
	let clearClickTimer: ReturnType<typeof setTimeout> | undefined;
	const clearIgnoreClick = () => {
		if (clearClickTimer !== undefined) {
			clearTimeout(clearClickTimer);
			clearClickTimer = undefined;
		}
		ignoreClick = false;
	};
	const releaseIgnoreClickSoon = () => {
		if (clearClickTimer !== undefined) clearTimeout(clearClickTimer);
		clearClickTimer = setTimeout(() => {
			clearClickTimer = undefined;
			ignoreClick = false;
		}, 0);
	};
	function reset() {
		drag = undefined;
		target = undefined;
		if (ignoreClick) releaseIgnoreClickSoon();
	}
	function destination({ node, x, y }: PointerDragPayload) {
		if (!drag) return;
		const panel = node.ownerDocument
			.elementFromPoint(x, y)
			?.closest<HTMLElement>('[data-transfer-pane]');
		if (!panel || !node.contains(panel)) return;
		const side = panel.dataset.transferPane as TransferSide;
		if (side !== drag.from) return side;
	}
	$effect(() => {
		if (options.disabled()) {
			clearIgnoreClick();
			if (drag) attachment.cancel();
			return;
		}
		if (!drag) return;
		// A transformed ancestor (for example a Dialog) establishes the containing block.
		const root = drag.node;
		const offScroll = on(
			window,
			'scroll',
			() => {
				area = root.getBoundingClientRect();
			},
			{ capture: true, passive: true }
		);
		const offKey = on(
			window,
			'keydown',
			(event) => {
				if (event.key !== 'Escape' || event.defaultPrevented) return;
				event.preventDefault();
				attachment.cancel();
			},
			{ capture: true }
		);
		return () => {
			offScroll();
			offKey();
		};
	});
	$effect(() => () => clearIgnoreClick());
	const attachment = createPointerDrag({
		disabled: options.disabled,
		capture: 'on-activate',
		frameCoalesced: true,
		canStart: (event) => {
			clearIgnoreClick();
			const target = event.target;
			return (
				!event.defaultPrevented &&
				target instanceof Element &&
				(event.pointerType !== 'touch' || !!target.closest('[data-grip]')) &&
				!!target.closest('button[data-transfer-value]:enabled')
			);
		},
		shouldActivate: ({ deltaX, deltaY }) => Math.hypot(deltaX, deltaY) >= 5,
		onStart: ({ node, startTarget, startX, startY }) => {
			const row = (startTarget as Element)?.closest<HTMLElement>('[data-transfer-value]');
			if (!row || !node.contains(row) || options.disabled()) return false;
			const selected = options.resolve(row.dataset.transferValue!);
			if (!selected) return false;
			area = node.getBoundingClientRect();
			drag = { ...selected, node };
			x = startX;
			y = startY;
			ignoreClick = true;
		},
		onMove: (payload) => {
			if (!drag) return;
			x = payload.x;
			y = payload.y;
			target = destination(payload);
		},
		onEnd: (payload) => {
			if (drag && destination(payload) && !options.disabled())
				options.drop(drag.from, drag.ids, ghost?.getBoundingClientRect());
			reset();
		},
		onCancel: reset
	});
	return {
		attachment,
		get active() {
			return drag;
		},
		get target() {
			return target;
		},
		get ghost() {
			return ghost;
		},
		set ghost(node) {
			ghost = node;
		},
		get transform() {
			return (
				'translate3d(' +
				(x - (area?.left ?? 0)) +
				'px,' +
				(y - (area?.top ?? 0)) +
				'px,0) translate(-50%,-50%)'
			);
		},
		suppressClick: (event: MouseEvent) => {
			if (!ignoreClick || event.detail <= 0) return false;
			clearIgnoreClick();
			return true;
		}
	};
}
