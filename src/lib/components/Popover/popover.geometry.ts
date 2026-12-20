import type { Side } from '@floating-ui/dom';
import type { PopoverArrow } from './popover.props.js';

// Both curves face up in a 24 × 24 box. The endpoints meet the panel tangentially
// on its centre line. Keep the outline open so there is no seam across the base.
export const arrowCurves = {
	rounded: 'M0 12 C6 12 8.5 3.5 12 3.5 S18 12 24 12',
	tail: 'M0 12 C4 12 3.5 6.5 1.7 2.3 Q1.2 1.05 2.5 1.85 C10 8.5 14 12 24 12'
} satisfies Record<Exclude<PopoverArrow, 'triangle'>, string>;

/** The rotated 10px square projects just over 7px beyond the panel. */
export function arrowGap(arrow: boolean | PopoverArrow, fallback?: number) {
	if (!arrow) return fallback;
	return arrow === true || arrow === 'triangle' ? 8 : 12;
}

// The tip sits ten units to the left of centre before rotation. Curl toward the
// nearest end of the edge. For a centred trigger prefer inline-start or down.
export function placeTail(
	target: number,
	span: number,
	size: number,
	padding: number,
	side: Side,
	direction: 'ltr' | 'rtl'
) {
	const horizontal = side === 'top' || side === 'bottom';
	const towardEnd =
		Math.abs(target - span / 2) < 1 ? !horizontal || direction === 'rtl' : target > span / 2;
	const desired = target + ((towardEnd ? -1 : 1) * size * 10) / 24;
	const inset = Math.min(padding + size / 2, span / 2);
	const center = Math.max(inset, Math.min(desired, span - inset));
	return {
		center,
		mirror: towardEnd !== (side === 'top' || side === 'right'),
		uncentered: Math.abs(center - desired) > 0.5
	};
}
