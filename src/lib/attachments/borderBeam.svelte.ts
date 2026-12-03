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
	// The host was static and the beam made it relative, to anchor itself.
	anchored: boolean;
	motion: Animation[];
	motionLook: BorderBeamLook | null;
	// The layer carries the CSS that places the light along the border.
	laidOut: boolean;
	sways: Animation[];
	swayKey: string;
	observer: MutationObserver;
	resize: ResizeObserver;
	unwatch: () => void;
	fade: Animation | null;
	// Fading out, after `active` turned false.
	leaving: boolean;
	// Its attachment was torn down. Svelte tears an attachment down and runs the new one when its
	// options change: the new one takes the beam back before the next microtask, so it keeps its
	// place in its lap instead of starting again.
	released: boolean;
};

const FADE_IN_MS = 600;
const FADE_OUT_MS = 500;
const SWAY_MS = 12000;
const BLOOM_SWAY_MS = 8000;
/** Below this height the light is drawn at a button's scale. */
const COMPACT_BELOW = 48;

const beams = new WeakMap<HTMLElement, Beam>();

const clamp = (value: number, min: number, max: number) =>
	Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;

const resolvePalette = (colors: BorderBeamColors | undefined): string[] | null => {
	if (colors === undefined || colors === 'rainbow') return null;
	const roles = typeof colors === 'string' ? [colors] : colors;
	return roles.length ? roles.map((role) => `var(--color-${role})`) : null;
};

const readSettings = (options: BorderBeamOptions): Settings => ({
	active: options.active ?? true,
	variant: options.variant === 'line' ? 'line' : 'rotate',
	palette: resolvePalette(options.colors),
	speed: Math.max(0, options.speed ?? 1) || 0,
	intensity: clamp(options.intensity ?? 0.5, 0, 1),
	glow: clamp(options.glow ?? 0.5, 0, 1),
	width: options.width === undefined ? undefined : Math.max(0, options.width),
	colorScheme: options.colorScheme ?? 'auto',
	className: options.class
});

// The light's position is in custom properties the layers read. Registered, they interpolate;
// unregistered (an old browser), they would jump from keyframe to keyframe.
let registered = false;
const registerProperties = () => {
	if (registered) return;
	registered = true;
	if (typeof CSS === 'undefined' || !('registerProperty' in CSS)) return;
	for (const [name, [syntax, initialValue]] of Object.entries(beamProperties())) {
		try {
			CSS.registerProperty({ name, syntax, inherits: true, initialValue });
		} catch {
			// Already registered, by another copy of this module.
		}
	}
};

const element = (className: string, slot: string) => {
	const node = document.createElement('span');
	node.dataset.slot = slot;
	node.className = className;
	return node;
};

const px = (value: string) => parseFloat(value) || 0;

const setStyles = (node: HTMLElement, styles: Record<string, string>) => {
	for (const [property, value] of Object.entries(styles)) node.style.setProperty(property, value);
};

// The beam covers the host's border box, so the stroke runs over the border itself. A host that
// clips its overflow would cut that off: there, it runs just inside the border, on the inner
// radius. Returns the stroke width.
const frame = (node: HTMLElement, beam: Beam, style: CSSStyleDeclaration) => {
	const top = px(style.borderTopWidth);
	const right = px(style.borderRightWidth);
	const bottom = px(style.borderBottomWidth);
	const left = px(style.borderLeftWidth);
	const clips = style.overflowX !== 'visible' || style.overflowY !== 'visible';
	const root = beam.root.style;
	if (clips) {
		const inner = (radius: string, a: number, b: number) =>
			`${Math.max(0, px(radius) - Math.max(a, b))}px`;
		root.inset = '0';
		root.borderTopLeftRadius = inner(style.borderTopLeftRadius, top, left);
		root.borderTopRightRadius = inner(style.borderTopRightRadius, top, right);
		root.borderBottomRightRadius = inner(style.borderBottomRightRadius, bottom, right);
		root.borderBottomLeftRadius = inner(style.borderBottomLeftRadius, bottom, left);
	} else {
		root.inset = `${-top}px ${-right}px ${-bottom}px ${-left}px`;
		root.borderRadius = 'inherit';
	}
	return beam.settings.width ?? Math.max(1, top, right, bottom, left);
};

const still = (beam: Beam) => beam.reduced || beam.settings.speed === 0;

// Placing the light along the border by distance takes CSS trigonometry and mod(). A browser
// without them turns the light as a wheel: the same look, faster across the short sides of a
// long element.
let byDistance: boolean | undefined;
const laysOutByDistance = () =>
	(byDistance ??=
		typeof CSS !== 'undefined' &&
		CSS.supports('rotate', 'mod(atan2(asin(sin(1deg)), asin(cos(1deg))), 360deg)'));

// Where the light is on the border depends on the element's proportions.
const layOut = (beam: Beam) => {
	if (!laysOutByDistance()) return;
	if (!beam.laidOut) {
		setStyles(beam.root, beamLayout());
		beam.laidOut = true;
	}
	const { offsetWidth: width, offsetHeight: height } = beam.root;
	if (width + height > 0)
		beam.root.style.setProperty('--border-beam-span', beamSpan(width, height));
};

// The animations that move the light: the turn, or for `line` the slide and its breathing.
const move = (beam: Beam, look: BorderBeamLook) => {
	if (look !== 'line') layOut(beam);
	if (beam.motionLook !== look) {
		// A card that shrinks to a button's height keeps its place in the lap: same lap time.
		const phase =
			look !== 'line' && beam.motionLook !== 'line' ? beam.motion[0]?.currentTime : null;
		for (const animation of beam.motion) animation.cancel();
		beam.motion = borderBeamMotion(look, laysOutByDistance()).map(({ keyframes, duration }) => {
			const animation = beam.root.animate(keyframes, { duration, iterations: Infinity });
			if (phase != null) animation.currentTime = phase;
			return animation;
		});
		beam.motionLook = look;
	}
	if (still(beam)) {
		for (const animation of beam.motion) {
			animation.pause();
			// Held still, the sliding light stays in the middle, where it shows in full.
			if (look === 'line' && !animation.currentTime) animation.currentTime = LAP_MS.line / 2;
		}
		return;
	}
	for (const animation of beam.motion) {
		// A new rate keeps the light where it is in its lap.
		if (animation.playbackRate !== beam.settings.speed) {
			animation.updatePlaybackRate(beam.settings.speed);
		}
		if (animation.playState !== 'running') animation.play();
	}
};

// The rainbow sways slowly through nearby hues. Theme colours keep their own.
const tint = (beam: Beam, paint: Paint) => {
	beam.inner.style.filter = paint.tone;
	beam.stroke.style.filter = paint.tone;
	beam.bloom.style.filter = paint.bloomTone;
	const key = beam.settings.palette ? '' : `${paint.tone}|${paint.bloomTone}|${paint.bloomSways}`;
	if (key !== beam.swayKey) {
		const phase = beam.sways[0]?.currentTime ?? null;
		for (const animation of beam.sways) animation.cancel();
		beam.sways = [];
		if (key) {
			const run = (target: HTMLElement, keyframes: Keyframe[], duration: number) => {
				const animation = target.animate(keyframes, { duration, iterations: Infinity });
				if (phase != null) animation.currentTime = phase;
				beam.sways.push(animation);
			};
			const frames = sway('', paint.tone, HUE_RANGE);
			run(beam.stroke, frames, SWAY_MS);
			run(beam.inner, frames, SWAY_MS);
			if (paint.bloomSways) {
				run(beam.bloom, sway(`blur(${paint.blur}px) `, paint.tone, HUE_RANGE + 10), BLOOM_SWAY_MS);
			}
		}
		beam.swayKey = key;
	}
	for (const animation of beam.sways) {
		if (still(beam)) animation.pause();
		else if (animation.playState !== 'running') animation.play();
	}
};

const update = (node: HTMLElement, beam: Beam, theme: BorderBeamTheme) => {
	const { settings } = beam;
	const style = getComputedStyle(node);
	beam.root.className = theme.beam({ class: settings.className });
	const width = frame(node, beam, style);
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
	const glows = settings.glow > 0;
	beam.inner.hidden = !glows;
	beam.bloom.hidden = !glows;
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
	const root = element('', 'border-beam');
	root.setAttribute('aria-hidden', 'true');
	const inner = element(theme.inner(), 'border-beam-inner');
	const stroke = element(theme.stroke(), 'border-beam-stroke');
	const bloom = element(theme.bloom(), 'border-beam-bloom');
	root.append(inner, stroke, bloom);

	// The beam is absolute: only a static host is made relative. One placed by its own classes
	// (absolute, fixed, sticky) already anchors it.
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
		// A theme flip changes the text colour the colour scheme is read from.
		unwatch: observeThemeTokens(refresh),
		fade: null,
		leaving: false,
		released: false
	};
	// The host can change its border, radius or overflow through its classes or style.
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
	for (const animation of [...beam.motion, ...beam.sways]) animation.cancel();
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

const release = (node: HTMLElement) => {
	const beam = beams.get(node);
	if (!beam) return;
	beam.released = true;
	queueMicrotask(() => {
		if (beam.released) destroy(node, beam);
	});
};

/**
 * A Svelte attachment that sends a light around its element's border: a rainbow, or theme
 * colours, revealed as the light travels, with a soft glow inside the border.
 *
 * ```svelte
 * <Card {@attach borderBeam({ colors: ['primary', 'info'], speed: 1.5, glow: 0.8 })}>…</Card>
 * ```
 *
 * Adapted from border-beam by Jakub Antalik (MIT); see `borderBeam.paint.ts`.
 */
export const borderBeam = (options: BorderBeamOptions = {}): Attachment<HTMLElement> => {
	const theme = useBorderBeamTheme();
	return (node) => {
		// Read here, so a change to an option or to reduced motion runs the attachment again.
		const settings = readSettings(options);
		const reduced = prefersReducedMotion();
		return untrack(() => {
			apply(node, settings, reduced, theme);
			return () => release(node);
		});
	};
};
