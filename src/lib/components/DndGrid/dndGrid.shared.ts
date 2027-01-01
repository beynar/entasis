// What the grid, its gestures, its group and its tools all need to know about an item.
import type { DndGridEngineOptions, DndGridItem, DndGridRect } from './dndGrid.engine.js';
import type { DndGridProps } from './dndGrid.props.js';

type AnyProps = DndGridProps<DndGridItem>;

export const ITEM_A = 'data-dnd-grid-item';

/** What each arrow key points at, in columns and rows. */
export const DIRS: Record<string, [number, number]> = {
	ArrowUp: [0, -1],
	ArrowDown: [0, 1],
	ArrowLeft: [-1, 0],
	ArrowRight: [1, 0]
};

export const rectOf = ({ x, y, w, h }: DndGridRect): DndGridRect => ({ x, y, w, h });
/** A rectangle as text, to tell two apart. */
export const rk = ({ x, y, w, h }: DndGridRect) => `${x},${y},${w},${h}`;
export const byId = <I extends DndGridItem>(l: readonly I[], id: string | null | undefined) =>
	id == null ? undefined : l.find((e) => e.id === id);

/** Whether an item may be dragged or resized, by its own word, then the grid's. */
export const allow = (p: AnyProps, i: DndGridItem, k: 'draggable' | 'resizable') =>
	!p.readOnly && !i.static && (i[k] ?? p[k] ?? true);
export const maxRowsOf = (p: AnyProps) =>
	p.maxRows !== undefined && p.maxRows > 0 ? Math.floor(p.maxRows) : Infinity;
export const engineOptions = (p: AnyProps, columns: number) => {
	const collision = p.collision ?? 'push';
	return {
		columns,
		collision,
		compact: collision === 'overlap' ? 'none' : (p.compact ?? 'vertical'),
		maxRows: maxRowsOf(p)
	} satisfies DndGridEngineOptions;
};

/** The item of this grid an event happened on, not one of a grid inside it. */
export const itemElOf = (
	root: HTMLElement | null,
	target: EventTarget | null
): HTMLElement | null => {
	if (!root || !(target instanceof Element)) return null;
	const el = target.closest<HTMLElement>(`[${ITEM_A}]`);
	return el && el.closest('[data-dnd-grid]') === root ? el : null;
};
