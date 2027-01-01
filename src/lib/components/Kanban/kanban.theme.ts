import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';
import { cva, type InferComponentTheme } from '$lib/utils/cva/index.js';

// Vega-quiet board: columns are soft elevated surfaces, cards one surface step
// above, the drop indicator comes from useDndList. Column color accents render
// as a small dot next to the title (driven by data-color on the column).
// The board scrolls on x, which makes it clip on y too, so `p-xs` keeps the ring and elevation
// shadow of the outermost columns inside the scroll container instead of cropping them.
const defaultKanban = cva({
	base: 'w-full gap-xl overflow-x-auto p-xs scrollbar-none',
	variants: {
		lanes: {
			true: 'flex items-start',
			false:
				'grid grid-flow-col auto-cols-[minmax(min(100%,var(--kanban-column-min,17rem)),var(--kanban-column-max,1fr))] items-stretch'
		},
		scrollFade: { true: 'scroll-fade-x', false: '' },
		bleed: {
			true: 'w-[calc(100%+var(--kanban-bleed-start)+var(--kanban-bleed-end))] -ms-(--kanban-bleed-start) -me-(--kanban-bleed-end) ps-(--kanban-bleed-start) pe-(--kanban-bleed-end) scroll-ps-(--kanban-bleed-start) scroll-pe-(--kanban-bleed-end)',
			false: ''
		}
	},
	defaultVariants: { lanes: false, scrollFade: false }
});

const defaultKanbanColumn = cva({
	base: 'bg-surface-raised ring-neutral-muted flex max-h-full w-full flex-col rounded-lg ring-1'
});

const defaultKanbanColumnHeader = cva({
	base: 'flex items-center gap-md',
	variants: {
		sortable: {
			true: 'cursor-grab',
			false: ''
		},
		density: {
			compact: 'px-md py-md',
			normal: 'px-lg py-md',
			comfortable: 'px-xl py-lg'
		}
	},
	defaultVariants: {
		sortable: false,
		density: 'normal'
	}
});

const defaultKanbanColumnDot = cva({
	base: 'bg-color size-2 shrink-0 rounded-full'
});

const defaultKanbanColumnTitle = cva({
	base: 'text-neutral flex-1 truncate text-sm font-medium'
});

const defaultKanbanCount = cva({
	base: 'text-neutral/70 bg-neutral-muted rounded-full px-sm py-micro text-xs tabular-nums'
});

const defaultKanbanList = cva({
	// data-dnd-over comes from useDndList when an accepted drag hovers the list.
	// pt keeps the first card's ring/shadow clear of the scroll container edge.
	base: 'flex min-h-row-lg flex-1 flex-col overflow-y-auto scrollbar-none rounded-b-lg transition-colors data-[dnd-over=true]:bg-primary/5',
	variants: {
		density: {
			compact: 'gap-xs p-sm pt-xs',
			normal: 'gap-sm p-md pt-xs',
			comfortable: 'gap-md p-md pt-sm'
		}
	},
	defaultVariants: {
		density: 'normal'
	}
});

const defaultKanbanCard = cva({
	base: 'bg-surface-floating ring-neutral-muted rounded-md text-sm lift-1 ring-1 select-none',
	variants: {
		density: {
			compact: 'px-md py-sm',
			normal: 'px-lg py-md',
			comfortable: 'px-xl py-lg'
		},
		handle: {
			// With a grip handle the card body is not the drag activator.
			true: 'flex items-start gap-md',
			false: 'cursor-grab'
		},
		// A card in `selection` rings in the selected state role.
		selected: {
			true: 'ring-2 ring-selected',
			false: ''
		}
	},
	defaultVariants: {
		density: 'normal',
		handle: false,
		selected: false
	}
});

const defaultKanbanCardTitle = cva({
	base: 'text-neutral font-medium leading-normal'
});

const defaultKanbanCardDescription = cva({
	base: 'text-neutral/70 mt-micro text-xs leading-normal',
	variants: { clamp: { true: 'line-clamp-(--kanban-description-lines)', false: '' } }
});

const defaultKanbanEmpty = cva({
	base: 'text-neutral/70 px-md py-xl text-center text-xs'
});

// Rendered below the card list (columnFooter snippet / the `footer` param of
// the column snippet).
const defaultKanbanFooter = cva({
	base: '',
	variants: {
		density: {
			compact: 'p-sm pt-xs',
			normal: 'p-md pt-xs',
			comfortable: 'p-md pt-sm'
		}
	},
	defaultVariants: {
		density: 'normal'
	}
});

// Per-card wrapper (the dnd row). `dragging` marks the dimmed placeholder (and, during a
// multiple-selection drag, the cards carried along). `focusable` is set with `keyboard` or a
// selection mode, where the wrapper is the focused option. `selected` rings a custom card (the
// default card rings itself through the card part).
const defaultKanbanCardWrapper = cva({
	base: '',
	variants: {
		dragging: {
			true: 'opacity-40',
			false: ''
		},
		focusable: {
			true: 'rounded-md outline-none focus-visible:ring-2 focus-visible:ring-focus/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
			false: ''
		},
		selected: {
			true: '',
			false: ''
		},
		custom: {
			true: '',
			false: ''
		}
	},
	compoundVariants: [{ selected: true, custom: true, class: 'rounded-md ring-2 ring-selected' }],
	defaultVariants: {
		dragging: false,
		focusable: false,
		selected: false,
		custom: false
	}
});

// The swimlane grid: column tracks shared by the header row, every lane row and the footer row
// (each a subgrid). Track widths come from `--kanban-column-min` / `--kanban-column-max`.
const defaultKanbanLanes = cva({
	base: 'grid flex-1 items-start gap-x-xl gap-y-md'
});

// The shared column header row of a board with lanes; it sticks to the top of the board when
// the board scrolls vertically.
const defaultKanbanHeaderRow = cva({
	base: 'sticky top-0 z-10 col-span-full grid grid-cols-subgrid items-start'
});

// A lane: its header row across the board, then the row of its cells.
const defaultKanbanLaneHeader = cva({
	base: 'col-span-full flex min-w-0 items-center pt-sm'
});

// The default lane toggle; it stays at the inline start while the board scrolls sideways.
const defaultKanbanLaneToggle = cva({
	base: 'state-layer sticky start-0 inline-flex cursor-pointer items-center gap-sm rounded-md px-sm py-xs text-sm font-medium text-neutral outline-none focus-visible:ring-2 focus-visible:ring-focus/50'
});

const defaultKanbanLaneChevron = cva({
	base: 'size-4 shrink-0 text-neutral/70 transition-transform motion-reduce:transition-none',
	variants: {
		open: {
			true: '',
			false: '-rotate-90 rtl:rotate-90'
		}
	},
	defaultVariants: {
		open: true
	}
});

const defaultKanbanLaneRow = cva({
	base: 'col-span-full grid grid-cols-subgrid items-stretch'
});

// Per-column wrapper (the dnd row of the board). `dragging` marks the dimmed
// placeholder while a column is dragged.
// Column widths belong to the shared grid tracks, including inside the swimlane subgrids.
const defaultKanbanColumnWrapper = cva({
	base: 'min-w-0 min-h-0',
	variants: {
		dragging: {
			true: 'opacity-40',
			false: ''
		}
	},
	defaultVariants: {
		dragging: false
	}
});

// The grip rendered by the DEFAULT card when cardHandle is on.
const defaultKanbanCardHandle = cva({
	base: 'text-neutral/70 hover:text-neutral mt-micro inline-flex shrink-0 cursor-grab touch-none items-center justify-center'
});

const defaultFrame = cva({ base: 'relative w-full min-w-0 has-[>.h-full]:h-full' });
const defaultScrollButton = cva({
	base: 'state-layer bg-surface-floating text-neutral raised-1 focus-visible:ring-focus/50 absolute z-10 inline-flex h-control-lg aspect-square -translate-y-1/2 cursor-pointer items-center justify-center rounded-full focus-visible:ring-2 focus-visible:outline-none',
	variants: {
		side: {
			previous: 'start-[calc(var(--space-sm)-var(--kanban-bleed-start))]',
			next: 'end-[calc(var(--space-sm)-var(--kanban-bleed-end))]'
		}
	}
});

export const kanbanTheme = {
	frame: defaultFrame,
	scrollButton: defaultScrollButton,
	root: defaultKanban,
	column: defaultKanbanColumn,
	columnWrapper: defaultKanbanColumnWrapper,
	columnHeader: defaultKanbanColumnHeader,
	columnDot: defaultKanbanColumnDot,
	columnTitle: defaultKanbanColumnTitle,
	count: defaultKanbanCount,
	list: defaultKanbanList,
	card: defaultKanbanCard,
	cardWrapper: defaultKanbanCardWrapper,
	cardHandle: defaultKanbanCardHandle,
	cardTitle: defaultKanbanCardTitle,
	cardDescription: defaultKanbanCardDescription,
	empty: defaultKanbanEmpty,
	footer: defaultKanbanFooter,
	lanes: defaultKanbanLanes,
	headerRow: defaultKanbanHeaderRow,
	laneHeader: defaultKanbanLaneHeader,
	laneToggle: defaultKanbanLaneToggle,
	laneChevron: defaultKanbanLaneChevron,
	laneRow: defaultKanbanLaneRow
};

export type KanbanTheme = typeof kanbanTheme;
export type KanbanThemeProps = InferComponentTheme<KanbanTheme>;
export const setKanbanTheme = setComponentTheme<KanbanTheme>('kanban');
export const useKanbanTheme = useComponentTheme<KanbanTheme>('kanban', kanbanTheme);
