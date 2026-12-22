import { expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { renderInBrowser } from '../Theme/renderInBrowser.test-helper.js';
import { createRawSnippet } from 'svelte';
import Trace from './Trace.svelte';
test('a11y:trace.inspect the same operation keeps focus and detail when switching to the shared time axis', async () => {
	const items = [
		{
			id: 'a',
			label: 'Test',
			start: 0,
			end: 1000,
			children: [{ id: 'b', label: 'Run', start: 100, end: 700, detail: 'Tests passed' }]
		}
	];
	const onValueChange = vi.fn();
	const view = await renderInBrowser(Trace, { items, onValueChange });
	const parent = page.getByRole('button', { name: /Test/ });
	const child = page.getByRole('button', { name: /Run/ });
	(parent.element() as HTMLElement).focus();
	await userEvent.keyboard('{ArrowDown}{Enter}');
	await expect.element(child).toHaveFocus();
	expect(onValueChange).toHaveBeenCalledExactlyOnceWith('b');
	await view.rerender({ items, onValueChange, view: 'timeline' });
	await expect.element(child).toHaveFocus();
	await expect.element(page.getByText('Tests passed')).toBeVisible();
	const bar = child.element().querySelector<HTMLElement>('[style*="--trace-start"]')!;
	expect(bar.style.getPropertyValue('--trace-start')).toBe('10%');
	expect(bar.style.getPropertyValue('--trace-width')).toBe('60%');
});
test('a live update ends the clock without publishing a user selection', async () => {
	const onValueChange = vi.fn();
	const items = [{ id: 'a', label: 'Build', start: 0 }];
	const view = await renderInBrowser(Trace, {
		items,
		onValueChange,
		defaultValue: 'a',
		startedAt: Date.now() - 2000
	});
	await expect.element(page.getByRole('button', { name: /Running/ })).toBeVisible();
	await view.rerender({
		items: [{ ...items[0], end: 3000, status: 'error', detail: 'Timed out' }],
		onValueChange
	});
	await expect.element(page.getByText('Timed out')).toBeVisible();
	expect(onValueChange).not.toHaveBeenCalled();
});
test('leaves the keys of embedded editors alone while rows stay keyboard-navigable', async () => {
	const onValueChange = vi.fn();
	await renderInBrowser(Trace, {
		items: [
			{ id: 'a', label: 'Compile', start: 0 },
			{ id: 'b', label: 'Check', start: 0 }
		],
		defaultValue: 'a',
		onValueChange,
		detail: createRawSnippet(() => ({ render: () => '<input aria-label="Note"/>' }))
	});
	const input = page.getByRole('textbox', { name: 'Note' });
	await userEvent.click(input);
	await userEvent.keyboard('{ArrowDown}{Home}');
	await expect.element(input).toHaveFocus();
	(page.getByRole('button', { name: /Compile/ }).element() as HTMLElement).focus();
	await userEvent.keyboard('{ArrowDown}{Enter}');
	await expect.element(page.getByRole('button', { name: /Check/ })).toHaveFocus();
	expect(onValueChange).toHaveBeenCalledExactlyOnceWith('b');
});

test('playback only reformats intervals whose duration changed', async () => {
	const formatDuration = vi.fn((ms: number) => ms + ' ms');
	const items = [
		{ id: 'done', label: 'Build', start: 0, end: 800 },
		{ id: 'active', label: 'Check', start: 800, end: 4000 }
	];
	const view = await renderInBrowser(Trace, { items, elapsed: 1000, formatDuration });
	expect(formatDuration).toHaveBeenCalledWith(800);
	formatDuration.mockClear();
	await view.rerender({ items, elapsed: 1100, formatDuration });
	expect(formatDuration).toHaveBeenCalledExactlyOnceWith(300);
});

test('density changes row height and vertical spacing in timeline view', async () => {
	const items = [
		{ id: 'a', label: 'Fetch', start: 0, end: 500 },
		{ id: 'b', label: 'Build', start: 500, end: 1200 },
		{ id: 'c', label: 'Deploy', start: 1200, end: 2000 }
	];
	const view = await renderInBrowser(Trace, { items, view: 'timeline', density: 'compact' });
	const measure = () => ({
		list: document.querySelector<HTMLElement>('[data-slot="trace"] ol')!.getBoundingClientRect()
			.height,
		row: page.getByRole('button', { name: /Fetch/ }).element().getBoundingClientRect().height
	});
	const compact = measure();
	await view.rerender({ items, view: 'timeline', density: 'normal' });
	const normal = measure();
	await view.rerender({ items, view: 'timeline', density: 'comfortable' });
	const comfortable = measure();
	expect(normal.row).toBeGreaterThan(compact.row);
	expect(comfortable.row).toBeGreaterThan(normal.row);
	expect(normal.list).toBeGreaterThan(compact.list);
	expect(comfortable.list).toBeGreaterThan(normal.list);
});
