// DataTable row reordering in real engines (Chromium and WebKit): a row drags by its grip or moves
// with the keyboard, the table shows the new order, and `onRowMove` reports it once, in `items`
// indices. A sort pauses it, and `canDragRow` holds a row in place.
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { nextFrame } from '$lib/testing/browser.test-helper.js';
import Harness from './DataTableRowReorderHarness.test.svelte';

type Props = NonNullable<Parameters<typeof Harness>[1]>;
const mount = async (props: Props = {}) => {
	render(Harness, { props });
	await nextFrame();
	await nextFrame();
};
const order = () => document.querySelector('[data-testid="order"]')!.textContent;
const renderedOrder = () =>
	[...document.querySelectorAll<HTMLElement>('tbody tr[data-row-id]')]
		.map((row) => row.dataset.rowId)
		.join(',');
const grip = (rowId: string) =>
	document.querySelector<HTMLButtonElement>(`tr[data-row-id="${rowId}"] [data-dnd-handle]`)!;
const row = (rowId: string) => document.querySelector<HTMLElement>(`tr[data-row-id="${rowId}"]`)!;

// The events below are synthetic: no pointer is really down to be captured.
beforeEach(() => {
	const capture = HTMLElement.prototype.setPointerCapture;
	vi.spyOn(HTMLElement.prototype, 'setPointerCapture').mockImplementation(function (
		this: HTMLElement,
		pointerId
	) {
		if (pointerId !== 5) capture.call(this, pointerId);
	});
	return () => vi.restoreAllMocks();
});
const frames = async (count: number) => {
	for (let index = 0; index < count; index += 1) await nextFrame();
};
const fire = (type: string, target: Element, clientX: number, clientY: number) =>
	target.dispatchEvent(
		new PointerEvent(type, {
			bubbles: true,
			cancelable: true,
			pointerId: 5,
			pointerType: 'touch',
			buttons: type === 'pointerup' ? 0 : 1,
			clientX,
			clientY
		})
	);

// Takes a row by its grip and holds it over another one. The table hears the pointer itself, so
// that a row leaving the page while it scrolls does not lose it.
async function holdRow(rowId: string, overRowId: string, half: 'top' | 'bottom') {
	const start = grip(rowId).getBoundingClientRect();
	const over = row(overRowId).getBoundingClientRect();
	const x = over.left + over.width / 2;
	const y = over.top + over.height * (half === 'top' ? 0.25 : 0.75);
	const body = row(rowId).parentElement!;
	if (!grip(rowId).disabled) fire('pointerdown', grip(rowId), start.left + 4, start.top + 4);
	fire('pointermove', body, start.left + 4, start.top + 12);
	fire('pointermove', body, x, y);
	await nextFrame();
	return () => fire('pointerup', body, x, y);
}
async function dragRow(rowId: string, overRowId: string, half: 'top' | 'bottom') {
	const drop = await holdRow(rowId, overRowId, half);
	drop();
	await frames(3);
}

describe('DataTable row reordering', () => {
	test('a mouse drags a row by its grip', async () => {
		await mount();
		const box = row('p3').getBoundingClientRect();
		await userEvent.dragAndDrop(grip('p1'), row('p3'), {
			targetPosition: { x: box.width / 2, y: box.height * 0.75 }
		});
		await expect.poll(order).toBe('p2,p3,p1,p4,p5');
		expect(document.querySelector('[data-dnd-indicator]')).toBeNull();
	});

	test.each([undefined, 'rtl'] as const)(
		'a mouse drags a column by its grip (dir: %s)',
		async (dir) => {
			await mount({ columnIds: ['b', 'c'], dir });
			const cells = () => [...document.querySelectorAll<HTMLElement>('thead th[data-column-id]')];
			const columns = () =>
				cells()
					.filter((cell) => cell.querySelector('[data-dnd-handle]'))
					.map((cell) => cell.dataset.columnId)
					.join(',');
			const cell = (id: string) => cells().find((entry) => entry.dataset.columnId === id)!;
			const drag = async (id: string, over: string, part: number) => {
				await userEvent.hover(cell(id));
				await userEvent.dragAndDrop(cell(id).querySelector('[data-dnd-handle]')!, cell(over), {
					targetPosition: { x: cell(over).offsetWidth * part, y: cell(over).offsetHeight / 2 }
				});
			};
			expect(columns()).toBe('name,b,c');
			// The far half of a column, in the direction of reading, is after it.
			await drag('name', 'b', dir === 'rtl' ? 0.25 : 0.75);
			await expect.poll(columns).toBe('b,name,c');
			await drag('c', 'b', dir === 'rtl' ? 0.75 : 0.25);
			await expect.poll(columns).toBe('c,b,name');
		}
	);

	test('a row dragged by its grip lands in its new place and is reported once', async () => {
		const onRowMove = vi.fn();
		await mount({ onRowMove });
		expect(grip('p1').getAttribute('aria-label')).toBe(
			'Move row 1 with the up and down arrow keys'
		);

		await dragRow('p1', 'p3', 'bottom');
		await expect.poll(order).toBe('p2,p3,p1,p4,p5');
		await expect.poll(renderedOrder).toBe('p2,p3,p1,p4,p5');
		expect(onRowMove).toHaveBeenCalledOnce();
		const move = onRowMove.mock.calls[0][0];
		expect(move.row.id).toBe('p1');
		expect([move.from, move.to]).toEqual([0, 2]);
		expect(move.rows.map((person: { id: string }) => person.id)).toEqual([
			'p2',
			'p3',
			'p1',
			'p4',
			'p5'
		]);
		expect([move.after?.id, move.before?.id]).toEqual(['p3', 'p4']);
	});

	// WebKit on macOS focuses no button that is clicked.
	test.runIf(navigator.userAgent.includes('Chrome'))(
		'a click on a grip focuses it, ready for the arrow keys',
		async () => {
			await mount();
			await userEvent.click(grip('p2'));
			expect(document.activeElement).toBe(grip('p2'));
			await userEvent.keyboard('{ArrowDown}');
			await expect.poll(order).toBe('p1,p3,p2,p4,p5');
		}
	);

	test('a drop on its own place moves nothing and reports nothing', async () => {
		const onRowMove = vi.fn();
		await mount({ onRowMove });
		await dragRow('p2', 'p2', 'top');
		await frames(2);
		expect(order()).toBe('p1,p2,p3,p4,p5');
		expect(onRowMove).not.toHaveBeenCalled();
	});

	test('on a later page the move keeps every other page in place', async () => {
		const onRowMove = vi.fn();
		await mount({
			count: 6,
			pagination: { pageSize: 3 },
			initialState: { pagination: { page: 2, pageSize: 3 } },
			onRowMove
		});
		expect(renderedOrder()).toBe('p4,p5,p6');
		await dragRow('p6', 'p4', 'top');
		await expect.poll(order).toBe('p1,p2,p3,p6,p4,p5');
		const move = onRowMove.mock.calls[0][0];
		expect([move.from, move.to]).toEqual([5, 3]);
		expect([move.after?.id, move.before?.id]).toEqual(['p3', 'p4']);
	});

	test('the grip moves its row with the arrow keys, Home and End, and announces it', async () => {
		const onRowMove = vi.fn();
		await mount({ onRowMove });
		grip('p2').focus();
		await userEvent.keyboard('{ArrowDown}');
		await expect.poll(order).toBe('p1,p3,p2,p4,p5');
		await expect.poll(() => document.activeElement === grip('p2')).toBe(true);
		expect(document.querySelector('[aria-live="polite"]')?.textContent).toBe(
			'Row moved to position 3 of 5'
		);

		await userEvent.keyboard('{End}');
		await expect.poll(order).toBe('p1,p3,p4,p5,p2');
		await expect.poll(() => document.activeElement === grip('p2')).toBe(true);
		await userEvent.keyboard('{Home}');
		await expect.poll(order).toBe('p2,p1,p3,p4,p5');
		await userEvent.keyboard('{ArrowUp}');
		await frames(2);
		expect(order()).toBe('p2,p1,p3,p4,p5');
		expect(onRowMove).toHaveBeenCalledTimes(3);
	});

	test('a sort pauses reordering and says why', async () => {
		const onRowMove = vi.fn();
		await mount({ onRowMove, initialState: { sorting: [{ id: 'name', desc: true }] } });
		expect(grip('p1').disabled).toBe(true);
		expect(grip('p1').closest('td')?.title).toBe(
			'Clear sorting, filters and grouping to reorder rows'
		);
		await dragRow('p5', 'p1', 'bottom');
		await frames(2);
		expect(order()).toBe('p1,p2,p3,p4,p5');
		expect(onRowMove).not.toHaveBeenCalled();
	});

	test('canDragRow holds a row in place while the others still pass it', async () => {
		const onRowMove = vi.fn();
		await mount({ onRowMove, canDragRow: (person) => person.id !== 'p1' });
		expect(grip('p1').disabled).toBe(true);
		expect(grip('p2').disabled).toBe(false);
		await dragRow('p1', 'p3', 'bottom');
		await frames(2);
		expect(order()).toBe('p1,p2,p3,p4,p5');
		await dragRow('p3', 'p1', 'top');
		await expect.poll(order).toBe('p3,p1,p2,p4,p5');
	});

	test('a virtualized table reorders too', async () => {
		await mount({ count: 20, virtualize: true });
		await dragRow('p1', 'p2', 'bottom');
		await expect
			.poll(order)
			.toBe('p2,p1,p3,p4,p5,p6,p7,p8,p9,p10,p11,p12,p13,p14,p15,p16,p17,p18,p19,p20');
	});

	test('a line shows where the row would land, and Escape gives up', async () => {
		const onRowMove = vi.fn();
		await mount({ onRowMove });
		const drop = await holdRow('p1', 'p3', 'bottom');
		const line = document.querySelector<HTMLElement>('[data-dnd-indicator]')!;
		expect(
			Math.abs(line.getBoundingClientRect().top - row('p3').getBoundingClientRect().bottom)
		).toBeLessThan(3);
		expect(row('p1').dataset.dndDragging).toBe('true');
		expect(renderedOrder()).toBe('p1,p2,p3,p4,p5');

		window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
		expect(document.querySelector('[data-dnd-indicator]')).toBeNull();
		expect(document.querySelector('[data-dnd-dragging]')).toBeNull();
		drop();
		await frames(2);
		expect(order()).toBe('p1,p2,p3,p4,p5');
		expect(onRowMove).not.toHaveBeenCalled();
	});

	test('no line shows over the place the row already has', async () => {
		await mount();
		const drop = await holdRow('p2', 'p1', 'bottom');
		expect(document.querySelector<HTMLElement>('[data-dnd-indicator]')!.style.display).toBe('none');
		drop();
	});
});
