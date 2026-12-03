import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';
import { cva, type InferComponentTheme } from '$lib/utils/cva/index.js';
import type { StreamdownProps } from 'svelte-streamdown';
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
	// List start padding (the hanging indent the outside markers sit in).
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
		listIndent: 'ps-lg',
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
		listIndent: 'ps-xl',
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
		listIndent: 'ps-layout-sm',
		listItemPad: 'py-micro',
		smallText: 'text-sm',
		ruleMargin: 'my-layout-md'
	}
};

/**
 * The full shadcn base theme from `svelte-streamdown`, translated to entasis
 * semantic tokens and scaled to the given markdown `size`. Passed to
 * `<Streamdown theme={...}>`; it deep-merges over the built-in `tailwind` base
 * theme, so any key omitted here still falls back safely.
 */
export const buildMarkdownStreamdownTheme = (size: MarkdownSize): StreamdownProps['theme'] => {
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
			checkbox: ' mr-md'
		},
		code: {
			base: `${s.blockMargin} w-full overflow-hidden rounded-lg border border-neutral-muted bg-surface flex flex-col`,
			container: 'relative overflow-visible bg-surface p-md font-mono text-sm',
			header: `flex items-center justify-between bg-surface-raised px-md py-xs text-neutral/70 ${s.smallText}`,
			buttons: 'flex items-center gap-md',
			language: 'ml-xs font-mono lowercase',
			pre: 'overflow-x-auto font-mono p-0 bg-surface',
			line: 'block '
		},
		// A readable chip on any surface: the muted neutral fill, at 0.9em with its own padding (no
		// second padding is layered on top). The 0.9em is spelled here: the base theme's own class lives
		// in node_modules, where Tailwind never looks, so nothing else generates it.
		codespan: {
			base: 'bg-neutral-muted rounded-sm font-mono text-neutral text-[0.9em]'
		},
		image: {
			base: `group relative ${s.blockMargin} mx-auto w-fit block`,
			image: 'max-w-full rounded-lg'
		},
		blockquote: {
			base: `border-neutral/30 text-neutral/70 ${s.blockMargin} border-l-4 pl-xl italic`
		},
		alert: {
			base: `relative ${s.blockMargin} border-l-4 p-xl bg-surface-raised`,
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
		// A table wider than its column scrolls, and an edge fade shows that it does.
		table: {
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
		// Cells read at body size and size to their content (no forced 200px columns); the base
		// theme supplies the cell padding. Streamdown writes `align="left"` on every cell without an
		// explicit column alignment; those cells follow the logical start so RTL tables read from the
		// right, while centre and right columns keep their `align`.
		td: {
			base: 'text-[length:inherit] text-neutral min-w-0 max-w-[400px] break-words [&[align=left]]:text-start'
		},
		th: {
			base: 'text-[length:inherit] text-neutral font-semibold min-w-0 max-w-[400px] break-words [&[align=left]]:text-start'
		},
		sup: {
			base: s.smallText
		},
		sub: {
			base: s.smallText
		},
		hr: {
			base: `border-neutral-muted ${s.ruleMargin}`
		},
		strong: {
			base: 'font-semibold text-neutral'
		},
		mermaid: {
			base: `group relative ${s.blockMargin} h-auto rounded-lg border border-neutral-muted bg-surface-raised overflow-hidden items-center min-h-[500px]`,
			icon: 'size-5',
			buttons: 'absolute right-1 top-1 flex h-fit w-fit items-center gap-xs'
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
			base: `state-layer text-neutral/70 ${s.smallText} rounded-full bg-neutral-muted cursor-pointer border border-neutral-muted tabular-nums min-w-5 min-h-5 outline-none focus-visible:ring-2 focus-visible:ring-focus/50`
		},
		descriptionList: {
			base: `${s.blockMargin} space-y-md`
		},
		descriptionTerm: {
			base: 'font-semibold text-neutral border-l-2 border-neutral-muted pl-xl'
		},
		descriptionDetail: {
			base: 'text-neutral/70 ml-xl leading-relaxed'
		},
		inlineCitation: {
			preview: `state-layer ${s.smallText} text-neutral/70 bg-neutral-muted rounded-sm px-md py-micro cursor-pointer inline-flex border border-neutral-muted outline-none focus-visible:ring-2 focus-visible:ring-focus/50`,
			carousel: {
				header: 'flex items-center justify-between',
				stepCounter: 'h-fit text-xs font-semibold text-neutral/70 tabular-nums',
				buttons: 'flex w-fit items-center justify-end gap-md',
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
