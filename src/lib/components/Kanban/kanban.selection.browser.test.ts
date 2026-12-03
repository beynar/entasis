// Kanban multi-select in real engines (Chromium and WebKit): ⌘/Ctrl-click toggles a card,
// Shift-click adds the range from the last clicked card within its column, the keyboard toggles
// (Ctrl/⌘+Space), extends (Shift+Space, Shift+Arrow), selects a column (Ctrl/⌘+A) and clears
// (Escape). Selected cards carry `data-selected` and `aria-selected`; a plain click selects
// nothing, and a click on a list's empty space clears.
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Kanban from './Kanban.svelte';
import KanbanHarness from './KanbanHarness.test.svelte';
import type { KanbanColumnData } from './kanban.props.js';

type Card = { id: string; title: string };

const board = (): KanbanColumnData<Card>[] => [
	{
		id: 'todo',
		title: 'Todo',
		cards: [
			{ id: 'a', title: 'Alpha' },
			{ id: 'b', title: 'Bravo' },
			{ id: 'c', title: 'Charlie' },
			{ id: 'e', title: 'Echo' }
		]
	},
	{ id: 'doing', title: 'Doing', cards: [{ id: 'd', title: 'Delta' }] }
];

const mount = (props: Record<string, unknown> = {}) =>
	render(KanbanHarness, {
		props: { initial: board(), selectionMode: 'multiple', animated: false, ...props }
	});

const card = (id: string) => document.querySelector<HTMLElement>(`[data-kanban-card="${id}"]`)!;
const bound = () =>
	JSON.parse(document.querySelector('[data-testid="selection"]')!.textContent!) as string[];
const marked = () =>
	[...document.querySelectorAll('[data-kanban] [data-selected]')].map((element) =>
		element.getAttribute('data-kanban-card')
	);
const press = async (...keys: string[]) => {
	for (const key of keys) await userEvent.keyboard(key);
};
const toggleClick = (id: string) => userEvent.click(card(id), { modifiers: ['ControlOrMeta'] });
const shiftClick = (id: string) => userEvent.click(card(id), { modifiers: ['Shift'] });

describe('Kanban selection by pointer', () => {
	test('⌘/Ctrl-click toggles a card; the state lands in bind:selection and the hooks', async () => {
		const onSelectionChange = vi.fn();
		mount({ onSelectionChange });
		await toggleClick('b');
		await toggleClick('d');
		expect(bound()).toEqual(['b', 'd']);
		expect(onSelectionChange).toHaveBeenLastCalledWith(['b', 'd']);
		expect(marked()).toEqual(['b', 'd']);
		expect(card('b').getAttribute('aria-selected')).toBe('true');
		expect(card('a').getAttribute('aria-selected')).toBe('false');
		await toggleClick('b');
		expect(bound()).toEqual(['d']);
		expect(onSelectionChange).toHaveBeenCalledTimes(3);
	});

	test('Shift-click adds the range from the last clicked card, within its column', async () => {
		mount();
		await toggleClick('a');
		await shiftClick('c');
		expect(bound()).toEqual(['a', 'b', 'c']);
		// Across columns there is no range: the card alone is added and becomes the anchor.
		await shiftClick('d');
		expect(bound()).toEqual(['a', 'b', 'c', 'd']);
	});

	test('a plain click selects nothing; a click on empty list space clears', async () => {
		const onSelectionChange = vi.fn();
		mount({ onSelectionChange, initialSelection: ['a'] });
		await userEvent.click(card('b'));
		expect(bound()).toEqual(['a']);
		expect(onSelectionChange).not.toHaveBeenCalled();
		const list = card('d').parentElement!;
		const rect = list.getBoundingClientRect();
		await userEvent.click(list, {
			position: { x: rect.width / 2, y: rect.height - 4 }
		});
		expect(bound()).toEqual([]);
	});

	test('single mode keeps one card', async () => {
		mount({ selectionMode: 'single' });
		await toggleClick('a');
		await toggleClick('c');
		expect(bound()).toEqual(['c']);
		const list = document.querySelector('[role="listbox"]')!;
		expect(list.hasAttribute('aria-multiselectable')).toBe(false);
	});

	test('is opt-in: without selectionMode a modified click selects nothing', async () => {
		render(KanbanHarness, { props: { initial: board() } });
		const wrapper = document.querySelector<HTMLElement>('[data-dnd-item="a"]')!;
		await userEvent.click(wrapper, { modifiers: ['ControlOrMeta'] });
		expect(bound()).toEqual([]);
		expect(document.querySelector('[data-kanban] [data-selected]')).toBeNull();
		expect(wrapper.hasAttribute('aria-selected')).toBe(false);
	});

	test('defaultSelection seeds an unbound board, and later clicks still report', async () => {
		const onSelectionChange = vi.fn();
		render(Kanban, {
			props: {
				columns: board(),
				selectionMode: 'multiple',
				defaultSelection: ['c'],
				onSelectionChange
			}
		});
		expect(marked()).toEqual(['c']);
		await toggleClick('a');
		expect(onSelectionChange).toHaveBeenCalledWith(['c', 'a']);
		expect(marked()).toEqual(['a', 'c']);
	});
});

describe('Kanban selection by keyboard', () => {
	test('Ctrl/⌘+Space toggles, Shift+Arrow and Shift+Space extend, Escape clears', async () => {
		mount();
		card('a').focus();
		await press('{ControlOrMeta>} {/ControlOrMeta}');
		expect(bound()).toEqual(['a']);
		await press('{Shift>}{ArrowDown}{/Shift}');
		expect(bound()).toEqual(['a', 'b']);
		expect((document.activeElement as HTMLElement).dataset.kanbanCard).toBe('b');
		await press('{ArrowDown}', '{ArrowDown}');
		await press('{Shift>} {/Shift}');
		expect(bound()).toEqual(['a', 'b', 'c', 'e']);
		await press('{Escape}');
		expect(bound()).toEqual([]);
		await expect
			.poll(() => document.querySelector('[data-kanban] [role="status"]')?.textContent)
			.toBe('No cards selected.');
	});

	test('Ctrl/⌘+A selects the focused card’s column', async () => {
		mount({ initialSelection: ['d'] });
		card('b').focus();
		await press('{ControlOrMeta>}a{/ControlOrMeta}');
		expect(bound()).toEqual(['d', 'a', 'b', 'c', 'e']);
	});

	test('selection keys work without keyboard moves, and Space then picks nothing up', async () => {
		const onCardDragStart = vi.fn();
		mount({ onCardDragStart });
		card('a').focus();
		await press(' ');
		expect(onCardDragStart).not.toHaveBeenCalled();
		expect(bound()).toEqual([]);
	});
});
