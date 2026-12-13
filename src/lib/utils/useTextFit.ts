/**
 * Attach to an unwrapped, non-shrinking line inside a width-constrained, centered
 * flex box. Observe the actual glyph run, including custom fonts and digit wheels.
 * CSS scale changes ink only, so it never feeds back into the observed layout.
 */
type Fit = {
	frame: HTMLElement;
	line: HTMLElement;
	available: number;
	natural: number;
	height: number;
	onTight?: (tight: boolean) => void;
};

const targets = new WeakMap<Element, Fit>();
let observer: ResizeObserver | undefined;

function resize(entries: ResizeObserverEntry[]) {
	const changed = new Set<Fit>();
	for (const entry of entries) {
		const fit = targets.get(entry.target);
		if (!fit) continue;
		const box = entry.contentBoxSize?.[0];
		const width = box?.inlineSize ?? entry.contentRect.width;
		if (entry.target === fit.frame) fit.available = width;
		else {
			fit.natural = width;
			fit.height = box?.blockSize ?? entry.contentRect.height;
		}
		changed.add(fit);
	}
	for (const { frame, line, available, natural, height, onTight } of changed) {
		if (!available || !natural) continue;
		const scale = Math.min(1, available / natural);
		const next = scale < 1 ? String(scale) : '';
		if (line.style.scale !== next) {
			line.style.scale = next;
			frame.toggleAttribute('data-fitted', scale < 1);
		}
		// Prefer a shorter localized reading before the line becomes illegible.
		onTight?.(scale < 1 && scale * height < 14);
	}
}

export function useTextFit(line: HTMLElement, onTight?: (tight: boolean) => void) {
	const frame = line.parentElement;
	if (!frame || typeof ResizeObserver === 'undefined') return;
	const fit: Fit = { frame, line, available: 0, natural: 0, height: 0, onTight };
	const shared = (observer ??= new ResizeObserver(resize));
	for (const node of [frame, line]) {
		targets.set(node, fit);
		shared.observe(node);
	}
	return () => {
		for (const node of [frame, line]) {
			shared.unobserve(node);
			targets.delete(node);
		}
		line.style.scale = '';
		frame.removeAttribute('data-fitted');
	};
}
