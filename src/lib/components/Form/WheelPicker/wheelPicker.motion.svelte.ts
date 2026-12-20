import { createPointerDrag } from '$lib/utils/pointerDrag.js';
import { on } from 'svelte/events';
import { prefersReducedMotion } from '$lib/utils/motion.svelte.js';

type WheelSource = {
	readonly index: number;
	readonly count: number;
	readonly loop: boolean;
	readonly locked: boolean;
	readonly page: number;
	select: (index: number) => void;
};

type Drag = {
	start: number;
	height: number;
	tapped: number;
	lastY: number;
	lastTime: number;
	velocity: number;
};

export function useWheelMotion(source: WheelSource) {
	// Positions are in rows, unbounded for a looping drum. Only a gesture or a
	// transition needs a fractional position. At rest the value owns the view.
	let offset = $state<number | null>(null);
	let dragging = $state(false);
	const position = $derived(offset ?? source.index);
	const reduced = $derived(prefersReducedMotion());
	let drag: Drag | undefined;
	let frame = 0;
	let idle: ReturnType<typeof setTimeout> | undefined;
	let expected: number | undefined;

	const bound = (n: number) => (source.loop ? n : Math.max(0, Math.min(source.count - 1, n)));
	const indexAt = (n: number) =>
		((Math.round(bound(n)) % source.count) + source.count) % source.count;
	function commit(n: number) {
		expected = indexAt(n);
		source.select(expected);
	}
	function stop() {
		if (frame) cancelAnimationFrame(frame);
		clearTimeout(idle);
		frame = 0;
		drag = undefined;
		dragging = false;
		offset = null;
		expected = undefined;
	}

	// Parent updates, including a reordered list, take precedence over momentum.
	$effect.pre(() => {
		const index = source.index;
		if (expected !== undefined && expected !== index) stop();
	});
	$effect.pre(() => {
		// These define the gesture geometry and whether motion is permitted.
		void [source.count, source.loop, source.page, source.locked, reduced];
		return stop;
	});

	function animate(from: number, to: number, duration: number, rolling = false) {
		if (reduced || Math.abs(to - from) < 0.001) {
			if (rolling) commit(to);
			offset = null;
			return;
		}
		offset = from;
		const start = performance.now();
		const step = (now: number) => {
			const t = Math.min(1, Math.max(0, (now - start) / duration));
			const next = to + (from - to) * (1 - t) ** 3;
			if (rolling) commit(next);
			offset = t < 1 ? next : null;
			frame = t < 1 ? requestAnimationFrame(step) : 0;
		};
		frame = requestAnimationFrame(step);
	}

	// Keys and taps accept the destination immediately. Never emit intervening
	// choices on a jump such as End or a typeahead match.
	function choose(target: number) {
		if (source.locked) return;
		const from = position;
		// Keep rapid reversals across the seam on the same rotation.
		const to = source.loop
			? target + Math.round((from - target) / source.count) * source.count
			: bound(target);
		stop();
		commit(to);
		if (Math.abs(to - from) <= Math.floor(source.page / 2)) animate(from, to, 165);
	}

	function roll(next: number) {
		offset = next;
		const index = indexAt(next);
		if (index !== source.index) commit(next);
	}

	function settle(velocity = 0) {
		const from = position;
		const speed = reduced ? 0 : Math.min(0.06, Math.max(-0.06, velocity));
		const duration = 155 + Math.abs(speed) * 8000;
		// The initial slope of the cubic is 3 / duration. Match the release
		// velocity, then round the stopping point to a whole row.
		const to = bound(Math.round(from + (speed * duration) / 3));
		animate(from, to, duration, true);
	}

	const pointer = createPointerDrag({
		disabled: () => source.locked,
		canStart: (event) => !event.defaultPrevented && event.isPrimary,
		preventTouchMove: false,
		onStart({ node, event, y }) {
			const row = (event.target as Element).closest<HTMLElement>('[data-row]');
			const height = node
				.querySelector('[data-slot="wheel-indicator"]')
				?.getBoundingClientRect().height;
			if (!height) return false;
			const start = position;
			const tapped = Number(row?.dataset.row ?? Math.round(start));
			stop();
			offset = start;
			expected = source.index;
			node.focus({ preventScroll: true });
			drag = { start, height, tapped, lastY: y, lastTime: event.timeStamp, velocity: 0 };
		},
		onMove({ event, deltaY, y }) {
			if (!drag || (!dragging && Math.abs(deltaY) < 3)) return;
			dragging = true;
			const elapsed = event.timeStamp - drag.lastTime;
			if (elapsed > 0) {
				const speed = (drag.lastY - y) / (elapsed * drag.height);
				drag.velocity += (speed - drag.velocity) * (1 - Math.exp(-elapsed / 35));
				drag.lastTime = event.timeStamp;
				drag.lastY = y;
			}
			const raw = drag.start - deltaY / drag.height;
			const end = bound(raw);
			roll(end + 0.42 * Math.tanh((raw - end) / 2));
		},
		onEnd({ event }) {
			if (!drag) return;
			const { tapped, velocity, lastTime } = drag;
			drag = undefined;
			if (!dragging) return choose(tapped);
			dragging = false;
			const pause = Math.max(0, event.timeStamp - lastTime - 25);
			settle(velocity * Math.max(0, 1 - pause / 65));
		},
		onCancel: stop
	});

	function wheel(event: WheelEvent) {
		if (
			event.defaultPrevented ||
			source.locked ||
			drag ||
			event.ctrlKey ||
			event.shiftKey ||
			!event.deltaY ||
			Math.abs(event.deltaX) > Math.abs(event.deltaY)
		)
			return;
		event.preventDefault();
		// Discrete wheel notches should ease into a row. High resolution trackpad
		// events already carry momentum, so track their fractional movement directly.
		if (event.deltaMode !== WheelEvent.DOM_DELTA_PIXEL || Math.abs(event.deltaY) >= 80) {
			const steps =
				event.deltaMode === WheelEvent.DOM_DELTA_PAGE
					? source.page
					: event.deltaMode === WheelEvent.DOM_DELTA_LINE
						? 1
						: Math.round(Math.abs(event.deltaY) / 100);
			choose(source.index + Math.sign(event.deltaY) * steps);
			return;
		}
		const next = bound(position + event.deltaY / 80);
		stop();
		expected = source.index;
		roll(next);
		idle = setTimeout(() => settle(), 110);
	}

	return {
		get position() {
			return position;
		},
		get dragging() {
			return dragging;
		},
		indexAt,
		choose,
		stop,
		pointer,
		listen: (node: HTMLElement) => on(node, 'wheel', wheel, { passive: false })
	};
}
