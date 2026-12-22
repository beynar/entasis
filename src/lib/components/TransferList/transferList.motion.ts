import { prefersReducedMotion } from '$lib/utils/motion.svelte.js';

type Row = { node: HTMLElement; rect: DOMRect };
const timing = { duration: 280, easing: 'cubic-bezier(.22,1,.36,1)' };
const maxFlights = 8;

// Only measure on a transfer. The two scrollports clip their contents, so a cross-pane
// transition needs its outgoing image in a common overlay above the lists.
function visibleRows(root: HTMLElement) {
	const rows = new Map<string, Row>();
	for (const list of root.querySelectorAll<HTMLElement>('[role=listbox]')) {
		const bounds = list.getBoundingClientRect();
		// Rows are in document order. Skip the off-screen prefix of a long scrolled list.
		const nodes = list.children;
		let first = 0,
			last = nodes.length;
		if (list.scrollTop > 0)
			while (first < last) {
				const mid = (first + last) >>> 1;
				if (nodes[mid].getBoundingClientRect().bottom <= bounds.top) first = mid + 1;
				else last = mid;
			}
		for (let i = first; i < nodes.length; i++) {
			const node = nodes[i] as HTMLElement;
			if (node.dataset.transferValue === undefined) continue;
			const rect = node.getBoundingClientRect();
			if (rect.top >= bounds.bottom) break;
			if (rect.bottom > bounds.top) rows.set(node.dataset.transferValue!, { node, rect });
		}
	}
	return rows;
}

export function createTransferMotion() {
	const running = new Set<Animation>();
	const stop = () => {
		for (const animation of running) animation.cancel();
		running.clear();
	};
	function play(node: HTMLElement, frames: Keyframe[], ghost = false) {
		const animation = node.animate(frames, timing);
		running.add(animation);
		const cleanup = () => {
			running.delete(animation);
			if (ghost) node.remove();
		};
		animation.finished.then(cleanup, cleanup);
	}
	function capture(root: HTMLElement, ids: ReadonlySet<string>, drop?: DOMRect) {
		stop();
		if (prefersReducedMotion() || !root.animate) return;
		const before = visibleRows(root);
		return () => {
			if (!root.isConnected) return;
			const after = visibleRows(root);
			const area = root.getBoundingClientRect();
			let flights = 0;
			for (const [id, { node, rect }] of after) {
				const from = before.get(id);
				if (!from || !rect.width || !rect.height) continue;
				const moved = ids.has(id);
				const origin = moved && drop ? drop : from.rect;
				const x = origin.left - rect.left,
					y = origin.top - rect.top;
				if (!moved) {
					if (Math.abs(y) > 0.5)
						play(node, [{ transform: 'translateY(' + y + 'px)' }, { transform: 'none' }]);
					continue;
				}
				if (flights++ >= maxFlights) continue;
				// The old option was removed by the keyed list. Copy only its visible, inert image.
				const ghost = from.node.cloneNode(true) as HTMLElement;
				ghost.inert = true;
				ghost.setAttribute('aria-hidden', 'true');
				ghost.removeAttribute('data-transfer-value');
				ghost.removeAttribute('data-dragging');
				ghost.removeAttribute('id');
				ghost.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
				Object.assign(ghost.style, {
					position: 'absolute',
					pointerEvents: 'none',
					zIndex: '20',
					top: rect.top - area.top + 'px',
					left: rect.left - area.left + 'px',
					width: rect.width + 'px',
					height: rect.height + 'px',
					transformOrigin: '0 0'
				});
				root.appendChild(ghost);
				const transform =
					'translate(' +
					x +
					'px,' +
					y +
					'px) scale(' +
					origin.width / rect.width +
					',' +
					origin.height / rect.height +
					')';
				play(
					ghost,
					[
						{ transform, opacity: 1 },
						{ transform: 'none', opacity: 0 }
					],
					true
				);
				play(node, [
					{ transform, transformOrigin: '0 0', opacity: 0 },
					{ transform: 'none', transformOrigin: '0 0', opacity: 1 }
				]);
			}
		};
	}
	return { capture, stop };
}
