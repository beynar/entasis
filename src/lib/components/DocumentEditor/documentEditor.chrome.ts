// What the document editor's menus share: their placement by an edytor controller's anchor, the
// attachment that writes DOM attributes and listeners onto an entasis component's element, the
// press that keeps the editor's focus, and the colour palette of the toolbar and the block menu.
// edytor's controllers own each popup's focus, keys, ARIA and anchor; the chrome is only its look.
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
import type { Attachment } from 'svelte/attachments';

export type FloatOptions = {
	placement?: Placement;
	/** The distance from the anchor (floating-ui's `offset`). */
	gap?: OffsetOptions;
	/** Where it goes when `placement` has no room (default: the opposite side). */
	fallback?: Placement[];
};

/**
 * `{@attach float(() => controller.anchor, options)}` on a menu's outer element: fixed in the
 * viewport, `gap` from the anchor (the caret, the selection, a handle, a button), flipping to the
 * other side when there is no room, kept 8px inside the viewport and below what a sticky header
 * hides (the root's `scroll-padding-top`), following scrolls, resizes and the caret every frame.
 * An empty anchor box (edytor's when the selection left the editor) keeps the last place.
 */
export const float =
	(
		anchor: () => VirtualElement | Element | null | undefined,
		{ placement = 'bottom-start', gap = 8, fallback }: FloatOptions = {}
	): Attachment<HTMLElement> =>
	(node) => {
		const reference = anchor();
		if (!reference) return;
		Object.assign(node.style, { position: 'fixed', left: '0px', top: '0px' });
		const root = node.ownerDocument.documentElement;
		const header = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
		const padding = { top: 8 + header, right: 8, bottom: 8, left: 8 };
		const update = () => {
			// edytor's selection anchor reads an empty box once the page's selection left the
			// editor: for a field of the menu (the link field) it stays where it was; for a
			// selection made elsewhere (another editor on the page) it hides until it is back.
			const box = reference.getBoundingClientRect();
			if (!box.x && !box.y && !box.width && !box.height) {
				if (!node.contains(node.ownerDocument.activeElement)) node.style.visibility = 'hidden';
				return;
			}
			node.style.visibility = '';
			return computePosition(reference, node, {
				strategy: 'fixed',
				placement,
				middleware: [
					offset(gap),
					flip({ fallbackPlacements: fallback, padding }),
					shift({ padding, crossAxis: true })
				]
			}).then(({ x, y, placement: placed }) => {
				Object.assign(node.style, { left: `${x}px`, top: `${y}px` });
				const [side, align] = placed.split('-');
				node.dataset.side = side;
				node.dataset.align = align ?? 'center';
			});
		};
		return autoUpdate(reference, node, update, { animationFrame: true });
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

/**
 * edytor's toolbar keys read ArrowRight as "next" whatever the reading direction. In a right to
 * left page this capturing handler moves to the visual neighbour first and marks the event handled,
 * which edytor's handler honours (it ignores a `defaultPrevented` key).
 */
export const mirrorArrows = (stops: string) => (event: KeyboardEvent) => {
	if (event.defaultPrevented || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
	const bar = event.currentTarget as HTMLElement;
	if (getComputedStyle(bar).direction !== 'rtl') return;
	const list = [...bar.querySelectorAll<HTMLElement>(stops)];
	const at = list.indexOf(event.target as HTMLElement);
	if (at === -1) return;
	const step = event.key === 'ArrowLeft' ? 1 : -1;
	event.preventDefault();
	list[(at + step + list.length) % list.length]?.focus();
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
