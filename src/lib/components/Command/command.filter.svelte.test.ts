import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { renderInTheme } from '../Theme/renderInTheme.test-helper.js';
import Command from './Command.svelte';
import CommandLocaleHarness from './CommandLocaleHarness.test.svelte';

const scrollIntoView = Element.prototype.scrollIntoView;
beforeAll(() => {
	Element.prototype.scrollIntoView = vi.fn();
});
afterAll(() => {
	Element.prototype.scrollIntoView = scrollIntoView;
});

const items = [
	{
		heading: 'Desserts',
		items: [
			{ value: 'eclair', label: 'Éclair au café' },
			{ value: 'creme', label: 'Crème brûlée', keywords: ['custard'] },
			{ value: 'tart', label: 'Lemon tart' }
		]
	}
];

const optionLabels = () =>
	screen.queryAllByRole('option').map((option) => option.textContent?.trim());

describe('Command default filter', () => {
	test('ignores case and accents in labels, keywords and values', async () => {
		renderInTheme(Command, { items });
		const input = screen.getByRole('combobox');

		await fireEvent.input(input, { target: { value: 'CAFE' } });
		expect(optionLabels()).toEqual(['Éclair au café']);

		await fireEvent.input(input, { target: { value: 'brulee' } });
		expect(optionLabels()).toEqual(['Crème brûlée']);

		await fireEvent.input(input, { target: { value: 'CUSTARD' } });
		expect(optionLabels()).toEqual(['Crème brûlée']);

		await fireEvent.input(input, { target: { value: 'tárt' } });
		expect(optionLabels()).toEqual(['Lemon tart']);

		await fireEvent.input(input, { target: { value: 'pie' } });
		expect(optionLabels()).toEqual([]);
	});

	test('a custom filter still replaces the default', async () => {
		const filter = vi.fn((item: { value: string }, search: string) => item.value === search);
		renderInTheme(Command, { items, filter });
		await fireEvent.input(screen.getByRole('combobox'), { target: { value: 'tart' } });
		expect(optionLabels()).toEqual(['Lemon tart']);
		expect(filter).toHaveBeenCalled();
	});
});

describe('Command default filter locale', () => {
	const drinks = [
		{
			heading: 'Drinks',
			items: [
				{ value: 'colada', label: 'Piña colada' },
				{ value: 'punch', label: 'Planter punch' }
			]
		}
	];

	test('compares text in the active I18n locale', async () => {
		// English reads ñ as an accented n; Spanish sorts it as a letter of its own.
		const { unmount } = render(CommandLocaleHarness, { locale: 'en', items: drinks });
		await fireEvent.input(screen.getByRole('combobox'), { target: { value: 'pina' } });
		expect(optionLabels()).toEqual(['Piña colada']);
		unmount();

		render(CommandLocaleHarness, { locale: 'es', items: drinks });
		const input = screen.getByRole('combobox');
		await fireEvent.input(input, { target: { value: 'pina' } });
		expect(optionLabels()).toEqual([]);
		await fireEvent.input(input, { target: { value: 'PIÑA' } });
		expect(optionLabels()).toEqual(['Piña colada']);
	});
});

describe('Command ranking', () => {
	const pages = [
		{
			heading: 'Layout',
			items: [
				{ value: 'sortable', label: 'Sortable list' },
				{ value: 'table', label: 'Table' }
			]
		},
		{
			heading: 'Navigation',
			items: [
				{ value: 'tabbar', label: 'Tabbar' },
				{ value: 'tabs', label: 'Tabs' },
				{ value: 'button', label: 'Button', keywords: ['press'] }
			]
		}
	];
	const headings = () =>
		screen.getAllByRole('group').map((group) => group.getAttribute('aria-label'));
	const marks = () =>
		Array.from(document.querySelectorAll('[role="option"] .font-semibold'), (node) =>
			node.textContent?.trim()
		);
	const search = (value: string) =>
		fireEvent.input(screen.getByRole('combobox'), { target: { value } });

	test('the best answer comes first, with its group, and is the one Enter picks', async () => {
		const onSelect = vi.fn();
		renderInTheme(Command, { items: pages, onSelect });
		await search('tab');
		expect(optionLabels()).toEqual(['Tabs', 'Tabbar', 'Table', 'Sortable list']);
		expect(headings()).toEqual(['Navigation', 'Layout']);
		expect(marks()).toEqual(['Tab', 'Tab', 'Tab', 'tab']);
		expect(screen.getByRole('option', { name: 'Tabs' })).toBeInTheDocument();
		await fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' });
		expect(onSelect).toHaveBeenCalledExactlyOnceWith('tabs');

		await search('');
		expect(optionLabels()).toEqual(['Sortable list', 'Table', 'Tabbar', 'Tabs', 'Button']);
		expect(marks()).toEqual([]);
	});

	test('near matches show only when nothing matches', async () => {
		renderInTheme(Command, { items: pages });
		await search('btn');
		expect(optionLabels()).toEqual(['Button']);
		await search('tabel');
		expect(optionLabels()).toEqual(['Table']);
		await search('press');
		expect(optionLabels()).toEqual(['Button']);
		expect(marks()).toEqual([]);
		await search('zzz');
		expect(optionLabels()).toEqual([]);
	});

	test('the limit keeps the best items', async () => {
		renderInTheme(Command, { items: pages, limit: 2 });
		await search('tab');
		expect(optionLabels()).toEqual(['Tabs', 'Table']);
	});

	test('rank={false} keeps the order given and literal matches', async () => {
		renderInTheme(Command, { items: pages, rank: false });
		await search('tab');
		expect(optionLabels()).toEqual(['Sortable list', 'Table', 'Tabbar', 'Tabs']);
		expect(marks()).toEqual([]);
		await search('btn');
		expect(optionLabels()).toEqual([]);
	});

	test('a custom filter keeps the order given', async () => {
		renderInTheme(Command, {
			items: pages,
			filter: (item: { label: string }, query: string) => item.label.toLowerCase().includes(query)
		});
		await search('tab');
		expect(optionLabels()).toEqual(['Sortable list', 'Table', 'Tabbar', 'Tabs']);
		expect(marks()).toEqual([]);
	});
});
