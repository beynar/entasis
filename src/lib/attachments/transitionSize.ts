// A box that travels to its new size when its content changes, instead of jumping to it.
//
// The box keeps its natural size at rest: nothing is pinned, so it still follows its container and
// its content. Only a change of the content (a mutation) animates; it is measured in the microtask
// after it, before anything is painted. A size that changes on its own (the window, a font, an
// image that loads, an accordion animating inside) is followed as it comes.
import type { Attachment } from 'svelte/attachments';
import { useTheme } from '$lib/components/Theme/theme.state.svelte.js';
import { easingBezierStrings, type Easing } from '$lib/transitions/easingFunctions.js';
import type { MotionDurationToken, MotionEasingToken } from '$lib/utils/motion/index.js';

/** Which of its sizes the box animates. */
export type TransitionSizeAxis = 'height' | 'width' | 'both';

export type TransitionSizeOptions = {
	/** Which sizes animate; the other one follows the content at once. @default 'height' */
	axis?: TransitionSizeAxis;
	/** A duration token of the theme, or a number of ms. @default 'normal' */
	duration?: MotionDurationToken | number;
	/** An easing token of the theme, or a named curve. @default 'standard' */
	easing?: MotionEasingToken | Easing;
	/** Read at each change: `false` lets the box take its new size at once. */
	enabled?: () => boolean;
};

type Size = { width: number; height: number };
type Side = keyof Size;

const SIDES: Record<TransitionSizeAxis, Side[]> = {
	height: ['height'],
	width: ['width'],
	both: ['width', 'height']
};
/** What changes the layout without adding or removing nodes: a `hidden` step, `<details>`, a class. */
const WATCHED_ATTRIBUTES = ['class', 'hidden', 'open'];
/** What places the content of a flex or grid box, and may push its start out of a smaller one. */
const ALIGNMENTS = ['justify-content', 'align-content', 'justify-items', 'align-items'];

/**
 * The size the `width` and `height` properties would give the box: unlike its bounding rectangle, it
 * honours `box-sizing` and ignores a transform on an ancestor (a popup scaling in). `null` while it
 * is not rendered.
 */
const measure = (node: HTMLElement): Size | null => {
	if (node.getClientRects().length === 0) return null;
	const style = getComputedStyle(node);
	const size = { width: parseFloat(style.width), height: parseFloat(style.height) };
	return Number.isNaN(size.width) || Number.isNaN(size.height) ? null : size;
};

/**
 * The size shown by a box whose attachment has just been taken off. An option that changes makes
 * Svelte attach it again in the same update, maybe with the content: the travel goes on from there.
 */
const handedOver = new WeakMap<HTMLElement, Size>();

const override = (element: HTMLElement, property: string, value: string) => {
	const previous = element.style.getPropertyValue(property);
	const priority = element.style.getPropertyPriority(property);
	element.style.setProperty(property, value);
	return () => {
		if (previous) element.style.setProperty(property, previous, priority);
		else element.style.removeProperty(property);
	};
};

/**
 * Creates an attachment that animates its element from one size to the next when its content
 * changes: `<div {@attach transitionSize()}>`. Call it while a component renders, inside `<Theme>`.
 */
export const transitionSize = (options: TransitionSizeOptions = {}): Attachment<HTMLElement> => {
	const theme = useTheme();
	const sides = SIDES[options.axis ?? 'height'];

	const duration = () => {
		if (theme.preferReducesMotion) return 0;
		return typeof options.duration === 'number'
			? options.duration
			: theme.motion.duration[options.duration ?? 'normal'];
	};
	const easing = () => {
		const roles = theme.motion.easing;
		const wanted = options.easing ?? 'standard';
		return easingBezierStrings[
			wanted in roles ? roles[wanted as MotionEasingToken] : (wanted as Easing)
		];
	};
	const animates = () => duration() > 0 && (options.enabled?.() ?? true);
	const differs = (a: Size, b: Size) => sides.some((side) => Math.abs(a[side] - b[side]) > 0.5);

	return (node) => {
		if (typeof ResizeObserver === 'undefined') return;

		/** The size at rest, or the one the running animation goes to. */
		let size = measure(node);
		let running: { animation: Animation; from: Size } | null = null;
		let restore: (() => void)[] = [];

		const stop = () => {
			running?.animation.cancel();
			running = null;
			for (const undo of restore) undo();
			restore = [];
		};

		/** Cuts the content at the edges that move, and there only: a focus ring keeps its sides. */
		const clip = () => {
			const style = getComputedStyle(node);
			for (const side of sides) {
				const property = side === 'height' ? 'overflow-y' : 'overflow-x';
				const overflow = style.getPropertyValue(property);
				// `clip` leaves the layout alone, margins included; a scroll container stays one.
				if (overflow === 'visible') restore.push(override(node, property, 'clip'));
				else if (overflow !== 'clip') restore.push(override(node, property, 'hidden'));
			}
			// Centred content larger than the box would lose its first letters as well as its last ones:
			// `safe` keeps its start in sight until the box is large enough.
			for (const property of ALIGNMENTS) {
				if (style.getPropertyValue(property) === 'center')
					restore.push(override(node, property, 'safe center'));
			}
		};

		/** Holds the content at its final width: text does not wrap again as the box widens. */
		const holdContentWidth = () => {
			const widths = Array.from(node.children)
				.filter((child) => child instanceof HTMLElement)
				.map((child) => [child, measure(child)?.width] as const);
			for (const [child, width] of widths) {
				if (!width) continue;
				restore.push(override(child, 'width', `${width}px`), override(child, 'flex-shrink', '0'));
			}
		};

		const play = (from: Size, to: Size, time: CSSNumberish | null = null) => {
			clip();
			if (sides.includes('width')) holdContentWidth();
			const frame = (at: Size): Keyframe =>
				Object.fromEntries(sides.map((side) => [side, `${at[side]}px`]));
			const animation = node.animate([frame(from), frame(to)], {
				duration: duration(),
				easing: easing()
			});
			if (time !== null) animation.currentTime = time;
			animation.onfinish = () => {
				stop();
				size = measure(node);
			};
			running = { animation, from };
		};

		const onChange = () => {
			const target = size;
			const from = running?.from;
			const time = running?.animation.currentTime ?? null;
			const shown = running ? measure(node) : size;
			stop();
			size = measure(node);
			if (!shown || !target || !size || !animates()) return;
			// A change that leaves the target alone does not disturb the box on its way there.
			if (from && !differs(target, size)) play(from, size, time);
			else if (differs(shown, size)) play(shown, size);
		};

		const before = handedOver.get(node);
		if (before && size && differs(before, size) && animates()) play(before, size);

		const mutations = new MutationObserver(onChange);
		mutations.observe(node, {
			childList: true,
			characterData: true,
			attributes: true,
			attributeFilter: WATCHED_ATTRIBUTES,
			subtree: true
		});
		const resizes = new ResizeObserver(() => {
			if (!running) size = measure(node);
		});
		resizes.observe(node);

		return () => {
			mutations.disconnect();
			resizes.disconnect();
			const shown = running ? measure(node) : size;
			stop();
			if (!shown) return;
			handedOver.set(node, shown);
			queueMicrotask(() => handedOver.delete(node));
		};
	};
};
