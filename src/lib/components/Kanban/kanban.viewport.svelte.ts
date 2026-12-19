import { prefersReducedMotion } from '$lib/utils/motion.svelte.js';

const columnSelector = '[data-kanban-column]';

// A full-width block may cross a page's padding, a board beside another block may not.
// Measure the stationary frame, never the scroller whose box changes as a result.
function gutters(frame: HTMLElement, parents: HTMLElement[]) {
	const box = frame.getBoundingClientRect();
	let left = 0;
	let right = 0;
	for (const parent of parents) {
		const css = getComputedStyle(parent);
		if (css.display === 'contents') continue;
		const start = parent.getBoundingClientRect().left + parent.clientLeft;
		const end = start + parent.clientWidth;
		const l = box.left - start;
		const r = end - box.right;
		// Once the full content column is covered, the shell's centered max-width
		// margins are also part of the gutter.
		const page = parent.dataset.slot === 'page-shell-content';
		if (
			!page &&
			(l > parseFloat(css.paddingLeft) + left + 1 || r > parseFloat(css.paddingRight) + right + 1)
		)
			break;
		left = Math.max(0, l);
		right = Math.max(0, r);
		if (css.overflowX !== 'visible' || page) break;
	}
	return getComputedStyle(frame).direction === 'rtl'
		? [Math.floor(right), Math.floor(left)]
		: [Math.floor(left), Math.floor(right)];
}

export function useKanbanViewport() {
	let previous = $state(false);
	let next = $state(false);
	let middle = $state(0);
	let start = $state(0);
	let end = $state(0);

	function observe(node: HTMLElement, buttons: boolean, bleed: boolean) {
		const frame = node.parentElement!;
		const parents: HTMLElement[] = [];
		if (buttons || bleed) {
			for (let el = frame.parentElement; el; el = el.parentElement) parents.push(el);
		}
		const clips = buttons
			? parents.filter((el) => /auto|scroll|clip|hidden/.test(getComputedStyle(el).overflowY))
			: [];
		const measure = () => {
			const offset = Math.abs(node.scrollLeft);
			const limit = node.scrollWidth - node.clientWidth;
			previous = limit > 1 && offset > 1;
			next = limit > 1 && offset < limit - 1;
			if (!buttons || limit <= 1) return;
			const rect = node.getBoundingClientRect();
			let top = Math.max(rect.top, 0);
			let bottom = Math.min(rect.bottom, window.innerHeight);
			for (const clip of clips) {
				const bounds = clip.getBoundingClientRect();
				top = Math.max(top, bounds.top);
				bottom = Math.min(bottom, bounds.bottom);
			}
			const inset = Math.min(20, rect.height / 2);
			middle = Math.max(inset, Math.min(rect.height - inset, (top + bottom) / 2 - rect.top));
		};
		let pending = 0;
		const schedule = () => {
			if (pending) return;
			pending = requestAnimationFrame(() => {
				pending = 0;
				measure();
			});
		};
		const resize = () => {
			if (bleed) [start, end] = gutters(frame, parents);
			else start = end = 0;
			schedule();
		};
		const ro = new ResizeObserver(resize);
		ro.observe(node);
		if (buttons || bleed) ro.observe(frame);
		for (const parent of parents) ro.observe(parent);
		const first = node.querySelector(columnSelector);
		if (first) ro.observe(first);
		if (buttons) {
			window.addEventListener('resize', schedule);
			window.addEventListener('scroll', schedule, true);
		}
		resize();
		return () => {
			ro.disconnect();
			cancelAnimationFrame(pending);
			window.removeEventListener('resize', schedule);
			window.removeEventListener('scroll', schedule, true);
		};
	}

	function step(node: HTMLElement, direction: number) {
		// Offsets exclude the transient transform from an animated reorder and include the actual gap.
		const [a, b] = node.querySelectorAll<HTMLElement>(columnSelector);
		const distance = a && b ? Math.abs(b.offsetLeft - a.offsetLeft) : node.clientWidth;
		const sign = getComputedStyle(node).direction === 'rtl' ? -1 : 1;
		node.scrollBy({
			left: direction * sign * (distance || node.clientWidth),
			behavior: prefersReducedMotion() ? 'instant' : 'smooth'
		});
	}

	return {
		observe,
		step,
		get previous() {
			return previous;
		},
		get next() {
			return next;
		},
		get middle() {
			return middle;
		},
		get start() {
			return start;
		},
		get end() {
			return end;
		}
	};
}
