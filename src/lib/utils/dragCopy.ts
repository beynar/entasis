// What a drag shows: a copy of the item under the pointer, held where it was picked up, and the line
// where it would land. Both live in the top layer, above a dialog, and take no part in the page.
import { on } from 'svelte/events';
import { tick } from 'svelte';
import { prefersReducedMotion } from './motion.svelte.js';

/** A wide row is held as a card this wide. */
const WIDEST = 360;
const LINE = 2;
const EASE = 'cubic-bezier(0.2, 0, 0, 1)';
const CLEAR = /^transparent$|, 0\)$|\/ 0\)$/;

const float = (parent: Element, style: string) => {
	const element = parent.ownerDocument.createElement('div');
	element.setAttribute('aria-hidden', 'true');
	element.popover = 'manual';
	const base =
		'position:fixed;inset:0 auto auto 0;margin:0;border:0;padding:0;background:none;color:inherit;overflow:visible;z-index:2147483647;';
	element.style.cssText = `${base}width:100px`;
	// Before the last child, which keeps the look of a last one: `last:border-b-0`, `space-y-*`.
	parent.insertBefore(element, parent.childElementCount > 1 ? parent.lastElementChild : null);
	element.showPopover?.();
	// Its place is in pixels of the screen, whatever the page is zoomed to around it. The zoom is
	// measured: `currentCSSZoom` is missing from some browsers.
	const zoom = element.getBoundingClientRect().width / 100 || 1;
	element.style.cssText = `${base}zoom:${1 / zoom};${style}`;
	return element;
};

/** The part of an element that can be seen, or `null` when none of it is. */
export const visibleBox = (element: Element) => {
	let { left, top, right, bottom } = element.getBoundingClientRect();
	const clip = (l: number, t: number, r: number, b: number) => {
		left = Math.max(left, l);
		top = Math.max(top, t);
		right = Math.min(right, r);
		bottom = Math.min(bottom, b);
	};
	for (let node = element.parentElement; node; node = node.parentElement) {
		const { overflowX, overflowY } = getComputedStyle(node);
		if (overflowX === 'visible' && overflowY === 'visible') continue;
		const box = node.getBoundingClientRect();
		clip(
			overflowX === 'visible' ? -Infinity : box.left,
			overflowY === 'visible' ? -Infinity : box.top,
			overflowX === 'visible' ? Infinity : box.right,
			overflowY === 'visible' ? Infinity : box.bottom
		);
	}
	clip(0, 0, window.innerWidth, window.innerHeight);
	return right > left && bottom > top ? { left, top, right, bottom } : null;
};

export type DragCopy = {
	element: HTMLElement;
	move: (x: number, y: number) => void;
	/** Whether a release here does something, for the cursor. */
	refuse: (refused: boolean) => void;
	/** It joins the item, once the page shows it at its place, or fades when there is none. */
	land: (find: () => Element | null | undefined) => void;
};

/** One copy at a time comes to rest: a new drag ends it. */
let landing: (() => void) | null = null;

/**
 * Picks up a copy of `item` at the pointer. It is added to `parent`, whose colors, fonts and
 * direction it takes.
 */
export const liftCopy = (
	item: HTMLElement,
	parent: Element,
	x: number,
	y: number,
	/** The attributes by which the page would take the copy for an item. */
	strip: readonly string[] = []
): DragCopy => {
	landing?.();
	const rect = item.getBoundingClientRect();
	// `offsetWidth` is rounded: a copy narrower by a fraction would break its text otherwise.
	const { offsetWidth } = item;
	const scale =
		Math.abs(rect.width - offsetWidth) < 1 ? 1 : rect.width / (offsetWidth || rect.width) || 1;
	const width = Math.min(rect.width / scale, WIDEST);
	const height = Math.min(rect.height / scale, (window.innerHeight * 0.7) / scale);
	const heldX = ((x - rect.left) / (rect.width || 1)) * width * scale;
	const heldY = Math.min(y - rect.top, height * scale);

	const element = float(
		parent,
		`width:${width}px;height:${height}px;transform-origin:0 0;cursor:grabbing;will-change:transform`
	);
	const card = item.cloneNode(true) as HTMLElement;
	for (const name of strip)
		for (const node of [card, ...card.querySelectorAll(`[${name}]`)]) node.removeAttribute(name);
	// The pointer meets the frame, whose cursor is the one of a drag.
	card.inert = true;
	card.classList.add('lift-3');
	// A bare row takes the corners of the card it holds, and a ground when it has none.
	const { firstElementChild: only } = item;
	const own = getComputedStyle(item);
	const skin =
		CLEAR.test(own.backgroundColor) && only && item.childElementCount === 1
			? getComputedStyle(only)
			: own;
	card.style.cssText += `;position:relative;inset:auto;box-sizing:border-box;width:100%;height:100%;min-width:0;max-width:none;margin:0;overflow:hidden;opacity:1;transform:none;transition:none;animation:none;border-radius:${skin.borderRadius};transform-origin:${heldX / scale}px ${heldY / scale}px`;
	// What it flies over does not show through a ground that is not solid.
	if (own.backgroundImage === 'none' && (skin === own || CLEAR.test(skin.backgroundColor)))
		card.style.background = `linear-gradient(${own.backgroundColor} 0 0), var(--color-surface)`;
	element.append(card);

	let left = 0;
	let top = 0;
	const place = (size = scale) =>
		(element.style.transform = `translate(${left}px, ${top}px) scale(${size})`);
	const still = prefersReducedMotion() || !card.animate;
	// It gives a little as it is taken: under a finger, nothing else says the wait is over.
	if (!still) card.animate({ scale: [1, 1.03, 1] }, { duration: 200, easing: EASE });

	const copy: DragCopy = {
		element,
		move: (x, y) => {
			left = Math.round(x - heldX);
			top = Math.round(y - heldY);
			place();
		},
		refuse: (refused) => (element.style.cursor = refused ? 'not-allowed' : 'grabbing'),
		land: (find) => {
			element.style.pointerEvents = 'none';
			if (still) return element.remove();
			let hidden: Animation | null = null;
			let frame = 0;
			const end = () => {
				cancelAnimationFrame(frame);
				hidden?.cancel();
				element.remove();
				if (landing === end) landing = null;
			};
			landing = end;
			void tick().then(() => {
				if (landing !== end) return;
				const home = find();
				const box = home && visibleBox(home) && home.getBoundingClientRect();
				if (!home || !box) {
					const fade = element.animate({ opacity: 0 }, { duration: 120, fill: 'forwards' });
					fade.onfinish = end;
					return;
				}
				hidden = home.animate([{ opacity: 0 }, { opacity: 0 }], 1000);
				const from = { left, top };
				const start = performance.now();
				const span = Math.min(120 + Math.hypot(box.left - left, box.top - top) / 6, 220);
				// The item may still be moving to its place: the copy heads for where it is now.
				const step = (now: number) => {
					const part = Math.min(Math.max((now - start) / span, 0), 1);
					const eased = 1 - (1 - part) ** 3;
					const to = home.getBoundingClientRect();
					if (part === 1 || !to.width) return end();
					const mix = (a: number, b: number) => a + (b - a) * eased;
					left = mix(from.left, to.left);
					top = mix(from.top, to.top);
					element.style.width = `${mix(width, to.width / scale)}px`;
					element.style.height = `${mix(height, to.height / scale)}px`;
					place();
					frame = requestAnimationFrame(step);
				};
				frame = requestAnimationFrame(step);
			});
		}
	};
	copy.move(x, y);
	// The copy is under the wheel: what is under the copy scrolls.
	on(
		element,
		'wheel',
		(event) => {
			event.preventDefault();
			const unit = event.deltaMode === 1 ? 16 : 1;
			let left = event.deltaX * unit;
			let top = event.deltaY * unit;
			const under = document.elementsFromPoint(event.clientX, event.clientY);
			for (
				let node = under.find((hit) => !element.contains(hit)) ?? null;
				node && (left || top);
				node = node.parentElement
			) {
				const root = node === document.scrollingElement;
				const { overflowX, overflowY } = getComputedStyle(node);
				if (!root && !/auto|scroll/.test(overflowX + overflowY)) continue;
				const { scrollLeft, scrollTop } = node;
				node.scrollBy({ left, top, behavior: 'instant' });
				if (node.scrollLeft !== scrollLeft) left = 0;
				if (node.scrollTop !== scrollTop) top = 0;
			}
		},
		{ passive: false }
	);
	return copy;
};

let line: HTMLElement | null = null;

export const hideDropLine = () => {
	line?.remove();
	line = null;
};

/**
 * The line where an item would land: before or after `item`, halfway to its `neighbour` on that
 * side. `after` is where the list goes on.
 */
export const showDropLine = (
	list: Element,
	item: Element,
	after: boolean,
	neighbour: Element | null,
	axis: 'x' | 'y'
) => {
	const view = visibleBox(list);
	if (!view) return hideDropLine();
	const [start, end, size, crossStart, crossEnd, crossSize] =
		axis === 'y'
			? (['top', 'bottom', 'height', 'left', 'right', 'width'] as const)
			: (['left', 'right', 'width', 'top', 'bottom', 'height'] as const);
	const beyond = after !== (axis === 'x' && getComputedStyle(list).direction === 'rtl');
	const box = item.getBoundingClientRect();
	const next = neighbour?.getBoundingClientRect();
	let at = beyond ? box[end] : box[start];
	let low = box[crossStart];
	let high = box[crossEnd];
	// The neighbour of the last item of a line may be on the next one.
	if (
		next &&
		Math.min(high, next[crossEnd]) - Math.max(low, next[crossStart]) >=
			Math.min(box[crossSize], next[crossSize]) / 2 &&
		(beyond ? next[start] >= at : next[end] <= at)
	) {
		at = (at + (beyond ? next[start] : next[end])) / 2;
		low = Math.min(low, next[crossStart]);
		high = Math.max(high, next[crossEnd]);
	}
	low = Math.max(low, view[crossStart]);
	high = Math.min(high, view[crossEnd]);
	if (high <= low || at < view[start] - LINE || at > view[end] + LINE) return hideDropLine();
	if (!line?.isConnected) {
		line = float(document.body, 'pointer-events:none;border-radius:9999px');
		line.setAttribute('data-dnd-indicator', '');
	}
	// The page's own color may not be the one around the list.
	line.style.background = getComputedStyle(list).getPropertyValue('--color-primary');
	line.style[start] = `${at - LINE / 2}px`;
	line.style[crossStart] = `${low}px`;
	line.style[size] = `${LINE}px`;
	line.style[crossSize] = `${high - low}px`;
};
