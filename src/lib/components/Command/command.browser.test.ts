import { expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { renderInBrowser } from '../Theme/renderInBrowser.test-helper.js';
import Command from './Command.svelte';

test('nested panels share one search box and only expose the current options', async () => {
	const onSelect = vi.fn();
	const onAfterOpen = vi.fn(),
		onAfterClose = vi.fn();
	await renderInBrowser(Command, {
		dialog: true,
		onAfterOpen,
		onAfterClose,
		defaultOpen: true,
		items: [
			{
				items: [
					{
						label: 'Move to',
						value: 'move',
						children: [{ items: [{ label: 'Inbox', value: 'inbox' }] }]
					},
					{ label: 'Delete', value: 'del' }
				]
			}
		],
		onSelect
	});
	const input = page.getByRole('combobox');
	await expect.element(input).toHaveFocus();
	await expect.poll(() => onAfterOpen.mock.calls.length).toBe(1);
	const original = input.element();
	await userEvent.keyboard('{Enter}');
	await expect.element(page.getByRole('option', { name: 'Inbox' })).toBeVisible();
	expect(input.element()).toBe(original);
	const listId = original.getAttribute('aria-controls');
	expect(document.querySelectorAll('[id="' + listId + '"]')).toHaveLength(1);
	await userEvent.keyboard('{Escape}');
	await expect.element(page.getByRole('option', { name: 'Move to' })).toBeVisible();
	await expect.element(input).toHaveFocus();
	await userEvent.keyboard('{Enter}{Enter}');
	expect(onSelect).toHaveBeenCalledExactlyOnceWith('inbox');
	await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
	expect(onAfterOpen).toHaveBeenCalledTimes(1);
	await expect.poll(() => onAfterClose.mock.calls.length).toBe(1);
});
