// DndGrid in real engines (Chromium and WebKit): pointer drags and resizes through synthetic
// pointer events, keyboard moves and resizes (mirrored right to left), drops from outside through
// synthetic native drag events, trades between grids of one group, and the imperative api. The
// harness is 600 px wide with 6 columns, a 10 px gap and 40 px rows: a cell step is 101.67 px
// across and 50 px down.
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import DndGridHarness from './DndGridHarness.test.svelte';
import { dndGridAspectRatio } from './dndGrid.engine.js';
import type { DndGridApi, DndGridConstraint, DndGridItem } from './dndGrid.props.js';

type Brief = {
	id: string;
	x: number;
	y: number;
	w: number;
	h: number;
	at?: Record<number, unknown>;
};

const STEP_X = (600 - 5 * 10) / 6 + 10;
const STEP_Y = 50;

const items = (): DndGridItem[] => [
	{ id: 'a', label: 'Alpha', x: 0, y: 0, w: 2, h: 2 },
	{ id: 'b', label: 'Bravo', x: 2, y: 0, w: 2, h: 2 },
	{ id: 'c', label: 'Charlie', x: 4, y: 0, w: 2, h: 1 }
];

const mount = (props: Record<string, unknown> = {}) =>
	render(DndGridHarness, { props: { initial: items(), ...props } });

const grid = (n = 0) => document.querySelectorAll<HTMLElement>('[data-dnd-grid]')[n];
const item = (id: string) => document.querySelector<HTMLElement>(`[data-dnd-grid-item="${id}"]`)!;
const read = (testid: string) =>
	JSON.parse(document.querySelector(`[data-testid="${testid}"]`)!.textContent!) as Brief[];
const layout = () => read('layout');
const placed = (id: string, source = layout()) => {
	const entry = source.find((candidate) => candidate.id === id);
	return entry && { x: entry.x, y: entry.y, w: entry.w, h: entry.h };
};
const reasons = () =>
	JSON.parse(document.querySelector('[data-testid="reasons"]')!.textContent!) as string[];
const announced = () => grid().querySelector('[role="status"]')?.textContent ?? '';
const focused = () => (document.activeElement as HTMLElement | null)?.dataset.dndGridItem;
const overlaps = (source: Brief[]) =>
	source.some((a, i) =>
		source.some(
			(b, j) => i < j && a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
		)
	);

const fire = (target: Element, type: string, x: number, y: number) =>
	target.dispatchEvent(
		new PointerEvent(type, {
			bubbles: true,
			cancelable: true,
			clientX: x,
			clientY: y,
			pointerId: 7,
			pointerType: 'mouse',
			isPrimary: true,
			button: 0,
			buttons: type === 'pointerup' ? 0 : 1
		})
	);

/** Presses at `from` on `target`, moves by `dx`/`dy` in a few steps, and releases. */
const drag = async (
	target: Element,
	dx: number,
	dy: number,
	{ release = true, root = grid() }: { release?: boolean; root?: Element } = {}
) => {
	const box = target.getBoundingClientRect();
	const x = box.left + Math.min(12, box.width / 2);
	const y = box.top + Math.min(12, box.height / 2);
	fire(target, 'pointerdown', x, y);
	for (let step = 1; step <= 6; step++) {
		fire(root, 'pointermove', x + (dx * step) / 6, y + (dy * step) / 6);
		await new Promise((resolve) => requestAnimationFrame(resolve));
	}
	await tick();
	if (release) fire(root, 'pointerup', x + dx, y + dy);
	await tick();
	return { x: x + dx, y: y + dy };
};

const press = async (...keys: string[]) => {
	for (const key of keys) await userEvent.keyboard(key);
};

describe('DndGrid rendering', () => {
	test('places items from the layout, in cells', async () => {
		mount();
		const root = grid().getBoundingClientRect();
		const b = item('b').getBoundingClientRect();
		expect(b.left - root.left).toBeCloseTo(2 * STEP_X, 0);
		expect(b.width).toBeCloseTo(2 * STEP_X - 10, 0);
		expect(b.height).toBe(2 * 40 + 10);
		expect(root.height).toBe(2 * 40 + 10);
		expect(grid().style.getPropertyValue('--dnd-grid-columns')).toBe('6');
	});

	test('the grid is one tab stop and the arrow keys move between items', async () => {
		mount();
		const stops = [...document.querySelectorAll('[data-dnd-grid-item]')].filter(
			(element) => element.getAttribute('tabindex') === '0'
		);
		expect(stops.map((element) => element.getAttribute('data-dnd-grid-item'))).toEqual(['a']);
		item('a').focus();
		await press('{ArrowRight}');
		expect(focused()).toBe('b');
		await press('{ArrowRight}');
		expect(focused()).toBe('c');
		await press('{Home}');
		expect(focused()).toBe('a');
		await press('{End}');
		expect(focused()).toBe('c');
		expect(item('c').getAttribute('tabindex')).toBe('0');
		expect(item('a').getAttribute('tabindex')).toBe('-1');
	});
});

describe('DndGrid pointer gestures', () => {
	test('a drag moves the item, pushes what it lands on, and reports once', async () => {
		const onDragStart = vi.fn();
		const onDragEnd = vi.fn();
		const onValueChange = vi.fn();
		mount({ onDragStart, onDragEnd, onValueChange });
		await drag(item('a'), 2 * STEP_X, 0, { release: false });
		expect(grid().querySelector('[data-dnd-grid-placeholder]')).not.toBeNull();
		expect(item('a').hasAttribute('data-dragging')).toBe(true);
		expect(onValueChange).not.toHaveBeenCalled();
		fire(grid(), 'pointerup', 0, 0);
		await expect.poll(() => placed('a')).toEqual({ x: 2, y: 0, w: 2, h: 2 });
		expect(overlaps(layout())).toBe(false);
		expect(onDragStart).toHaveBeenCalledTimes(1);
		expect(onDragEnd).toHaveBeenCalledWith(
			expect.objectContaining({ dropped: true, source: 'pointer' })
		);
		expect(onValueChange).toHaveBeenCalledTimes(1);
		expect(reasons()).toEqual(['move']);
		expect(grid().querySelector('[data-dnd-grid-placeholder]')).toBeNull();
	});

	test('Escape cancels a drag and leaves the layout alone', async () => {
		const onDragEnd = vi.fn();
		mount({ onDragEnd });
		await drag(item('a'), 2 * STEP_X, STEP_Y, { release: false });
		await press('{Escape}');
		fire(grid(), 'pointerup', 0, 0);
		await tick();
		expect(placed('a')).toEqual({ x: 0, y: 0, w: 2, h: 2 });
		expect(reasons()).toEqual([]);
		expect(onDragEnd).toHaveBeenCalledWith(expect.objectContaining({ dropped: false }));
	});

	test('a press on a control inside an item does not drag it', async () => {
		mount({ item: undefined });
		const button = document.createElement('button');
		item('a').append(button);
		await drag(button, 2 * STEP_X, 0);
		expect(placed('a')).toEqual({ x: 0, y: 0, w: 2, h: 2 });
		button.remove();
	});

	test('the corner handle resizes, snapping to cells and bounded by maxW', async () => {
		const onResizeEnd = vi.fn();
		render(DndGridHarness, {
			props: {
				initial: [{ id: 'a', label: 'Alpha', x: 0, y: 0, w: 2, h: 2, maxW: 3 }],
				onResizeEnd
			}
		});
		const handle = item('a').querySelector('[data-dnd-grid-resize-handle="bottom-end"]')!;
		await drag(handle, 3 * STEP_X, STEP_Y);
		await expect.poll(() => placed('a')).toEqual({ x: 0, y: 0, w: 3, h: 3 });
		expect(reasons()).toEqual(['resize']);
		expect(onResizeEnd).toHaveBeenCalledWith(
			expect.objectContaining({ handle: 'bottom-end', dropped: true })
		);
	});

	test('the start handle moves the origin and keeps the end edge', async () => {
		render(DndGridHarness, {
			props: {
				initial: [{ id: 'a', label: 'Alpha', x: 3, y: 0, w: 2, h: 1 }],
				resizeHandles: ['start']
			}
		});
		const handle = item('a').querySelector('[data-dnd-grid-resize-handle="start"]')!;
		await drag(handle, -2 * STEP_X, 0);
		await expect.poll(() => placed('a')).toEqual({ x: 1, y: 0, w: 4, h: 1 });
	});

	test('live pointer resize stays clamped to grid bounds and min/max cell constraints', async () => {
		render(DndGridHarness, {
			props: {
				initial: [
					{ id: 'a', label: 'Alpha', x: 2, y: 0, w: 2, h: 2, minW: 2, maxW: 3, minH: 2, maxH: 3 }
				],
				maxRows: 3,
				resizeHandles: ['bottom-end', 'start']
			}
		});
		const root = grid().getBoundingClientRect();
		const endHandle = item('a').querySelector('[data-dnd-grid-resize-handle="bottom-end"]')!;
		// Pull far past maxW=3, grid right edge, and maxH=3 / maxRows=3.
		await drag(endHandle, 6 * STEP_X, 6 * STEP_Y, { release: false });
		let box = item('a').getBoundingClientRect();
		expect(box.right).toBeLessThanOrEqual(root.right + 1);
		expect(box.width).toBeCloseTo(3 * STEP_X - 10, 0);
		expect(box.height).toBeCloseTo(3 * STEP_Y - 10, 0);
		fire(grid(), 'pointerup', 0, 0);
		await tick();

		// Try shrinking below minW=2 and minH=2.
		await drag(endHandle, -4 * STEP_X, -4 * STEP_Y, { release: false });
		box = item('a').getBoundingClientRect();
		expect(box.width).toBeCloseTo(2 * STEP_X - 10, 0);
		expect(box.height).toBeCloseTo(2 * STEP_Y - 10, 0);
		fire(grid(), 'pointerup', 0, 0);
		await tick();

		// Dragging start handle far left clamps to maxW=3 and never crosses the grid's left edge.
		const startHandle = item('a').querySelector('[data-dnd-grid-resize-handle="start"]')!;
		await drag(startHandle, -5 * STEP_X, 0, { release: false });
		box = item('a').getBoundingClientRect();
		expect(box.left).toBeGreaterThanOrEqual(root.left - 1);
		expect(box.width).toBeCloseTo(3 * STEP_X - 10, 0);
		fire(grid(), 'pointerup', 0, 0);
		await tick();
	});

	test('live pointer resize stops at the grid edge and at blocking neighbors', async () => {
		render(DndGridHarness, {
			props: {
				initial: [
					{ id: 'a', label: 'Alpha', x: 1, y: 0, w: 1, h: 1 },
					{ id: 's', label: 'Wall', x: 4, y: 0, w: 2, h: 1, static: true }
				],
				collision: 'block',
				compact: 'none',
				resizeHandles: ['end']
			}
		});
		const handle = item('a').querySelector('[data-dnd-grid-resize-handle="end"]')!;
		const wall = item('s').getBoundingClientRect();
		// Pull far past the static neighbor at x=4 and past the grid edge.
		await drag(handle, 8 * STEP_X, 0, { release: false });
		const box = item('a').getBoundingClientRect();
		expect(box.right).toBeLessThanOrEqual(wall.left + 1);
		expect(box.width).toBeCloseTo(3 * STEP_X - 10, 0);
		fire(grid(), 'pointerup', 0, 0);
		await expect.poll(() => placed('a')).toEqual({ x: 1, y: 0, w: 3, h: 1 });
	});

	test('live pointer and keyboard resize snap to accepted discrete sizes and never draw intermediate boxes', async () => {
		const widths = [3, 6, 12];
		const heights = [2, 3, 5];
		const snap = (v: number, allowed: readonly number[]) =>
			allowed.reduce((best, n) => (Math.abs(n - v) < Math.abs(best - v) ? n : best), allowed[0]);
		const discrete: DndGridConstraint = {
			name: 'discrete',
			size: (_item, next) => ({ w: snap(next.w, widths), h: snap(next.h, heights) })
		};
		render(DndGridHarness, {
			props: {
				columns: 12,
				initial: [
					{ id: 'a', label: 'Tile', x: 0, y: 0, w: 3, h: 2, minW: 3, maxW: 12, minH: 2, maxH: 5 }
				],
				constraints: [discrete],
				resizeHandles: ['bottom-end']
			}
		});
		const stepX12 = (600 - 11 * 10) / 12 + 10;
		const root = grid().getBoundingClientRect();
		const handle = item('a').querySelector('[data-dnd-grid-resize-handle="bottom-end"]')!;
		const start = handle.getBoundingClientRect();
		const sx = start.left + Math.min(12, start.width / 2);
		const sy = start.top + Math.min(12, start.height / 2);
		const moveTo = async (dxCols: number, dyRows: number) => {
			fire(grid(), 'pointermove', sx + dxCols * stepX12, sy + dyRows * STEP_Y);
			await tick();
		};
		const expectMatchesPlaceholder = (wCols: number, hRows: number) => {
			const tile = item('a').getBoundingClientRect();
			const ph = grid().querySelector<HTMLElement>('[data-dnd-grid-placeholder]')!;
			const phBox = ph.getBoundingClientRect();
			expect(tile.width).toBeCloseTo(wCols * stepX12 - 10, 0);
			expect(tile.height).toBeCloseTo(hRows * STEP_Y - 10, 0);
			expect(tile.width).toBeCloseTo(phBox.width, 0);
			expect(tile.height).toBeCloseTo(phBox.height, 0);
			expect(tile.right).toBeLessThanOrEqual(root.right + 1);
		};

		// 4.4 cols / 2.4 rows: must stay drawn at 3x2, never 4.4x2.4.
		await drag(handle, 1.4 * stepX12, 0.4 * STEP_Y, { release: false });
		expectMatchesPlaceholder(3, 2);
		// Below minH=2: must stay at height 2.
		await moveTo(0, -1.5);
		expectMatchesPlaceholder(3, 2);
		// Cross midpoint toward 6 cols (4.6 cols) and 3 rows (2.6 rows): snaps straight to 6x3.
		await moveTo(1.6, 0.6);
		expectMatchesPlaceholder(6, 3);
		// Between 3 and 5 rows (3.4 rows) and between 6 and 12 cols (7.5 cols): stays 6x3.
		await moveTo(4.5, 1.4);
		expectMatchesPlaceholder(6, 3);
		// Far past right edge and maxH: clamps to 12x5 inside grid bounds.
		await moveTo(14, 8);
		expectMatchesPlaceholder(12, 5);
		// Shrinking back down steps 12x5 -> 6x3 -> 3x2: the live box really sizes down to match.
		await moveTo(3, 1);
		expectMatchesPlaceholder(6, 3);
		await moveTo(0, 0);
		expectMatchesPlaceholder(3, 2);
		// Back to 12x5 and release.
		await moveTo(14, 8);
		expectMatchesPlaceholder(12, 5);
		fire(grid(), 'pointerup', sx + 14 * stepX12, sy + 8 * STEP_Y);
		await expect.poll(() => placed('a')).toEqual({ x: 0, y: 0, w: 12, h: 5 });

		// Keyboard Shift+Arrow also steps cleanly across discrete sizes.
		item('a').focus();
		await press(' ', '{Shift>}{ArrowLeft}{ArrowUp}{/Shift}', ' ');
		await expect.poll(() => placed('a')).toEqual({ x: 0, y: 0, w: 6, h: 3 });
	});

	test('live pointer resize really sizes down when a size constraint shrinks the tile', async () => {
		const coupled: DndGridConstraint = {
			name: 'wide-caps-height',
			size: (_item, next) => ({ w: next.w, h: next.w >= 4 ? Math.min(next.h, 2) : next.h })
		};
		render(DndGridHarness, {
			props: {
				initial: [{ id: 'a', label: 'Coupled', x: 0, y: 0, w: 2, h: 4 }],
				constraints: [coupled],
				resizeHandles: ['end']
			}
		});
		const handle = item('a').querySelector('[data-dnd-grid-resize-handle="end"]')!;
		const before = item('a').getBoundingClientRect();
		// Growing width to 4 via the horizontal `end` handle forces height down from 4 to 2.
		await drag(handle, 2 * STEP_X, 0, { release: false });
		const during = item('a').getBoundingClientRect();
		const ph = grid()
			.querySelector<HTMLElement>('[data-dnd-grid-placeholder]')!
			.getBoundingClientRect();
		expect(during.height).toBeLessThan(before.height);
		expect(during.width).toBeCloseTo(4 * STEP_X - 10, 0);
		expect(during.height).toBeCloseTo(2 * STEP_Y - 10, 0);
		expect(during.width).toBeCloseTo(ph.width, 0);
		expect(during.height).toBeCloseTo(ph.height, 0);
		fire(grid(), 'pointerup', 0, 0);
		await expect.poll(() => placed('a')).toEqual({ x: 0, y: 0, w: 4, h: 2 });
	});

	test('live pointer resize with aspect-ratio constraint keeps both axes matched to placeholder', async () => {
		render(DndGridHarness, {
			props: {
				initial: [{ id: 'a', label: 'Square', x: 0, y: 0, w: 2, h: 4 }],
				constraints: [dndGridAspectRatio(1)],
				resizeHandles: ['end']
			}
		});
		const handle = item('a').querySelector('[data-dnd-grid-resize-handle="end"]')!;
		await drag(handle, 2 * STEP_X, 0, { release: false });
		const tile = item('a').getBoundingClientRect();
		const ph = grid()
			.querySelector<HTMLElement>('[data-dnd-grid-placeholder]')!
			.getBoundingClientRect();
		expect(tile.width).toBeCloseTo(ph.width, 0);
		expect(tile.height).toBeCloseTo(ph.height, 0);
		fire(grid(), 'pointerup', 0, 0);
		await tick();
	});

	test('with `handle`, items drag only from their grip', async () => {
		mount({ handle: true });
		await drag(item('a'), 2 * STEP_X, 0);
		expect(placed('a')).toEqual({ x: 0, y: 0, w: 2, h: 2 });
		const grip = document.createElement('span');
		grip.setAttribute('data-dnd-grid-handle', '');
		grip.textContent = '::';
		item('a').prepend(grip);
		await drag(grip, 2 * STEP_X, 0);
		await expect.poll(() => placed('a')?.x).toBe(2);
		grip.remove();
	});

	test('static and read-only items neither drag nor show handles', async () => {
		render(DndGridHarness, {
			props: {
				initial: [
					{ id: 's', label: 'Static', x: 0, y: 0, w: 6, h: 1, static: true },
					{ id: 'a', label: 'Alpha', x: 0, y: 1, w: 2, h: 1 }
				]
			}
		});
		expect(item('s').querySelector('[data-dnd-grid-resize-handle]')).toBeNull();
		expect(item('s').hasAttribute('data-static')).toBe(true);
		await drag(item('s'), 0, 2 * STEP_Y);
		expect(placed('s')).toEqual({ x: 0, y: 0, w: 6, h: 1 });
		// The other item cannot be dropped over it: it lands below.
		await drag(item('a'), 0, -STEP_Y);
		expect(placed('s')).toEqual({ x: 0, y: 0, w: 6, h: 1 });
		expect(overlaps(layout())).toBe(false);
	});

	test('a consumer onpointerdown that prevents the default keeps the drag away', async () => {
		mount({ onpointerdown: (event: PointerEvent) => event.preventDefault() });
		await drag(item('a'), STEP_X * 4, 0);
		expect(placed('a')).toEqual({ x: 0, y: 0, w: 2, h: 2 });
		expect(reasons()).toEqual([]);
	});

	test('readOnly keeps everything in place', async () => {
		mount({ readOnly: true });
		expect(document.querySelector('[data-dnd-grid-resize-handle]')).toBeNull();
		await drag(item('a'), 2 * STEP_X, 0);
		expect(placed('a')).toEqual({ x: 0, y: 0, w: 2, h: 2 });
		item('a').focus();
		await press(' ');
		await expect.poll(announced).toContain('cannot be moved');
	});

	test('block refuses a move onto another item', async () => {
		mount({ collision: 'block', compact: 'none' });
		await drag(item('a'), STEP_X, 0);
		expect(placed('a')).toEqual({ x: 0, y: 0, w: 2, h: 2 });
		await drag(item('a'), 0, 2 * STEP_Y);
		await expect.poll(() => placed('a')).toEqual({ x: 0, y: 2, w: 2, h: 2 });
	});
});

describe('a11y:dnd-grid.keyboard DndGrid keyboard', () => {
	test('Space picks up, the arrow keys move, Space drops, every step announced', async () => {
		const onDragEnd = vi.fn();
		mount({ onDragEnd, compact: 'none' });
		item('c').focus();
		await press(' ');
		await expect.poll(announced).toBe('Picked up Charlie. Column 5, row 1, 2 by 1.');
		await press('{ArrowDown}');
		await expect.poll(announced).toBe('Column 5, row 2, 2 by 1.');
		await press('{ArrowDown}', '{ArrowLeft}');
		await press(' ');
		await expect.poll(announced).toBe('Dropped Charlie.');
		expect(placed('c')).toEqual({ x: 3, y: 2, w: 2, h: 1 });
		expect(reasons()).toEqual(['move']);
		expect(onDragEnd).toHaveBeenCalledWith(
			expect.objectContaining({ source: 'keyboard', dropped: true })
		);
		expect(focused()).toBe('c');
	});

	test('Shift and the arrow keys resize; Escape puts the item back', async () => {
		mount();
		item('c').focus();
		await press(' ', '{Shift>}{ArrowDown}{/Shift}');
		await expect.poll(announced).toBe('Column 5, row 1, 2 by 2.');
		await press('{Escape}');
		await expect.poll(announced).toBe('Move cancelled. Charlie is back in place.');
		expect(placed('c')).toEqual({ x: 4, y: 0, w: 2, h: 1 });
		await press(' ', '{Shift>}{ArrowDown}{/Shift}', ' ');
		await expect.poll(() => placed('c')).toEqual({ x: 4, y: 0, w: 2, h: 2 });
		expect(reasons()).toEqual(['resize']);
	});

	test('a keyboard resize then move pairs its start and end callbacks', async () => {
		const onResizeStart = vi.fn();
		const onResizeEnd = vi.fn();
		const onDragEnd = vi.fn();
		mount({ onResizeStart, onResizeEnd, onDragEnd, compact: 'none' });
		item('c').focus();
		await press(' ', '{Shift>}{ArrowDown}{/Shift}', '{ArrowDown}', '{Shift>}{ArrowDown}{/Shift}');
		await press('{Escape}');
		expect(onResizeStart).toHaveBeenCalledTimes(1);
		expect(onResizeEnd).toHaveBeenCalledTimes(1);
		expect(onDragEnd).toHaveBeenCalledTimes(1);
	});

	test('a keyboard resize of an item that cannot resize says so', async () => {
		mount({ resizable: false });
		item('c').focus();
		await press(' ', '{Shift>}{ArrowDown}{/Shift}');
		await expect.poll(announced).toBe('Charlie cannot be resized.');
	});

	test('a change made while an item is picked up survives the drop', async () => {
		let api: DndGridApi | undefined;
		mount({ compact: 'none', onApi: (value: DndGridApi) => (api = value) });
		await expect.poll(() => api).toBeTruthy();
		item('c').focus();
		await press(' ', '{ArrowDown}');
		api!.add({ id: 'live', w: 1, h: 1, x: 0, y: 4 });
		await tick();
		await press(' ');
		await expect.poll(() => placed('c')).toEqual({ x: 4, y: 1, w: 2, h: 1 });
		expect(placed('live')).toEqual({ x: 0, y: 4, w: 1, h: 1 });
	});

	test('removing the focused item moves focus to the next one', async () => {
		let api: DndGridApi | undefined;
		mount({ onApi: (value: DndGridApi) => (api = value) });
		await expect.poll(() => api).toBeTruthy();
		item('b').focus();
		api!.remove('b');
		await expect.poll(focused).toBe('c');
	});

	test('packing holds an item that has nothing below it; it steps over the item below', async () => {
		render(DndGridHarness, {
			props: {
				initial: [
					{ id: 'a', label: 'Alpha', x: 0, y: 0, w: 2, h: 1 },
					{ id: 'b', label: 'Bravo', x: 0, y: 1, w: 2, h: 1 }
				]
			}
		});
		item('b').focus();
		await press(' ', '{ArrowDown}');
		await expect.poll(announced).toContain('There is no room there.');
		await press('{ArrowUp}', ' ');
		await expect.poll(() => placed('b')).toEqual({ x: 0, y: 0, w: 2, h: 1 });
		expect(placed('a')).toEqual({ x: 0, y: 1, w: 2, h: 1 });
	});

	test('a move to the edge says there is no room', async () => {
		mount();
		item('c').focus();
		await press(' ', '{ArrowRight}');
		await expect.poll(announced).toContain('There is no room there.');
		await press('{Escape}');
	});

	test('right to left, ArrowLeft moves toward the inline end', async () => {
		mount({ dir: 'rtl', compact: 'none' });
		const root = grid().getBoundingClientRect();
		// Column 0 sits at the right edge.
		expect(root.right - item('a').getBoundingClientRect().right).toBeCloseTo(0, 0);
		item('c').focus();
		await press(' ', '{ArrowDown}', '{ArrowDown}', '{ArrowRight}', ' ');
		await expect.poll(() => placed('c')).toEqual({ x: 3, y: 2, w: 2, h: 1 });
		item('a').focus();
		await press('{ArrowLeft}');
		expect(focused()).toBe('b');
	});
});

describe('DndGrid drops, transfers and api', () => {
	const dragEvent = (target: Element, type: string, x: number, y: number, data: DataTransfer) =>
		target.dispatchEvent(
			new DragEvent(type, {
				bubbles: true,
				cancelable: true,
				clientX: x,
				clientY: y,
				dataTransfer: data
			})
		);

	test('a native drop adds the item onDrop returns, where the placeholder showed', async () => {
		const onDrop = vi.fn(() => ({ id: 'n', label: 'New' }));
		mount({
			acceptDrop: (event: DragEvent) =>
				event.dataTransfer?.types.includes('text/plain') ? { w: 2, h: 1 } : false,
			onDrop
		});
		const data = new DataTransfer();
		data.setData('text/plain', 'widget');
		const root = grid().getBoundingClientRect();
		const x = root.left + 1 * STEP_X;
		const y = root.top + 2 * STEP_Y + 20;
		dragEvent(grid(), 'dragenter', x, y, data);
		dragEvent(grid(), 'dragover', x, y, data);
		await tick();
		expect(grid().querySelector('[data-dnd-grid-placeholder]')).not.toBeNull();
		dragEvent(grid(), 'drop', x, y, data);
		await expect.poll(() => placed('n')).toEqual({ x: 0, y: 2, w: 2, h: 1 });
		expect(onDrop).toHaveBeenCalledWith(expect.objectContaining({ x: 0, y: 2, w: 2, h: 1 }));
		expect(reasons()).toEqual(['drop']);
	});

	test('without acceptDrop nothing drops in', async () => {
		mount();
		const data = new DataTransfer();
		data.setData('text/plain', 'widget');
		const root = grid().getBoundingClientRect();
		const accepted = !dragEvent(grid(), 'dragover', root.left + 20, root.top + 20, data);
		expect(accepted).toBe(false);
	});

	test('an item dragged into another grid of the group moves there', async () => {
		render(DndGridHarness, {
			props: {
				initial: items(),
				second: [{ id: 'd', label: 'Delta', x: 0, y: 0, w: 2, h: 1 }],
				group: 'board'
			}
		});
		const target = grid(1).getBoundingClientRect();
		const from = item('c').getBoundingClientRect();
		await drag(
			item('c'),
			target.left + 2 * STEP_X + 12 - (from.left + 12),
			target.top + 12 - (from.top + 12),
			{
				release: false
			}
		);
		// The source grid grew under the passing item and moved the target: aim at it as it is now.
		const now = grid(1).getBoundingClientRect();
		fire(grid(), 'pointermove', now.left + 2 * STEP_X + 12, now.top + 12);
		await tick();
		expect(grid(1).querySelector('[data-dnd-grid-placeholder]')).not.toBeNull();
		fire(grid(), 'pointerup', 0, 0);
		await expect.poll(() => layout().map(({ id }) => id)).toEqual(['a', 'b']);
		expect(placed('c', read('other'))).toEqual({ x: 2, y: 0, w: 2, h: 1 });
		expect(reasons()).toEqual(['transfer-out']);
	});

	test('an item that the other grid has no room for stays in its own grid', async () => {
		render(DndGridHarness, {
			props: {
				initial: items(),
				second: [{ id: 'd', label: 'Delta', x: 0, y: 0, w: 6, h: 1 }],
				secondProps: { maxRows: 1 },
				group: 'board'
			}
		});
		const target = grid(1).getBoundingClientRect();
		const from = item('c').getBoundingClientRect();
		await drag(item('c'), target.left + 12 - (from.left + 12), target.top + 12 - (from.top + 12), {
			release: false
		});
		const now = grid(1).getBoundingClientRect();
		fire(grid(), 'pointermove', now.left + 12, now.top + 12);
		await tick();
		fire(grid(), 'pointerup', now.left + 12, now.top + 12);
		await tick();
		expect(layout().map(({ id }) => id)).toEqual(['a', 'b', 'c']);
		expect(read('other').map(({ id }) => id)).toEqual(['d']);
		expect(reasons()).toEqual([]);
	});

	test('api.add takes the first free place; the payload removes', async () => {
		mount();
		(document.querySelector('[data-testid="add"]') as HTMLButtonElement).click();
		await expect.poll(() => placed('new')).toEqual({ x: 4, y: 1, w: 2, h: 1 });
		expect(reasons()).toEqual(['add']);
	});

	test('api.optimize repacks and balances cells, fires onValueChange once, and is idempotent', async () => {
		let gridApi: import('./dndGrid.props.js').DndGridApi | undefined;
		const onValueChange = vi.fn();
		render(DndGridHarness, {
			props: {
				initial: [
					{ id: 'a', label: 'Alpha', x: 0, y: 0, w: 2, h: 2 },
					{ id: 'b', label: 'Bravo', x: 4, y: 0, w: 2, h: 1 },
					{ id: 'c', label: 'Charlie', x: 0, y: 4, w: 2, h: 1 }
				],
				compact: 'none',
				onApi: (api) => (gridApi = api),
				onValueChange
			}
		});
		await expect.poll(() => gridApi).toBeTruthy();
		const next = await gridApi!.optimize();
		const bottom = Math.max(...next.map((it) => it.y + it.h));
		expect(next.reduce((sum, it) => sum + it.w * it.h, 0)).toBe(bottom * 6);
		expect(onValueChange).toHaveBeenCalledTimes(1);
		await expect
			.poll(() => {
				const l = layout();
				const b = Math.max(...l.map((it) => it.y + it.h));
				return l.reduce((sum, it) => sum + it.w * it.h, 0) === b * 6;
			})
			.toBe(true);
		// Already optimal: a second call is a silent no-op.
		await gridApi!.optimize();
		expect(onValueChange).toHaveBeenCalledTimes(1);
	});

	test('responsive columns derive a layout, keep edits per count, and support api.isOwned + api.reset', async () => {
		const onColumnsChange = vi.fn();
		let gridApi: import('./dndGrid.props.js').DndGridApi | undefined;
		render(DndGridHarness, {
			props: {
				initial: items(),
				columns: { 0: 2, 500: 6 },
				onColumnsChange,
				onApi: (api) => (gridApi = api)
			}
		});
		expect(grid().dataset.columns).toBe('6');
		// Canvas height is driven by the @container CSS calc() rule (2 rows * 40 + 10 = 90px at 6 cols).
		expect(grid().getBoundingClientRect().height).toBe(2 * 40 + 10);
		(grid().parentElement as HTMLElement).style.width = '300px';
		await expect.poll(() => grid().dataset.columns).toBe('2');
		expect(grid().getBoundingClientRect().height).toBeGreaterThan(2 * 40 + 10);
		expect(onColumnsChange).toHaveBeenCalledWith(2);
		expect(gridApi!.isOwned(2)).toBe(false);
		item('c').focus();
		await press(' ', '{ArrowUp}', ' ');
		await expect.poll(() => layout().find((entry) => entry.id === 'c')?.at?.[2]).toBeTruthy();
		expect(gridApi!.isOwned(2)).toBe(true);
		// The six-column layout is untouched.
		expect(placed('c')).toEqual({ x: 4, y: 0, w: 2, h: 1 });
		// Resetting returns the 2-column breakpoint to derived mode.
		gridApi!.reset(2);
		await expect.poll(() => gridApi!.isOwned(2)).toBe(false);
		expect(layout().every((entry) => !entry.at?.[2])).toBe(true);
	});

	test('1-column mode activates list mode and hides purely horizontal resize handles', async () => {
		render(DndGridHarness, {
			props: {
				initial: [{ id: 'a', label: 'Alpha', x: 0, y: 0, w: 1, h: 2 }],
				columns: 1,
				resizeHandles: ['start', 'end', 'bottom', 'bottom-end']
			}
		});
		expect(grid().hasAttribute('data-list-mode')).toBe(true);
		const handles = [...item('a').querySelectorAll('[data-dnd-grid-resize-handle]')].map((el) =>
			el.getAttribute('data-dnd-grid-resize-handle')
		);
		expect(handles).toEqual(['bottom', 'bottom-end']);
	});

	test('resizing within the same responsive band skips clientWidth reads and reactive churn', async () => {
		const onColumnsChange = vi.fn();
		render(DndGridHarness, {
			props: {
				initial: items(),
				columns: { 0: 2, 500: 6 },
				onColumnsChange
			}
		});
		const el = grid();
		const parent = el.parentElement as HTMLElement;
		expect(el.dataset.columns).toBe('6');
		// Let the initial ResizeObserver delivery settle before measuring resize-time work.
		await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

		const protoDesc = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth')!;
		let clientWidthReads = 0;
		Object.defineProperty(el, 'clientWidth', {
			configurable: true,
			get() {
				clientWidthReads += 1;
				return protoDesc.get!.call(this);
			}
		});
		let attrMutations = 0;
		const mo = new MutationObserver(() => {
			attrMutations += 1;
		});
		mo.observe(el, { attributes: true, attributeFilter: ['style', 'data-columns'] });

		try {
			for (const w of ['680px', '760px', '540px']) {
				parent.style.width = w;
				await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
			}
			expect(clientWidthReads).toBe(0);
			expect(attrMutations).toBe(0);
			expect(onColumnsChange).not.toHaveBeenCalled();

			// Hysteresis (8px) holds at 496px; crossing below 492px switches to 2 columns.
			parent.style.width = '496px';
			await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
			expect(el.dataset.columns).toBe('6');

			parent.style.width = '480px';
			await expect.poll(() => el.dataset.columns).toBe('2');
			expect(onColumnsChange).toHaveBeenCalledWith(2);
			expect(clientWidthReads).toBe(0);
		} finally {
			mo.disconnect();
			delete (el as unknown as Record<string, unknown>).clientWidth;
		}
	});

	test('switching from fixed to responsive columns after a resize uses the measured width', async () => {
		const { rerender } = await render(DndGridHarness, {
			props: {
				initial: items(),
				columns: 6
			}
		});
		const el = grid();
		const parent = el.parentElement as HTMLElement;
		expect(el.dataset.columns).toBe('6');

		parent.style.width = '300px';
		await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

		await rerender({
			initial: items(),
			columns: { 0: 2, 500: 6 }
		});
		await expect.poll(() => el.dataset.columns).toBe('2');
	});
});
