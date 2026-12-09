// What the document editor's menus share: the anchor their Popover is placed against, the exit
// their panel plays when edytor unmounts it, the attachment that writes DOM attributes and
// listeners onto an entasis component's element, the press that keeps the editor's focus, and the
// colour palette of the toolbar and the block menu. edytor's controllers own each popup's focus,
// keys, ARIA and anchor; the chrome is only its look (see `DocumentEditorFloating.svelte`).
import {
	autoUpdate,
	computePosition,
	flip,
	offset,
	shift,
	type OffsetOptions,
	type Placement,
	type VirtualElement
} from '@floating-ui/dom';
import type { TransitionConfig } from 'svelte/transition';
import type { FSOParams } from '$lib/transitions/transition.js';
import type { Attachment } from 'svelte/attachments';

/** What a menu is placed against: an edytor controller's anchor, or an element. */
export type ChromeAnchor = VirtualElement | Element;

export type RectLike = {
	readonly top: number;
	readonly left: number;
	readonly right: number;
	readonly bottom: number;
	readonly width: number;
	readonly height: number;
};

const ZERO_RECT: DOMRect = {
	x: 0,
	y: 0,
	top: 0,
	left: 0,
	right: 0,
	bottom: 0,
	width: 0,
	height: 0,
	toJSON: () => ({})
};

/** Wrap a live rect getter into a Floating UI `VirtualElement`. */
export const virtualAnchor = (getRect: () => RectLike | null | undefined): VirtualElement => ({
	getBoundingClientRect: () => {
		const r = getRect();
		if (!r) return ZERO_RECT;
		return {
			x: r.left,
			y: r.top,
			top: r.top,
			left: r.left,
			right: r.right,
			bottom: r.bottom,
			width: r.width,
			height: r.height,
			toJSON: () => r
		};
	}
});

/** Virtual element tracking the live browser caret / selection range inside `host` (if any). */
export const caretAnchor = (host?: () => HTMLElement | null | undefined): VirtualElement =>
	virtualAnchor(() => {
		if (typeof document === 'undefined') return null;
		const dom = document.getSelection();
		if (!dom || dom.rangeCount === 0) return null;
		const root = host?.();
		if (root && dom.anchorNode && !root.contains(dom.anchorNode)) return null;
		try {
			const range = dom.getRangeAt(0);
			const rect = range.getBoundingClientRect();
			if (rect && (rect.width > 0 || rect.height > 0 || rect.top !== 0 || rect.left !== 0)) {
				return rect;
			}
			const first = range.getClientRects()[0];
			if (first) return first;
			const node = dom.focusNode;
			const el = node?.nodeType === 1 ? (node as HTMLElement) : node?.parentElement;
			return el?.getBoundingClientRect() ?? null;
		} catch {
			return null;
		}
	});

/** Floating UI fixed positioning attachment for non-popover chrome (table grips/add bars). */
export const floatPosition =
	(
		anchor: () => VirtualElement | Element | null | undefined,
		{
			placement = 'bottom-start',
			gap = 8,
			fallback
		}: { placement?: Placement; gap?: OffsetOptions; fallback?: Placement[] } = {}
	): Attachment<HTMLElement> =>
	(node) => {
		const reference = anchor();
		if (!reference) return;
		Object.assign(node.style, { position: 'fixed', left: '0px', top: '0px' });
		const root = node.ownerDocument.documentElement;
		const header = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
		const padding = { top: 8 + header, right: 8, bottom: 8, left: 8 };
		let disposed = false;
		let lastX = '';
		let lastY = '';
		const update = () => {
			if (disposed) return;
			void computePosition(reference, node, {
				strategy: 'fixed',
				placement,
				middleware: [
					offset(gap),
					flip({ fallbackPlacements: fallback, padding }),
					shift({ padding, crossAxis: true })
				]
			}).then(({ x, y }) => {
				if (disposed) return;
				const lx = `${Math.round(x)}px`;
				const ly = `${Math.round(y)}px`;
				if (lx !== lastX) node.style.left = lastX = lx;
				if (ly !== lastY) node.style.top = lastY = ly;
			});
		};
		const isVirtual = typeof Element === 'undefined' || !(reference instanceof Element);
		const stop = autoUpdate(reference, node, update, { animationFrame: isVirtual });
		return () => {
			disposed = true;
			stop();
		};
	};

/** Whether a box is edytor's empty one (its selection anchor once the selection left the editor). */
export const isEmptyBox = (box: Pick<DOMRect, 'x' | 'y' | 'width' | 'height'> | null | undefined) =>
	!box || (!box.x && !box.y && !box.width && !box.height);

/**
 * The anchor a menu's Popover is placed against: `anchor()`'s box, or the last box it had while
 * it reads empty, so a menu whose field took the selection (the link field) stays where it was.
 */
export const steadyAnchor = (anchor: () => ChromeAnchor | null | undefined): VirtualElement => {
	let last: ReturnType<VirtualElement['getBoundingClientRect']> | null = null;
	return {
		getBoundingClientRect: () => {
			const box = anchor()?.getBoundingClientRect();
			if (box && !isEmptyBox(box)) return (last = box);
			return last ?? box ?? new DOMRect();
		},
		get contextElement() {
			const at = anchor();
			return at instanceof Element ? at : at?.contextElement;
		}
	};
};

/**
 * A line across `anchor()`'s box, `inset` px below its top and in from its sides: what a panel
 * placed `bottom-end` against it sits on to stand inside the box's top corner (the find bar in the
 * editor's, the image toolbar in the image's). Empty while the anchor is.
 */
export const insetAnchor = (
	anchor: () => ChromeAnchor | null | undefined,
	inset: { top: number; inline: number }
): VirtualElement => ({
	getBoundingClientRect: () => {
		const box = anchor()?.getBoundingClientRect();
		if (!box || isEmptyBox(box)) return new DOMRect();
		const width = Math.max(0, box.width - 2 * inset.inline);
		return new DOMRect(box.left + inset.inline, box.top + inset.top, width, 0);
	},
	get contextElement() {
		const at = anchor();
		return at instanceof Element ? at : at?.contextElement;
	}
});

/** Attributes a leaving copy drops: it names, announces and matches nothing. */
const IDENTITY =
	/^(id|role|tabindex|name|for|data-testid|aria-.*|data-edytor.*|data-document-editor.*)$/;

/** `css(t, u)`'s declarations as a keyframe. */
const keyframe = (css: string) =>
	Object.fromEntries(
		css
			.split(';')
			.map((part) => part.split(/:(.*)/s).map((value) => value.trim()))
			.filter(([property, value]) => property && value)
			.map(([property, value]) => [
				property.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase()),
				value
			])
	);

/**
 * Plays a menu's Popover exit after edytor unmounted it: edytor mounts a menu only while it is
 * open, so the Popover is removed at once instead of playing its outro. A copy of its wrapper
 * (`root`, already out of the page), stripped of ids, roles and test hooks and inert, takes its
 * place in `parent` (edytor's host) and in the top layer, plays the outro the Popover would have
 * played (`exit` with its `out` parameters: duration, easing, scale, the directed offset), then
 * goes. Nothing plays under reduced motion.
 */
export const leaveGhost = (
	root: HTMLElement,
	parent: Node | null,
	params: FSOParams,
	exit: (node: HTMLElement, params: FSOParams) => TransitionConfig
) => {
	if (!parent?.isConnected || typeof root.showPopover !== 'function') return;
	const ghost = root.cloneNode(true) as HTMLElement;
	// Nested panels (a toolbar's) are popovers of their own, shown by their own copy if any.
	for (const nested of ghost.querySelectorAll('[popover]')) nested.remove();
	for (const element of [ghost, ...ghost.querySelectorAll('*')]) {
		for (const { name } of [...element.attributes])
			if (IDENTITY.test(name)) element.removeAttribute(name);
	}
	const panel = ghost.firstElementChild;
	if (!(panel instanceof HTMLElement)) return;
	ghost.inert = true;
	ghost.setAttribute('aria-hidden', 'true');
	ghost.style.pointerEvents = 'none';
	panel.style.animation = '';
	parent.appendChild(ghost);
	ghost.setAttribute('popover', 'manual');
	ghost.showPopover();
	const config = exit(panel, params);
	const duration = config.duration ?? 0;
	if (!duration || !config.css) return ghost.remove();
	const ease = config.easing ?? ((t: number) => t);
	const steps = Math.max(2, Math.ceil(duration / 16));
	const frames = Array.from({ length: steps + 1 }, (_, index) => {
		const t = ease(1 - index / steps);
		return keyframe(config.css!(t, 1 - t));
	});
	const done = () => ghost.remove();
	panel.animate(frames, { duration, fill: 'forwards' }).finished.then(done, done);
};

type DomValue = string | number | boolean | null | undefined;
type DomListeners = { [K in keyof HTMLElementEventMap]?: (event: HTMLElementEventMap[K]) => void };

/**
 * Writes attributes (`undefined`, `null` or `false` removes one) and listeners an entasis component
 * does not take as props (`title`, `hidden`, `contenteditable`, `mousedown`…) onto its element.
 * Read in a template, a new attachment replaces the last one when what it reads changes.
 */
export const dom =
	(attributes: Record<string, DomValue>, listeners: DomListeners = {}): Attachment<HTMLElement> =>
	(node) => {
		for (const [name, value] of Object.entries(attributes)) {
			if (value === undefined || value === null || value === false) node.removeAttribute(name);
			else node.setAttribute(name, value === true ? '' : String(value));
		}
		const entries = Object.entries(listeners) as [string, EventListener][];
		for (const [type, listener] of entries) node.addEventListener(type, listener);
		return () => {
			for (const [type, listener] of entries) node.removeEventListener(type, listener);
		};
	};

/**
 * A press on the chrome keeps the focus where it is (the editor's caret, or the menu's field):
 * every press but one on a field, which takes its own.
 */
export const keepFocus = (event: MouseEvent) => {
	const target = event.target as HTMLElement | null;
	if (!target?.matches?.('input, textarea, select') && !target?.isContentEditable)
		event.preventDefault();
};

/** A colour name of the palette (`default` is none). */
export type DocumentEditorColorName =
	'default' | 'gray' | 'brown' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'pink' | 'red';

/**
 * Notion's palette, as the toolbar offers it: each name's text colour and background (`default`
 * none), the CSS values the toolbar's colour marks store. The block colours are the same names,
 * painted by the theme's `--edytor-color-*` and `--edytor-background-*` tokens.
 */
export const PALETTE: readonly {
	name: DocumentEditorColorName;
	text: string | null;
	background: string | null;
}[] = [
	{ name: 'default', text: null, background: null },
	{ name: 'gray', text: '#7d7a75', background: '#f0efed' },
	{ name: 'brown', text: '#9f765a', background: '#f5ede9' },
	{ name: 'orange', text: '#d27b2d', background: '#fbebde' },
	{ name: 'yellow', text: '#cb9434', background: '#f9f3dc' },
	{ name: 'green', text: '#50946e', background: '#e8f1ec' },
	{ name: 'blue', text: '#387dc9', background: '#e5f2fc' },
	{ name: 'purple', text: '#9a6bb4', background: '#f3ebf9' },
	{ name: 'pink', text: '#c14c8a', background: '#fae9f1' },
	{ name: 'red', text: '#cf5148', background: '#fce9e7' }
];

/** An avatar URL an `img` may load (http, https, a data image), else nothing. */
export const avatarOf = (src: unknown) =>
	typeof src === 'string' && /^(https?:|data:image\/)/i.test(src.trim()) ? src : undefined;
