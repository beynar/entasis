import {
	cva,
	setComponentTheme,
	useComponentTheme,
	type InferComponentTheme
} from '$lib/utils/cva/index.js';

const b = (base: string) => cva({ base });
const nwse = 'size-4 cursor-nwse-resize rtl:cursor-nesw-resize';
const nesw = 'size-4 cursor-nesw-resize rtl:cursor-nwse-resize';
const h = 'hidden';

const defaultDndGrid = b(
	'relative w-full min-w-0 @container/dnd-grid [overflow-anchor:none] data-[interacting]:select-none'
);

const defaultDndGridCanvas = b('relative w-full min-w-0');

const defaultDndGridItem = cva({
	base: 'group/dg absolute min-w-0 outline-none focus-visible:ring-2 focus-visible:ring-focus/50',
	variants: {
		variant: {
			surface: 'bg-surface-raised ring-neutral-muted rounded-lg ring-1 lift-1',
			plain: 'rounded-lg'
		},
		animated: {
			true: 'transition-[inset-inline-start,left,top,width,height,box-shadow] duration-normal ease-standard motion-reduce:transition-none'
		},
		draggable: { true: 'cursor-grab' },
		dragging: { true: 'z-30 cursor-grabbing lift-4 transition-none! will-change-[left,top]' },
		resizing: { true: 'z-30 lift-3 transition-none!' },
		grabbed: { true: 'z-20 ring-2 ring-color lift-3' }
	},
	defaultVariants: { variant: 'surface', animated: true }
});

const defaultDndGridContent = b(
	'size-full min-w-0 overflow-hidden rounded-[inherit] @container/dnd-grid-item'
);

const defaultDndGridLabel = cva({
	base: 'text-neutral flex size-full items-start text-sm font-medium',
	variants: { density: { compact: 'p-sm', normal: 'p-md', comfortable: 'p-lg' } },
	defaultVariants: { density: 'normal' }
});

const defaultDndGridPlaceholder = cva({
	base: 'pointer-events-none absolute z-10 rounded-lg border-2 border-dashed border-color/50 bg-color/10',
	variants: {
		animated: {
			true: 'transition-[inset-inline-start,top,width,height] duration-fast ease-standard motion-reduce:transition-none'
		}
	},
	defaultVariants: { animated: true }
});

const defaultDndGridGuides = cva({
	base: 'pointer-events-none absolute inset-0',
	variants: {
		variant: {
			cells: 'grid',
			lines: 'overflow-hidden text-neutral-muted',
			dots: 'overflow-hidden text-neutral-muted'
		}
	},
	defaultVariants: { variant: 'cells' }
});
const defaultDndGridGuide = b('bg-neutral/5 rounded-md');

const defaultDndGridHandle = cva({
	base: "absolute z-10 touch-none pointer-coarse:after:content-[''] pointer-coarse:after:absolute pointer-coarse:after:-inset-3",
	variants: {
		handle: {
			top: 'inset-x-3 -top-1 h-2 cursor-ns-resize',
			bottom: 'inset-x-3 -bottom-1 h-2 cursor-ns-resize',
			start: 'inset-y-3 -start-1 w-2 cursor-ew-resize',
			end: 'inset-y-3 -end-1 w-2 cursor-ew-resize',
			'top-start': `-top-1 -start-1 ${nwse}`,
			'top-end': `-top-1 -end-1 ${nesw}`,
			'bottom-start': `-bottom-1 -start-1 ${nesw}`,
			'bottom-end': `-bottom-1 -end-1 ${nwse}`
		}
	},
	defaultVariants: { handle: 'bottom-end' }
});

const defaultDndGridHandleMark = cva({
	base: 'border-neutral/40 pointer-events-none absolute size-2 opacity-0 transition-opacity duration-fast group-hover/dg:opacity-100 group-focus-within/dg:opacity-100 group-data-[resizing]/dg:opacity-100 pointer-coarse:opacity-100',
	variants: {
		handle: {
			top: h,
			bottom: h,
			start: h,
			end: h,
			'top-start': 'start-1 top-1 rounded-ss-sm border-s-2 border-t-2',
			'top-end': 'end-1 top-1 rounded-se-sm border-e-2 border-t-2',
			'bottom-start': 'start-1 bottom-1 rounded-es-sm border-s-2 border-b-2',
			'bottom-end': 'end-1 bottom-1 rounded-ee-sm border-e-2 border-b-2'
		}
	},
	defaultVariants: { handle: 'bottom-end' }
});

const defaultDndGridDragHandle = b(
	'text-neutral/70 hover:text-neutral inline-flex shrink-0 cursor-grab touch-none items-center justify-center rounded-sm active:cursor-grabbing'
);

const defaultDndGridEmpty = b(
	'text-neutral/70 border-neutral-muted pointer-events-none absolute inset-0 flex items-center justify-center rounded-lg border border-dashed text-sm'
);

export const dndGridTheme = {
	root: defaultDndGrid,
	canvas: defaultDndGridCanvas,
	item: defaultDndGridItem,
	content: defaultDndGridContent,
	label: defaultDndGridLabel,
	placeholder: defaultDndGridPlaceholder,
	guides: defaultDndGridGuides,
	guide: defaultDndGridGuide,
	handle: defaultDndGridHandle,
	handleMark: defaultDndGridHandleMark,
	dragHandle: defaultDndGridDragHandle,
	empty: defaultDndGridEmpty
};

export type DndGridTheme = typeof dndGridTheme;
export type DndGridThemeProps = InferComponentTheme<DndGridTheme>;
export const setDndGridTheme = setComponentTheme<DndGridTheme>('dnd-grid');
export const useDndGridTheme = useComponentTheme<DndGridTheme>('dnd-grid', dndGridTheme);
