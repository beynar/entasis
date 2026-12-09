import { BROWSER } from 'esm-env';
import { tick } from 'svelte';
import type {
	Direction,
	Easing,
	EasingName,
	Palette,
	PaletteName,
	ShaderController,
	SweepHandle,
	SweepOptions
} from 'glimm';
import type { Colors } from '../../types/theme.js';
import { applyCspNonce } from '../cspNonce.js';
import { createDistortion, type Distortion } from './glimm.distort.js';
import { prefersReducedMotion } from '../motion.svelte.js';
import {
	createShapeShader,
	shapeGeometry,
	type GlimmShape,
	type ShapeGeometry,
	type SourceRect
} from './glimm.shapes.js';

export type { GlimmShape } from './glimm.shapes.js';
export type GlimmDirection = Direction;
export type GlimmPaletteName = PaletteName;
export type GlimmPalette = PaletteName | readonly Colors[];
export type GlimmPreset = 'reveal' | 'glint' | 'ripple' | 'double' | 'split' | 'wave' | 'surge';

type PresetValues = Pick<
	GlimmOptions,
	| 'shape'
	| 'sweepMs'
	| 'outroMs'
	| 'easing'
	| 'bandTight'
	| 'peakAlpha'
	| 'brightness'
	| 'waveAmount'
	| 'rippleAmount'
	| 'waveSpeed'
	| 'swellAmount'
	| 'curve'
	| 'anticipation'
	| 'sparks'
	| 'edges'
	| 'blur'
	| 'distort'
>;

export const glimmPresets: Record<GlimmPreset, Readonly<PresetValues>> = {
	reveal: {
		shape: 'line',
		sweepMs: 1000,
		outroMs: 220,
		bandTight: 16,
		easing: 'ease',
		edges: 0.5,
		blur: 4
	},
	glint: {
		shape: 'glint',
		sweepMs: 900,
		outroMs: 180,
		bandTight: 9,
		peakAlpha: 0.85,
		rippleAmount: 0.4,
		easing: 'easeOutCubic',
		sparks: 12
	},
	ripple: {
		shape: 'ring',
		sweepMs: 1100,
		outroMs: 240,
		bandTight: 11,
		rippleAmount: 1,
		easing: 'easeOutCubic',
		sparks: 20,
		edges: 0.7,
		blur: 4,
		distort: 6
	},
	double: {
		shape: 'double',
		sweepMs: 1100,
		outroMs: 220,
		bandTight: 9,
		rippleAmount: 0.5,
		easing: 'easeOutCubic',
		edges: 0.5
	},
	split: {
		shape: 'split',
		sweepMs: 1100,
		outroMs: 220,
		bandTight: 7,
		rippleAmount: 0.5,
		easing: 'easeOutCubic',
		edges: 0.5
	},
	wave: {
		shape: 'line',
		sweepMs: 1250,
		outroMs: 240,
		bandTight: 18,
		waveAmount: 1.2,
		rippleAmount: 1.4,
		curve: 0.16,
		easing: 'easeOutCubic',
		edges: 0.6,
		blur: 6,
		distort: 6
	},
	surge: {
		shape: 'arc',
		sweepMs: 1300,
		outroMs: 260,
		bandTight: 7,
		rippleAmount: 0.6,
		easing: 'easeOutCubic',
		anticipation: 240,
		sparks: 32,
		edges: 0.9,
		blur: 8,
		distort: 12
	}
};

export type GlimmOrigin = readonly [x: number, y: number] | { clientX: number; clientY: number };

export type GlimmOptions = {
	/**
	 * Runs while the band sweeps across the element and reveals the update behind it. Always runs,
	 * even when the sweep is cancelled, motion is reduced or WebGL is missing.
	 */
	change?: () => unknown;
	/**
	 * The semantic role the band is made from: that colour of the theme, flanked by its two hue
	 * neighbours so the band keeps its sheen. Default `'primary'`.
	 */
	color?: Colors;
	/** Colours that replace the ones `color` makes. */
	palette?: GlimmPalette;
	/** A set of defaults: `'surge'` with a `source`, else `'reveal'` with `change`, `'glint'` without. */
	preset?: GlimmPreset;
	/**
	 * The form of the band, which the preset sets: `'line'`, `'double'`, `'split'`, `'glint'`,
	 * `'ring'`, `'arc'`.
	 */
	shape?: GlimmShape;
	/**
	 * The control the sweep starts from, inside the element or beside it: an `arc` leaves it, flat
	 * along its long side (a wide button sends up a dome, a tall tab a sideways one), and a `ring`
	 * grows from its centre and leaves it clear. Without one, an arc leaves the middle of the side
	 * `direction` starts from.
	 */
	source?: Element;
	/**
	 * Where a `ring` grows from: a point in CSS pixels from the element's top-left, or the pointer
	 * event that started it, so the ring spreads from the click. Default: the centre, or the
	 * `source`'s. An `arc` without a `source` leaves this point.
	 */
	origin?: GlimmOrigin;
	/**
	 * Milliseconds the band takes to draw its breath before it leaves: it shows a little inside the
	 * element and is drawn back to where it starts. 240 in `surge`, 0 elsewhere.
	 */
	anticipation?: number;
	/** How many sparks ride the band and burn out behind it, up to 32. 32 in `surge`. */
	sparks?: number;
	/**
	 * 0 to 1, how much the band lights the element's edges where it meets them: the same band, in
	 * its colour, hugging the rounded edge with a white hairline. 0.9 in `surge`.
	 */
	edges?: number;
	/** CSS pixels of blur the content takes where the band crosses it. 8 in `surge`, 0 to turn off. */
	blur?: number;
	/**
	 * CSS pixels the content swells by where the band crosses it, its colours parting slightly: a
	 * lens over the element's old and new content while they change. Only with `change`, in browsers
	 * with scoped view transitions (Chromium); elsewhere the content stays still. 12 in `surge`, 6 in
	 * `ripple` and `wave`, 0 to turn off.
	 */
	distort?: number;
	/**
	 * Where the band goes: `'ltr'` (default, `'rtl'` when the element reads right to left), `'rtl'`,
	 * `'ttb'`, `'btt'`. A glint starts from the top-left corner, the top-right one for `'rtl'` and
	 * the bottom-left one for `'btt'`; a double band comes from (a split band goes to) the left and
	 * right sides for `'ltr'` and `'rtl'`, the top and bottom otherwise; a ring ignores it.
	 */
	direction?: GlimmDirection;
	/** Milliseconds the band takes to cross the element. 1100 in `reveal`. */
	sweepMs?: number;
	/** Milliseconds the band takes to fade once across. 220 in `reveal`. */
	outroMs?: number;
	/** How the band moves across: a glimm easing name or a `(progress) => progress` function. Default `'ease'`. */
	easing?: EasingName | Easing;
	/** How tight the band is; higher is narrower. 14 in `reveal`. */
	bandTight?: number;
	/** 0 to 1.5, the band's peak opacity. 1 in `reveal`. */
	peakAlpha?: number;
	/** 0 to 1.5, multiplies the band's colour. Default 1, or 0.8 over a dark surface. */
	brightness?: number;
	/** 0 to 2, how much the band's edge waves. Default 0 (straight). */
	waveAmount?: number;
	/** 0 to 2, the ripple texture inside the band. Default 1. */
	rippleAmount?: number;
	/** 0 to 3, multiplies the speed of the band's own motion. Default 1. */
	waveSpeed?: number;
	/** 0 to 1, the depth and sheen of the band's crest. Default 0.55. */
	swellAmount?: number;
	/** How far the band's ends trail its middle, as a share of the element. Default 0 (straight). */
	curve?: number;
	/** 0 to 1, the share of the element's cross axis the band covers, centred. Default 1. */
	span?: number;
	/**
	 * CSS pixels over which the band fades out before the element's edges, or `'auto'` (up to 24).
	 * Default 0: the band runs to the edges, where the element's rounded shape clips it.
	 */
	feather?: number | 'auto';
	/** Cancels the sweep when it aborts, like `cancel()`. */
	signal?: AbortSignal;
};

export type GlimmHandle = {
	/** Resolves once `change` has run and its update is in the DOM (right away without one). */
	changed: Promise<void>;
	/** Resolves when the band and its sparks have faded out, or when the sweep is cancelled. */
	done: Promise<void>;
	/**
	 * Stops the sweep: the band and the old content go, and the element shows what it holds now.
	 * A `change` that has not run yet runs right away.
	 */
	cancel: () => void;
};

type GlimmModule = typeof import('glimm');
type Play = (
	controller: ShaderController,
	extra?: SweepOptions,
	withEdges?: boolean
) => Promise<void>;
type ScopedElement = HTMLElement & {
	startViewTransition?: (update: () => Promise<void>) => ViewTransition;
};
type Overlay = {
	canvas: HTMLCanvasElement;
	blur?: HTMLElement;
	curtain: HTMLElement;
	destroy: () => void;
};

const FREEZE_MS = 200;
const SCOPE_ATTRIBUTE = 'data-glimm-scope';
const NEIGHBOUR = 0.7;
const RELEASE_EVENTS = ['pointerdown', 'wheel', 'keydown'] as const;

let modulePromise: Promise<GlimmModule> | undefined;
let scopes = 0;
let probe: CanvasRenderingContext2D | null | undefined;
const running = new WeakMap<Element, () => void>();

const loadGlimm = () => (modulePromise ??= import('glimm'));

const raceFreeze = async (work: Promise<void>) => {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const inTime = await Promise.race([
		work.then(() => true),
		new Promise<boolean>((resolve) => (timer = setTimeout(() => resolve(false), FREEZE_MS)))
	]);
	clearTimeout(timer);
	return inTime;
};

export function glimm(element: HTMLElement, options: GlimmOptions = {}): GlimmHandle {
	let changeTask: Promise<void> | undefined;
	const runChange = () =>
		(changeTask ??= (async () => {
			try {
				await options.change?.();
				await tick();
			} catch (error) {
				console.error('[entasis/glimm] change failed:', error);
			}
		})());

	let resolveDone!: () => void;
	const done = new Promise<void>((r) => (resolveDone = r));
	let resolveChanged!: () => void;
	const changed = new Promise<void>((r) => (resolveChanged = r));
	const change = () => {
		const task = runChange();
		void task.then(resolveChanged);
		return task;
	};

	if (!BROWSER || prefersReducedMotion() || options.signal?.aborted) {
		void change().then(resolveDone);
		return { changed, done, cancel: () => {} };
	}

	running.get(element)?.();

	let cancelled = false;
	let finished = false;
	const cleanups: Array<() => void> = [];
	let active: SweepHandle | undefined;
	let transition: ViewTransition | undefined;

	const finish = () => {
		if (finished) return;
		finished = true;
		active?.cancel();
		transition?.skipTransition();
		for (const cleanup of cleanups.splice(0).reverse()) cleanup();
		if (running.get(element) === cancel) running.delete(element);
		options.signal?.removeEventListener('abort', cancel);
		void change().then(resolveDone);
	};
	const cancel = () => {
		if (finished) return;
		cancelled = true;
		finish();
	};
	running.set(element, cancel);
	options.signal?.addEventListener('abort', cancel, { once: true });

	void (async () => {
		let lib: GlimmModule;
		try {
			lib = await loadGlimm();
		} catch (error) {
			console.error('[entasis/glimm] could not load glimm:', error);
			return;
		}
		if (cancelled) return;

		const settings: GlimmOptions = {
			...glimmPresets[
				options.preset ?? (options.source ? 'surge' : options.change ? 'reveal' : 'glint')
			]
		};
		for (const [k, v] of Object.entries(options)) {
			if (v !== undefined) (settings as Record<string, unknown>)[k] = v;
		}
		settings.brightness ??= isDark(surfaceColor(element)) ? 0.8 : 1;
		const style = getComputedStyle(element);
		const direction = settings.direction ?? (style.direction === 'rtl' ? 'rtl' : 'ltr');
		const bandTight = settings.bandTight ?? 16;
		const shape = settings.shape ?? 'line';
		const box = element.getBoundingClientRect();
		const source = settings.source ? sourceRect(settings.source, box) : undefined;
		const origin = resolveOrigin(settings.origin, box, source);
		const geometry = shapeGeometry(
			shape,
			direction,
			bandTight,
			box,
			origin,
			source ?? (settings.origin ? { x: origin[0], y: origin[1], width: 0, height: 0 } : undefined),
			contentRect(element, box, style)
		);
		const palette = settings.palette
			? resolvePalette(lib, settings.palette, element)
			: rolePalette(lib, settings.color ?? 'primary', element);

		const anticipation = Math.max(0, settings.anticipation ?? 0);
		const overlay = createOverlay(element, Math.max(0, settings.blur ?? 0));
		cleanups.push(overlay.destroy);
		const band = createShapeShader({
			canvas: overlay.canvas,
			shape,
			geometry,
			palette,
			direction,
			bandTight,
			origin,
			feather: settings.feather,
			curve: settings.curve,
			span: settings.span,
			sparks: Math.max(0, settings.sparks ?? 0),
			edges: Math.max(0, Math.min(1, settings.edges ?? 0)),
			corner: parseFloat(style.borderTopLeftRadius) || 0,
			blurLayer: overlay.blur,
			sweepMs: settings.sweepMs ?? 1000,
			hold:
				shape === 'ring' && source && !settings.origin
					? Math.min(source.width, source.height) / 2
					: 0
		});
		if (!band) return;
		cleanups.push(() => {
			band.setAlpha(0);
			band.destroy();
			overlay.canvas.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext();
		});

		const sweep: SweepOptions = {
			sweepMs: settings.sweepMs,
			outroMs: settings.outroMs,
			easing: settings.easing,
			peakAlpha: settings.peakAlpha,
			brightness: settings.brightness,
			waveAmount: settings.waveAmount,
			rippleAmount: settings.rippleAmount,
			waveSpeed: settings.waveSpeed,
			swellAmount: settings.swellAmount
		};
		let gathered = false;
		const play: Play = async (controller, extra = {}, withEdges = true) => {
			if (!gathered) {
				gathered = true;
				await band.gather(anticipation);
				if (cancelled) return;
			}
			band.launch(withEdges);
			active = lib.playSweep(controller, { ...sweep, ...extra });
			return active.done;
		};

		if (!options.change) {
			await play(band);
		} else if (typeof (element as ScopedElement).startViewTransition === 'function') {
			await maskedSweep(
				element,
				geometry,
				band,
				play,
				change,
				cleanups,
				(next) => (transition = next),
				() => cancelled,
				Math.max(0, settings.distort ?? 0)
			);
		} else {
			await coveredSweep(element, overlay, geometry, band, play, change, sweep, () => cancelled);
		}
		if (!cancelled) {
			transition?.skipTransition();
			await band.settled();
		}
	})()
		.catch((error) => console.error('[entasis/glimm] sweep failed:', error))
		.finally(finish);

	return { changed, done, cancel };
}

const resolveOrigin = (
	origin: GlimmOrigin | undefined,
	box: DOMRect,
	source?: SourceRect
): [number, number] =>
	!origin
		? source
			? [source.x + source.width / 2, source.y + source.height / 2]
			: [box.width / 2, box.height / 2]
		: 'clientX' in origin
			? [origin.clientX - box.left, origin.clientY - box.top]
			: [origin[0], origin[1]];

function contentRect(
	element: HTMLElement,
	box: DOMRect,
	ownStyle: CSSStyleDeclaration
): SourceRect {
	const inset = (s: CSSStyleDeclaration, side: 'Top' | 'Right' | 'Bottom' | 'Left') =>
		(parseFloat(s[`padding${side}`]) || 0) + (parseFloat(s[`border${side}Width`]) || 0);
	const inner = (r: DOMRect, s: CSSStyleDeclaration) => ({
		left: r.left + inset(s, 'Left'),
		top: r.top + inset(s, 'Top'),
		right: r.right - inset(s, 'Right'),
		bottom: r.bottom - inset(s, 'Bottom')
	});
	const own = inner(box, ownStyle);
	let union: { left: number; top: number; right: number; bottom: number } | undefined;
	for (const child of element.children) {
		const s = getComputedStyle(child);
		if (s.display === 'none' || s.position === 'absolute' || s.position === 'fixed') continue;
		const r = child.getBoundingClientRect();
		if (r.width === 0 || r.height === 0) continue;
		const p = child instanceof HTMLElement ? inner(r, s) : r;
		union = union
			? {
					left: Math.min(union.left, p.left),
					top: Math.min(union.top, p.top),
					right: Math.max(union.right, p.right),
					bottom: Math.max(union.bottom, p.bottom)
				}
			: { left: p.left, top: p.top, right: p.right, bottom: p.bottom };
	}
	const left = union ? Math.max(own.left, union.left) : own.left;
	const top = union ? Math.max(own.top, union.top) : own.top;
	const right = union ? Math.min(own.right, union.right) : own.right;
	const bottom = union ? Math.min(own.bottom, union.bottom) : own.bottom;
	if (right - left < 8 || bottom - top < 8) {
		return { x: 0, y: 0, width: box.width, height: box.height };
	}
	return { x: left - box.left, y: top - box.top, width: right - left, height: bottom - top };
}

const sourceRect = (source: Element, box: DOMRect): SourceRect => {
	const r = source.getBoundingClientRect();
	return { x: r.left - box.left, y: r.top - box.top, width: r.width, height: r.height };
};

const scopeStyles = (s: string) =>
	`${s} *{view-transition-name:none!important}${s}::view-transition{pointer-events:none}${s}::view-transition-group(root){animation:glimm-hold 86400s linear both!important}${s}::view-transition-group-children(root){animation:glimm-hold 86400s linear both!important}${s}::view-transition-image-pair(root){isolation:auto}${s}::view-transition-old(root),${s}::view-transition-new(root){animation:none!important;mix-blend-mode:normal;opacity:1}${s}::view-transition-old(root){z-index:1}${s}::view-transition-new(root){z-index:2}@keyframes glimm-hold{from,to{opacity:1}}`;

async function maskedSweep(
	element: HTMLElement,
	geometry: ShapeGeometry,
	ctrl: ShaderController,
	play: Play,
	runChange: () => Promise<void>,
	cleanups: Array<() => void>,
	setTransition: (transition: ViewTransition) => void,
	isCancelled: () => boolean,
	distort: number
) {
	const token = String(++scopes);
	const scope = `[${SCOPE_ATTRIBUTE}="${token}"]`;
	const style = applyCspNonce(document.createElement('style'));
	style.textContent = scopeStyles(scope);
	document.head.append(style);
	element.setAttribute(SCOPE_ATTRIBUTE, token);
	let clip: Animation | undefined;
	const release = () => transition.skipTransition();
	const unscope = () => {
		clip?.cancel();
		for (const type of RELEASE_EVENTS) element.removeEventListener(type, release, true);
		if (element.getAttribute(SCOPE_ATTRIBUTE) === token) element.removeAttribute(SCOPE_ATTRIBUTE);
		style.remove();
	};
	cleanups.push(unscope);

	let late: Promise<void> | undefined;
	const transition = (element as Required<ScopedElement>).startViewTransition(async () => {
		const work = runChange();
		if (!(await raceFreeze(work))) late = work;
	});
	setTransition(transition);
	void transition.finished.then(unscope, unscope);
	void transition.updateCallbackDone.catch(() => {});

	try {
		await transition.ready;
	} catch {
		await runChange();
		if (!isCancelled()) await play(ctrl);
		return;
	}
	if (isCancelled()) return;
	if (late) {
		transition.skipTransition();
		await late;
		if (isCancelled()) return;
		await nextPaint();
		await play(ctrl);
		return;
	}

	for (const type of RELEASE_EVENTS) {
		element.addEventListener(type, release, { capture: true, passive: true });
	}
	let effect: KeyframeEffect | undefined;
	try {
		const start = geometry.clip(geometry.position(0));
		clip = element.animate(
			{ clipPath: [start, start] },
			{ duration: 1, fill: 'both', pseudoElement: '::view-transition-new(root)' }
		);
		clip.pause();
		effect = clip.effect as KeyframeEffect;
	} catch {
		clip = undefined;
	}
	const cut = (p: number) => {
		const v = geometry.clip(geometry.position(p));
		effect?.setKeyframes([{ clipPath: v }, { clipPath: v }]);
	};
	cut(0);
	let lens: Distortion | null = null;
	if (distort > 0) {
		const box = element.getBoundingClientRect();
		lens = createDistortion(geometry, box.width, box.height, distort);
		if (lens) {
			const drawn = lens;
			cleanups.push(() => drawn.destroy());
			style.textContent += drawn.rule(scope);
		}
	}
	await play({
		...ctrl,
		setProgress: (progress) => {
			cut(progress);
			lens?.update(progress);
			ctrl.setProgress(progress);
		}
	});
}

async function coveredSweep(
	element: HTMLElement,
	overlay: Overlay,
	geometry: ShapeGeometry,
	ctrl: ShaderController,
	play: Play,
	runChange: () => Promise<void>,
	sweep: SweepOptions,
	isCancelled: () => boolean
) {
	const { curtain } = overlay;
	curtain.style.background = surfaceColor(element);
	const mask = (progress: number, covering: boolean) => {
		const value = geometry.mask(geometry.position(progress), covering);
		curtain.style.maskImage = value;
		curtain.style.setProperty('-webkit-mask-image', value);
	};
	const show = (visible: boolean) => (curtain.style.display = visible ? 'block' : 'none');

	const total = Number.isFinite(sweep.sweepMs) ? Math.max(0, sweep.sweepMs!) : 1100;
	const arc = geometry.arc !== undefined;
	const split = arc ? 0.42 : 0.56;
	let covering = true;
	let late = false;

	await play(
		{
			...ctrl,
			getProgress: () => 0,
			setProgress: (progress) => {
				if (covering) {
					show(true);
					mask(progress, true);
				}
				ctrl.setProgress(progress);
			}
		},
		{
			sweepMs: total * split,
			outroMs: 0,
			...(arc ? { easing: 'easeInOutCubic' as const } : {}),
			midpoint: 1,
			onMidpoint: async () => {
				covering = false;
				curtain.style.maskImage = 'none';
				curtain.style.removeProperty('-webkit-mask-image');
				ctrl.setAlpha(0);
				await nextPaint();
				if (isCancelled()) return;
				const work = runChange();
				if (!(await raceFreeze(work))) {
					late = true;
					show(false);
				}
				await work;
				await nextPaint();
			}
		},
		false
	);
	if (isCancelled()) return;

	await play(
		{
			...ctrl,
			getProgress: () => 0,
			setProgress: (progress) => {
				if (!late) mask(progress, false);
				ctrl.setProgress(progress);
			}
		},
		{
			sweepMs: total * (1 - split),
			midpoint: 1,
			onMidpoint: () => {
				show(false);
			}
		}
	);
	show(false);
}

function surfaceColor(element: Element) {
	for (let node: Element | null = element; node; node = parentOf(node)) {
		const color = getComputedStyle(node).backgroundColor;
		if (alphaOf(color) >= 1) return color;
	}
	return 'Canvas';
}

const alphaOf = (color: string) => {
	if (!color || color === 'transparent') return 0;
	const m = /(?:\/|,(?=[^,]*\)$))\s*([\d.]+)(%?)\s*\)$/.exec(color);
	return !m || !/^rgba|\//.test(color) ? 1 : parseFloat(m[1]) / (m[2] ? 100 : 1);
};

const nextPaint = () =>
	new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

const parentOf = (node: Element): Element | null =>
	node.parentElement ?? (node.parentNode instanceof ShadowRoot ? node.parentNode.host : null);

function clippingAncestors(element: Element) {
	const ancestors: Element[] = [];
	for (let node = parentOf(element); node; node = parentOf(node)) {
		if (node === document.documentElement || node === document.body) continue;
		const s = getComputedStyle(node);
		if (s.overflowX !== 'visible' || s.overflowY !== 'visible') ancestors.push(node);
		if (s.position === 'fixed') break;
	}
	return ancestors;
}

const layer = () => {
	const node = document.createElement('div');
	node.setAttribute('aria-hidden', 'true');
	if (typeof node.showPopover === 'function') node.popover = 'manual';
	node.style.cssText =
		'position:fixed;inset:auto;margin:0;padding:0;border:0;background:transparent;overflow:hidden;pointer-events:none;z-index:2147483647';
	return node;
};

function createOverlay(element: HTMLElement, blurPx: number): Overlay {
	const host = layer();
	host.dataset.glimmOverlay = '';

	const curtain = document.createElement('div');
	curtain.style.cssText = 'position:absolute;inset:0;display:none';
	const canvas = document.createElement('canvas');
	canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
	host.append(curtain, canvas);

	let blur: HTMLElement | undefined;
	if (blurPx) {
		blur = layer();
		blur.dataset.glimmBlur = '';
		blur.style.visibility = 'hidden';
		blur.style.backdropFilter = `blur(${blurPx}px)`;
		blur.style.setProperty('-webkit-backdrop-filter', `blur(${blurPx}px)`);
	}
	const layers = blur ? [blur, host] : [host];
	const ancestors = clippingAncestors(element);

	const sync = () => {
		const box = element.getBoundingClientRect();
		const radius = getComputedStyle(element).borderRadius;
		let top = 0;
		let left = 0;
		let right = window.innerWidth;
		let bottom = window.innerHeight;
		for (const anc of ancestors) {
			const outer = anc.getBoundingClientRect();
			const iLeft = outer.left + anc.clientLeft;
			const iTop = outer.top + anc.clientTop;
			left = Math.max(left, iLeft);
			top = Math.max(top, iTop);
			right = Math.min(right, iLeft + (anc.clientWidth || outer.width));
			bottom = Math.min(bottom, iTop + (anc.clientHeight || outer.height));
		}
		const cut = [
			Math.max(0, top - box.top),
			Math.max(0, box.right - right),
			Math.max(0, box.bottom - bottom),
			Math.max(0, left - box.left)
		];
		const clipPath = cut.some((s) => s > 0) ? `inset(${cut.map((s) => `${s}px`).join(' ')})` : '';
		for (const node of layers) {
			const s = node.style;
			s.left = `${box.left}px`;
			s.top = `${box.top}px`;
			s.width = `${box.width}px`;
			s.height = `${box.height}px`;
			s.borderRadius = radius;
			s.clipPath = clipPath;
		}
	};

	sync();
	for (const node of layers) {
		document.body.append(node);
		if (typeof node.showPopover === 'function') node.showPopover();
	}
	let frame = requestAnimationFrame(function follow() {
		sync();
		frame = requestAnimationFrame(follow);
	});

	return {
		canvas,
		blur,
		curtain,
		destroy: () => {
			cancelAnimationFrame(frame);
			for (const node of layers) node.remove();
		}
	};
}

const roleHex = (role: Colors, el: Element) => toHex(`var(--color-${role})`, el);
const rgbHex = (rgb: readonly number[]) =>
	`#${rgb
		.map((c) =>
			Math.round(Math.max(0, Math.min(1, c)) * 255)
				.toString(16)
				.padStart(2, '0')
		)
		.join('')}`;

function rolePalette(lib: GlimmModule, role: Colors, element: Element): Palette {
	const hex = roleHex(role, element);
	if (!hex) return lib.resolvePalette(undefined);
	const center = lib.rgbToOklch(lib.hexToRgb(hex));
	const turn = (by: number) =>
		rgbHex(lib.oklchToRgb({ L: center.L, C: center.C, H: center.H + by }));
	return lib.accentChain([turn(-NEIGHBOUR), hex, turn(NEIGHBOUR)]);
}

function isDark(color: string) {
	const hex = toHex(color, document.documentElement);
	if (!hex) return false;
	const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.35;
}

function resolvePalette(lib: GlimmModule, palette: GlimmPalette, element: Element) {
	if (!Array.isArray(palette)) return lib.resolvePalette(palette as PaletteName);
	if (palette.length === 1) return rolePalette(lib, palette[0], element);
	const hexes = palette.map((r) => roleHex(r, element)).filter((h): h is string => h !== null);
	if (hexes.length === 0) return lib.resolvePalette(undefined);
	if (hexes.length <= 2) return lib.accentPair(hexes[0], hexes[1] ?? hexes[0]);
	return lib.accentChain(hexes);
}

export function toHex(color: string, element: Element): string | null {
	let value = color.trim();
	const style = getComputedStyle(element);
	for (let d = 0; d < 8; d++) {
		const m = /^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/.exec(value);
		if (!m) break;
		value = style.getPropertyValue(m[1]).trim() || m[2]?.trim() || '';
	}
	if (/^currentcolor$/i.test(value)) value = style.color;
	if (!value) return null;

	if (probe === undefined) {
		const canvas = document.createElement('canvas');
		canvas.width = canvas.height = 1;
		probe = canvas.getContext('2d', { willReadFrequently: true });
	}
	if (!probe) return null;
	probe.fillStyle = '#000000';
	probe.fillStyle = value;
	const overBlack = probe.fillStyle;
	probe.fillStyle = '#ffffff';
	probe.fillStyle = value;
	if (probe.fillStyle !== overBlack) return null;
	probe.clearRect(0, 0, 1, 1);
	probe.fillRect(0, 0, 1, 1);
	const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
	return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}
