// Kanban keyboard moves in real engines (Chromium and WebKit): a focused card is picked up with
// Space or Enter, aimed with the arrow keys (columns mirrored right to left, lanes past the ends),
// dropped with Space or Enter or put back with Escape, every step announced. A keyboard move is
// held to `canDrag`, `accepts` and `limit`, reports through `onCardMove`, and leaves focus on the
// card. Each card list is checked against the APG listbox pattern, left to right and right to left.
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { checkPattern } from '$lib/testing/apg.test-helper.js';
import KanbanHarness from './KanbanHarness.test.svelte';
import type { KanbanCardMove, KanbanColumnData, KanbanLane } from './kanban.props.js';

type Card = { id: string; title: string; laneId?: string };

const board = (): KanbanColumnData<Card>[] => [
	{
		id: 'todo',
		title: 'Todo',
		cards: [
			{ id: 'a', title: 'Alpha' },
			{ id: 'b', title: 'Bravo' },
			{ id: 'c', title: 'Charlie' }
		]
	},
	{ id: 'doing', title: 'Doing', cards: [{ id: 'd', title: 'Delta' }] },
	{ id: 'done', title: 'Done', cards: [] }
];

const mount = (props: Record<string, unknown> = {}) => {
	const screen = render(KanbanHarness, {
		props: { initial: board(), keyboard: true, animated: false, ...props }
	});
	return screen;
};

const card = (id: string) => document.querySelector<HTMLElement>(`[data-kanban-card="${id}"]`)!;
const layout = () =>
	JSON.parse(document.querySelector('[data-testid="columns"]')!.textContent!) as {
		id: string;
		cards: string[];
	}[];
const cardsOf = (columnId: string) => layout().find((column) => column.id === columnId)!.cards;
const announced = () => document.querySelector('[data-kanban] [role="status"]')?.textContent ?? '';
const focusedCard = () => (document.activeElement as HTMLElement | null)?.dataset.kanbanCard;

/** Presses keys one at a time, as a person does: each lands on the card focused after the last. */
const press = async (...keys: string[]) => {
	for (const key of keys) await userEvent.keyboard(key);
};

describe('Kanban keyboard moves', () => {
	test('is opt-in: without `keyboard` the cards are neither focusable nor options', async () => {
		render(KanbanHarness, { props: { initial: board() } });
		const wrapper = document.querySelector('[data-dnd-item="a"]')!;
		expect(wrapper.hasAttribute('tabindex')).toBe(false);
		expect(wrapper.hasAttribute('role')).toBe(false);
		expect(document.querySelector('[data-kanban] [role="status"]')).toBeNull();
		expect(document.querySelector('[role="listbox"]')).toBeNull();
	});

	test('the board is one tab stop, and the arrow keys move between cards', async () => {
		mount();
		const stops = [...document.querySelectorAll('[data-kanban-card]')].filter(
			(element) => element.getAttribute('tabindex') === '0'
		);
		expect(stops.map((element) => element.getAttribute('data-kanban-card'))).toEqual(['a']);
		card('a').focus();
		await press('{ArrowDown}');
		expect(focusedCard()).toBe('b');
		await press('{ArrowRight}');
		expect(focusedCard()).toBe('d');
		await press('{ArrowLeft}');
		expect(focusedCard()).toBe('a');
		await press('{End}');
		expect(focusedCard()).toBe('c');
		// The tab stop follows the last focused card.
		expect(card('c').getAttribute('tabindex')).toBe('0');
		expect(card('a').getAttribute('tabindex')).toBe('-1');
	});

	test('a11y:kanban.keyboard-move Space picks up, the arrows aim, Enter drops, through onCardMove, focus stays', async () => {
		const onCardMove = vi.fn();
		const onCardDragStart = vi.fn();
		const onCardDragEnd = vi.fn();
		mount({ onCardMove, onCardDragStart, onCardDragEnd });
		card('b').focus();
		await press(' ');
		expect(onCardDragStart).toHaveBeenCalledOnce();
		await expect.poll(announced).toBe('Picked up Bravo. Todo, position 2 of 3.');
		await press('{ArrowRight}');
		await expect.poll(announced).toBe('Doing, position 2 of 2.');
		await press('{ArrowUp}');
		await expect.poll(announced).toBe('Doing, position 1 of 2.');
		// Nothing moved before the drop.
		expect(cardsOf('todo')).toEqual(['a', 'b', 'c']);
		await press('{Enter}');
		expect(cardsOf('todo')).toEqual(['a', 'c']);
		expect(cardsOf('doing')).toEqual(['b', 'd']);
		expect(onCardMove).toHaveBeenCalledOnce();
		const move = onCardMove.mock.calls[0][0] as KanbanCardMove<Card>;
		expect(move.card.id).toBe('b');
		expect(move.from).toEqual({ columnId: 'todo', index: 1 });
		expect(move.to).toEqual({ columnId: 'doing', index: 0 });
		expect(move.cards.map((entry) => entry.card.id)).toEqual(['b']);
		expect(onCardDragEnd).toHaveBeenCalledWith({
			card: expect.objectContaining({ id: 'b' }),
			dropped: true
		});
		await expect.poll(announced).toBe('Dropped Bravo. Doing, position 1 of 2.');
		await expect.poll(focusedCard).toBe('b');
	});

	test('Escape puts the card back and keeps focus on it', async () => {
		const onCardMove = vi.fn();
		mount({ onCardMove });
		card('a').focus();
		await press('{Enter}');
		await press('{ArrowRight}', '{ArrowRight}');
		await expect.poll(announced).toBe('Done, position 1 of 1.');
		await press('{Escape}');
		await expect.poll(announced).toBe('Move cancelled. Alpha is back in place.');
		expect(onCardMove).not.toHaveBeenCalled();
		expect(cardsOf('todo')).toEqual(['a', 'b', 'c']);
		await expect.poll(focusedCard).toBe('a');
		// A fresh pick-up starts from the card's real place.
		await press(' ');
		await expect.poll(announced).toBe('Picked up Alpha. Todo, position 1 of 3.');
		await press('{Escape}');
	});

	test('the same column keys move a card within its column', async () => {
		const onCardMove = vi.fn();
		mount({ onCardMove });
		card('a').focus();
		await press(' ', '{ArrowDown}', '{ArrowDown}', ' ');
		expect(cardsOf('todo')).toEqual(['b', 'c', 'a']);
		expect(onCardMove.mock.calls[0][0].to).toEqual({ columnId: 'todo', index: 2 });
		await expect.poll(focusedCard).toBe('a');
	});

	test('refused columns are skipped, and announced when nothing further takes the card', async () => {
		const onCardMove = vi.fn();
		mount({
			onCardMove,
			accepts: ({ to }: { to: { id: string } }) => to.id !== 'doing'
		});
		card('a').focus();
		await press(' ', '{ArrowRight}');
		// Doing refuses: the aim skips to Done.
		await expect.poll(announced).toBe('Done, position 1 of 1.');
		await press('{ArrowRight}');
		await expect.poll(announced).toBe('Done, position 1 of 1.');
		await press('{ArrowLeft}');
		await expect.poll(announced).toBe('Todo, position 1 of 3.');
		await press('{Escape}');
		expect(onCardMove).not.toHaveBeenCalled();
	});

	test('a full column is announced as full', async () => {
		const initial = board();
		initial[1].limit = 1;
		initial[2].limit = 0;
		mount({ initial });
		card('a').focus();
		await press(' ', '{ArrowRight}');
		await expect.poll(announced).toBe('Doing is full.');
		await press('{Escape}');
	});

	test('a card canDrag refuses is announced and not picked up', async () => {
		const onCardDragStart = vi.fn();
		mount({ onCardDragStart, canDrag: ({ card }: { card: Card }) => card.id !== 'a' });
		card('a').focus();
		await press(' ');
		await expect.poll(announced).toBe('Alpha cannot be moved.');
		expect(onCardDragStart).not.toHaveBeenCalled();
		// Arrows still navigate: no move is open.
		await press('{ArrowDown}');
		expect(focusedCard()).toBe('b');
	});

	test('a disabled board does not pick up', async () => {
		mount({ disabled: true });
		card('a').focus();
		await press(' ');
		await expect.poll(announced).toBe('Alpha cannot be moved.');
	});

	test('right to left, ArrowLeft aims at the next column', async () => {
		mount({ dir: 'rtl' });
		card('a').focus();
		await press('{ArrowLeft}');
		expect(focusedCard()).toBe('d');
		await press('{ArrowRight}');
		expect(focusedCard()).toBe('a');
		await press(' ', '{ArrowLeft}');
		await expect.poll(announced).toBe('Doing, position 1 of 2.');
		await press(' ');
		expect(cardsOf('doing')).toEqual(['a', 'd']);
	});

	test('Tab during a move cancels it', async () => {
		const onCardMove = vi.fn();
		mount({ onCardMove });
		card('a').focus();
		await press(' ', '{ArrowRight}');
		await press('{Tab}');
		await expect.poll(announced).toBe('Move cancelled. Alpha is back in place.');
		expect(onCardMove).not.toHaveBeenCalled();
		expect(cardsOf('todo')).toEqual(['a', 'b', 'c']);
	});

	test.each([false, true])('indicator mode %s leaves the same result', async (indicator) => {
		mount({ indicator });
		card('c').focus();
		await press(' ', '{ArrowRight}', '{ArrowDown}', '{Enter}');
		expect(cardsOf('doing')).toEqual(['d', 'c']);
		await expect.poll(focusedCard).toBe('c');
	});
});

describe('Kanban keyboard moves across lanes', () => {
	const lanes: KanbanLane[] = [
		{ id: 'ana', title: 'Ana' },
		{ id: 'ben', title: 'Ben' }
	];
	const laneBoard = (): KanbanColumnData<Card>[] => [
		{
			id: 'todo',
			title: 'Todo',
			limit: 3,
			cards: [
				{ id: 'a', title: 'Alpha', laneId: 'ana' },
				{ id: 'b', title: 'Bravo', laneId: 'ben' },
				{ id: 'c', title: 'Charlie', laneId: 'ana' }
			]
		},
		{ id: 'done', title: 'Done', limit: 1, cards: [{ id: 'd', title: 'Delta', laneId: 'ben' }] }
	];

	test('ArrowDown past a lane enters the next lane; the drop rewrites laneId', async () => {
		const onCardMove = vi.fn();
		mount({ initial: laneBoard(), lanes, onCardMove });
		card('c').focus();
		await press(' ');
		await expect.poll(announced).toBe('Picked up Charlie. Todo, Ana, position 2 of 2.');
		await press('{ArrowDown}');
		await expect.poll(announced).toBe('Todo, Ben, position 1 of 2.');
		await press('{Enter}');
		// Same column: the WIP limit does not count a lane change.
		expect(cardsOf('todo')).toEqual(['a@ana', 'c@ben', 'b@ben']);
		const move = onCardMove.mock.calls[0][0] as KanbanCardMove<Card>;
		expect(move.card).toEqual({ id: 'c', title: 'Charlie', laneId: 'ben' });
		expect(move.from).toEqual({ columnId: 'todo', index: 2, laneId: 'ana', laneIndex: 1 });
		expect(move.to).toEqual({ columnId: 'todo', index: 1, laneId: 'ben', laneIndex: 0 });
		await expect.poll(focusedCard).toBe('c');
	});

	test('a column limit counts every lane: a full column refuses another lane too', async () => {
		mount({ initial: laneBoard(), lanes });
		card('a').focus();
		await press(' ', '{ArrowRight}');
		await expect.poll(announced).toBe('Done is full.');
		await press('{PageDown}');
		await expect.poll(announced).toBe('Todo, Ben, position 1 of 2.');
		await press('{Escape}');
	});

	test('navigation steps over a collapsed lane', async () => {
		mount({
			initial: laneBoard(),
			lanes: [lanes[0], { ...lanes[1], defaultOpen: false }]
		});
		expect(card('b')).toBeNull();
		card('c').focus();
		await press('{ArrowDown}');
		expect(focusedCard()).toBe('c');
	});
});

describe('Kanban keyboard moves with a selection', () => {
	test('moving a selected card moves every selected card, in board order', async () => {
		const onCardMove = vi.fn();
		mount({ onCardMove, selectionMode: 'multiple', initialSelection: ['d', 'a'] });
		card('a').focus();
		await press(' ');
		await expect.poll(announced).toBe('Picked up 2 cards. Todo, position 1 of 3.');
		await press('{ArrowRight}', '{ArrowRight}', '{Enter}');
		expect(cardsOf('done')).toEqual(['a', 'd']);
		expect(cardsOf('todo')).toEqual(['b', 'c']);
		const move = onCardMove.mock.calls[0][0] as KanbanCardMove<Card>;
		expect(move.card.id).toBe('a');
		expect(move.cards.map((entry) => [entry.card.id, entry.from, entry.to])).toEqual([
			['a', { columnId: 'todo', index: 0 }, { columnId: 'done', index: 0 }],
			['d', { columnId: 'doing', index: 0 }, { columnId: 'done', index: 1 }]
		]);
		await expect.poll(announced).toBe('Dropped 2 cards. Done, position 1 of 2.');
	});
});

describe.each(['ltr', 'rtl'] as const)('APG listbox pattern (%s)', (dir) => {
	test('a card list follows the listbox pattern', async () => {
		mount({ dir, selectionMode: 'multiple' });
		const list = document.querySelector<HTMLElement>('[role="listbox"]')!;
		expect(list.getAttribute('aria-label')).toBe('Todo');
		expect(list.getAttribute('aria-multiselectable')).toBe('true');
		await checkPattern(list, 'listbox', { dir });
	});
});
