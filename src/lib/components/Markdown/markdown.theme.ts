import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';
import { cva, type InferComponentTheme } from '$lib/utils/cva/index.js';
import type { StreamdownProps, Theme } from 'svelte-streamdown/core';
import type { MarkdownSize } from './markdown.props.js';
import type { Sizes } from '$lib/types/theme.js';

// The root wrapper part. Owns the overall type/spacing scale for the rendered
// markdown; the size variant is echoed into `buildMarkdownStreamdownTheme` so every
// child element scales in sync.
// Under `inline` the root is a span in the type of what holds it: the size scale and the block
// width drop, while the registry, a `setMarkdownTheme` subtree and the instance `theme` still apply.
const defaultMarkdownRoot = cva({
	base: '',
	variants: {
		size: { small: '', normal: '', large: '' },
		inline: { true: '', false: 'w-full min-w-0' }
	},
	compoundVariants: [
		{ inline: false, size: 'small', class: 'text-xs leading-normal' },
		{ inline: false, size: 'normal', class: 'text-sm leading-relaxed' },
		{ inline: false, size: 'large', class: 'text-base leading-relaxed' }
	],
	defaultVariants: { size: 'normal', inline: false }
});

export const markdownTheme = {
	root: defaultMarkdownRoot
};

export type MarkdownTheme = typeof markdownTheme;
export type MarkdownThemeProps = InferComponentTheme<MarkdownTheme>;
export const setMarkdownTheme = setComponentTheme<MarkdownTheme>('markdown');
export const useMarkdownTheme = useComponentTheme('markdown', markdownTheme);

/**
 * Wrapper classes applied to the entasis `Code` block per size (margin + type
 * scale). The `Markdown` component overrides the streamdown `code` renderer with
 * a entasis `Code` snippet, so these drive the fenced-code-block spacing.
 */
export const markdownCodeSizes: Record<MarkdownSize, string> = {
	small: 'my-md text-xs',
	normal: 'my-lg text-sm',
	large: 'my-xl text-sm'
};

/**
 * Maps the markdown size scale onto the entasis `Mermaid` component's own size
 * scale (used when the `mermaid` renderer is overridden with a entasis Mermaid).
 */
export const markdownMermaidSizes: Record<MarkdownSize, Sizes> = {
	small: 'small',
	normal: 'normal',
	large: 'large'
};

// ---------------------------------------------------------------------------
// Per-size lookup scales used to template the streamdown theme once below.
// ---------------------------------------------------------------------------

type SizeScale = {
	// Heading font sizes h1..h6.
	h1: string;
	h2: string;
	h3: string;
	h4: string;
	h5: string;
	h6: string;
	// Vertical margin applied to headings.
	headingMargin: string;
	// Vertical margin applied to block-level elements (blockquote, table, code…).
	blockMargin: string;
	// List start padding (the hanging indent the outside markers sit in). Here and below the sides are
	// physical, each with its `rtl:` twin: an app that hands this theme to `<Streamdown>` has it merged
	// over physical classes, which a logical one would not replace.
	listIndent: string;
	// Vertical padding on each list item.
	listItemPad: string;
	// Small text scale for codespan, table cells, alert text, sup/sub.
	smallText: string;
	// Blockquote / horizontal-rule spacing.
	ruleMargin: string;
};

const SIZES: Record<MarkdownSize, SizeScale> = {
	small: {
		h1: 'text-xl',
		h2: 'text-lg',
		h3: 'text-base',
		h4: 'text-sm',
		h5: 'text-sm',
		h6: 'text-sm',
		headingMargin: 'mt-xl mb-sm',
		blockMargin: 'my-md',
		listIndent: 'pl-lg rtl:pr-lg rtl:pl-0',
		listItemPad: 'py-0',
		smallText: 'text-xs',
		ruleMargin: 'my-xl'
	},
	normal: {
		h1: 'text-2xl',
		h2: 'text-xl',
		h3: 'text-lg',
		h4: 'text-base',
		h5: 'text-sm',
		h6: 'text-sm',
		headingMargin: 'mt-layout-sm mb-md',
		blockMargin: 'my-lg',
		listIndent: 'pl-xl rtl:pr-xl rtl:pl-0',
		listItemPad: 'py-micro',
		smallText: 'text-sm',
		ruleMargin: 'my-layout-sm'
	},
	large: {
		h1: 'text-3xl',
		h2: 'text-2xl',
		h3: 'text-xl',
		h4: 'text-lg',
		h5: 'text-base',
		h6: 'text-base',
		headingMargin: 'mt-layout-md mb-md',
		blockMargin: 'my-xl',
		listIndent: 'pl-layout-sm rtl:pr-layout-sm rtl:pl-0',
		listItemPad: 'py-micro',
		smallText: 'text-sm',
		ruleMargin: 'my-layout-md'
	}
};

/** The classes of everything Markdown draws itself, for one size. Code and Mermaid have their own. */
export type MarkdownStyles = Omit<Theme, 'code' | 'mermaid' | 'components' | 'table' | 'image'> & {
	image: { base: string; image: string; blocked: string };
	table: { buttons: string; base: string; table: string; expanded: string };
};

// The button of a note or a source, in the line of the text. It has the colour of a link, since it
// opens something too, and is filled while its bubble is open. Sized on the text around it, and its
// margins keep it out of the height of the line: a paragraph is as tall with one as without. What
// takes a press is 4px larger on every side than what shows.
const MARK =
	'state-layer relative -top-px -my-micro ms-micro inline-flex h-[1.55em] min-w-[1.55em] cursor-pointer items-center justify-center rounded-full border border-primary/30 bg-primary-muted align-middle text-[length:max(0.75em,0.6875rem)] leading-none font-medium text-primary-muted-readable tabular-nums outline-none transition-colors duration-fast after:absolute after:-inset-xs hover:border-primary focus-visible:ring-2 focus-visible:ring-focus/50 aria-expanded:border-primary aria-expanded:bg-primary aria-expanded:text-primary-contrast';

const buildStyles = (size: MarkdownSize): MarkdownStyles => {
	const s = SIZES[size];

	return {
		link: {
			base: 'text-primary-readable wrap-anywhere font-medium underline underline-offset-4 hover:text-primary-readable/70',
			blocked: 'text-neutral/70'
		},
		h1: {
			base: `${s.headingMargin} ${s.h1} font-semibold text-neutral`
		},
		h2: {
			base: `${s.headingMargin} ${s.h2} font-semibold text-neutral`
		},
		h3: {
			base: `${s.headingMargin} ${s.h3} font-semibold text-neutral`
		},
		h4: {
			base: `${s.headingMargin} ${s.h4} font-semibold text-neutral`
		},
		h5: {
			base: `${s.headingMargin} ${s.h5} font-semibold text-neutral`
		},
		h6: {
			base: `${s.headingMargin} ${s.h6} font-semibold text-neutral`
		},
		paragraph: {
			base: `${s.blockMargin} text-neutral`
		},
		// Markers sit outside the text box, so a wrapped line hangs under the first word instead of
		// under the bullet. `ml-0` replaces the base theme's margin; the indent is the padding.
		ul: {
			base: `ml-0 ${s.listIndent} list-outside list-disc whitespace-normal text-neutral`
		},
		ol: {
			base: `ml-0 ${s.listIndent} list-outside list-decimal whitespace-normal text-neutral`
		},
		li: {
			base: s.listItemPad,
			checkbox: 'mr-md rtl:mr-0 rtl:ml-md'
		},
		// A readable chip on any surface: the muted neutral fill, at 0.9em.
		codespan: {
			base: 'bg-neutral-muted rounded-sm px-sm py-micro font-mono text-neutral text-[0.9em]'
		},
		image: {
			base: `group relative ${s.blockMargin} mx-auto w-fit block`,
			image: 'max-w-full rounded-lg',
			blocked: 'inline-block rounded-sm bg-neutral-muted px-lg py-xs text-sm text-neutral/70'
		},
		blockquote: {
			base: `border-neutral/30 text-neutral/70 ${s.blockMargin} border-l-4 pl-xl rtl:border-r-4 rtl:border-l-0 rtl:pr-xl rtl:pl-0 italic`
		},
		alert: {
			base: `relative ${s.blockMargin} border-l-4 rtl:border-r-4 rtl:border-l-0 p-xl bg-surface-raised [&>:last-child]:mb-0`,
			title: `${s.smallText} font-semibold flex items-center gap-md mb-md capitalize`,
			icon: 'size-5',
			note: '[&>[data-alert-title]]:text-info-muted-readable border-info/40 stroke-info bg-info-muted',
			tip: '[&>[data-alert-title]]:text-success-muted-readable border-success/40 stroke-success bg-success-muted',
			warning:
				'[&>[data-alert-title]]:text-warning-muted-readable border-warning/40 stroke-warning bg-warning-muted',
			caution:
				'[&>[data-alert-title]]:text-danger-muted-readable border-danger/40 stroke-danger bg-danger-muted',
			important:
				'[&>[data-alert-title]]:text-primary-muted-readable border-primary/40 stroke-primary bg-primary-muted'
		},
		// A table wider than its column scrolls, and an edge fade shows that it does. What can be done
		// with it stands above, at its end.
		table: {
			buttons: '-mb-md flex items-center justify-end gap-xs',
			expanded: 'min-h-0 flex-1 overflow-auto',
			base: `scroll-fade-x overflow-x-auto max-w-full ${s.blockMargin} rounded-lg border border-neutral-muted`,
			table: 'w-full border-collapse min-w-full'
		},
		thead: {
			base: 'bg-surface-raised'
		},
		tbody: {
			base: ''
		},
		tfoot: {
			base: 'bg-surface-raised border-t border-neutral-muted'
		},
		tr: {
			base: 'state-layer border-neutral-muted not-last:border-b transition-colors'
		},
		// Cells read at body size and size to their content (no forced 200px columns). One without an
		// alignment of its own follows the logical start, so RTL tables read from the right.
		td: {
			base: 'px-xl py-lg text-[length:inherit] text-neutral min-w-0 max-w-[400px] break-words'
		},
		th: {
			base: '[&:not([align])]:text-start px-xl py-lg text-[length:inherit] text-neutral font-semibold min-w-0 max-w-[400px] break-words'
		},
		// Sized and raised by Tailwind's reset, from the text they sit in: a title as well as a cell.
		sup: {
			base: ''
		},
		sub: {
			base: ''
		},
		hr: {
			base: `border-neutral-muted ${s.ruleMargin}`
		},
		strong: {
			base: 'font-semibold text-neutral'
		},
		math: {
			block: 'text-neutral',
			inline: 'text-neutral'
		},
		br: {
			base: ''
		},
		em: {
			base: 'italic'
		},
		del: {
			base: 'text-neutral/70'
		},
		footnoteRef: {
			base: `${MARK} px-xs`
		},
		descriptionList: {
			base: `${s.blockMargin} border-l-2 border-neutral-muted pl-xl rtl:border-r-2 rtl:border-l-0 rtl:pr-xl rtl:pl-0`
		},
		descriptionTerm: {
			base: 'font-semibold text-neutral not-first:mt-md'
		},
		descriptionDetail: {
			base: 'text-neutral/70 leading-relaxed'
		},
		inlineCitation: {
			preview: `${MARK} max-w-48 px-sm`,
			carousel: {
				header: 'flex items-center justify-between',
				stepCounter: 'h-fit text-xs font-semibold text-neutral/70 tabular-nums',
				buttons: 'flex w-fit items-center justify-end gap-md rtl:[&_svg]:-scale-x-100',
				title: 'mb-md line-clamp-2 font-semibold',
				url: 'flex items-center gap-md text-sm text-neutral/70',
				favicon: 'h-4 w-4 rounded-sm'
			},
			list: {
				base: 'grid gap-md',
				// Flush inside the citation popover's `p-md`, so the row keeps its `sm` step but is
				// capped by the popover's `rounded-lg`: `min(4px, 12 - 8)` = 4px, instead of
				// hard-coding a radius beside it.
				item: 'state-layer grid gap-xs rounded-sm-concentric p-md',
				title: 'line-clamp-1 font-semibold text-sm',
				url: 'flex items-center gap-md text-xs text-neutral/70',
				favicon: 'h-3 w-3 rounded-sm'
			}
		}
	};
};

const builtStyles = new Map<MarkdownSize, MarkdownStyles>();

/** The styles of a size, made once: every message of a chat reads the same object. */
export const markdownStyles = (size: MarkdownSize): MarkdownStyles => {
	let styles = builtStyles.get(size);
	if (!styles) builtStyles.set(size, (styles = buildStyles(size)));
	return styles;
};

/**
 * The look of Markdown as a theme for svelte-streamdown's own `<Streamdown theme={...}>`, for an app
 * that renders with it beside entasis. `Markdown` itself does not use it.
 */
export const buildMarkdownStreamdownTheme = (size: MarkdownSize): StreamdownProps['theme'] => {
	const s = SIZES[size];
	return {
		...markdownStyles(size),
		code: {
			base: `${s.blockMargin} w-full overflow-hidden rounded-lg border border-neutral-muted bg-surface flex flex-col`,
			container: 'relative overflow-visible bg-surface p-md font-mono text-sm',
			header: `flex items-center justify-between bg-surface-raised px-md py-xs text-neutral/70 ${s.smallText}`,
			buttons: 'flex items-center gap-md',
			language: 'ml-xs font-mono lowercase',
			pre: 'overflow-x-auto font-mono p-0 bg-surface',
			line: 'block '
		},
		mermaid: {
			base: `group relative ${s.blockMargin} h-auto rounded-lg border border-neutral-muted bg-surface-raised overflow-hidden items-center min-h-[500px]`,
			icon: 'size-5',
			buttons: 'absolute right-1 top-1 flex h-fit w-fit items-center gap-xs'
		},
		components: {
			button:
				'state-layer disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer p-xs text-neutral/70 transition-[color,background-color,opacity] hover:text-neutral rounded-sm flex items-center justify-center w-6 h-6',
			// Same recipe as the real Popover panel at `size="normal"`: the elevation engine draws
			// the shadow and the hairline together, so this one does not paint its own border.
			popover:
				'min-w-[250px] max-w-md fixed z-[1000] max-h-md overflow-y-auto rounded-lg bg-surface-floating raised-3 p-md'
		}
	};
};
