import type { Attachment } from 'svelte/attachments';

let measureContext: CanvasRenderingContext2D | null | undefined;

/**
 * How far the ink of a display line sits inside its own box, at the element's current size. At
 * masthead sizes a capital's side bearing is 20px or more, so a line set flush with the column
 * would read as indented against the rules and photographs around it. Each line of a stacked
 * wordmark is measured; the smallest inset on each side keeps every line's ink inside the box.
 */
function inkInsets(node: HTMLElement): { left: number; right: number; below: number } {
	measureContext ??= document.createElement('canvas').getContext('2d');
	const context = measureContext;
	if (!context) return { left: 0, right: 0, below: 0 };
	const style = getComputedStyle(node);
	context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
	if ('letterSpacing' in context) context.letterSpacing = style.letterSpacing;
	const upper = style.textTransform === 'uppercase';
	const parts = Array.from(node.children);
	const stacked =
		parts.length > 1 && parts.every((part) => getComputedStyle(part).display === 'block');
	const lines = stacked
		? parts.map((part) => part.textContent ?? '')
		: [(node.textContent ?? '').trim()];
	let left = Infinity;
	let right = Infinity;
	let descent = 0;
	let boxDescent = 0;
	for (const raw of lines) {
		const text = upper ? raw.toUpperCase() : raw;
		if (!text) continue;
		const metrics = context.measureText(text);
		left = Math.min(left, -metrics.actualBoundingBoxLeft);
		right = Math.min(right, metrics.width - metrics.actualBoundingBoxRight);
		// The last line's descenders against the foot of its line box: a tight display leading
		// puts that foot just under the baseline, so a y or a Q hangs into whatever follows.
		descent = metrics.actualBoundingBoxDescent;
		const content = metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent;
		boxDescent = metrics.fontBoundingBoxDescent - (content - parseFloat(style.lineHeight)) / 2;
	}
	// Bearings only ever pull the edge in; italics and swashes that overhang are left alone.
	return {
		left: Number.isFinite(left) ? Math.max(0, left) : 0,
		right: Number.isFinite(right) ? Math.max(0, right) : 0,
		below: Number.isFinite(boxDescent) ? Math.max(0, descent - boxDescent) : 0
	};
}

/**
 * Pulls the box out by the side bearings, so the ink itself meets the column's edges. The text is
 * Latin, set left to right whatever the page direction, so the margins are physical.
 */
function setOptical(node: HTMLElement, insets: { left: number; right: number; below?: number }) {
	node.style.marginLeft = `${-insets.left}px`;
	node.style.marginRight = `${-insets.right}px`;
	if (insets.below !== undefined) node.style.paddingBottom = `${insets.below}px`;
}

/**
 * Sets a wordmark so its widest line fills a share of its parent's width, the way a magazine
 * masthead runs from margin to margin. The element is an inline-block that never wraps; the size
 * is measured, not guessed, so it holds in either display face and under every theme preset. The
 * ink, not the glyph boxes, is what fills the share: the side bearings hang outside it.
 * Before it runs (server render, first paint) the parent's container-unit font size stands in.
 */
export function fitWidth(share = 1, max = 480): Attachment<HTMLElement> {
	return (node) => {
		const parent = node.parentElement;
		if (!parent) return;
		let frame = 0;
		const fit = () => {
			cancelAnimationFrame(frame);
			// Measured outside the observer callback, so a resize never loops inside one notification.
			frame = requestAnimationFrame(() => {
				const previous = node.style.fontSize;
				node.style.fontSize = '100px';
				const insets = inkInsets(node);
				const width = node.offsetWidth - insets.left - insets.right;
				const room = parent.clientWidth * share;
				if (width <= 0 || !room) {
					node.style.fontSize = previous;
					return;
				}
				const size = Math.min(max, Math.floor((100 * room * 100) / width) / 100);
				node.style.fontSize = `${size}px`;
				setOptical(node, {
					left: (insets.left * size) / 100,
					right: (insets.right * size) / 100,
					below: (insets.below * size) / 100
				});
			});
		};
		const observer = new ResizeObserver(fit);
		observer.observe(parent);
		// The wordmark itself changes width when the face or the theme preset changes.
		observer.observe(node);
		fit();
		document.fonts?.ready.then(fit);
		return () => {
			observer.disconnect();
			cancelAnimationFrame(frame);
			node.style.fontSize = '';
			node.style.marginLeft = '';
			node.style.marginRight = '';
			node.style.paddingBottom = '';
		};
	};
}

/**
 * Hangs one edge of a display glyph out by its side bearing, so giant initials set at the ends of
 * the measure line up with the photograph and the rules under them.
 */
export function opticalEdge(side: 'start' | 'end'): Attachment<HTMLElement> {
	return (node) => {
		let frame = 0;
		const apply = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => {
				const insets = inkInsets(node);
				const left = (side === 'start') === (getComputedStyle(node).direction !== 'rtl');
				setOptical(node, { left: left ? insets.left : 0, right: left ? 0 : insets.right });
			});
		};
		const observer = new ResizeObserver(apply);
		observer.observe(node);
		apply();
		document.fonts?.ready.then(apply);
		return () => {
			observer.disconnect();
			cancelAnimationFrame(frame);
			node.style.marginLeft = '';
			node.style.marginRight = '';
		};
	};
}
