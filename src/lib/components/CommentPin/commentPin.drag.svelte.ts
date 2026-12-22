import { on } from 'svelte/events';
import { createPointerDrag, type PointerDragPayload } from '$lib/utils/pointerDrag.js';
import { coordinate } from './commentPin.clusters.js';
import type { CommentPinItem } from './commentPin.props.js';

export const roundCoordinate = (n: number) => Math.round(coordinate(n) * 100) / 100;

export function commentPinDrag<Item extends CommentPinItem>(options: {
	disabled: () => boolean;
	resolve: (id: string) => Item | undefined;
	commit: (item: Item, x: number, y: number) => void;
}) {
	let active = $state.raw<{ id: string; x: number; y: number }>();
	let box: DOMRect | undefined;
	let origin: { x: number; y: number } | undefined;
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
	const reset = () => {
		active = undefined;
		box = undefined;
		origin = undefined;
		if (ignoreClick) releaseIgnoreClickSoon();
	};
	const project = (deltaX: number, deltaY: number) => ({
		x: roundCoordinate(origin!.x + (deltaX / box!.width) * 100),
		y: roundCoordinate(origin!.y + (deltaY / box!.height) * 100)
	});

	$effect(() => {
		if (!active) return;
		if (options.disabled()) {
			attachment.cancel();
			return;
		}
		return on(
			window,
			'keydown',
			(event) => {
				if (event.key !== 'Escape' || event.defaultPrevented) return;
				event.preventDefault();
				event.stopPropagation();
				attachment.cancel();
			},
			{ capture: true }
		);
	});
	$effect(() => () => {
		if (clearClickTimer !== undefined) clearTimeout(clearClickTimer);
	});

	const attachment = createPointerDrag({
		disabled: options.disabled,
		capture: 'on-activate',
		frameCoalesced: true,
		canStart: (event) => {
			clearIgnoreClick();
			const target = event.target;
			if (event.defaultPrevented || !(target instanceof Element)) return false;
			const button = target.closest<HTMLButtonElement>('button[data-pin-id]:enabled');
			return !!button && button.dataset.clusterSize === undefined;
		},
		shouldActivate: ({ deltaX, deltaY }) => Math.hypot(deltaX, deltaY) >= 5,
		onStart: ({ node, startTarget }) => {
			const button = (startTarget as Element | null)?.closest<HTMLButtonElement>(
				'button[data-pin-id]'
			);
			const id = button?.dataset.pinId;
			if (!button || !id || !node.contains(button) || options.disabled()) return false;
			const item = options.resolve(id);
			if (!item) return false;
			const rect = node.getBoundingClientRect();
			if (!rect.width || !rect.height) return false;
			box = rect;
			origin = { x: coordinate(item.x), y: coordinate(item.y) };
			active = { id: item.id, x: origin.x, y: origin.y };
			ignoreClick = true;
		},
		onMove: ({ deltaX, deltaY }: PointerDragPayload) => {
			if (!active || !box || !origin) return;
			const next = project(deltaX, deltaY);
			if (next.x !== active.x || next.y !== active.y) active = { id: active.id, ...next };
		},
		onEnd: ({ deltaX, deltaY }: PointerDragPayload) => {
			const current = active;
			const next = current && box && origin ? project(deltaX, deltaY) : undefined;
			reset();
			if (!current || !next || options.disabled()) return;
			const item = options.resolve(current.id);
			if (item && (next.x !== item.x || next.y !== item.y)) options.commit(item, next.x, next.y);
		},
		onCancel: reset
	});

	return {
		attachment: (node: HTMLElement) => {
			const offDrag = attachment(node);
			const offClick = on(
				node,
				'click',
				(event) => {
					if (!ignoreClick || event.detail <= 0) return;
					event.preventDefault();
					event.stopPropagation();
					clearIgnoreClick();
				},
				{ capture: true }
			);
			return () => {
				offDrag?.();
				offClick();
			};
		},
		get active() {
			return active;
		}
	};
}
