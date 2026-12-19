import { cva, type InferComponentTheme } from '$lib/utils/cva/index.js';
import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';

const defaultShell = cva({
	base: 'flex min-h-full w-full flex-col overflow-clip rounded-[inherit] bg-surface !bg-[var(--page-shell-surface,var(--color-surface))] text-neutral'
});

const defaultHeader = cva({
	base: 'sticky top-[calc(var(--page-shell-edge-inset,0px)_+_var(--page-shell-chrome-block-gap,0px))] z-20 ml-[var(--page-shell-chrome-left-gap,var(--page-shell-chrome-inline-gap,0px))] mr-[var(--page-shell-chrome-right-gap,var(--page-shell-chrome-inline-gap,0px))] mt-[var(--page-shell-chrome-block-gap,0px)] mb-[var(--page-shell-chrome-block-gap,0px)] shrink-0 rounded-tl-[var(--page-shell-header-top-radius,inherit)] rounded-tr-[var(--page-shell-header-top-radius,inherit)] rounded-br-[var(--page-shell-header-bottom-radius,0px)] rounded-bl-[var(--page-shell-header-bottom-radius,0px)] border-b [border-bottom-color:var(--shell-header-border,var(--page-shell-chrome-divider,var(--color-neutral-muted)))] bg-[var(--shell-header-fill,var(--page-shell-chrome,var(--color-surface)))] text-[color:var(--shell-header-ink,currentColor)] flex min-h-[var(--shell-header-height,0px)] flex-col justify-center shadow-[var(--page-shell-chrome-shadow,none)] ring-1 ring-inset ring-[var(--page-shell-chrome-border,transparent)] backdrop-blur'
});

// The row wraps: the title keeps its natural width and the actions drop under it when they do not
// fit, instead of the title being squeezed to an ellipsis by a wide actions block.
const defaultHeaderInner = cva({
	base: 'flex min-h-row-lg flex-wrap items-center justify-between gap-x-lg gap-y-md w-full mx-auto max-w-[var(--page-shell-max-width,none)] [--_header-gutter:var(--space-lg)] md:[--_header-gutter:var(--space-xl)] px-[var(--page-shell-gutter,var(--_header-gutter))] py-md'
});

// `grow` (basis auto), not `flex-1` (basis 0): the stack must keep its content width so the flex
// line wraps before the title is shrunk.
const defaultTitleStack = cva({
	base: 'grid min-w-0 grow gap-micro'
});

const defaultMeta = cva({
	base: 'flex min-w-0 items-center gap-sm text-xs leading-4 text-neutral/70'
});

const defaultBack = cva({
	base: 'inline-flex size-5 shrink-0 items-center justify-center rounded-sm'
});

const defaultBreadcrumbs = cva({
	base: 'min-w-0 gap-sm text-xs sm:gap-md'
});

const defaultEyebrow = cva({
	base: 'truncate text-xs leading-4 font-medium tracking-normal text-neutral/70 uppercase'
});

const defaultTitle = cva({
	base: 'truncate text-sm leading-5 font-semibold text-neutral'
});

const defaultSubtitle = cva({
	base: 'truncate text-xs leading-4 text-neutral/70'
});

const defaultActions = cva({
	base: 'flex shrink-0 items-center justify-end gap-sm'
});

// The band between the header and the content: the shell's full width, on the shell surface so the
// content never shows through it once pinned. Pinned, it sits where it already stands under the
// sticky header (the header's offset, its height and the gap below it), one layer under it.
const defaultSubheader = cva({
	base: 'w-full shrink-0 bg-[var(--page-shell-surface,var(--color-surface))]',
	variants: {
		sticky: {
			true: 'sticky top-[calc(var(--page-shell-edge-inset,0px)_+_var(--page-shell-header-height,0px)_+_2_*_var(--page-shell-chrome-block-gap,0px))] z-10',
			false: ''
		}
	},
	defaultVariants: { sticky: false }
});

const defaultContent = cva({
	base: 'flex-1'
});

// Vary the padding value at the breakpoint, keeping just one padding class per axis.
// An app-defined padding utility can then replace it at every width in a single merge.
const defaultContentInner = cva({
	base: 'w-full',
	variants: {
		padding: {
			none: 'px-[var(--page-shell-gutter,0px)]',
			small: 'py-lg px-[var(--page-shell-gutter,var(--space-lg))]',
			normal:
				'[--_page-padding:var(--space-xl)] md:[--_page-padding:var(--layout-space-md)] py-(--_page-padding) px-[var(--page-shell-gutter,var(--_page-padding))]',
			large:
				'[--_page-padding:var(--layout-space-md)] md:[--_page-padding:var(--layout-space-lg)] py-(--_page-padding) px-[var(--page-shell-gutter,var(--_page-padding))]'
		},
		width: {
			full: 'mx-auto max-w-[var(--page-shell-max-width,none)]',
			narrow: 'mx-auto max-w-[var(--page-shell-max-width,var(--container-3xl))]',
			normal: 'mx-auto max-w-[var(--page-shell-max-width,var(--container-5xl))]',
			wide: 'mx-auto max-w-[var(--page-shell-max-width,var(--container-7xl))]',
			prose: 'mx-auto max-w-[var(--page-shell-max-width,var(--container-3xl))]'
		}
	},
	defaultVariants: {
		padding: 'none',
		width: 'full'
	}
});

const defaultFooter = cva({
	base: 'sticky bottom-[calc(var(--page-shell-edge-inset,0px)_+_var(--page-shell-chrome-block-gap,0px))] z-20 ml-[var(--page-shell-chrome-left-gap,var(--page-shell-chrome-inline-gap,0px))] mr-[var(--page-shell-chrome-right-gap,var(--page-shell-chrome-inline-gap,0px))] mt-[var(--page-shell-chrome-block-gap,0px)] mb-[var(--page-shell-chrome-block-gap,0px)] shrink-0 rounded-tl-[var(--page-shell-footer-top-radius,0px)] rounded-tr-[var(--page-shell-footer-top-radius,0px)] rounded-br-[var(--page-shell-footer-bottom-radius,inherit)] rounded-bl-[var(--page-shell-footer-bottom-radius,inherit)] border-t [border-top-color:var(--page-shell-chrome-divider,var(--color-neutral-muted))] bg-[var(--page-shell-chrome,var(--color-surface))] shadow-[var(--page-shell-chrome-shadow,none)] ring-1 ring-inset ring-[var(--page-shell-chrome-border,transparent)] backdrop-blur'
});

const defaultFooterInner = cva({
	base: 'flex min-h-row-lg items-center justify-between gap-lg w-full mx-auto max-w-[var(--page-shell-max-width,none)] px-[var(--page-shell-gutter,var(--space-xl))] py-md text-sm text-neutral/70'
});

const defaultFooterContent = cva({
	base: 'min-w-0 flex-1'
});

const defaultInlineActions = cva({
	base: 'hidden shrink-0 items-center justify-end gap-md md:flex'
});

const defaultMobileActions = cva({
	base: 'flex shrink-0 items-center justify-end gap-md md:hidden'
});

const defaultOverflowTrigger = cva({
	base: 'md:hidden'
});

export const pageShellTheme = {
	root: defaultShell,
	header: defaultHeader,
	headerInner: defaultHeaderInner,
	meta: defaultMeta,
	back: defaultBack,
	breadcrumbs: defaultBreadcrumbs,
	eyebrow: defaultEyebrow,
	titleStack: defaultTitleStack,
	title: defaultTitle,
	subtitle: defaultSubtitle,
	actions: defaultActions,
	subheader: defaultSubheader,
	content: defaultContent,
	contentInner: defaultContentInner,
	footer: defaultFooter,
	footerInner: defaultFooterInner,
	footerContent: defaultFooterContent,
	inlineActions: defaultInlineActions,
	mobileActions: defaultMobileActions,
	overflowTrigger: defaultOverflowTrigger
};

export type PageShellTheme = typeof pageShellTheme;
export type PageShellThemeProps = InferComponentTheme<PageShellTheme>;
export const setPageShellTheme = setComponentTheme<PageShellTheme>('page-shell');
export const usePageShellTheme = useComponentTheme<PageShellTheme>('page-shell', pageShellTheme);
