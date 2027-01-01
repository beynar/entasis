import {
	cva,
	setComponentTheme,
	type InferComponentTheme,
	useComponentTheme
} from '$lib/utils/cva/index.js';

// The table sizes its chrome against its OWN width: a DataTable is as often a panel in a split
// view as it is a full page. `@container/data-table` on the root (it already fills its host as a block-level
// flex column) is the query container for the toolbar; the scrollable `viewport` below declares its
// own container for cell-level queries. Breakpoint: `@md` (>= 28rem / 448px) is where the 16rem
// search field can share the toolbar row with the density/column/export buttons — narrower than
// that it takes the whole row instead.
const root = cva({
	base: '@container/data-table relative flex min-w-0 flex-col gap-lg',
	variants: {
		fill: {
			true: 'h-full min-h-0',
			false: ''
		}
	},
	defaultVariants: { fill: false }
});
const toolbar = cva({
	base: 'flex min-w-0 flex-wrap items-center justify-between gap-md'
});
const toolbarGroup = cva({ base: 'flex min-w-0 flex-wrap items-center gap-md' });
const search = cva({ base: 'w-full @md/data-table:w-64' });
const viewport = cva({
	base: 'relative isolate overflow-hidden rounded-lg border border-neutral-muted bg-[color:var(--table-fill,var(--color-surface))] @container/data-table-viewport',
	variants: {
		fill: {
			true: 'min-h-0 flex-1',
			false: ''
		}
	},
	defaultVariants: { fill: false }
});
const scrollArea = cva({ base: 'h-full' });
const virtualTable = cva({ base: 'grid min-w-full table-fixed text-sm' });
const caption = cva({
	base: 'text-sm text-neutral/70',
	variants: {
		density: { compact: 'mt-lg', normal: 'mt-xl', comfortable: 'mt-layout-md' }
	},
	defaultVariants: { density: 'normal' }
});
const header = cva({
	base: 'z-20 grid bg-surface-raised'
});
// `--table-header-fill`, `--table-header-ink` and `--table-header-size` let a theme band the header
// (a recessed fill, smaller secondary text); unset, it is the raised surface in the body's ink.
const headerRow = cva({
	base: 'grid border-b border-neutral-muted bg-[color:var(--table-header-fill,var(--color-surface-raised))] text-[color:var(--table-header-ink,inherit)] text-[length:var(--table-header-size,inherit)]'
});
const headerCell = cva({
	base: 'group/data-table-header relative flex min-w-0 items-center gap-xs overflow-visible border-neutral-muted font-[number:var(--table-header-weight,var(--font-weight-medium))] whitespace-nowrap',
	variants: {
		density: {
			compact: 'h-row-sm px-sm',
			normal: 'h-row-md px-md',
			comfortable: 'h-row-lg px-lg'
		},
		align: {
			start: 'justify-start text-left',
			center: 'justify-center text-center',
			end: 'justify-end text-right'
		},
		pinned: {
			true: 'z-30 bg-[color:var(--table-header-fill,var(--color-surface-raised))]',
			false: ''
		}
	},
	defaultVariants: { density: 'normal', align: 'start', pinned: false }
});
const headerContent = cva({
	base: 'flex min-w-0 flex-1 items-center gap-xs'
});
const headerButton = cva({
	base: 'flex min-w-0 flex-1 items-center gap-xs rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus/50 [&_svg]:size-icon-sm [&_svg]:shrink-0'
});
const headerLabel = cva({ base: 'truncate' });
const headerActions = cva({ base: 'ml-auto flex shrink-0 items-center' });
// The column header menu panel is handed to a `PopupMenu` with `mobileSheet`, so it lands on a
// Popover panel that is portaled out of the table (the floating layer, or a Dialog when it becomes
// a bottom sheet). No ancestor of it is the DataTable root and it sizes to its own content, so
// there is nothing to container-query: the width is chosen from the mode the Popover has already
// picked. That decision lives in JS (`useTheme().isMobile`, < 768px), and reading it here keeps the
// two in step — the old `sm:` guard fired at 640px, so between 640px and 768px the panel was a
// sheet wearing a floating panel's width.
const headerMenuPanel = cva({
	variants: {
		sheet: {
			true: 'w-full max-w-none',
			false: 'w-max min-w-56 max-w-[min(20rem,calc(100vw-2rem))]'
		}
	},
	defaultVariants: { sheet: false }
});
const headerMenuButton = cva({
	base: 'pointer-events-none opacity-0 group-hover/data-table-header:pointer-events-auto group-hover/data-table-header:opacity-100 group-focus-within/data-table-header:pointer-events-auto group-focus-within/data-table-header:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100',
	variants: {
		active: {
			true: 'pointer-events-auto opacity-100',
			false: ''
		}
	},
	defaultVariants: { active: false }
});
const dragHandle = cva({
	base: 'pointer-events-none absolute -top-1.5 start-1/2 z-30 grid h-4 w-8 -translate-x-1/2 cursor-grab touch-none place-items-center text-neutral/70 opacity-0 outline-none transition-[color,opacity] group-hover/data-table-header:pointer-events-auto group-hover/data-table-header:opacity-100 hover:text-neutral focus-visible:pointer-events-auto focus-visible:text-primary-readable focus-visible:opacity-100 active:cursor-grabbing disabled:pointer-events-none'
});
const dragThumb = cva({
	base: 'h-1 w-5 rounded-full bg-current shadow-[0_0_0_1px_var(--color-surface)]'
});
const resizeHandle = cva({
	base: 'absolute inset-y-1 end-0 z-40 w-1 cursor-col-resize touch-none rounded-full bg-primary opacity-0 outline-none hover:opacity-100 focus-visible:opacity-100 data-[resizing=true]:opacity-100'
});
const body = cva({ base: 'relative z-0 grid' });
// The selected row paints the shared soft selected recipe (`selectedSoft` in
// `src/lib/components/Theme/theme.recipes.ts`): `bg-selected-muted text-selected-muted-readable`.
// Spelled out with the `data-[selected=true]:` prefix rather than imported — a Tailwind variant
// prefix only applies to the first class of a string, so it cannot be composed from a constant.
const row = cva({
	base: 'state-layer grid min-w-full border-b border-[color:var(--table-row-border,var(--color-neutral-muted))] transition-colors last:border-b-0 data-[selected=true]:bg-selected-muted data-[selected=true]:text-selected-muted-readable',
	variants: {
		density: { compact: 'min-h-row-sm', normal: 'min-h-row-md', comfortable: 'min-h-row-lg' },
		grouped: { true: 'bg-surface-raised font-medium', false: '' },
		activatable: { true: 'cursor-pointer', false: '' }
	},
	defaultVariants: { density: 'normal', grouped: false, activatable: false }
});
const cell = cva({
	base: 'relative flex min-w-0 items-center overflow-hidden border-neutral-muted text-[color:var(--table-cell-ink,inherit)] outline-none',
	variants: {
		density: {
			compact: 'min-h-row-sm px-sm py-xs',
			normal: 'min-h-row-md p-md',
			comfortable: 'min-h-row-lg p-lg'
		},
		align: {
			start: 'justify-start text-left',
			center: 'justify-center text-center',
			end: 'justify-end text-right'
		},
		pinned: { true: 'z-10 bg-[color:var(--table-fill,var(--color-surface))]', false: '' },
		focused: {
			true: 'z-20 ring-2 ring-inset ring-selected/70',
			false: ''
		},
		editing: { true: 'overflow-visible p-0 ring-1 ring-inset ring-primary', false: '' },
		// In a group row the grouped cell's label runs on over the empty cells after it instead of
		// being cut at its column's width; an aggregated cell paints over it on the row's surface,
		// so a value is never written over.
		group: {
			label: 'z-[1] overflow-visible',
			aggregate: 'z-[2] bg-inherit',
			none: ''
		}
	},
	compoundVariants: [
		{ pinned: false, focused: true, class: 'bg-selected-muted/20' },
		// The tint is translucent: as a background it would replace the surface, and what scrolls
		// under a pinned cell would show through. Laid over the surface, under the content.
		{
			pinned: true,
			focused: true,
			class:
				'before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:bg-selected-muted/20'
		}
	],
	defaultVariants: {
		density: 'normal',
		align: 'start',
		pinned: false,
		focused: false,
		editing: false
	}
});
const cellContent = cva({ base: 'min-w-0 truncate' });
const selectionCell = cva({ base: 'p-0' });
const selectionCheckboxRoot = cva({ base: 'h-full w-full' });
const selectionCheckboxContainer = cva({ base: '!h-full !w-full' });
const selectionCheckboxControl = cva({
	base: '!h-full !w-full !min-h-0 !rounded-none focus:ring-inset focus:ring-offset-0'
});
const selectionCheckboxIndicator = cva({ base: '!size-4 !rounded-sm' });
// The row grip fills its cell, so the whole cell drags; a dragged row dims (reorderList's
// `data-dnd-dragging`) while the drop line shows where it lands.
const rowDragCell = cva({ base: 'p-0' });
const rowDragHandle = cva({
	base: 'grid h-full w-full cursor-grab touch-none place-items-center text-neutral/70 outline-none transition-colors hover:text-neutral focus-visible:text-primary-readable focus-visible:ring-2 focus-visible:ring-focus/50 focus-visible:ring-inset active:cursor-grabbing disabled:cursor-default disabled:text-neutral/45'
});
const actionsCell = cva({ base: 'p-0 [&>*]:h-full [&>*]:w-full [&>*]:rounded-none' });
const detailRow = cva({
	base: 'grid min-w-full border-b border-neutral-muted bg-surface-raised/50'
});
const detailCell = cva({
	base: 'min-w-0 overflow-hidden',
	variants: {
		density: {
			compact: 'px-layout-lg py-md',
			normal: 'px-layout-lg py-lg',
			comfortable: 'px-layout-xl py-xl'
		}
	},
	defaultVariants: { density: 'normal' }
});
const spacer = cva({ base: 'pointer-events-none grid border-0' });
const expander = cva({ base: 'mr-xs shrink-0' });
const groupValue = cva({
	base: '',
	variants: {
		spill: { true: 'shrink-0 whitespace-nowrap', false: 'min-w-0 truncate' }
	},
	defaultVariants: { spill: false }
});
const groupCount = cva({
	base: 'ml-xs shrink-0 whitespace-nowrap text-xs font-normal text-neutral/70'
});
const pinnedBoundary = cva({
	base: 'after:pointer-events-none after:absolute after:inset-y-0 after:w-px after:bg-neutral-muted',
	variants: {
		side: {
			left: 'after:end-0 after:shadow-[2px_0_4px_color-mix(in_oklab,var(--color-neutral)_10%,transparent)] rtl:after:shadow-[-2px_0_4px_color-mix(in_oklab,var(--color-neutral)_10%,transparent)]',
			right:
				'after:start-0 after:shadow-[-2px_0_4px_color-mix(in_oklab,var(--color-neutral)_10%,transparent)] rtl:after:shadow-[2px_0_4px_color-mix(in_oklab,var(--color-neutral)_10%,transparent)]',
			none: 'after:hidden'
		}
	},
	defaultVariants: { side: 'none' }
});
const editor = cva({ base: 'relative grid h-full w-full min-w-0 items-center' });
// No gap: a field with a label keeps its (visually hidden) label row, and the field's gap
// beside it would make the cell taller than the row while it edits.
const editorField = cva({ base: 'w-full min-w-0 gap-0' });
const editorInput = cva({ base: 'h-auto min-w-0 rounded-none text-sm' });
// The padding matches the cell's, so the value does not move when editing starts. A field action
// (the date picker's calendar button) pulls itself into the field's own `px-lg` padding with a
// negative margin; here it pulls back by the cell padding instead, or it would overflow the cell.
const editorInputContainer = cva({
	base: 'w-full rounded-none border-0 bg-transparent shadow-none transition-none focus-within:ring-0',
	variants: {
		density: {
			compact:
				'min-h-row-sm px-sm py-xs [&>button:first-child]:-ml-sm [&>button:last-child]:-mr-sm',
			normal: 'min-h-row-md p-md [&>button:first-child]:-ml-md [&>button:last-child]:-mr-md',
			comfortable: 'min-h-row-lg p-lg [&>button:first-child]:-ml-lg [&>button:last-child]:-mr-lg'
		}
	},
	defaultVariants: { density: 'normal' }
});
const editorSwitchContainer = cva({ base: 'justify-center' });
// The cell already carries its column header, so the editor's `label` is its accessible name
// only: rendered for assistive technology, kept out of the cell's layout.
const editorFieldLabel = cva({ base: 'sr-only' });
const editorError = cva({
	base: 'absolute top-full left-0 z-50 mt-xs rounded-sm bg-danger px-md py-xs text-xs text-danger-contrast shadow'
});
// The filter fields of a text, number, date or custom filter sit above the menu rows, in a strip
// drawn like the Menu's own search field (row height, leading icon, translucent divider below).
// Option filters (select, multi-select, boolean) are menu rows of the Filter submenu instead.
const filterPanel = cva({
	base: 'w-full border-b border-neutral/15',
	variants: {
		layout: {
			field: 'flex h-control-md items-center gap-md px-md',
			fields: 'grid grid-cols-2 gap-sm p-sm',
			custom: 'grid gap-sm p-sm'
		}
	},
	defaultVariants: { layout: 'field' }
});
const filterIcon = cva({ base: 'size-4 shrink-0 opacity-50' });
const filterInput = cva({
	base: 'w-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-neutral/70 disabled:opacity-50'
});
const stateRow = cva({ base: 'grid min-h-40' });
const stateCell = cva({ base: 'relative grid min-w-0' });
const stateContent = cva({
	base: 'sticky start-0 grid w-[100cqw] place-items-center p-layout-md text-center'
});
const skeletonList = cva({ base: 'grid w-full max-w-3xl gap-lg' });
const skeletonBar = cva({ base: 'h-row-sm w-full' });
const footer = cva({ base: 'flex flex-wrap items-center justify-between gap-lg' });
const summary = cva({ base: 'text-sm text-neutral/70' });

export const dataTableTheme = {
	root,
	toolbar,
	toolbarGroup,
	search,
	viewport,
	scrollArea,
	virtualTable,
	caption,
	header,
	headerRow,
	headerCell,
	headerContent,
	headerButton,
	headerLabel,
	headerActions,
	headerMenuPanel,
	headerMenuButton,
	dragHandle,
	dragThumb,
	resizeHandle,
	body,
	row,
	cell,
	cellContent,
	selectionCell,
	selectionCheckboxRoot,
	selectionCheckboxContainer,
	selectionCheckboxControl,
	selectionCheckboxIndicator,
	rowDragCell,
	rowDragHandle,
	actionsCell,
	detailRow,
	detailCell,
	spacer,
	expander,
	groupValue,
	groupCount,
	pinnedBoundary,
	editor,
	editorField,
	editorInput,
	editorInputContainer,
	editorSwitchContainer,
	editorFieldLabel,
	editorError,
	filterPanel,
	filterIcon,
	filterInput,
	stateRow,
	stateCell,
	stateContent,
	skeletonList,
	skeletonBar,
	footer,
	summary
};

export type DataTableTheme = typeof dataTableTheme;
export type DataTableThemeProps = InferComponentTheme<DataTableTheme>;
export const setDataTableTheme = setComponentTheme<DataTableTheme>('data-table');
export const useDataTableTheme = useComponentTheme<DataTableTheme>('data-table', dataTableTheme);
export type DataTableClasses = ReturnType<typeof useDataTableTheme>;
