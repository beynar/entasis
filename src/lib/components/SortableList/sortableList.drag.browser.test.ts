// SortableList pointer drags in real engines (Chromium and WebKit): a drop reports one reorder, a
// drag given up or refused reports none, a row crosses to another list of its group, and what a
// finger starts, at once from a grip and after a rest on a row.
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { middleOf, pickUp } from '$lib/testing/drag.test-helper.js';
import SortableListHarness from './SortableListHarness.test.svelte';

const initial = [
	{ id: 'a', label: 'Alpha' },
	{ id: 'b', label: 'Bravo' },
	{ id: 'c', label: 'Charlie' }
];
const orders = () =>
	[...document.querySelectorAll('[data-testid="items"]')].map((element) => element.textContent);
const row = (id: string) =>
	[...document.querySelectorAll<HTMLElement>(`[data-dnd-item="${id}"]`)].find(
		(element) => !element.closest('[inert]')
	)!;
const grip = (id: string) => row(id).querySelector<HTMLElement>('[data-dnd-handle]')!;
/** What follows the pointer. */
const copy = () => document.querySelector<HTMLElement>('[popover="manual"][aria-hidden]');
const below = (id: string) => () => {
	const { left, width, bottom } = row(id).getBoundingClientRect();
	return { x: left + width / 2, y: bottom - 4 };
};
const mount = (props: Record<string, unknown> = {}) =>
	render(SortableListHarness, { props: { initial, ...props } });

describe('SortableList pointer drags', () => {
	test('a drop reports one reorder, and the copy goes', async () => {
		const onReorder = vi.fn();
		mount({ onReorder });
		const held = await pickUp(row('a'));
		expect(copy()?.textContent).toContain('Alpha');
		await held.over(below('c'));
		expect(orders()).toEqual(['a,b,c']);
		await held.drop();
		expect(orders()).toEqual(['b,c,a']);
		expect(onReorder).toHaveBeenCalledOnce();
		await expect.poll(copy).toBeNull();
	});

	test('Escape puts the row back and reports nothing', async () => {
		const onReorder = vi.fn();
		mount({ onReorder });
		const held = await pickUp(row('a'));
		await held.over(below('c'));
		await userEvent.keyboard('{Escape}');
		await held.drop();
		expect(orders()).toEqual(['a,b,c']);
		expect(onReorder).not.toHaveBeenCalled();
		await expect.poll(copy).toBeNull();
	});

	test('a row crosses to a list of its group, and no other', async () => {
		mount({ group: 'team', name: 'one' });
		mount({ group: 'team', name: 'two', initial: [{ id: 'x', label: 'Xray' }] });
		mount({ group: 'other', name: 'three', initial: [{ id: 'y', label: 'Yankee' }] });

		const refused = await pickUp(row('a'));
		await refused.over(below('y'));
		expect(copy()!.style.cursor).toBe('not-allowed');
		await refused.drop();
		expect(orders()).toEqual(['a,b,c', 'x', 'y']);

		const taken = await pickUp(row('a'));
		await taken.over(below('x'));
		expect(copy()!.style.cursor).toBe('grabbing');
		await taken.drop();
		expect(orders()).toEqual(['b,c', 'x,a', 'y']);
	});

	test('with a handle, only the handle drags', async () => {
		mount({ handle: true });
		const pressed = await pickUp(row('a'));
		expect(copy()).toBeNull();
		await pressed.drop();
		const held = await pickUp(grip('a'));
		expect(copy()).not.toBeNull();
		await held.cancel();
		expect(orders()).toEqual(['a,b,c']);
	});

	test('a finger pulls a handle at once, and rests on a row first', async () => {
		mount({ handle: true });
		const pulled = await pickUp(grip('a'), 'pulls');
		expect(copy()).not.toBeNull();
		await pulled.over(below('b'));
		await pulled.drop();
		expect(orders()).toEqual(['b,a,c']);
	});

	test('a finger that moves first scrolls, one that rests picks the row up', async () => {
		mount();
		const scrolled = await pickUp(row('a'), 'pulls');
		await scrolled.over(() => middleOf(row('c')));
		expect(copy()).toBeNull();
		await scrolled.drop();
		const held = await pickUp(row('a'), 'rests');
		expect(copy()).not.toBeNull();
		await held.over(below('b'));
		await held.drop();
		expect(orders()).toEqual(['b,a,c']);
	});
});
