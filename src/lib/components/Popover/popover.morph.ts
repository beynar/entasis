// The morph of a Popover (`morph`): the reference turns into the panel and back. Three layers play
// between two ends, "closed" (the reference as painted) and "open" (the panel at rest):
//
// - the surface, an empty box painted as the panel, whose edges, border, radius and shadow travel
//   from the reference's to the panel's. The panel's own ones are held off meanwhile, so nothing is
//   painted twice;
// - the ghost, an inert copy of the reference over the surface: its paint fades where it is, its
//   content fades with it and slides away. The colour of a reference is never spread over the
//   surface: turning from black to white while it grows tenfold, it would flash grey over a part
//   of the page that is light before and after;
// - the panel, laid out at its final size from the first frame, so its content never reflows. It is
//   carried by the surface's start corner and cut at its edges, as in a box with `overflow: hidden`,
//   and fades and slides in from the reference's side once the surface has made room for it.
//
// The surface and both cuts are drawn from one set of numbers and follow one clock: no engine can
// run one ahead of another, so a content is never seen outside its box.
//
// The reference stays in the page, transparent: the layout around it never moves, and it keeps
// focus and its place in the accessibility tree. Closing plays the same two ends the other way,
// and a change of mind starts from what is on screen. Loaded on demand: a page without a `morph`
// popover does not download it.
import {
	easingBezierStrings,
	easingFunctions,
	type Easing
} from '$lib/transitions/easingFunctions.js';
import type { FSOParams } from '$lib/transitions/transition.js';
import { unscaledRect } from './popover.position.js';

type Frame = Record<string, string>;
type Edges = { top: number; right: number; bottom: number; left: number };
/** A content's place and opacity: `x` and `y` in px, then the opacity. */
type Slide = [x: number, y: number, opacity: number];
/** One moment of a morph, in numbers: a frame between two of them is a mix of both. */
interface Pose {
	/** The surface's edges and radii, those inside its border, and how far it carries the panel. */
	box: number[];
	/** Its place is the one of its content: the paint behind it stays where the reference is. */
	ghost: Slide;
	panel: Slide;
}

const SIDES = ['top', 'right', 'bottom', 'left'] as const;
const BORDERS = ['Top', 'Right', 'Bottom', 'Left'] as const;
const RADII = [
	'borderTopLeftRadius',
	'borderTopRightRadius',
	'borderBottomRightRadius',
	'borderBottomLeftRadius'
] as const;

/** What the surface interpolates besides its box; read back from it when a morph is interrupted. */
const LOOK = [
	'opacity',
	'backgroundColor',
	'backgroundClip',
	'backdropFilter',
	'boxShadow',
	...BORDERS.flatMap((side) => [`border${side}Width`, `border${side}Color`, `border${side}Style`])
];

/**
 * How the two contents share the duration. The leaving one is gone while the surface is still about
 * its size, the arriving one waits for the surface to have made most of its way: neither is seen
 * cut by a box too small for it.
 */
const OPENING = { ghost: { delay: 0, duration: 0.4 }, panel: { delay: 0.15, duration: 0.7 } };
const CLOSING = { ghost: { delay: 0.4, duration: 0.6 }, panel: { delay: 0, duration: 0.45 } };
/** The curve of the ghost: a dark button that starts to fade at full speed blinks. */
const FADING = 'sineInOut';
/**
 * The curves of the surface: it opens at once and settles while the panel's content slides in, and
 * on the way back it starts slowly, while that content leaves. They go with the shares above, which
 * is why a `transition` sets the duration of a morph and not its easing.
 */
const CURVES = { open: 'quintOut', closed: 'cubicInOut' } as const;
/**
 * When the surface changes its width: first on the way out, last on the way back, so that a line of
 * the panel or a button as wide as it never meets the side of a box still too narrow.
 */
const WIDENING = { delay: 0, duration: 0.55 };
const NARROWING = { delay: 0.25, duration: 0.75 };
/**
 * How the surface comes and goes under a reference one sees through, over a page that cannot be
 * copied behind it (see `backdropOf`): while it is still about the reference's size, so the page
 * never shows through a larger one.
 */
const FILLING = { delay: 0, duration: 0.15 };
const EMPTYING = { delay: 0.65, duration: 0.35 };
/** The frames a morph is drawn in: enough for the straight lines between them to look curved. */
const FRAMES = 32;

/**
 * The computed values a copy needs to look the same away from the reference's own ancestors: what
 * it inherited, and what its classes resolved with custom properties or states set above it.
 */
const COPIED = [
	...['color', 'fill', 'stroke', 'stroke-width', 'color-scheme', '-webkit-font-smoothing'],
	...['font-family', 'font-size', 'font-weight', 'font-style', 'font-stretch', 'line-height'],
	...['font-feature-settings', 'font-variation-settings', 'font-variant-numeric'],
	...['letter-spacing', 'word-spacing', 'text-transform', 'text-align', 'text-shadow'],
	...['text-decoration-line', 'text-decoration-color', 'white-space', 'direction'],
	...['display', 'flex-direction', 'flex-wrap', 'flex-grow', 'flex-shrink', 'flex-basis'],
	...['align-items', 'align-self', 'justify-content', 'column-gap', 'row-gap', 'object-fit'],
	...SIDES.flatMap((side) => [`padding-${side}`, `margin-${side}`]),
	...['background-color', 'background-image', 'box-shadow', 'opacity', 'visibility'],
	...['transform', 'translate', 'rotate', 'scale'],
	...SIDES.flatMap((side) => [
		`border-${side}-width`,
		`border-${side}-style`,
		`border-${side}-color`
	]),
	...['top-left', 'top-right', 'bottom-right', 'bottom-left'].map((c) => `border-${c}-radius`)
];
/** How an element paints its own box, and the borders that box is measured with. */
const GROUND = [
	'opacity',
	...['Color', 'Image', 'Size', 'Position', 'Repeat', 'Origin', 'Clip'].map(
		(n) => `background${n}`
	),
	...BORDERS.map((side) => `border${side}Width`)
];
/** Elements whose size may come from a custom property set above the reference. */
const REPLACED = 'svg, img, canvas, video';
/** Attributes that must exist once in a page, or that a copied field would act on. */
const IDENTITY = ['id', 'name', 'for', 'autofocus', 'popover', 'data-testid'];

const ORIGIN: Edges = { top: 0, right: 0, bottom: 0, left: 0 };

const px = (value: number) => `${Math.round(value * 1000) / 1000}px`;
const transparent = (color: string) => /^transparent$|[,/]\s*0(\.0+)?%?\)$/.test(color);
/** Whether a computed colour hides what is under it: one that does is written without an alpha. */
const opaque = (color: string) => !/^transparent$|^rgba|\//.test(color);

/** The elements of a tree, its root first. */
const elementsOf = (root: Element) => [root, ...root.querySelectorAll('*')];

const mix = (from: Slide, to: Slide, share: number) =>
	from.map((value, index) => value + (to[index] - value) * share) as Slide;

/** How far a part of a morph is on its way at `time`, both from 0 to 1. */
const progress = ({ delay, duration }: typeof FILLING, time: number, easing: Easing = 'cubicOut') =>
	easingFunctions[easing](Math.min(1, Math.max(0, (time - delay) / duration)));

/** The edges of a box in CSS order, from the top left corner of another one when it is given. */
const edgesOf = ({ top, right, bottom, left }: Edges, from: Edges = ORIGIN) => [
	top - from.top,
	right - from.left,
	bottom - from.top,
	left - from.left
];

/** A cut to a rounded box, both given from the top left corner of the element that is cut. */
const cut = (edges: number[], radii: number[], width: number, height: number) => {
	const [top, right, bottom, left] = edges;
	const corners = radii.map((radius) => px(Math.max(0, radius))).join(' ');
	return `inset(${px(top)} ${px(width - right)} ${px(height - bottom)} ${px(left)} round ${corners})`;
};

/** The radii a box is drawn with: a pill's `9999px` would stay a pill for the whole morph. */
const usedRadii = (style: CSSStyleDeclaration, width: number, height: number) => {
	const radii = RADII.map((corner) => {
		const value = parseFloat(style[corner]) || 0;
		return style[corner].includes('%') ? (value / 100) * width : value;
	});
	const [tl, tr, br, bl] = radii;
	const fit = Math.min(
		1,
		...[
			[width, tl + tr],
			[width, bl + br],
			[height, tl + bl],
			[height, tr + br]
		].map(([side, sum]) => (sum > 0 ? side / sum : 1))
	);
	return radii.map((radius) => radius * fit);
};

const split = (value: string) =>
	!value || value === 'none' ? [] : value.split(/,(?![^(]*\))/).map((shadow) => shadow.trim());
const join = (shadows: string[]) => shadows.join(', ') || 'none';
/** The offsets, blur and spread of a computed shadow, in px. */
const lengthsOf = (shadow: string) => (shadow.match(/-?[\d.]+px/g) ?? []).map(parseFloat);

/**
 * The shadows a box casts, which travel with it, apart from those that belong to its paint: a ring
 * (no blur) and a light on its edge (`inset`), which stay with the reference.
 */
const sortShadows = (value: string) => {
	const drawn = (shadow: string) => /\binset\b/.test(shadow) || !lengthsOf(shadow)[2];
	const shadows = split(value);
	return {
		cast: join(shadows.filter((shadow) => !drawn(shadow))),
		worn: join(shadows.filter(drawn))
	};
};

/**
 * Two shadow lists that interpolate smoothly into each other: CSS pairs shadows by position and
 * cuts when one of a pair is `inset`, so each list gets the other's own shadows, transparent.
 */
export const pairShadows = (from: string, to: string): [string, string] => {
	const faded = (shadow: string) =>
		shadow.replace(/^[a-z-]+\([^)]*\)|^#\w+|^[a-z]+/i, 'transparent');
	const [a, b] = [split(from), split(to)];
	const leaving = a.filter((shadow) => !b.includes(shadow));
	const arriving = b.filter((shadow) => !a.includes(shadow));
	const shared = b.filter((shadow) => a.includes(shadow));
	return [
		join([...shared, ...leaving, ...arriving.map(faded)]),
		join([...shared, ...leaving.map(faded), ...arriving])
	];
};

/** How a box is painted: its own edges, and what the surface needs to look like it. */
interface Look {
	edges: Edges;
	radii: number[];
	/** The box inside the border, which content is clipped to. */
	inner: { edges: Edges; radii: number[] };
	frame: Frame;
	/** Its border box, and everything painted in it but the border. */
	paint: { edges: Edges; frame: Frame };
}

const read = (element: Element, names: readonly string[]): Frame => {
	const style = getComputedStyle(element) as unknown as Frame;
	return Object.fromEntries(names.map((name) => [name, style[name] ?? '']));
};

/** The state tints an element paints through its pseudo-elements, and their opacity. */
const tintsOf = (element: Element) =>
	(['::before', '::after'] as const).map((pseudo) => {
		const style = getComputedStyle(element, pseudo);
		const painted =
			!['none', 'normal'].includes(style.content) &&
			style.position === 'absolute' &&
			!transparent(style.backgroundColor);
		return { pseudo, color: style.backgroundColor, opacity: painted ? +style.opacity : 0 };
	});

const lookOf = (element: HTMLElement, rect: DOMRect): Look => {
	const style = getComputedStyle(element);
	let width = BORDERS.map((side) => parseFloat(style[`border${side}Width`]) || 0);
	const inside = (box: Edges, corners: number[]) => ({
		edges: {
			top: box.top + width[0],
			right: box.right - width[1],
			bottom: box.bottom - width[2],
			left: box.left + width[3]
		},
		radii: corners.map((radius) => Math.max(0, radius - Math.min(...width)))
	});
	const frame: Frame = {
		opacity: style.opacity,
		backgroundColor: style.backgroundColor,
		backgroundClip: style.backgroundClip,
		backdropFilter: style.backdropFilter || 'none',
		boxShadow: style.boxShadow
	};
	let radii = usedRadii(style, rect.width, rect.height);
	let edges: Edges = rect;
	// A background kept inside a transparent border (every solid Button): the border is not seen,
	// so the surface starts from the box that is.
	const bare = BORDERS.every((side) => transparent(style[`border${side}Color`]));
	const paint: Look['paint'] = {
		edges: rect,
		frame: {
			...read(element, GROUND),
			// The surface keeps the border: a background under it would cover it.
			backgroundClip: bare ? style.backgroundClip : 'padding-box',
			borderRadius: radii.map(px).join(' '),
			boxShadow: sortShadows(style.boxShadow).worn
		}
	};
	if (bare && style.backgroundClip === 'padding-box') {
		({ edges, radii } = inside(edges, radii));
		width = [0, 0, 0, 0];
		frame.backgroundClip = 'border-box';
	}
	BORDERS.forEach((side, index) => {
		frame[`border${side}Width`] = px(width[index]);
		frame[`border${side}Color`] = style[`border${side}Color`];
		frame[`border${side}Style`] = style[`border${side}Style`];
	});
	return { edges, radii, inner: inside(edges, radii), frame, paint };
};

/** Makes both frames of a surface agree on what CSS cannot blend: shadow lists and border styles. */
const reconcile = (from: Frame, to: Frame): [Frame, Frame] => {
	const [a, b] = [{ ...from }, { ...to }];
	[a.boxShadow, b.boxShadow] = pairShadows(from.boxShadow, to.boxShadow);
	// A border only one end has fades instead of growing: engines round a border's width down to a
	// whole device pixel, so one growing to 1px would be too thin until the very last frame.
	const lend = (bare: Frame, bordered: Frame, side: string) => {
		if (parseFloat(bare[`border${side}Width`]) || !parseFloat(bordered[`border${side}Width`]))
			return;
		bare[`border${side}Width`] = bordered[`border${side}Width`];
		bare[`border${side}Style`] = bordered[`border${side}Style`];
		bare[`border${side}Color`] = 'transparent';
	};
	for (const side of BORDERS) {
		lend(a, b, side);
		lend(b, a, side);
	}
	return [a, b];
};

const layer = (doc: Document) => {
	const node = doc.createElement('div');
	node.setAttribute('aria-hidden', 'true');
	node.inert = true;
	Object.assign(node.style, { position: 'absolute', pointerEvents: 'none', margin: '0' });
	return node;
};

/** A layer that paints a box as `frame` says, placed from the corner of `origin`. */
const painted = (doc: Document, box: Edges, origin: Edges, frame: Frame) => {
	const node = layer(doc);
	Object.assign(
		node.style,
		{
			boxSizing: 'border-box',
			top: px(box.top - origin.top),
			left: px(box.left - origin.left),
			width: px(box.right - box.left),
			height: px(box.bottom - box.top),
			borderStyle: 'solid',
			borderColor: 'transparent',
			borderWidth: '0'
		},
		frame
	);
	return node;
};

/**
 * What the page shows behind the reference, for a copy one sees through: the backgrounds of its
 * ancestors down from the first opaque one, each at its place. Null when something else shows
 * there: a picture beside the reference's ancestors, or one of them blurred, masked or faded.
 */
const backdropOf = (
	reference: HTMLElement,
	origin: Edges,
	box: Look['inner'],
	wrapper: HTMLElement
) => {
	const doc = reference.ownerDocument;
	const { left, top, width, height } = reference.getBoundingClientRect();
	const under = doc
		.elementsFromPoint(left + width / 2, top + height / 2)
		.find((element) => !reference.contains(element) && !wrapper.contains(element));
	if (under && !under.contains(reference)) return null;
	const patch = painted(doc, box.edges, origin, {
		overflow: 'hidden',
		backgroundColor: 'Canvas',
		borderRadius: box.radii.map(px).join(' ')
	});
	for (let node = reference.parentElement; node; node = node.parentElement) {
		const style = getComputedStyle(node);
		const plain = (value: string | undefined) => !value || value === 'none';
		if (!plain(style.backdropFilter) || !plain(style.maskImage) || +style.opacity < 1) return null;
		if (transparent(style.backgroundColor) && plain(style.backgroundImage)) continue;
		patch.prepend(painted(doc, node.getBoundingClientRect(), box.edges, read(node, GROUND)));
		if (!opaque(style.backgroundColor)) continue;
		// The page's own background reaches past the box of `body`.
		patch.style.backgroundColor = style.backgroundColor;
		break;
	}
	return patch;
};

/**
 * An inert copy of the reference's content, painted as it is on screen but without its box, and
 * how far that content sticks out of the box on each side (a badge on the corner of a button).
 */
const copyContent = (reference: HTMLElement, width: number, height: number) => {
	const copy = reference.cloneNode(true) as HTMLElement;
	const originals = elementsOf(reference);
	const frame = edgesOf(reference.getBoundingClientRect());
	const bleed = [0, 0, 0, 0];
	elementsOf(copy).forEach((element, index) => {
		const original = originals[index];
		const computed = getComputedStyle(original);
		const { style } = element as HTMLElement;
		for (const name of COPIED) style.setProperty(name, computed.getPropertyValue(name));
		if (original.matches(REPLACED)) {
			style.width = computed.width;
			style.height = computed.height;
		}
		for (const name of IDENTITY) element.removeAttribute(name);
		const rect = original.getBoundingClientRect();
		if (rect.width > 1 && rect.height > 1)
			edgesOf(rect).forEach((edge, side) => {
				const out = side === 1 || side === 2 ? edge - frame[side] : frame[side] - edge;
				// The room of a ring around it, which has no box of its own.
				if (out > 1) bleed[side] = Math.max(bleed[side], out + 4);
			});
		if (original instanceof HTMLCanvasElement && original.width && original.height)
			(element as HTMLCanvasElement).getContext('2d')?.drawImage(original, 0, 0);
	});
	// A copied frame or player would load, or play, a second time.
	for (const media of copy.querySelectorAll('iframe, object, embed, audio, script')) media.remove();
	Object.assign(copy.style, {
		boxSizing: 'border-box',
		flex: 'none',
		width: px(width),
		height: px(height),
		minWidth: '0',
		maxWidth: 'none',
		margin: '0',
		background: 'none',
		borderColor: 'transparent',
		boxShadow: 'none',
		outline: 'none'
	});
	return { copy, bleed };
};

/** Where a morph plays: the panel's own box, the reference's, and what sticks out of the latter. */
interface Stage {
	wrapper: DOMRect;
	layout: DOMRect;
	bleed: number[];
}

/**
 * How far the reference's content can slide towards `x` and `y` before it leaves the paint behind
 * it: white text would be cut at the edge of a dark button, being out of sight past it.
 */
const slideIn = (reference: HTMLElement, { edges, frame }: Look['paint'], x: number, y: number) => {
	if (transparent(frame.backgroundColor) && frame.backgroundImage === 'none') return [x, y];
	const range = reference.ownerDocument.createRange();
	range.selectNodeContents(reference);
	const content = range.getBoundingClientRect();
	const within = (way: number, before: number, after: number) =>
		Math.sign(way) * Math.min(Math.abs(way), Math.max(0, way < 0 ? before : after));
	return [
		within(x, content.left - edges.left, edges.right - content.right),
		within(y, content.top - edges.top, edges.bottom - content.bottom)
	];
};

/** What of a pose's `box` lies across the page: its left and right edges, and `carryX`. */
const ACROSS = new Set([1, 3, 9, 11, 16]);

/** The styles of the three layers at one moment, and of the content inside the ghost. */
const draw = ({ box, ghost, panel }: Pose, { wrapper, layout, bleed }: Stage) => {
	const [edges, radii, inner, innerRadii] = [0, 4, 8, 12].map((at) => box.slice(at, at + 4));
	/** The box as seen from a layer whose top left corner is drawn at `x`, `y`. */
	const from = ([top, right, bottom, left]: number[], x: number, y: number) => [
		top - y,
		right - x,
		bottom - y,
		left - x
	];
	const [x, y] = [box[16] + panel[0], box[17] + panel[1]];
	const wide = [edges[0] - bleed[0], edges[1] + bleed[1], edges[2] + bleed[2], edges[3] - bleed[3]];
	const seat = [layout.left - wrapper.left, layout.top - wrapper.top] as const;
	return {
		surface: {
			top: px(edges[0]),
			right: px(wrapper.width - edges[1]),
			bottom: px(wrapper.height - edges[2]),
			left: px(edges[3]),
			...Object.fromEntries(RADII.map((corner, at) => [corner, px(Math.max(0, radii[at]))]))
		} as Frame,
		panel: {
			opacity: String(panel[2]),
			translate: `${px(x)} ${px(y)}`,
			clipPath: cut(from(inner, x, y), innerRadii, wrapper.width, wrapper.height)
		} as Frame,
		ghost: {
			opacity: String(ghost[2]),
			clipPath: cut(
				from(wide, ...seat),
				bleed.some(Boolean) ? [0, 0, 0, 0] : radii,
				layout.width,
				layout.height
			)
		} as Frame,
		content: { translate: `${px(ghost[0])} ${px(ghost[1])}` } as Frame
	};
};

/** What shows the reference in its ghost, besides its content. */
interface Behind {
	own: Look;
	tints: ReturnType<typeof tintsOf>;
	backdrop: HTMLElement | null;
}

/** One popover's morph, from the panel's first placement until the panel leaves the page. */
export class PanelMorph {
	readonly #wrapper: HTMLElement;
	readonly #panel: HTMLElement;
	#reference: HTMLElement | null = null;
	#surface: HTMLElement | null = null;
	#ghost: HTMLElement | null = null;
	/** The copied content inside the ghost, the only part of it that moves. */
	#content: HTMLElement | null = null;
	#bleed = [0, 0, 0, 0];
	#playing: Animation[] = [];
	/** The next frame the layers are brought to; see `#follow`. */
	#frame = 0;
	/** What is on screen while a morph is under way. */
	#pose: (() => Pose) | null = null;
	/** Holds the panel's own background, border and shadow off while the surface paints them. */
	#veil: Animation | null = null;
	/** Holds the reference transparent while the panel stands in for it. */
	#cover: Animation | null = null;
	/** How the reference looked when the morph back to it started; see `#settle`. */
	#left: { look: Look; tints: ReturnType<typeof tintsOf>; duration: number } | null = null;

	constructor(wrapper: HTMLElement, panel: HTMLElement) {
		this.#wrapper = wrapper;
		this.#panel = panel;
	}

	/** Morphs the reference into the panel, or turns a closing panel back. */
	open(reference: HTMLElement, params: FSOParams) {
		this.#left = null;
		this.#play('open', reference, params);
	}

	/** Morphs the panel back into the reference; without one left in the page, it only fades. */
	close(reference: HTMLElement | null, params: FSOParams) {
		const rect = reference?.isConnected ? reference.getBoundingClientRect() : null;
		if (reference && rect?.width && rect.height) return this.#play('closed', reference, params);
		const { duration = 0 } = params;
		for (const node of [this.#surface, this.#ghost, this.#panel])
			if (node) this.#animate(node, [read(node, ['opacity']), { opacity: '0' }], { duration });
	}

	/** Moves the hold to another trigger the open panel is now anchored to. */
	anchor(reference: HTMLElement) {
		if (this.#reference === reference || !this.#cover) return;
		this.#reveal();
		this.#hide(reference);
	}

	/** Hands the page back to the reference, in the same frame the panel leaves it. */
	release() {
		this.#rest();
		this.#reveal();
		this.#settle();
		this.#reference = null;
	}

	#play(target: 'open' | 'closed', reference: HTMLElement, params: FSOParams) {
		const { duration = 0 } = params;
		const easing = CURVES[target];
		if (duration <= 0) {
			this.#rest();
			this.#reveal();
			return target === 'open' ? this.#hide(reference) : undefined;
		}
		const back = target === 'closed';
		// What is on screen, when a morph is under way.
		const current = this.#surface &&
			this.#pose && { pose: this.#pose(), look: read(this.#surface, LOOK) };

		// Both ends are measured with nothing held: the panel's own look, the reference's own paint.
		this.#stop();
		this.#reveal();
		const { transition } = reference.style;
		// Going back, the reference is taken as it will rest, not mid-way through a colour change.
		if (back) reference.style.transition = 'none';
		const wrapper = this.#wrapper.getBoundingClientRect();
		const layout = unscaledRect(reference);
		const own = lookOf(reference, back ? layout : reference.getBoundingClientRect());
		const rest = lookOf(this.#panel, wrapper);
		const tints = tintsOf(reference);
		const solid = opaque(own.paint.frame.backgroundColor) && +own.frame.opacity === 1;
		const backdrop = solid ? null : backdropOf(reference, layout, own.inner, this.#wrapper);
		if (!current || back) this.#copy(reference, layout, wrapper, { own, tints, backdrop });
		if (back) {
			reference.style.transition = transition;
			this.#left = { look: own, tints, duration: duration / 2 };
		}
		// The surface is painted as the panel all along, under the ghost that shows the reference.
		const covered = solid || backdrop !== null;
		const { opacity, backgroundColor, backgroundClip } = rest.frame;
		const closed: Frame = {
			...own.frame,
			...(covered ? { opacity, backgroundColor } : { backgroundColor: 'transparent' }),
			backgroundClip,
			boxShadow: sortShadows(own.frame.boxShadow).cast
		};
		if (!current) this.#paint(back ? rest.frame : closed, rest);

		const ends = this.#ends(reference, own, rest, wrapper, layout, params);
		const from = current?.pose ?? ends[back ? 'open' : 'closed'];
		const to = ends[target];
		const parts = back ? CLOSING : OPENING;
		const at = (time: number): Pose => ({
			box: from.box.map((value, index) => {
				const share = ACROSS.has(index)
					? progress(back ? NARROWING : WIDENING, time, easing)
					: easingFunctions[easing](time);
				return value + (to.box[index] - value) * share;
			}),
			ghost: mix(from.ghost, to.ghost, progress(parts.ghost, time, FADING)),
			panel: mix(from.panel, to.panel, progress(parts.panel, time))
		});
		const stage = { wrapper, layout, bleed: this.#bleed };
		const frames = Array.from({ length: FRAMES + 1 }, (_, index) =>
			draw(at(index / FRAMES), stage)
		);
		const [surface, panel] = [this.#surface!, this.#panel];
		const layers = { ghost: this.#ghost!, content: this.#content!, panel };
		const clock = this.#animate(
			surface,
			frames.map((frame) => frame.surface),
			{ duration }
		);
		for (const name of ['ghost', 'content', 'panel'] as const)
			this.#animate(
				layers[name],
				frames.map((frame) => frame[name]),
				{ duration }
			);

		const timing = { duration, easing: easingBezierStrings[easing] };
		const looks = [
			current?.look ?? (back ? rest.frame : closed),
			back ? closed : rest.frame
		] as const;
		this.#animate(surface, reconcile(...looks), timing);
		if (!covered) {
			const { delay, duration: part } = back ? EMPTYING : FILLING;
			this.#animate(
				surface,
				looks.map(({ backgroundColor }) => ({ backgroundColor })),
				{ ...timing, delay: delay * duration, duration: part * duration }
			);
		}
		this.#pose = () => at(Math.min(1, Number(clock.currentTime ?? 0) / duration));
		this.#follow(clock);

		this.#veil = this.#hold(panel, {
			backgroundColor: 'transparent',
			backgroundImage: 'none',
			borderColor: 'transparent',
			boxShadow: 'none',
			backdropFilter: 'none'
		});
		// Moved in whole layers: text painted again at each fraction of a pixel would tremble.
		panel.style.willChange = 'translate, opacity';
		// The panel is under the pointer that opened it: until it has opened, a second press goes to
		// the trigger below, as it does for a panel beside it, not to the row that just appeared.
		this.#wrapper.style.pointerEvents = back ? '' : 'none';
		this.#hide(reference);
		if (!back) clock.onfinish = () => this.#rest();
	}

	/** The two ends every layer plays between, whichever way it goes. */
	#ends(
		reference: HTMLElement,
		own: Look,
		rest: Look,
		wrapper: DOMRect,
		layout: DOMRect,
		params: FSOParams
	) {
		const [x, y] = [this.#travel(params.x, 'width'), this.#travel(params.y, 'height')];
		const [away, down] = slideIn(reference, own.paint, -x, -y);
		const hidden = params.opacity ?? 0;
		const { opacity, direction } = getComputedStyle(this.#panel);
		const box = (look: Look, carryX: number, carryY: number) => [
			...edgesOf(look.edges, wrapper),
			...look.radii,
			...edgesOf(look.inner.edges, wrapper),
			...look.inner.radii,
			carryX,
			carryY
		];
		// The corner the panel's content starts from goes with the surface's: what a smaller surface
		// has no room for is the end of the content, never its first words.
		const start = direction === 'rtl' ? 'right' : 'left';
		return {
			closed: {
				box: box(own, layout[start] - wrapper[start], layout.top - wrapper.top),
				ghost: [0, 0, 1],
				panel: [x, y, hidden]
			},
			open: {
				box: box(rest, 0, 0),
				ghost: [away, down, hidden],
				panel: [0, 0, +opacity]
			}
		} satisfies Record<string, Pose>;
	}

	/** A transition's `x` or `y` in px; a percentage is one of the panel's size. */
	#travel(value: FSOParams['x'], side: 'width' | 'height') {
		if (typeof value !== 'string') return value ?? 0;
		return ((parseFloat(value) || 0) / 100) * this.#wrapper.getBoundingClientRect()[side];
	}

	/** Puts the surface behind the panel, with the panel's own image if it has one. */
	#paint(start: Frame, { paint }: Look) {
		const surface = layer(this.#wrapper.ownerDocument);
		Object.assign(surface.style, { boxSizing: 'border-box' }, paint.frame, start);
		this.#wrapper.prepend(surface);
		this.#surface = surface;
	}

	/** Puts a fresh copy of the reference over the surface, where the reference is. */
	#copy(
		reference: HTMLElement,
		layout: DOMRect,
		wrapper: DOMRect,
		{ own, tints, backdrop }: Behind
	) {
		const doc = this.#wrapper.ownerDocument;
		// A reference inside a zoomed canvas is laid out at another size than it is drawn. Otherwise
		// the drawn size is the exact one: `offsetWidth` rounds it, which would move centred text.
		const ratio = layout.width / (reference.offsetWidth || layout.width);
		const zoom = Math.abs(ratio - 1) * layout.width > 1 ? ratio : 1;
		const [width, height] = [layout.width / zoom, layout.height / zoom];
		const ghost = layer(doc);
		const { copy, bleed } = copyContent(reference, width, height);
		Object.assign(ghost.style, {
			display: 'flex',
			left: px(layout.left - wrapper.left),
			top: px(layout.top - wrapper.top),
			width: px(layout.width),
			height: px(layout.height),
			willChange: 'opacity'
		});
		copy.style.willChange = 'translate';
		if (zoom !== 1)
			Object.assign(copy.style, { transform: `scale(${zoom})`, transformOrigin: '0 0' });
		const { edges, frame } = own.paint;
		const paint = painted(doc, edges, layout, frame);
		// The hover or press tint the trigger was painted with when it was pressed.
		for (const { color, opacity } of tints)
			if (opacity > 0) {
				const tint = layer(doc);
				Object.assign(tint.style, {
					inset: '0',
					borderRadius: 'inherit',
					backgroundColor: color,
					opacity: String(opacity)
				});
				paint.append(tint);
			}
		ghost.append(...(backdrop ? [backdrop] : []), paint, copy);
		this.#ghost?.remove();
		this.#wrapper.insertBefore(ghost, this.#panel);
		this.#ghost = ghost;
		this.#content = copy;
		// A ring is drawn outside the border, which the surface may leave out.
		const rings = split(frame.boxShadow).filter((shadow) => !/\binset\b/.test(shadow));
		const ring = Math.max(0, ...rings.map((shadow) => lengthsOf(shadow)[3] ?? 0));
		const [border, drawn] = [edgesOf(edges), edgesOf(own.edges)];
		this.#bleed = bleed.map((out, side) =>
			ring ? Math.max(out, ring + Math.abs(border[side] - drawn[side])) : out
		);
	}

	#animate(node: HTMLElement, frames: Frame[], timing: KeyframeAnimationOptions) {
		const animation = node.animate(frames, { ...timing, fill: 'both' });
		this.#playing.push(animation);
		return animation;
	}

	/**
	 * Brings every layer to the time of the surface on each frame. Left to play on their own, the
	 * contents would move on the compositor while the surface waits for the main thread, and leave
	 * its box whenever the page is busy.
	 */
	#follow(clock: Animation) {
		const layers = this.#playing.filter((animation) => animation !== clock);
		for (const animation of layers) animation.pause();
		const tick = () => {
			for (const animation of layers) animation.currentTime = clock.currentTime ?? 0;
			this.#frame = clock.playState === 'finished' ? 0 : requestAnimationFrame(tick);
		};
		tick();
	}

	/** Holds values over an element's own style without writing on it, until cancelled. */
	#hold = (node: HTMLElement, frame: Frame) =>
		node.animate([frame, frame], { duration: 1, fill: 'both' });

	#hide(reference: HTMLElement) {
		this.#reference = reference;
		this.#cover = this.#hold(reference, { opacity: '0' });
	}

	#reveal() {
		this.#cover?.cancel();
		this.#cover = null;
	}

	#stop() {
		cancelAnimationFrame(this.#frame);
		for (const animation of this.#playing.splice(0)) animation.cancel();
		this.#veil?.cancel();
		this.#veil = null;
	}

	/** Leaves the panel as an ordinary one: its last frame is the surface's. */
	#rest() {
		this.#stop();
		this.#surface?.remove();
		this.#ghost?.remove();
		this.#surface = this.#ghost = this.#content = this.#pose = null;
		this.#wrapper.style.pointerEvents = '';
		this.#panel.style.willChange = '';
	}

	/**
	 * The reference may no longer look as it did when the morph back to it started: the pointer
	 * resting where the panel was now hovers it, focus came back to it. It eases from the look the
	 * surface ended on to its own.
	 */
	#settle() {
		const [reference, left] = [this.#reference, this.#left];
		this.#left = null;
		if (!reference?.isConnected || !left) return;
		const now = lookOf(reference, unscaledRect(reference)).frame;
		const from = Object.fromEntries(
			['backgroundColor', 'boxShadow', ...BORDERS.map((side) => `border${side}Color`)]
				.filter((name) => now[name] !== left.look.frame[name])
				.map((name) => [name, left.look.frame[name]])
		);
		const timing = { duration: left.duration, easing: 'ease-out' };
		if (Object.keys(from).length) reference.animate([{ ...from, offset: 0 }], timing);
		tintsOf(reference).forEach(({ pseudo: pseudoElement, opacity }, index) => {
			const before = left.tints[index].opacity;
			if (Math.abs(opacity - before) > 0.005)
				reference.animate([{ opacity: before, offset: 0 }], { ...timing, pseudoElement });
		});
	}
}
