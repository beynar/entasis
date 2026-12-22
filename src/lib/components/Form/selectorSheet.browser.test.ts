import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { renderInBrowser } from '../Theme/renderInBrowser.test-helper.js';
import Select from './Select/Select.svelte';
import Combobox from './Combobox/Combobox.svelte';
import Autocomplete from './Autocomplete/Autocomplete.svelte';
import TagsInput from './TagsInput/TagsInput.svelte';
import TimeInput from './TimeInput/TimeInput.svelte';
import type { OpenChangeDetails } from '$lib/utils/openChange.js';
const items = [
	{ value: 'a', label: 'Apple' },
	{ value: 'p', label: 'Pear' }
];
const viewport = [innerWidth, innerHeight] as const;
beforeEach(async () => {
	await page.viewport(390, 800);
});
afterEach(async () => {
	await page.viewport(...viewport);
});
const dialog = () => page.getByRole('dialog');
const trigger = () => page.getByRole('combobox', { name: 'Fruit' });
for (const [name, component] of [
	['Combobox', Combobox],
	['Autocomplete', Autocomplete],
	['TagsInput', TagsInput]
] as const) {
	test(
		name + ' shares the editable query with the sheet and restores focus without reopening',
		async () => {
			const onValueChange = vi.fn();
			await renderInBrowser(component, {
				items,
				mobileSheet: true,
				label: 'Fruit',
				openOnFocus: true,
				onValueChange
			});
			await userEvent.click(trigger());
			await expect.element(dialog()).toHaveAccessibleName('Fruit');
			const input = dialog().getByRole('combobox');
			await expect.element(input).toHaveFocus();
			await userEvent.fill(input, 'pe');
			await expect.element(dialog().getByRole('option', { name: 'Apple' })).not.toBeInTheDocument();
			await userEvent.click(dialog().getByRole('option', { name: 'Pear' }));
			// Autocomplete commits typed text as well as a chosen suggestion.
			expect(onValueChange).toHaveBeenCalledTimes(name === 'Autocomplete' ? 2 : 1);
			if (name === 'TagsInput') {
				await expect.element(input).toHaveFocus();
				await userEvent.keyboard('{Escape}');
			}
			await expect.element(dialog()).not.toBeInTheDocument();
			await expect.element(trigger()).toHaveFocus();
		}
	);
}
test('Select can refuse one dismissal, then accept the keyboard choice in the sheet', async () => {
	const refuse = vi.fn((next: boolean, details: OpenChangeDetails) => {
		if (!next && details.reason === 'escape-key') details.cancel();
	});
	await renderInBrowser(Select, { items, mobileSheet: true, label: 'Fruit', onOpenChange: refuse });
	await userEvent.click(trigger());
	const list = dialog().getByRole('listbox');
	await expect.element(list).toHaveFocus();
	await userEvent.keyboard('{Escape}');
	await expect.element(list).toHaveFocus();
	expect(refuse).toHaveBeenCalledTimes(2);
	await userEvent.keyboard('{End}{Enter}');
	await expect.element(trigger()).toHaveTextContent('Pear');
	await expect.element(trigger()).toHaveFocus();
});
test('a sheet keeps pre-existing tags navigable and returns focus to the visible input', async () => {
	const change = vi.fn();
	await renderInBrowser(TagsInput, {
		mobileSheet: true,
		label: 'Fruit',
		items,
		defaultValue: ['a', 'p'],
		onValueChange: change
	});
	await userEvent.click(trigger());
	const input = dialog().getByRole('combobox');
	await expect.element(input).toHaveFocus();
	await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
	await expect.element(dialog().getByRole('button', { name: 'Remove Apple' })).toHaveFocus();
	await userEvent.keyboard('{Delete}');
	await expect.element(dialog().getByRole('button', { name: 'Remove Pear' })).toHaveFocus();
	await userEvent.keyboard('{Delete}');
	await expect.element(input).toHaveFocus();
	expect(change).toHaveBeenLastCalledWith([]);
});
test('Autocomplete completes text and holds back the inline preview on deletion in a sheet', async () => {
	await renderInBrowser(Autocomplete, {
		mobileSheet: true,
		label: 'Fruit',
		items,
		mode: 'both',
		autoHighlight: true
	});
	await userEvent.click(trigger());
	const input = dialog().getByRole('combobox');
	await expect.element(input).toHaveFocus();
	await userEvent.keyboard('ap');
	await expect.element(input).toHaveValue('apple');
	expect((input.element() as HTMLInputElement).selectionStart).toBe(2);
	await userEvent.keyboard('{Backspace}');
	await expect.element(input).toHaveValue('ap');
});
test('a filterable Select leaves Tab with the modal and returns focus to the trigger', async () => {
	await renderInBrowser(Select, { mobileSheet: true, label: 'Fruit', items, filter: true });
	await userEvent.click(trigger());
	await expect.element(dialog()).toHaveAccessibleName('Fruit');
	const search = dialog().getByRole('searchbox');
	await expect.element(search).toHaveFocus();
	await userEvent.fill(search, 'app');
	await userEvent.keyboard('{Enter}');
	await expect.element(trigger()).toHaveTextContent('Apple');
	await expect.element(trigger()).toHaveFocus();
});
test('TimeInput opens its wheels in a sheet', async () => {
	await renderInBrowser(TimeInput, { mobileSheet: true, label: 'Meeting' });
	await userEvent.click(page.getByPlaceholder('HH:MM'));
	await expect.element(dialog().getByRole('group', { name: 'Time picker' })).toBeVisible();
	await expect.element(dialog()).toHaveAccessibleName('Meeting');
	await userEvent.keyboard('{Escape}');
	await expect.element(dialog()).not.toBeInTheDocument();
});

for (const mobileSheet of [false, true]) {
	test(
		'filter focus is still inside a required Select with mobileSheet=' + mobileSheet,
		async () => {
			const onAfterOpen = vi.fn();
			await renderInBrowser(Select, {
				items,
				label: 'Fruit',
				required: true,
				validationMode: 'blur',
				filter: true,
				mobileSheet,
				onAfterOpen
			});
			const field = page.getByRole('combobox', { name: /Fruit/ });
			const control = field.element() as HTMLButtonElement;
			control.focus();
			await userEvent.keyboard('{ArrowDown}');
			await expect.element(page.getByRole('searchbox')).toHaveFocus();
			await expect.poll(() => onAfterOpen.mock.calls.length).toBe(1);
			expect(control.getAttribute('aria-invalid')).not.toBe('true');
			await userEvent.keyboard('{Escape}');
			await expect.element(field).toHaveFocus();
			expect(control.getAttribute('aria-invalid')).not.toBe('true');
			control.blur();
			await expect.element(field).toHaveAttribute('aria-invalid', 'true');
		}
	);
}
