import { SAFE_AREA_CLOSE_DELAY } from './safeArea.constants.js';
/* eslint-disable svelte/prefer-svelte-reactivity -- imperative DOM/geometry bookkeeping */
import { onDestroy, untrack } from 'svelte';
import { on } from 'svelte/events';
import { BROWSER } from 'esm-env';

type Point = { x: number; y: number };
type SafeAreaRole = 'rect' | 'anchor' | 'floating';
type SafeRect = { left: number; top: number; right: number; bottom: number };
type DebugAreaStyle = {
	kind: 'rectangle' | 'prediction-cone';
	stroke: string;
	fill: string;
	strokeDasharray?: string;
};

let debugAreaId = 0;

const isPointInArea = (pt: Point, poly: Point[]): boolean => {
	let inside = false;
	for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
		if (poly[i].y > pt.y !== poly[j].y > pt.y) {
			const x =
				((poly[j].x - poly[i].x) * (pt.y - poly[i].y)) / (poly[j].y - poly[i].y) + poly[i].x;
			if (pt.x < x) inside = !inside;
		}
	}
	return inside;
};

const isPointInRect = (p: Point, r: SafeRect) =>
	p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;

const getFacingEdgeTriangle = (from: Point, r: SafeRect): Point[] => {
	const outL = r.left - from.x;
	const outR = from.x - r.right;
	const outT = r.top - from.y;
	const outB = from.y - r.bottom;
	if (Math.max(outL, outR, 0) >= Math.max(outT, outB, 0)) {
		const x = outL >= outR ? r.left : r.right;
		return [from, { x, y: r.top }, { x, y: r.bottom }];
	}
	const y = outT >= outB ? r.top : r.bottom;
	return [from, { x: r.left, y }, { x: r.right, y }];
};

function drawAreaInDOM(points: Point[], style: DebugAreaStyle): SVGSVGElement {
	const ns = 'http://www.w3.org/2000/svg';
	const svg = document.createElementNS(ns, 'svg');
	let minX = Infinity,
		minY = Infinity,
		maxX = -Infinity,
		maxY = -Infinity;
	for (const p of points) {
		if (p.x < minX) minX = p.x;
		if (p.x > maxX) maxX = p.x;
		if (p.y < minY) minY = p.y;
		if (p.y > maxY) maxY = p.y;
	}
	const w = Math.max(maxX - minX, 1);
	const h = Math.max(maxY - minY, 1);
	svg.setAttribute('viewBox', `${minX} ${minY} ${w} ${h}`);
	svg.setAttribute('width', String(w));
	svg.setAttribute('height', String(h));
	svg.id = `safe-area-${style.kind}-${debugAreaId++}`;
	svg.dataset.safeAreaDebug = 'true';
	svg.dataset.safeAreaDebugKind = style.kind;
	svg.style.cssText = `position:fixed;top:${minY}px;left:${minX}px;z-index:900000;pointer-events:none`;

	const poly = document.createElementNS(ns, 'polygon');
	poly.setAttribute('points', points.map((p) => `${p.x},${p.y}`).join(' '));
	poly.style.fill = style.fill;
	poly.style.stroke = style.stroke;
	poly.style.strokeWidth = '2';
	if (style.strokeDasharray) poly.style.strokeDasharray = style.strokeDasharray;
	svg.appendChild(poly);
	document.body.appendChild(svg);
	return svg;
}

export { SAFE_AREA_CLOSE_DELAY };

export const useSafeArea = (opts: {
	isActive: () => boolean;
	callback?: (event?: PointerEvent) => void;
	offset?: number;
	debug?: boolean | (() => boolean);
	trackPosition?: boolean;
	closeDelay?: number | (() => number | undefined);
}) => {
	const refs = new Map<HTMLElement, SafeAreaRole>();
	const observerOffs = new Map<HTMLElement, () => void>();
	const rects = new Map<HTMLElement, SafeRect>();
	const rectDebugs = new Map<HTMLElement, SVGSVGElement>();
	let pointerOff: (() => void) | null = null;
	let coneDebug: SVGSVGElement | null = null;
	let lastSafePoint: Point | null = null;
	let lastSafeRole: 'anchor' | 'floating' | null = null;
	let isListening = false;
	let closeTimer: ReturnType<typeof setTimeout> | null = null;

	const offset = opts.offset ?? 10;
	const getDebug = () => (typeof opts.debug === 'function' ? opts.debug() : !!opts.debug);
	const readCloseDelay = () =>
		Math.max(
			0,
			(typeof opts.closeDelay === 'function' ? opts.closeDelay() : opts.closeDelay) ??
				SAFE_AREA_CLOSE_DELAY
		);

	const setArea = (ref: HTMLElement) => {
		rectDebugs.get(ref)?.remove();
		rectDebugs.delete(ref);
		const pad = (refs.get(ref) ?? 'rect') === 'anchor' ? 0 : offset;
		const r = ref.getBoundingClientRect();
		const rect: SafeRect = {
			left: r.left - pad,
			top: r.top - pad,
			right: r.right + pad,
			bottom: r.bottom + pad
		};
		rects.set(ref, rect);
		if (getDebug() && BROWSER) {
			rectDebugs.set(
				ref,
				drawAreaInDOM(
					[
						{ x: rect.left, y: rect.top },
						{ x: rect.right, y: rect.top },
						{ x: rect.right, y: rect.bottom },
						{ x: rect.left, y: rect.bottom }
					],
					{ kind: 'rectangle', stroke: '#2563eb', fill: 'rgba(37, 99, 235, 0.08)' }
				)
			);
		}
	};

	const getRoleRect = (role: 'anchor' | 'floating') => {
		for (const [ref, r] of refs) if (r === role && rects.has(ref)) return rects.get(ref)!;
		return null;
	};

	const getContainingRole = (pt: Point): SafeAreaRole | null => {
		let matched: SafeAreaRole | null = null;
		for (const [ref, rect] of rects) {
			if (!isPointInRect(pt, rect)) continue;
			const role = refs.get(ref) ?? 'rect';
			if (role !== 'rect') return role;
			matched = role;
		}
		return matched;
	};

	const getConeTriangle = (): Point[] | null => {
		const anchor = getRoleRect('anchor');
		const floating = getRoleRect('floating');
		if (!anchor || !floating) return null;
		const from = lastSafePoint ?? {
			x: (anchor.left + anchor.right) / 2,
			y: (anchor.top + anchor.bottom) / 2
		};
		return getFacingEdgeTriangle(from, (lastSafeRole ?? 'anchor') === 'anchor' ? floating : anchor);
	};

	const updateConeDebug = () => {
		coneDebug?.remove();
		coneDebug = null;
		if (!getDebug() || !BROWSER) return;
		const tri = getConeTriangle();
		if (tri) {
			coneDebug = drawAreaInDOM(tri, {
				kind: 'prediction-cone',
				stroke: '#f97316',
				fill: 'rgba(249, 115, 22, 0.14)',
				strokeDasharray: '6 4'
			});
		}
	};

	const cancelClose = () => {
		if (closeTimer !== null) clearTimeout(closeTimer);
		closeTimer = null;
	};

	const removeDebug = () => {
		rectDebugs.forEach((d) => d.remove());
		rectDebugs.clear();
		coneDebug?.remove();
		coneDebug = null;
	};

	const destroy = () => {
		cancelClose();
		pointerOff?.();
		pointerOff = null;
		observerOffs.forEach((off) => off());
		observerOffs.clear();
		rects.clear();
		lastSafePoint = lastSafeRole = null;
		isListening = false;
		removeDebug();
	};

	const onPointerMove = (e: PointerEvent) => {
		if (!rects.size) return;
		if (opts.trackPosition) {
			refs.forEach((_r, ref) => setArea(ref));
			updateConeDebug();
		}
		const pt = { x: e.clientX, y: e.clientY };
		const role = getContainingRole(pt);
		if (role) {
			if (role !== 'rect') {
				lastSafePoint = pt;
				lastSafeRole = role;
				updateConeDebug();
			}
			return cancelClose();
		}
		const tri = getConeTriangle();
		if (tri && isPointInArea(pt, tri)) return cancelClose();
		if (closeTimer === null) {
			closeTimer = setTimeout(() => {
				closeTimer = null;
				opts.callback?.(e);
				destroy();
			}, readCloseDelay());
		}
	};

	const addReference = (ref: HTMLElement) => {
		if (observerOffs.has(ref)) return;
		const refresh = () => {
			setArea(ref);
			updateConeDebug();
		};
		const ro = new ResizeObserver(refresh);
		const mo = new MutationObserver(refresh);
		mo.observe(ref, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ['class', 'data-placement', 'style']
		});
		ro.observe(ref);
		observerOffs.set(ref, () => {
			ro.unobserve(ref);
			mo.disconnect();
			observerOffs.delete(ref);
			rects.delete(ref);
			rectDebugs.get(ref)?.remove();
			rectDebugs.delete(ref);
		});
		setArea(ref);
	};

	$effect(() => {
		const active = opts.isActive();
		untrack(() => {
			if (active) {
				if (isListening) return;
				isListening = true;
				refs.forEach((_r, ref) => addReference(ref));
				updateConeDebug();
				pointerOff = on(window, 'pointermove', onPointerMove);
			} else {
				destroy();
			}
		});
	});

	$effect(() => {
		const active = opts.isActive();
		const debug = getDebug();
		untrack(() => {
			if (!active) return;
			if (!debug) return removeDebug();
			refs.forEach((_r, ref) => setArea(ref));
			updateConeDebug();
		});
	});

	onDestroy(destroy);

	const register = (role: SafeAreaRole) => (ref: HTMLElement) => {
		untrack(() => {
			refs.set(ref, role);
			if (isListening) addReference(ref);
		});
		return () => {
			refs.delete(ref);
			observerOffs.get(ref)?.();
		};
	};

	return {
		reference: register('rect'),
		anchorReference: register('anchor'),
		floatingReference: register('floating'),
		updateAreas: () => {
			refs.forEach((_r, ref) => setArea(ref));
			updateConeDebug();
		},
		containsPoint: (x: number, y: number) => {
			if (!rects.size) return false;
			const pt = { x, y };
			if (getContainingRole(pt) !== null) return true;
			const tri = getConeTriangle();
			return !!tri && isPointInArea(pt, tri);
		}
	};
};
