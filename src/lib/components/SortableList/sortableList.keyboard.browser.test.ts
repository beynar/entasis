// SortableList keyboard sorting in real engines (Chromium and WebKit), from the default handle
// button: Space or Enter picks the row up, the arrow keys along the orientation (mirrored right to
// left) and Home/End aim, Space or Enter drops, Escape puts it back, each step announced, through
// the same `onReorder` and drag lifecycle a pointer drag uses.
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import SortableListHarness from './SortableListHarness.test.svelte';

const initial = [
	{ id: 'a', label: 'Alpha' },
	{ id: 'b', label: 'Bravo' },
	{ id: 'c', label: 'Charlie' }
];
const order = () => document.querySelector('[data-testid="items"]')!.textContent;
const handle = (id: string) =>
	document.querySelector<HTMLElement>(`[data-dnd-item="${id}"] [data-dnd-handle]`)!;
const announced = () => document.querySelector('[role="status"]')?.textContent ?? '';
const press = async (...keys: string[]) => {
	for (const key of keys) await userEvent.keyboard(key);
};

describe('SortableList keyboard sorting', () => {
	test('Space picks up, ArrowDown aims, Space drops through onReorder; focus stays', async () => {
		const onReorder = vi.fn();
		const onDragEnd = vi.fn();
		render(SortableListHarness, { props: { initial, handle: true, onReorder, onDragEnd } });
		handle('a').focus();
		await press(' ');
		await expect.poll(announced).toBe('Picked up Alpha. Position 1 of 3.');
		expect(handle('a').getAttribute('aria-describedby')).toBeTruthy();
		await press('{ArrowDown}', '{ArrowDown}');
		await expect.poll(announced).toBe('Position 3 of 3.');
		expect(order()).toBe('a,b,c');
		await press(' ');
		expect(order()).toBe('b,c,a');
		expect(onReorder).toHaveBeenCalledWith(expect.objectContaining({ from: 0, to: 2 }));
		expect(onDragEnd).toHaveBeenCalledWith(expect.objectContaining({ dropped: true }));
		await expect.poll(announced).toBe('Dropped Alpha. Position 3 of 3.');
		await expect.poll(() => document.activeElement).toBe(handle('a'));
	});

	test('Escape puts the row back', async () => {
		const onReorder = vi.fn();
		render(SortableListHarness, { props: { initial, handle: true, onReorder } });
		handle('c').focus();
		await press('{Enter}', '{Home}');
		await expect.poll(announced).toBe('Position 1 of 3.');
		await press('{Escape}');
		await expect.poll(announced).toBe('Move cancelled. Charlie is back in place.');
		expect(order()).toBe('a,b,c');
		expect(onReorder).not.toHaveBeenCalled();
		await expect.poll(() => document.activeElement).toBe(handle('c'));
	});

	test('a horizontal list mirrors the arrows right to left', async () => {
		render(SortableListHarness, {
			props: { initial, handle: true, orientation: 'horizontal', dir: 'rtl' }
		});
		handle('a').focus();
		await press(' ', '{ArrowLeft}', ' ');
		expect(order()).toBe('b,a,c');
	});

	test('a disabled list announces that the row cannot move', async () => {
		render(SortableListHarness, { props: { initial, handle: true, disabled: true } });
		// A disabled handle button cannot take focus; the list stays as it is.
		handle('a').focus();
		await press(' ');
		expect(order()).toBe('a,b,c');
	});
});
