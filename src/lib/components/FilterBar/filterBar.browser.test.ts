import { test, expect, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { checkPattern } from '$lib/testing/apg.test-helper.js';
import { renderInBrowser } from '../Theme/renderInBrowser.test-helper.js';
import FilterBar from './FilterBar.svelte';
import type { FilterField, FilterQuery } from './filterBar.props.js';

const fields: FilterField[] = [
	{ key: 'name', label: 'Name' },
	{ key: 'points', label: 'Points', type: 'number' },
	{ key: 'complete', label: 'Complete', type: 'boolean' }
];
const preset: FilterQuery = {
	join: 'and',
	rules: [
		{ id: 'a', field: 'name', operator: 'contains', value: 'test' },
		{ id: 'b', field: 'points', operator: 'gte', value: 3 }
	]
};
const button = (name: string) => page.getByRole('button', { name, exact: true });
const combo = (name: string) => page.getByRole('combobox', { name });
const option = (name: string) => page.getByRole('option', { name, exact: true });
const input = () => page.getByRole('textbox', { name: 'Value' });
const picker = () => page.getByRole('dialog', { name: 'Filter' });
const toolbar = () => page.getByRole('toolbar', { name: 'Filter' });
for (const dir of ['ltr', 'rtl'] as const) {
	test('a single tab stop and logical navigation in ' + dir, async () => {
		await renderInBrowser(FilterBar, { fields, defaultValue: preset });
		toolbar().element().setAttribute('dir', dir);
		await checkPattern(toolbar().element(), 'toolbar', { dir });
	});
}
test('cancel discards a draft. Enter adds a filter, Apply edits in place and Clear preserves locked filters', async () => {
	const change = vi.fn();
	await renderInBrowser(FilterBar, {
		fields,
		onValueChange: change,
		locked: [{ id: 'locked', field: 'points', operator: 'gt', value: 0 }]
	});
	await userEvent.click(button('Add filter'));
	await userEvent.fill(input(), 'Draft');
	await userEvent.keyboard('{Escape}');
	await expect.element(picker()).not.toBeInTheDocument();
	expect(change).not.toHaveBeenCalled();
	await userEvent.click(button('Add filter'));
	await userEvent.fill(input(), 'Berlin');
	await userEvent.keyboard('{Enter}');
	await expect.element(picker()).not.toBeInTheDocument();
	expect(change).toHaveBeenCalledTimes(1);
	const id = change.mock.calls[0][0].rules[0].id;
	await userEvent.click(button('Name contains Berlin'));
	await userEvent.fill(input(), 'Paris');
	await userEvent.click(button('Apply'));
	await expect.element(picker()).not.toBeInTheDocument();
	expect(change).toHaveBeenLastCalledWith({
		join: 'and',
		rules: [{ field: 'name', id, operator: 'contains', value: 'Paris' }]
	});
	await userEvent.click(button('Clear filters'));
	expect(change).toHaveBeenLastCalledWith({ join: 'and', rules: [] });
	await expect.element(page.getByText('Points', { exact: true })).toBeVisible();
	await expect
		.element(toolbar().getByRole('button', { name: /locked filter/i }))
		.toHaveAttribute('aria-disabled', 'true');
});
test('a group starts with an actual rule, accepts false and disappears with its last child', async () => {
	const change = vi.fn();
	await renderInBrowser(FilterBar, { fields, onValueChange: change });
	await userEvent.click(button('Add group'));
	await userEvent.click(combo('Field'));
	await userEvent.click(option('Complete'));
	await userEvent.click(combo('Value'));
	await userEvent.click(option('No'));
	await userEvent.click(button('Apply'));
	await expect.element(picker()).not.toBeInTheDocument();
	expect(change.mock.calls[0][0].rules[0]).toMatchObject({
		join: 'or',
		rules: [{ field: 'complete', operator: 'eq', value: false }]
	});
	await userEvent.click(button('Remove Complete = No'));
	expect(change).toHaveBeenLastCalledWith({ join: 'and', rules: [] });
	await expect.element(toolbar().getByRole('group')).not.toBeInTheDocument();
});
test('views apply independent snapshots and custom queries can be saved', async () => {
	const onSaveView = vi.fn(),
		onViewChange = vi.fn(),
		onValueChange = vi.fn();
	const saved = { value: 'draft', label: 'Drafts', query: preset };
	await renderInBrowser(FilterBar, {
		fields,
		onSaveView,
		onViewChange,
		onValueChange,
		views: [saved]
	});
	await userEvent.click(combo('Saved views'));
	await userEvent.click(option('Drafts'));
	expect(onViewChange).toHaveBeenLastCalledWith(saved);
	expect(onValueChange.mock.calls[0][0].rules).not.toBe(preset.rules);
	await userEvent.click(button('and, Switch to or'));
	await userEvent.click(button('Save view'));
	await userEvent.fill(page.getByRole('textbox', { name: 'View name' }), 'Team');
	await userEvent.click(picker().getByRole('button', { name: 'Save view' }));
	expect(onSaveView).toHaveBeenCalledWith({ label: 'Team', query: { ...preset, join: 'or' } });
	expect(preset.join).toBe('and');
});
test('read-only keeps rules reachable, disabled skips the entire toolbar', async () => {
	const onValueChange = vi.fn();
	const props = { fields, defaultValue: preset, onValueChange };
	const view = await renderInBrowser(FilterBar, { ...props, readOnly: true });
	const rule = button('Name contains test');
	(rule.element() as HTMLElement).focus();
	await userEvent.keyboard('{Enter}');
	await expect.element(rule).toHaveFocus();
	await expect.element(picker()).not.toBeInTheDocument();
	await view.rerender({ ...props, disabled: true });
	await expect.element(rule).toBeDisabled();
	expect(onValueChange).not.toHaveBeenCalled();
});
test('a disabled bar closes its editor, then restores one entry point and focus on removal', async () => {
	const props = { fields, defaultValue: preset };
	const view = await renderInBrowser(FilterBar, props);
	await userEvent.click(button('Add filter'));
	await expect.element(picker()).toBeVisible();
	await view.rerender({ ...props, disabled: true });
	await expect.element(picker()).not.toBeInTheDocument();
	await view.rerender({ ...props, disabled: false });
	const stops = () => toolbar().element().querySelectorAll('[tabindex="0"]').length;
	await expect.poll(stops).toBe(1);
	(button('Remove Name contains test').element() as HTMLElement).focus();
	await userEvent.keyboard('{Enter}');
	await expect.element(button('Name contains test')).not.toBeInTheDocument();
	await expect.poll(() => toolbar().element().contains(document.activeElement)).toBe(true);
	expect(stops()).toBe(1);
});
test('a numeric filter commits zero on Enter', async () => {
	const change = vi.fn();
	await renderInBrowser(FilterBar, { fields: [fields[1]], onValueChange: change });
	await userEvent.click(button('Add filter'));
	await userEvent.fill(page.getByRole('spinbutton', { name: 'Value' }), '0');
	await userEvent.keyboard('{Enter}');
	await expect.element(picker()).not.toBeInTheDocument();
	expect(change.mock.calls[0][0].rules[0]).toMatchObject({ value: 0, field: 'points' });
});

test('a saved remote rule has an initial value and retains the new label after selecting a result', async () => {
	const change = vi.fn();
	const remote: FilterField = {
		key: 'owner',
		label: 'Assignee',
		type: 'select',
		items: async (text) => (text?.startsWith('Jo') ? [{ value: 'u45', label: 'Jo Chang' }] : [])
	};
	await renderInBrowser(FilterBar, {
		fields: [remote],
		defaultValue: {
			join: 'and',
			rules: [{ id: 'owner', field: 'owner', operator: 'eq', value: 'Lea' }]
		},
		onValueChange: change
	});
	await userEvent.click(button('Assignee = Lea'));
	await expect.element(combo('Value')).toHaveAttribute('placeholder', 'Lea');
	await userEvent.fill(combo('Value'), 'Jo');
	await userEvent.click(option('Jo Chang'));
	await userEvent.click(button('Apply'));
	await expect.element(button('Assignee = Jo Chang')).toBeVisible();
	expect(change.mock.calls[0][0].rules[0]).toMatchObject({ value: 'u45', valueLabel: 'Jo Chang' });
	await userEvent.click(button('Assignee = Jo Chang'));
	await expect.element(combo('Value')).toHaveAttribute('placeholder', 'Jo Chang');
});
test('the mobile editor retains a stored calendar date and dismisses on Escape', async () => {
	const viewport = [innerWidth, innerHeight] as const;
	try {
		await page.viewport(390, 800);
		const change = vi.fn();
		await renderInBrowser(FilterBar, {
			fields: [{ key: 'due', label: 'Due', type: 'date' }],
			defaultValue: {
				join: 'and',
				rules: [{ id: 'd', field: 'due', operator: 'eq', value: '2027-01-03' }]
			},
			onValueChange: change
		});
		await userEvent.click(toolbar().getByRole('button', { name: /^Due =/ }));
		await expect.element(picker()).toBeVisible();
		await expect.poll(() => picker().element().getBoundingClientRect().width).toBeGreaterThan(330);
		await userEvent.keyboard('{Escape}');
		await expect.element(picker()).not.toBeInTheDocument();
		expect(change).not.toHaveBeenCalled();
	} finally {
		await page.viewport(...viewport);
	}
});
