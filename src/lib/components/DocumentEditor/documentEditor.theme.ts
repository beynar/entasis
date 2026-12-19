import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';
import { cva, type InferComponentTheme } from '$lib/utils/cva/index.js';

// The root around the page. The document itself (edytor's Notion theme, on the kit's tokens) is
// styled by documentEditor.css, which reads `data-size`, `data-density` and `data-full-width` from
// this element; these parts are the chrome around and over it.
const defaultDocumentEditorRoot = cva({
	base: 'relative min-w-0 w-full text-neutral',
	variants: {
		size: {
			small: 'text-xs',
			normal: 'text-sm',
			large: 'text-base'
		}
	},
	defaultVariants: { size: 'normal' }
});

// The reading column: its width, gutters and the room under the last block come from the CSS
// variables documentEditor.css sets per density and width.
const defaultDocumentEditorPage = cva({
	base: 'mx-auto box-border w-full max-w-[calc(var(--document-editor-page-max)+2*var(--document-editor-gutter))] px-[var(--document-editor-gutter)] pt-[var(--document-editor-head)] pb-[var(--document-editor-tail)]'
});

const defaultDocumentEditorSlot = cva({
	base: 'mx-auto box-border w-full max-w-[calc(var(--document-editor-page-max)+2*var(--document-editor-gutter))] px-[var(--document-editor-gutter)]'
});

// The review bar: Editing / Suggesting, then Accept all and Reject all while suggestions wait.
const defaultDocumentEditorReview = cva({
	base: 'sticky top-0 z-10 flex items-center justify-end gap-xs py-xs'
});

const defaultDocumentEditorLoading = cva({
	base: 'flex items-center gap-sm py-md text-neutral/70'
});

// A floating surface: the menus, bars, panels and cards edytor places over the page. On those
// drawn by a Popover it styles the Popover's panel, on the theme's popover tokens (fill, radius).
const defaultDocumentEditorSurface = cva({
	base: 'raised-3 isolate rounded-[var(--popover-radius,var(--radius-lg))] bg-[color:var(--popover-fill,var(--color-surface-floating))] text-neutral outline-none',
	variants: {
		size: {
			small: 'text-xs',
			normal: 'text-sm',
			large: 'text-sm'
		}
	},
	defaultVariants: { size: 'normal' }
});

// A list menu (slash, mentions, page links, block menu, languages, table rows, pasted links).
const defaultDocumentEditorMenu = cva({
	base: 'flex max-h-[min(40vh,380px)] flex-col overflow-hidden',
	variants: {
		width: {
			slash: 'w-80',
			trigger: 'w-72',
			block: 'w-64 max-h-[min(70vh,480px)]',
			flyout: 'w-56 max-h-[min(480px,calc(100vh-16px))]',
			narrow: 'w-56',
			auto: 'min-w-48'
		}
	},
	defaultVariants: { width: 'auto' }
});

const defaultDocumentEditorMenuList = cva({
	base: 'min-h-0 flex-1 overflow-y-auto p-xs'
});

const defaultDocumentEditorMenuField = cva({
	base: 'px-sm pt-sm pb-xs'
});

const defaultDocumentEditorMenuHeading = cva({
	base: 'px-sm pt-sm pb-xs text-xs font-medium text-neutral/70 select-none'
});

const defaultDocumentEditorMenuEmpty = cva({
	base: 'px-sm py-xs text-neutral/70'
});

const defaultDocumentEditorMenuFooter = cva({
	base: 'flex items-center justify-between border-t border-neutral-muted px-md py-xs text-neutral/70'
});

// A row's leading icon, its glyph fallback and its trailing hint.
const defaultDocumentEditorRowIcon = cva({
	base: 'inline-flex size-icon-md shrink-0 items-center justify-center text-neutral/70'
});

const defaultDocumentEditorRowHint = cva({
	base: 'ms-auto ps-md text-xs text-neutral/70'
});

const defaultDocumentEditorSwatch = cva({
	base: 'inline-flex size-icon-md shrink-0 items-center justify-center rounded-sm font-medium ring-1 ring-inset ring-neutral-muted'
});

// A row's switch (a table's Header row), as Notion draws it: static, the row is the control.
const defaultDocumentEditorToggle = cva({
	base: "ms-auto inline-flex h-3.5 w-6.5 shrink-0 items-center rounded-full px-micro transition-colors duration-fast before:size-2.5 before:rounded-full before:bg-surface-floating before:transition-transform before:duration-fast before:content-['']",
	variants: {
		on: {
			true: 'bg-primary before:translate-x-3 rtl:before:-translate-x-3',
			false: 'bg-neutral-muted'
		}
	},
	defaultVariants: { on: false }
});

// The selection toolbar and the link card.
const defaultDocumentEditorToolbar = cva({
	base: 'flex h-control-lg items-center gap-micro px-xs whitespace-nowrap'
});

const defaultDocumentEditorDivider = cva({
	base: 'mx-xs h-5 w-px shrink-0 bg-neutral-muted'
});

// A toolbar's panel (Turn into, Link, Color): its own Popover, under the bar.
const defaultDocumentEditorPanel = cva({
	base: 'max-h-80 w-60 overflow-y-auto p-xs'
});

const defaultDocumentEditorSwatches = cva({
	base: 'grid grid-cols-5 gap-xs px-sm pb-sm'
});

const defaultDocumentEditorLinkUrl = cva({
	base: 'inline-flex min-w-0 items-center gap-xs truncate pe-xs text-neutral/70'
});

// The `+` and grip beside each block, a table's grips and add bars.
const defaultDocumentEditorHandle = cva({
	base: 'state-layer inline-flex h-6 cursor-pointer items-center justify-center rounded-md p-0 text-neutral/45 outline-none focus-visible:ring-2 focus-visible:ring-focus/50 [&[hidden]]:hidden',
	variants: {
		kind: {
			add: 'w-6 in-data-[over-gap=true]:w-4.5',
			grip: 'w-4.5 data-[draggable=true]:cursor-grab data-[draggable=true]:active:cursor-grabbing'
		}
	},
	defaultVariants: { kind: 'add' }
});

const defaultDocumentEditorTableGrip = cva({
	base: 'state-layer raised-1 inline-flex cursor-grab items-center justify-center rounded-sm bg-surface-floating p-0 text-neutral/70 data-[dragging=true]:cursor-grabbing',
	variants: {
		kind: {
			row: 'h-6 w-4.5',
			column: 'h-4.5 w-6'
		}
	},
	defaultVariants: { kind: 'row' }
});

const defaultDocumentEditorTableAdd = cva({
	base: 'state-layer flex size-full min-h-4 min-w-4 cursor-pointer items-center justify-center rounded-sm bg-neutral/5 p-0 text-neutral/70 opacity-0 transition-opacity duration-fast hover:opacity-100 focus-visible:opacity-100'
});

// The image toolbar, the find bar and the equation panel: small surfaces with fields.
const defaultDocumentEditorBar = cva({
	base: 'flex flex-col gap-xs p-xs'
});

const defaultDocumentEditorBarRow = cva({
	base: 'flex items-center gap-micro'
});

const defaultDocumentEditorCount = cva({
	base: 'min-w-16 text-center text-xs whitespace-nowrap text-neutral/70 tabular-nums'
});

const defaultDocumentEditorError = cva({
	base: 'text-xs text-danger-readable'
});

// An empty image or media block: its "Add …" button, the link field and the upload.
const defaultDocumentEditorMediaEmpty = cva({
	base: 'flex w-full items-center gap-sm rounded-md bg-neutral/5 p-md text-start text-neutral/70'
});

const defaultDocumentEditorMediaForm = cva({
	base: 'mt-xs flex flex-wrap items-start gap-sm'
});

// A code block's language button and Copy (Copy shows while the block is hovered or it is focused).
const defaultDocumentEditorCodeButton = cva({
	base: 'inline-flex h-5 items-center gap-micro rounded-md px-xs text-xs text-neutral/70 outline-none',
	variants: {
		static: {
			true: '',
			false: 'state-layer cursor-pointer focus-visible:ring-2 focus-visible:ring-focus/50'
		},
		reveal: {
			true: 'opacity-0 transition-opacity duration-fast in-[[data-edytor-type=code]:hover]:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100',
			false: ''
		}
	},
	defaultVariants: { static: false, reveal: false }
});

// The callout icon picker grid.
const defaultDocumentEditorIconGrid = cva({
	base: 'grid gap-micro'
});

const defaultDocumentEditorIconChoice = cva({
	base: 'state-layer inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-lg leading-none outline-none data-[current=true]:bg-selected-muted'
});

// The comment cards and the comments header.
const defaultDocumentEditorCommentCard = cva({
	base: 'flex flex-col gap-sm rounded-lg border border-neutral-muted bg-surface-floating p-md text-sm text-neutral'
});

const defaultDocumentEditorCommentQuote = cva({
	base: 'line-clamp-2 min-w-0 flex-1 border-s-2 border-warning ps-sm text-xs text-neutral/70'
});

const defaultDocumentEditorCommentMeta = cva({
	base: 'flex min-w-0 items-center gap-sm'
});

const defaultDocumentEditorCommentBody = cva({
	base: 'ms-[calc(var(--size-icon-md,1.25rem)+var(--space-sm))] whitespace-pre-wrap break-words'
});

// The bar under a block suggestion.
const defaultDocumentEditorSuggestionBar = cva({
	base: 'flex items-center gap-micro p-xs whitespace-nowrap select-none'
});

const defaultDocumentEditorSuggestionLabel = cva({
	base: 'px-sm font-medium text-[color:var(--edytor-range-color,var(--color-primary-readable))]'
});

// The version history panel: the previewed version beside the list of versions (stacked on a
// narrow screen, the list first), the change counts, Restore and Undo restore.
// Its frame is the container the layout reads: the dialog's width, not the viewport's.
const defaultDocumentEditorHistoryFrame = cva({ base: '@container/document-history min-w-0' });
const defaultDocumentEditorHistory = cva({
	base: 'grid h-[min(70vh,40rem)] min-h-0 grid-rows-[minmax(0,2fr)_minmax(0,3fr)] gap-md @2xl/document-history:grid-cols-[minmax(0,1fr)_16rem] @2xl/document-history:grid-rows-1'
});

const defaultDocumentEditorHistoryPreview = cva({
	base: 'flex min-h-0 min-w-0 flex-col overflow-hidden rounded-md border border-neutral-muted bg-surface'
});

const defaultDocumentEditorHistoryHeader = cva({
	base: 'flex flex-wrap items-center gap-x-md gap-y-xs border-b border-neutral-muted px-md py-xs'
});

const defaultDocumentEditorHistoryTitle = cva({
	base: 'me-auto text-sm font-semibold text-neutral'
});

const defaultDocumentEditorHistoryLegend = cva({
	base: 'flex flex-wrap items-center gap-x-sm gap-y-micro text-xs text-neutral/70'
});

// A change count, its square in the colour of the preview's highlight.
const defaultDocumentEditorHistoryCount = cva({
	base: "inline-flex items-center gap-micro tabular-nums before:size-2 before:rounded-sm before:content-['']",
	variants: {
		change: {
			added: 'before:bg-[var(--edytor-version-added-bar,var(--color-success))]',
			removed: 'before:bg-[var(--edytor-version-removed-bar,var(--color-danger))]',
			changed: 'before:bg-[var(--edytor-version-changed-bar,var(--color-warning))]',
			same: 'before:hidden'
		}
	},
	defaultVariants: { change: 'same' }
});

const defaultDocumentEditorHistoryPage = cva({
	base: 'relative min-h-0 flex-1 overflow-auto'
});

const defaultDocumentEditorHistorySide = cva({
	base: 'order-first flex min-h-0 flex-col gap-xs @2xl/document-history:order-none'
});

const defaultDocumentEditorHistoryHeading = cva({
	base: 'px-sm text-xs font-medium text-neutral/70'
});

const defaultDocumentEditorHistoryList = cva({
	base: 'flex min-h-0 flex-1 flex-col gap-micro overflow-y-auto'
});

// A version: its day and half of the day, its editors, when it was saved and its size.
const defaultDocumentEditorHistoryOption = cva({
	base: 'state-layer flex w-full cursor-pointer flex-col items-start gap-micro rounded-md px-sm py-xs text-start text-neutral outline-none focus-visible:ring-2 focus-visible:ring-focus/50 data-selected:bg-selected-muted'
});

const defaultDocumentEditorHistoryOptionTitle = cva({
	base: 'text-sm font-medium'
});

const defaultDocumentEditorHistoryOptionMeta = cva({
	base: 'text-xs text-neutral/70 [overflow-wrap:anywhere]'
});

const defaultDocumentEditorHistoryEmpty = cva({
	base: 'px-sm py-xs text-sm text-neutral/70'
});

const defaultDocumentEditorHistoryFooter = cva({
	base: 'flex flex-col gap-xs border-t border-neutral-muted pt-sm'
});

const defaultDocumentEditorHistoryStatus = cva({
	base: 'min-h-4 text-xs text-neutral/70 data-failed:text-danger-readable'
});

const defaultDocumentEditorHistoryActions = cva({
	base: 'flex flex-wrap justify-end gap-xs'
});

export const documentEditorTheme = {
	root: defaultDocumentEditorRoot,
	page: defaultDocumentEditorPage,
	slot: defaultDocumentEditorSlot,
	review: defaultDocumentEditorReview,
	loading: defaultDocumentEditorLoading,
	surface: defaultDocumentEditorSurface,
	menu: defaultDocumentEditorMenu,
	menuList: defaultDocumentEditorMenuList,
	menuField: defaultDocumentEditorMenuField,
	menuHeading: defaultDocumentEditorMenuHeading,
	menuEmpty: defaultDocumentEditorMenuEmpty,
	menuFooter: defaultDocumentEditorMenuFooter,
	rowIcon: defaultDocumentEditorRowIcon,
	rowHint: defaultDocumentEditorRowHint,
	swatch: defaultDocumentEditorSwatch,
	toggle: defaultDocumentEditorToggle,
	toolbar: defaultDocumentEditorToolbar,
	divider: defaultDocumentEditorDivider,
	panel: defaultDocumentEditorPanel,
	swatches: defaultDocumentEditorSwatches,
	linkUrl: defaultDocumentEditorLinkUrl,
	handle: defaultDocumentEditorHandle,
	tableGrip: defaultDocumentEditorTableGrip,
	tableAdd: defaultDocumentEditorTableAdd,
	bar: defaultDocumentEditorBar,
	barRow: defaultDocumentEditorBarRow,
	count: defaultDocumentEditorCount,
	error: defaultDocumentEditorError,
	mediaEmpty: defaultDocumentEditorMediaEmpty,
	mediaForm: defaultDocumentEditorMediaForm,
	codeButton: defaultDocumentEditorCodeButton,
	iconGrid: defaultDocumentEditorIconGrid,
	iconChoice: defaultDocumentEditorIconChoice,
	commentCard: defaultDocumentEditorCommentCard,
	commentQuote: defaultDocumentEditorCommentQuote,
	commentMeta: defaultDocumentEditorCommentMeta,
	commentBody: defaultDocumentEditorCommentBody,
	suggestionBar: defaultDocumentEditorSuggestionBar,
	suggestionLabel: defaultDocumentEditorSuggestionLabel,
	historyFrame: defaultDocumentEditorHistoryFrame,
	history: defaultDocumentEditorHistory,
	historyPreview: defaultDocumentEditorHistoryPreview,
	historyHeader: defaultDocumentEditorHistoryHeader,
	historyTitle: defaultDocumentEditorHistoryTitle,
	historyLegend: defaultDocumentEditorHistoryLegend,
	historyCount: defaultDocumentEditorHistoryCount,
	historyPage: defaultDocumentEditorHistoryPage,
	historySide: defaultDocumentEditorHistorySide,
	historyHeading: defaultDocumentEditorHistoryHeading,
	historyList: defaultDocumentEditorHistoryList,
	historyOption: defaultDocumentEditorHistoryOption,
	historyOptionTitle: defaultDocumentEditorHistoryOptionTitle,
	historyOptionMeta: defaultDocumentEditorHistoryOptionMeta,
	historyEmpty: defaultDocumentEditorHistoryEmpty,
	historyFooter: defaultDocumentEditorHistoryFooter,
	historyStatus: defaultDocumentEditorHistoryStatus,
	historyActions: defaultDocumentEditorHistoryActions
};

export type DocumentEditorTheme = typeof documentEditorTheme;
export type DocumentEditorThemeProps = InferComponentTheme<DocumentEditorTheme>;
export const setDocumentEditorTheme = setComponentTheme<DocumentEditorTheme>('document-editor');
export const useDocumentEditorTheme = useComponentTheme<DocumentEditorTheme>(
	'document-editor',
	documentEditorTheme
);
