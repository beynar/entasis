import { test, expect, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { checkPattern } from '$lib/testing/apg.test-helper.js';
import { renderInBrowser } from '../Theme/renderInBrowser.test-helper.js';
import Harness from './TransferHarness.test.svelte';
const items = [
	{ value: 'ana', label: 'Ána' },
	{ value: 'bob', label: 'Bob' },
	{ value: 'dan', label: 'Dan', disabled: true },
	{ value: 'cat', label: 'Cat' }
];
const row = (name: string) => page.getByRole('option', { name, exact: true });
const list = (name: string) => page.getByRole('listbox', { name, exact: true });
const search = (name: string) => page.getByRole('searchbox', { name: 'Search · ' + name });
const submitted = () =>
	new FormData(page.getByTestId('transfer-form').element() as HTMLFormElement).getAll('people');
for (const dir of ['ltr', 'rtl'] as const) {
	test(
		'the two multi-select lists use roving focus and mirrored transfer keys in ' + dir,
		async () => {
			const change = vi.fn();
			await renderInBrowser(Harness, { dir, items, onValueChange: change });
			(row('Ána').element() as HTMLElement).focus();
			await userEvent.keyboard('{Space}{ArrowDown}{Space}');
			expect(change).not.toHaveBeenCalled();
			await userEvent.keyboard(dir === 'ltr' ? '{ArrowRight}' : '{ArrowLeft}');
			await expect.element(list('Selected').getByRole('option', { name: 'Bob' })).toHaveFocus();
			expect(change).toHaveBeenCalledExactlyOnceWith(['ana', 'bob']);
			expect(submitted()).toEqual(['ana', 'bob']);
			await userEvent.keyboard('{Enter}');
			await expect.element(list('Available').getByRole('option', { name: 'Bob' })).toHaveFocus();
			expect(submitted()).toEqual(['ana']);
		}
	);
	test('listbox pattern in ' + dir, async () => {
		await renderInBrowser(Harness, { dir, items });
		await checkPattern(list('Available').element(), 'listbox', { dir });
	});
}
test('search leaves picks in place, select all targets visible rows and no transfer includes disabled options', async () => {
	const change = vi.fn();
	await renderInBrowser(Harness, { items, onValueChange: change });
	await userEvent.click(row('Bob'));
	await userEvent.fill(search('Available'), 'ana');
	await expect.element(row('Bob')).not.toBeInTheDocument();
	await userEvent.click(page.getByRole('button', { name: 'Select all · Available' }));
	await expect.element(page.getByRole('button', { name: 'Clear · Available' })).toBeVisible();
	await userEvent.click(page.getByRole('button', { name: 'Move to Selected' }));
	expect(submitted()).toEqual(['ana', 'bob']);
	await userEvent.fill(search('Available'), '');
	await expect.element(row('Dan')).toBeDisabled();
	await userEvent.fill(search('Selected'), 'bob');
	await expect.element(row('Ána')).not.toBeInTheDocument();
	await expect.element(row('Cat')).toBeVisible();
	expect(change).toHaveBeenCalledTimes(1);
});
test('dragging a checked row moves the group, then dragging an unchecked row back moves only it', async () => {
	const change = vi.fn();
	await renderInBrowser(Harness, { items, onValueChange: change });
	await userEvent.click(row('Ána'));
	await userEvent.click(row('Bob'));
	await userEvent.dragAndDrop(row('Ána').element(), list('Selected').element());
	await expect.poll(submitted).toEqual(['ana', 'bob']);
	await expect
		.poll(() => document.querySelectorAll('[inert][aria-hidden=true][role=option]').length)
		.toBe(0);
	await userEvent.dragAndDrop(row('Bob').element(), list('Available').element());
	await expect.poll(submitted).toEqual(['ana']);
	expect(change).toHaveBeenCalledTimes(2);
});
test('read-only keeps assigned values in native forms and disabled omits them', async () => {
	const change = vi.fn();
	const props = { items, defaultValue: ['ana', 'dan'], readOnly: true, onValueChange: change };
	const view = await renderInBrowser(Harness, props);
	expect(submitted()).toEqual(['ana']);
	await expect.element(list('Selected')).toHaveAttribute('aria-readonly', 'true');
	await userEvent.click(row('Ána'));
	await userEvent.keyboard('{Enter}');
	expect(change).not.toHaveBeenCalled();
	await view.rerender({ ...props, disabled: true });
	expect(submitted()).toEqual([]);
});
test('paging preserves picks, limits rendered rows and follows a keyboard transfer across pages', async () => {
	const people = items.filter((item) => !item.disabled);
	await renderInBrowser(Harness, { items: people, pageSize: 1, defaultValue: ['ana'] });
	await userEvent.click(row('Bob'));
	await userEvent.click(
		page.getByRole('navigation', { name: 'Available' }).getByRole('button', { name: /next page/i })
	);
	await userEvent.click(row('Cat'));
	await userEvent.keyboard('{Enter}');
	await expect.element(list('Selected').getByRole('option', { name: 'Cat' })).toHaveFocus();
	expect(submitted()).toEqual(['ana', 'bob', 'cat']);
	await userEvent.fill(search('Selected'), 'ana');
	await expect.element(list('Selected').getByRole('option', { name: 'Ána' })).toBeVisible();
});
test('a11y:transfer-list.transfer Enter moves a single unchecked row without selecting it again', async () => {
	await renderInBrowser(Harness, { items });
	(row('Bob').element() as HTMLElement).focus();
	await userEvent.keyboard('{Enter}');
	const target = list('Selected').getByRole('option', { name: 'Bob' });
	await expect.element(target).toHaveFocus();
	await expect.element(target).toHaveAttribute('aria-selected', 'false');
	await expect.element(page.getByRole('button', { name: 'Move to Available' })).toBeDisabled();
});
test('only enabled, present assignments satisfy native required', async () => {
	await renderInBrowser(Harness, { items, defaultValue: ['dan', 'gone'], required: true });
	const form = page.getByTestId('transfer-form').element() as HTMLFormElement;
	expect(form.checkValidity()).toBe(false);
	await userEvent.click(row('Bob'));
	await userEvent.click(page.getByRole('button', { name: 'Move to Selected' }));
	expect(form.checkValidity()).toBe(true);
});

test('external assignments, disabled options and removal invalidate only the affected picks', async () => {
	const props = { items, value: [] as string[] };
	const view = await renderInBrowser(Harness, props);
	await userEvent.click(row('Bob'));
	await userEvent.click(row('Cat'));
	await userEvent.click(row('Ána'));
	await view.rerender({ ...props, value: ['bob'] });
	await expect
		.element(list('Selected').getByRole('option', { name: 'Bob' }))
		.toHaveAttribute('aria-selected', 'false');
	await expect.element(row('Cat')).toHaveAttribute('aria-selected', 'true');
	await view.rerender({ ...props, items: [items[0], items[1], { ...items[3], disabled: true }] });
	await view.rerender({ ...props, items: [items[0], items[1]] });
	await view.rerender(props);
	await expect.element(row('Bob')).toHaveAttribute('aria-selected', 'false');
	await expect.element(row('Cat')).toHaveAttribute('aria-selected', 'false');
	await expect.element(row('Ána')).toHaveAttribute('aria-selected', 'true');
});
test('a removed last page stays on the previous page when data grows again', async () => {
	const people = items.filter((item) => !item.disabled);
	const props = { items: people, pageSize: 1, value: [] as string[] };
	const view = await renderInBrowser(Harness, props);
	const next = page
		.getByRole('navigation', { name: 'Available' })
		.getByRole('button', { name: /next page/i });
	await userEvent.click(next);
	await userEvent.click(next);
	await expect.element(row('Cat')).toBeVisible();
	await view.rerender({ ...props, value: ['cat'] });
	await expect.element(row('Bob')).toBeVisible();
	await view.rerender(props);
	await expect.element(row('Bob')).toBeVisible();
});

test('disabling drag after a drag-and-drop still allows clicking rows to select them', async () => {
	const props = { items, draggable: true };
	const view = await renderInBrowser(Harness, props);
	await userEvent.dragAndDrop(row('Bob').element(), list('Selected').element());
	await expect.poll(submitted).toEqual(['bob']);

	await view.rerender({ ...props, draggable: false });
	await userEvent.click(row('Cat'));
	await expect.element(row('Cat')).toHaveAttribute('aria-selected', 'true');
	await userEvent.click(page.getByRole('button', { name: 'Move to Selected' }));
	expect(submitted()).toEqual(['bob', 'cat']);
});

test('Escape during a drag leaves the row as it was once the button is let go', async () => {
	await renderInBrowser(Harness, { items, draggable: true });
	const option = row('Bob').element() as HTMLElement;
	const { x, y } = option.getBoundingClientRect();
	const at = (type: string, moved = 0) =>
		option.dispatchEvent(
			new PointerEvent(type, {
				bubbles: true,
				cancelable: true,
				pointerId: 1,
				pointerType: 'mouse',
				buttons: type === 'pointerup' ? 0 : 1,
				clientX: x + 10 + moved,
				clientY: y + 10
			})
		);
	at('pointerdown');
	at('pointermove', 12);
	await expect
		.poll(() => document.querySelector('span[aria-hidden=true][style*=translate3d]'))
		.not.toBeNull();
	await userEvent.keyboard('{Escape}');
	await expect
		.poll(() => document.querySelector('span[aria-hidden=true][style*=translate3d]'))
		.toBeNull();
	at('pointerup', 12);
	option.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
	await expect.element(row('Bob')).toHaveAttribute('aria-selected', 'false');
	await userEvent.click(row('Bob'));
	await expect.element(row('Bob')).toHaveAttribute('aria-selected', 'true');
});
