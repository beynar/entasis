import type { Colors } from '$lib/types/theme.js';
import { luminance, readCssColor } from '$lib/utils/cssColor.js';
import { prefersReducedMotion } from '$lib/utils/motion.svelte.js';
import { observeThemeTokens } from '$lib/utils/observeThemeTokens.js';
import { untrack } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import {
	HUE_RANGE,
	LAP_MS,
	beamLayout,
	beamProperties,
	beamSpan,
	borderBeamMotion,
	paintBorderBeam,
	sway,
	type BorderBeamLook,
	type Paint
} from './borderBeam.paint.js';
import { useBorderBeamTheme, type BorderBeamTheme } from './borderBeam.theme.js';
export { setBorderBeamTheme, useBorderBeamTheme } from './borderBeam.theme.js';

/** The light's colours: 'rainbow' (the default), one semantic role, or several taken in turn. */
export type BorderBeamColors = 'rainbow' | Colors | readonly Colors[];

/**
 * - `rotate`: the light travels around the whole border (the default).
 * - `line`: the light slides along the bottom edge and breathes, for inputs and search fields.
 */
export type BorderBeamVariant = 'rotate' | 'line';

/** The surface the beam is drawn for. `auto` reads the text colour: light text, a dark surface. */
export type BorderBeamColorScheme = 'auto' | 'light' | 'dark';

export type BorderBeamOptions = {
	/** Whether the beam shows. It fades in and out as this changes. @default true */
	active?: boolean;
	/** How the light moves. @default 'rotate' */
	variant?: BorderBeamVariant;
	/** The light's colours. @default 'rainbow' */
	colors?: BorderBeamColors;
	/** Laps per lap time (1.96 s, 3.1 s for `line`): 2 is twice as fast, 0 holds still. @default 1 */
	speed?: number;
	/**
	 * How strongly the whole beam shows, from 0 (nothing) to 1 (full). 0.25 is a faint light, the
	 * level of the library this is adapted from.
	 * @default 0.5
	 */
	intensity?: number;
	/** How much the light glows inside the element, from 0 (only the border) to 1. @default 0.5 */
	glow?: number;
	/** The stroke width in px. Defaults to the host's border width, and 1 when it has none. */
	width?: number;
	/** The surface the beam is drawn for. @default 'auto' */
	colorScheme?: BorderBeamColorScheme;
	/** Classes added to the beam layer. */
	class?: string;
};

type Settings = {
	active: boolean;
	variant: BorderBeamVariant;
	palette: string[] | null;
	speed: number;
	intensity: number;
	glow: number;
	width: number | undefined;
	colorScheme: BorderBeamColorScheme;
	className: string | undefined;
};

type Beam = {
	root: HTMLSpanElement;
	inner: HTMLSpanElement;
	stroke: HTMLSpanElement;
	bloom: HTMLSpanElement;
	settings: Settings;
	reduced: boolean;
	anchored: boolean;
	motion: Animation[];
	motionLook: BorderBeamLook | null;
	laidOut: boolean;
	sways: Animation[];
	swayKey: string;
	observer: MutationObserver;
	resize: ResizeObserver;
	unwatch: () => void;
	fade: Animation | null;
	leaving: boolean;
	released: boolean;
};

const FADE_IN_MS = 600;
const FADE_OUT_MS = 500;
const SWAY_MS = 12000;
const BLOOM_SWAY_MS = 8000;
const COMPACT_BELOW = 48;
const beams = new WeakMap<HTMLElement, Beam>();

let registered = false;
let byDistance: boolean | undefined;

const clamp01 = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0);
const px = (v: string) => parseFloat(v) || 0;
const still = (b: Beam) => b.reduced || b.settings.speed === 0;

const resolvePalette = (colors?: BorderBeamColors): string[] | null => {
	if (!colors || colors === 'rainbow') return null;
	const roles = typeof colors === 'string' ? [colors] : colors;
	return roles.length ? roles.map((r) => `var(--color-${r})`) : null;
};

const readSettings = (o: BorderBeamOptions): Settings => ({
	active: o.active ?? true,
	variant: o.variant === 'line' ? 'line' : 'rotate',
	palette: resolvePalette(o.colors),
	speed: Math.max(0, o.speed ?? 1) || 0,
	intensity: clamp01(o.intensity ?? 0.5),
	glow: clamp01(o.glow ?? 0.5),
	width: o.width === undefined ? undefined : Math.max(0, o.width),
	colorScheme: o.colorScheme ?? 'auto',
	className: o.class
});

const registerProperties = () => {
	if (registered) return;
	registered = true;
	if (typeof CSS === 'undefined' || !('registerProperty' in CSS)) return;
	for (const [name, [syntax, initialValue]] of Object.entries(beamProperties())) {
		try {
			CSS.registerProperty({ name, syntax, inherits: true, initialValue });
		} catch {
			// Already registered.
		}
	}
};

const makeSpan = (className: string, slot: string) => {
	const el = document.createElement('span');
	el.dataset.slot = slot;
	el.className = className;
	return el;
};

const setStyles = (el: HTMLElement, styles: Record<string, string>) => {
	for (const [k, val] of Object.entries(styles)) el.style.setProperty(k, val);
};

const laysOutByDistance = () =>
	(byDistance ??=
		typeof CSS !== 'undefined' &&
		CSS.supports('rotate', 'mod(atan2(asin(sin(1deg)), asin(cos(1deg))), 360deg)'));

const frame = (beam: Beam, s: CSSStyleDeclaration) => {
	const top = px(s.borderTopWidth);
	const right = px(s.borderRightWidth);
	const bottom = px(s.borderBottomWidth);
	const left = px(s.borderLeftWidth);
	const root = beam.root.style;
	if (s.overflowX !== 'visible' || s.overflowY !== 'visible') {
		const inner = (r: string, a: number, b: number) => `${Math.max(0, px(r) - Math.max(a, b))}px`;
		root.inset = '0';
		root.borderTopLeftRadius = inner(s.borderTopLeftRadius, top, left);
		root.borderTopRightRadius = inner(s.borderTopRightRadius, top, right);
		root.borderBottomRightRadius = inner(s.borderBottomRightRadius, bottom, right);
		root.borderBottomLeftRadius = inner(s.borderBottomLeftRadius, bottom, left);
	} else {
		root.inset = `${-top}px ${-right}px ${-bottom}px ${-left}px`;
		root.borderRadius = 'inherit';
	}
	return beam.settings.width ?? Math.max(1, top, right, bottom, left);
};

const move = (beam: Beam, look: BorderBeamLook) => {
	if (look !== 'line' && laysOutByDistance()) {
		if (!beam.laidOut) {
			setStyles(beam.root, beamLayout());
			beam.laidOut = true;
		}
		const { offsetWidth: w, offsetHeight: h } = beam.root;
		if (w + h > 0) beam.root.style.setProperty('--border-beam-span', beamSpan(w, h));
	}
	if (beam.motionLook !== look) {
		const phase =
			look !== 'line' && beam.motionLook !== 'line' ? beam.motion[0]?.currentTime : null;
		for (const a of beam.motion) a.cancel();
		beam.motion = borderBeamMotion(look, laysOutByDistance()).map(({ keyframes, duration }) => {
			const a = beam.root.animate(keyframes, { duration, iterations: Infinity });
			if (phase != null) a.currentTime = phase;
			return a;
		});
		beam.motionLook = look;
	}
	if (still(beam)) {
		for (const a of beam.motion) {
			a.pause();
			if (look === 'line' && !a.currentTime) a.currentTime = LAP_MS.line / 2;
		}
		return;
	}
	for (const a of beam.motion) {
		if (a.playbackRate !== beam.settings.speed) a.updatePlaybackRate(beam.settings.speed);
		if (a.playState !== 'running') a.play();
	}
};

const tint = (beam: Beam, paint: Paint) => {
	beam.inner.style.filter = beam.stroke.style.filter = paint.tone;
	beam.bloom.style.filter = paint.bloomTone;
	const key = beam.settings.palette ? '' : `${paint.tone}|${paint.bloomTone}|${paint.bloomSways}`;
	if (key !== beam.swayKey) {
		const phase = beam.sways[0]?.currentTime ?? null;
		for (const a of beam.sways) a.cancel();
		beam.sways = [];
		if (key) {
			const run = (target: HTMLElement, kf: Keyframe[], duration: number) => {
				const a = target.animate(kf, { duration, iterations: Infinity });
				if (phase != null) a.currentTime = phase;
				beam.sways.push(a);
			};
			const kf = sway('', paint.tone, HUE_RANGE);
			run(beam.stroke, kf, SWAY_MS);
			run(beam.inner, kf, SWAY_MS);
			if (paint.bloomSways) {
				run(beam.bloom, sway(`blur(${paint.blur}px) `, paint.tone, HUE_RANGE + 10), BLOOM_SWAY_MS);
			}
		}
		beam.swayKey = key;
	}
	for (const a of beam.sways) {
		if (still(beam)) a.pause();
		else if (a.playState !== 'running') a.play();
	}
};

const update = (node: HTMLElement, beam: Beam, theme: BorderBeamTheme) => {
	const { settings } = beam;
	const style = getComputedStyle(node);
	beam.root.className = theme.beam({ class: settings.className });
	const width = frame(beam, style);
	const look: BorderBeamLook =
		settings.variant === 'line'
			? 'line'
			: node.clientHeight > 0 && node.clientHeight < COMPACT_BELOW
				? 'compact'
				: 'rotate';
	const dark =
		settings.colorScheme === 'auto'
			? luminance(readCssColor(style.color) ?? [0, 0, 0]) > 0.35
			: settings.colorScheme === 'dark';
	const paint = paintBorderBeam({
		look,
		dark,
		palette: settings.palette,
		intensity: settings.intensity,
		glow: settings.glow,
		width
	});
	setStyles(beam.stroke, paint.stroke);
	setStyles(beam.inner, paint.inner);
	setStyles(beam.bloom, paint.bloom);
	beam.inner.hidden = beam.bloom.hidden = settings.glow <= 0;
	move(beam, look);
	tint(beam, paint);
};

const create = (
	node: HTMLElement,
	theme: BorderBeamTheme,
	settings: Settings,
	reduced: boolean
) => {
	registerProperties();
	const root = makeSpan('', 'border-beam');
	root.setAttribute('aria-hidden', 'true');
	const inner = makeSpan(theme.inner(), 'border-beam-inner');
	const stroke = makeSpan(theme.stroke(), 'border-beam-stroke');
	const bloom = makeSpan(theme.bloom(), 'border-beam-bloom');
	root.append(inner, stroke, bloom);

	const anchored = getComputedStyle(node).position === 'static';
	if (anchored) node.style.setProperty('position', 'relative');

	const refresh = () => update(node, beam, theme);
	const beam: Beam = {
		root,
		inner,
		stroke,
		bloom,
		settings,
		reduced,
		anchored,
		motion: [],
		motionLook: null,
		laidOut: false,
		sways: [],
		swayKey: '',
		observer: new MutationObserver(() => {
			refresh();
			beam.observer.takeRecords();
		}),
		resize: new ResizeObserver(refresh),
		unwatch: observeThemeTokens(refresh),
		fade: null,
		leaving: false,
		released: false
	};
	beam.observer.observe(node, { attributes: true, attributeFilter: ['class', 'style'] });
	beam.resize.observe(node);
	node.append(root);
	beams.set(node, beam);
	return beam;
};

const destroy = (node: HTMLElement, beam: Beam) => {
	if (beams.get(node) !== beam) return;
	beams.delete(node);
	beam.observer.disconnect();
	beam.resize.disconnect();
	beam.unwatch();
	beam.fade?.cancel();
	for (const a of [...beam.motion, ...beam.sways]) a.cancel();
	beam.root.remove();
	if (beam.anchored) node.style.removeProperty('position');
};

const fadeTo = (beam: Beam, opacity: number, done?: () => void) => {
	const from = Number(getComputedStyle(beam.root).opacity);
	beam.fade?.cancel();
	beam.fade = null;
	if (beam.reduced || from === opacity) {
		done?.();
		return;
	}
	const fade = beam.root.animate([{ opacity: from }, { opacity }], {
		duration: (opacity > from ? FADE_IN_MS : FADE_OUT_MS) * Math.abs(opacity - from),
		easing: 'ease',
		fill: 'forwards'
	});
	beam.fade = fade;
	fade.onfinish = () => {
		if (beam.fade !== fade) return;
		beam.fade = null;
		if (done) done();
		else fade.cancel();
	};
};

const apply = (node: HTMLElement, settings: Settings, reduced: boolean, theme: BorderBeamTheme) => {
	let beam = beams.get(node);
	if (beam) {
		beam.released = false;
		beam.settings = settings;
		beam.reduced = reduced;
	}
	if (!settings.active) {
		if (!beam || beam.leaving) return;
		const leaving = beam;
		leaving.leaving = true;
		fadeTo(leaving, 0, () => destroy(node, leaving));
		return;
	}
	if (!beam) {
		beam = create(node, theme, settings, reduced);
		update(node, beam, theme);
		if (!reduced) {
			beam.fade = beam.root.animate([{ opacity: 0 }, { opacity: 1 }], {
				duration: FADE_IN_MS,
				easing: 'ease'
			});
		}
		return;
	}
	if (beam.leaving) {
		beam.leaving = false;
		fadeTo(beam, 1);
	}
	update(node, beam, theme);
};

export const borderBeam = (options: BorderBeamOptions = {}): Attachment<HTMLElement> => {
	const theme = useBorderBeamTheme();
	return (node) => {
		const settings = readSettings(options);
		const reduced = prefersReducedMotion();
		return untrack(() => {
			apply(node, settings, reduced, theme);
			return () => {
				const beam = beams.get(node);
				if (!beam) return;
				beam.released = true;
				queueMicrotask(() => {
					if (beam.released) destroy(node, beam);
				});
			};
		});
	};
};
