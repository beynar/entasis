import { expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { checkPattern } from '$lib/testing/apg.test-helper.js';
import WheelPicker from './WheelPicker.svelte';

const items = Array.from({ length: 1000 }, (_, i) => i);
const label = 'Duration';
const wheel = () => document.querySelector<HTMLElement>('[role="listbox"]')!;
const selected = () => wheel().querySelector<HTMLElement>('[aria-selected="true"]');
const center = (node: HTMLElement) => {
	const box = node.getBoundingClientRect();
	return box.y + box.height / 2;
};
const distance = () => Math.abs(center(selected()!) - center(wheel()));
const scroll = (deltaY: number, extra: WheelEventInit = {}) =>
	wheel().dispatchEvent(new WheelEvent('wheel', { deltaY, cancelable: true, ...extra }));

test.each(['ltr', 'rtl'] as const)(
	'a11y:wheel-picker.listbox follows the APG pattern in %s',
	async (dir) => {
		await render(WheelPicker, {
			props: { label, items: ['Five', 'Ten', 'Zero'], defaultValue: 'Ten' }
		});
		wheel().dir = dir;
		wheel().focus();
		await checkPattern(wheel(), 'listbox', { dir, wraps: false });
	}
);

test('click, drag and wheel move a bounded window without extra change events on snap', async () => {
	const onValueChange = vi.fn();
	await render(WheelPicker, { props: { label, items, defaultValue: 500, onValueChange } });
	expect(wheel().querySelectorAll('[role=option]')).toHaveLength(7);
	expect(distance()).toBeLessThan(1);
	await userEvent.click(wheel().querySelector<HTMLElement>('[data-row="502"]')!);
	await expect.poll(() => selected()?.textContent).toBe('502');
	await expect.poll(distance).toBeLessThan(1);
	expect(onValueChange.mock.calls).toEqual([[502]]);
	expect(scroll(-80)).toBe(false);
	await expect.poll(() => selected()?.textContent).toBe('501');
	expect(scroll(100, { ctrlKey: true })).toBe(true);
	await userEvent.dragAndDrop(wheel(), wheel(), {
		sourcePosition: { x: 40, y: 100 },
		targetPosition: { x: 40, y: 28 }
	});
	await expect.poll(() => Number(selected()?.textContent)).toBeGreaterThan(501);
	await expect.poll(distance).toBeLessThan(1);
	expect(wheel().querySelectorAll('[role=option]')).toHaveLength(7);
});

test('looping wraps without duplicate options and accepts external updates silently', async () => {
	const onValueChange = vi.fn();
	const props = { label, items, value: 0, onValueChange, loop: true };
	const { rerender } = await render(WheelPicker, { props });
	wheel().focus();
	await userEvent.keyboard('{ArrowUp}');
	expect(selected()?.textContent).toBe('999');
	expect(wheel().getAttribute('aria-activedescendant')).toBe(selected()?.id);
	await userEvent.keyboard('{ArrowDown}{PageDown}');
	expect(selected()?.textContent).toBe('7');
	await rerender({ ...props, value: 3, items: [3, 2, 1] });
	expect(selected()?.textContent).toBe('3');
	expect(wheel().querySelectorAll('[role=option]')).toHaveLength(3);
	expect(distance()).toBeLessThan(1);
	expect(onValueChange.mock.calls).toEqual([[999], [0], [7]]);
});

test('read-only and disabled wheels reject edits and leave scrolling to the page', async () => {
	const onValueChange = vi.fn();
	const props = { label, items, value: 25, onValueChange };
	const { rerender } = await render(WheelPicker, { props: { ...props, readOnly: true } });
	wheel().focus();
	expect(document.activeElement).toBe(wheel());
	expect(wheel().getAttribute('aria-readonly')).toBe('true');
	await userEvent.keyboard('{ArrowDown}');
	await userEvent.click(wheel().querySelector<HTMLElement>('[data-row="26"]')!);
	expect(scroll(120)).toBe(true);
	await rerender({ ...props, disabled: true });
	expect(wheel().tabIndex).toBe(-1);
	expect(scroll(120)).toBe(true);
	await userEvent.keyboard('{End}');
	expect(selected()?.textContent).toBe('25');
	expect(onValueChange).not.toHaveBeenCalled();
});

test('fractional trackpad movement accumulates, snaps and yields to parent changes', async () => {
	const onValueChange = vi.fn();
	const props = { label, items, value: 18, onValueChange };
	const { rerender } = await render(WheelPicker, { props });
	scroll(20);
	await expect.poll(distance).toBeGreaterThan(1);
	expect(onValueChange).not.toHaveBeenCalled();
	scroll(30);
	await expect.poll(() => selected()?.textContent).toBe('19');
	await expect.poll(distance).toBeLessThan(1);
	expect(onValueChange.mock.calls).toEqual([[19]]);
	scroll(-20);
	await rerender({ ...props, value: 42 });
	await expect.poll(() => selected()?.textContent).toBe('42');
	await new Promise((resolve) => setTimeout(resolve, 300));
	expect(distance()).toBeLessThan(1);
	expect(onValueChange.mock.calls).toEqual([[19]]);
});

test('a label can be selected by an assistive click without a pointer event', async () => {
	const onValueChange = vi.fn();
	await render(WheelPicker, {
		props: { label, items: [{ value: 15, label: 'Quarter hour' }], value: null, onValueChange }
	});
	expect(selected()).toBeNull();
	wheel().querySelector<HTMLElement>('[role=option]')!.click();
	await expect.poll(() => selected()?.textContent).toBe('Quarter hour');
	expect(onValueChange.mock.calls).toEqual([[15]]);
});
