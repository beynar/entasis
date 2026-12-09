// How a DndGrid appears to AI agents: `read_grid_layout`, then `place_grid_item`, held to what a
// drag or a resize is held to (static items, `draggable`, `resizable`, bounds, constraints,
// collisions).

import { watchWebMCPTool, type WebMCPExpose } from '$lib/utils/webmcp/webmcp.exposure.svelte.js';
import { exposureOf, toolOptions, toolText } from '$lib/utils/webmcp/webmcp.registry.js';
import type { WebMCPToolProp } from '$lib/utils/webmcp/webmcp.types.js';
import {
	constrainPosition,
	placeItem as enginePlaceItem,
	type DndGridHandle,
	type DndGridItem,
	type DndGridRect
} from './dndGrid.engine.js';
import { resizeRect } from './dndGrid.resize.js';
import type { DndGridProps } from './dndGrid.props.js';

export type DndGridToolSource = {
	readonly tool: WebMCPToolProp | undefined;
	readonly root?: HTMLElement | null;
	readonly props: DndGridProps<DndGridItem>;
	readonly label: string;
	readonly layout: readonly DndGridItem[];
	readonly columns: number;
	readonly rowHeight: number;
	readonly gap: number;
	readonly commit: (next: DndGridItem[], reason: 'move' | 'resize', id: string) => void;
};

type PlaceInput = { id?: unknown; x?: unknown; y?: unknown; w?: unknown; h?: unknown };

const whole = (value: unknown) =>
	typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : undefined;
const handleFor = (dw: number, dh: number): DndGridHandle =>
	!dw && dh ? 'bottom' : !dh && dw ? 'end' : 'bottom-end';
const allow = (p: DndGridProps<DndGridItem>, i: DndGridItem, k: 'draggable' | 'resizable') =>
	!p.readOnly && !i.static && (i[k] ?? p[k] ?? true);
const maxRowsOf = (p: DndGridProps<DndGridItem>) =>
	p.maxRows !== undefined && p.maxRows > 0 ? Math.floor(p.maxRows) : Infinity;

function placeItem(source: DndGridToolSource, input: PlaceInput) {
	const layout = source.layout;
	const p = source.props;
	const item = layout.find((entry) => !entry.hidden && entry.id === input.id);
	if (!item) {
		return {
			status: 'invalid',
			message: `No item "${String(input.id)}" in the grid: call read_grid_layout for the current ids.`
		};
	}
	const rect = { x: whole(input.x), y: whole(input.y), w: whole(input.w), h: whole(input.h) };
	if (Object.values(rect).every((value) => value === undefined)) {
		return { status: 'invalid', message: 'Give a new x and y, a new w and h, or both.' };
	}
	const moving =
		(rect.x !== undefined && rect.x !== item.x) || (rect.y !== undefined && rect.y !== item.y);
	const resizing =
		(rect.w !== undefined && rect.w !== item.w) || (rect.h !== undefined && rect.h !== item.h);
	if (moving && !allow(p, item, 'draggable')) {
		return { status: 'refused', message: 'This item cannot be moved.' };
	}
	if (resizing && !allow(p, item, 'resizable')) {
		return { status: 'refused', message: 'This item cannot be resized.' };
	}
	const columns = source.columns;
	const maxRows = maxRowsOf(p);
	const gap = source.gap;
	const rowHeight = Math.max(1, source.rowHeight);
	const columnWidth = source.root
		? Math.max(0, (source.root.clientWidth - (columns - 1) * gap) / columns)
		: 0;
	const context = { columns, maxRows, columnWidth, rowHeight, gap, layout };
	const constraints = p.constraints ?? [];
	const dw = (rect.w ?? item.w) - item.w;
	const dh = (rect.h ?? item.h) - item.h;
	const origin = moving
		? { x: Math.max(0, rect.x ?? item.x), y: Math.max(0, rect.y ?? item.y), w: item.w, h: item.h }
		: item;
	const size = resizing
		? resizeRect(item, origin, handleFor(dw, dh), dw, dh, constraints, context)
		: item;
	const place = moving
		? constrainPosition(
				{ ...item, w: size.w, h: size.h },
				{ x: rect.x ?? item.x, y: rect.y ?? item.y },
				constraints,
				context
			)
		: item;
	const collision = p.collision ?? 'push';
	const next = enginePlaceItem(
		layout,
		item.id,
		{ x: place.x, y: place.y, w: size.w, h: size.h },
		{
			columns,
			collision,
			compact: collision === 'overlap' ? 'none' : (p.compact ?? 'vertical'),
			maxRows
		}
	);
	if (!next) {
		return {
			status: 'refused',
			message: `There is no room for it there (the grid has ${columns} columns${Number.isFinite(maxRows) ? ` and ${maxRows} rows` : ''}); try another place or size.`
		};
	}
	const placed = next.find((entry) => entry.id === item.id)!;
	const finalRect: DndGridRect = { x: placed.x, y: placed.y, w: placed.w, h: placed.h };
	if (next.some((entry, idx) => entry !== layout[idx])) {
		source.commit(next, resizing ? 'resize' : 'move', item.id);
	}
	const adjusted = (Object.keys(rect) as (keyof DndGridRect)[]).filter(
		(key) => rect[key] !== undefined && rect[key] !== finalRect[key]
	);
	return adjusted.length === 0
		? { status: 'done', id: item.id, ...finalRect }
		: {
				status: 'done',
				id: item.id,
				...finalRect,
				message: `The grid's bounds, sizes and packing adjusted ${adjusted
					.map((key) => `${key} (asked ${rect[key]}, now ${finalRect[key]})`)
					.join(', ')}.`
			};
}

export const expose: WebMCPExpose<DndGridToolSource> = (source, config) => {
	const exposure = () => ({
		exposedTo: exposureOf(source.tool, config),
		modal: config.surface
	});
	const stops = [
		watchWebMCPTool(() => {
			const p = source.props;
			const maxRows = maxRowsOf(p);
			return {
				name: 'read_grid_layout',
				description: `Reads the items of ${toolText(source.label) || 'the grid'}: each item's id, label and place in cells (x columns from the start, y rows from the top, w wide, h tall), and what it allows.`,
				inputSchema: { type: 'object', properties: {}, additionalProperties: false },
				annotations: { readOnlyHint: true, untrustedContentHint: true },
				execute: () => ({
					columns: source.columns,
					...(Number.isFinite(maxRows) ? { maxRows } : {}),
					items: source.layout
						.filter((item) => !item.hidden)
						.map((item) => ({
							id: item.id,
							label: item.label,
							x: item.x,
							y: item.y,
							w: item.w,
							h: item.h,
							...(item.minW !== undefined ? { minW: item.minW } : {}),
							...(item.maxW !== undefined ? { maxW: item.maxW } : {}),
							...(item.minH !== undefined ? { minH: item.minH } : {}),
							...(item.maxH !== undefined ? { maxH: item.maxH } : {}),
							movable: allow(p, item, 'draggable'),
							resizable: allow(p, item, 'resizable')
						}))
				})
			};
		}, exposure),
		watchWebMCPTool(() => {
			const p = source.props;
			if (p.readOnly) return null;
			const movable = source.layout.filter(
				(item) => !item.hidden && (allow(p, item, 'draggable') || allow(p, item, 'resizable'))
			);
			if (movable.length === 0) return null;
			const options = toolOptions(source.tool);
			return {
				name: options.name ?? 'place_grid_item',
				title: options.title,
				description:
					options.description ??
					`Moves an item of ${toolText(source.label) || 'the grid'} to a cell (x, y), resizes it (w, h), or both. Items it lands on are pushed or packed as when a person drags it. Read the layout first.`,
				inputSchema: {
					type: 'object',
					properties: {
						id: { type: 'string', enum: movable.map((item) => item.id) },
						x: { type: 'integer', minimum: 0, maximum: source.columns - 1 },
						y: { type: 'integer', minimum: 0 },
						w: { type: 'integer', minimum: 1, maximum: source.columns },
						h: { type: 'integer', minimum: 1 }
					},
					required: ['id'],
					additionalProperties: false
				},
				annotations: { consequentialHint: options.consequential ?? false },
				execute: (input: PlaceInput) => placeItem(source, input)
			};
		}, exposure)
	];
	return () => {
		for (const stop of stops) stop();
	};
};
