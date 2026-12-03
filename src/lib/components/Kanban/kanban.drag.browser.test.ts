// Kanban pointer drags in real engines (Chromium and WebKit), through synthetic native drag events
// as the element adapter reads them: a card drop, a multiple selection carried along with the
// dragged card, swimlanes (a drop into another lane rewrites `laneId`, `onCardMove` reports the
// lanes), the WIP limit counted across lanes, and lane collapse through the disclosure contract.
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { nextFrame } from '$lib/testing/browser.test-helper.js';
import KanbanHarness from './KanbanHarness.test.svelte';
import type { KanbanCardMove, KanbanColumnData, KanbanLane } from './kanban.props.js';

type Card = { id: string; title: string; laneId?: string };

const frames = async (count: number) => {
	for (let index = 0; index < count; index += 1) await nextFrame();
};

const fire = (type: string, target: Element, x: number, y: number, dataTransfer: DataTransfer) =>
	target.dispatchEvent(
		new DragEvent(type, {
			bubbles: true,
			cancelable: true,
			composed: true,
			clientX: x,
			clientY: y,
			dataTransfer
		})
	);

/** Drags `source` (a card) and drops it over the point `at` returns, read once the drag runs. */
const drag = async (source: HTMLElement, at: () => { x: number; y: number }) => {
	const draggable = source.closest<HTMLElement>('[draggable="true"]')!;
	const dataTransfer = new DataTransfer();
	const rect = source.getBoundingClientRect();
	const x = rect.left + rect.width / 2;
	const y = rect.top + rect.height / 2;
	source.dispatchEvent(
		new PointerEvent('pointerdown', { bubbles: true, clientX: x, clientY: y, isPrimary: true })
	);
	fire('dragstart', draggable, x, y, dataTransfer);
	await frames(2);
	let point = at();
	for (let index = 0; index < 4; index += 1) {
		point = at();
		const target = document.elementFromPoint(point.x, point.y) ?? document.body;
		fire('dragenter', target, point.x, point.y, dataTransfer);
		fire('dragover', target, point.x, point.y, dataTransfer);
		await nextFrame();
	}
	const during = {
		carried: [...document.querySelectorAll('[data-dnd-item]')]
			.filter((element) => element.className.includes('opacity-40'))
			.map((element) => element.getAttribute('data-dnd-item'))
	};
	const target = document.elementFromPoint(point.x, point.y) ?? document.body;
	fire('drop', target, point.x, point.y, dataTransfer);
	fire('dragend', draggable, point.x, point.y, dataTransfer);
	await frames(2);
	return during;
};

/** The lower part of an element: a drop there lands after its last card. */
const bottomOf = (element: Element) => () => {
	const rect = element.getBoundingClientRect();
	return { x: rect.left + rect.width / 2, y: rect.bottom - 4 };
};
/** The upper half of a card: a drop there lands before it. */
const topOf = (element: Element) => () => {
	const rect = element.getBoundingClientRect();
	return { x: rect.left + rect.width / 2, y: rect.top + 3 };
};

// Card rows sit inside a column shell; column rows wrap it.
const cardItem = (id: string) =>
	document.querySelector<HTMLElement>(`[data-kanban-column] [data-dnd-item="${id}"]`)!;
const list = (columnId: string, laneId?: string) =>
	document.querySelector<HTMLElement>(
		`[data-kanban-column="${columnId}"] [data-dnd-list]${laneId ? `[data-kanban-lane="${laneId}"]` : ''}`
	)!;
const layout = () =>
	JSON.parse(document.querySelector('[data-testid="columns"]')!.textContent!) as {
		id: string;
		cards: string[];
	}[];
const cardsOf = (columnId: string) => layout().find((column) => column.id === columnId)!.cards;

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

const mount = (props: Record<string, unknown> = {}) =>
	render(KanbanHarness, { props: { initial: board(), animated: false, ...props } });

describe('Kanban pointer drags', () => {
	test('a card dropped on another column moves there, as one move', async () => {
		const onCardMove = vi.fn();
		mount({ onCardMove });
		await drag(cardItem('a'), topOf(cardItem('d')));
		expect(cardsOf('todo')).toEqual(['b', 'c']);
		expect(cardsOf('doing')).toEqual(['a', 'd']);
		const move = onCardMove.mock.calls[0][0] as KanbanCardMove<Card>;
		expect(move.from).toEqual({ columnId: 'todo', index: 0 });
		expect(move.to).toEqual({ columnId: 'doing', index: 0 });
		expect(move.cards).toHaveLength(1);
	});

	test('dragging a selected card carries the whole selection along', async () => {
		const onCardMove = vi.fn();
		mount({ onCardMove, selectionMode: 'multiple', initialSelection: ['c', 'a', 'd'] });
		const during = await drag(cardItem('c'), bottomOf(list('done')));
		// The other selected cards dim while they are carried.
		expect(during.carried).toEqual(expect.arrayContaining(['a', 'd']));
		expect(cardsOf('done')).toEqual(['a', 'c', 'd']);
		expect(cardsOf('todo')).toEqual(['b']);
		expect(cardsOf('doing')).toEqual([]);
		const move = onCardMove.mock.calls[0][0] as KanbanCardMove<Card>;
		expect(move.card.id).toBe('c');
		expect(move.to).toEqual({ columnId: 'done', index: 1 });
		expect(move.cards.map((entry) => entry.card.id)).toEqual(['a', 'c', 'd']);
	});

	test('an unselected card moves alone, whatever is selected', async () => {
		mount({ selectionMode: 'multiple', initialSelection: ['a', 'd'] });
		await drag(cardItem('b'), bottomOf(list('done')));
		expect(cardsOf('done')).toEqual(['b']);
	});

	test('one refused card refuses the whole selection', async () => {
		const onCardMove = vi.fn();
		mount({
			onCardMove,
			selectionMode: 'multiple',
			initialSelection: ['a', 'd'],
			accepts: ({ card, to }: { card: Card; to: { id: string } }) =>
				!(card.id === 'd' && to.id === 'done')
		});
		await drag(cardItem('a'), bottomOf(list('done')));
		expect(onCardMove).not.toHaveBeenCalled();
		expect(cardsOf('done')).toEqual([]);
	});

	test('a multiple selection over the column limit is refused', async () => {
		const initial = board();
		initial[2].limit = 1;
		mount({ initial, selectionMode: 'multiple', initialSelection: ['a', 'b'] });
		await drag(cardItem('a'), bottomOf(list('done')));
		expect(cardsOf('done')).toEqual([]);
	});
});

describe('Kanban lanes', () => {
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
				{ id: 'x', title: 'Xray', laneId: 'nobody' }
			]
		},
		{ id: 'done', title: 'Done', limit: 2, cards: [{ id: 'd', title: 'Delta', laneId: 'ben' }] }
	];

	test('renders one header row, one row per lane, and cards in their lane', async () => {
		mount({ initial: laneBoard(), lanes });
		const root = document.querySelector('[data-kanban]')!;
		// One shared header per column, not one per lane.
		expect(root.querySelectorAll('[data-kanban-column="todo"] [data-dnd-handle]')).toHaveLength(1);
		expect(list('todo', 'ana').textContent).toContain('Alpha');
		// A card naming no lane shows in the first lane.
		expect(list('todo', 'ana').textContent).toContain('Xray');
		expect(list('todo', 'ben').textContent).toContain('Bravo');
		expect(list('done', 'ben').textContent).toContain('Delta');
		// One scroll container: no card list scrolls on its own.
		for (const cell of root.querySelectorAll<HTMLElement>('[data-dnd-list]')) {
			expect(cell.style.height).toBe('');
		}
		// Every lane cell sits exactly under its column header (one shared set of column tracks).
		for (const columnId of ['todo', 'done']) {
			const header = root
				.querySelector(`[data-kanban-column="${columnId}"] [data-dnd-handle]`)!
				.getBoundingClientRect();
			const cell = list(columnId, 'ana').getBoundingClientRect();
			expect(Math.round(cell.left)).toBe(Math.round(header.left));
			expect(Math.round(cell.width)).toBe(Math.round(header.width));
			expect(cell.top).toBeGreaterThan(header.bottom);
		}
		const toggles = root.querySelectorAll('[data-kanban-lane-header] button');
		expect([...toggles].map((toggle) => toggle.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
			'Ana 2',
			'Ben 2'
		]);
	});

	test('a drop into another lane and column rewrites laneId and reports both lanes', async () => {
		const onCardMove = vi.fn();
		mount({ initial: laneBoard(), lanes, onCardMove });
		await drag(cardItem('a'), topOf(cardItem('d')));
		expect(cardsOf('done')).toEqual(['a@ben', 'd@ben']);
		const move = onCardMove.mock.calls[0][0] as KanbanCardMove<Card>;
		expect(move.card.laneId).toBe('ben');
		expect(move.from).toEqual({ columnId: 'todo', index: 0, laneId: 'ana', laneIndex: 0 });
		expect(move.to).toEqual({ columnId: 'done', index: 0, laneId: 'ben', laneIndex: 0 });
	});

	test('accepts sees the lanes, also for a lane change within one column', async () => {
		const accepts = vi.fn(() => true);
		mount({ initial: laneBoard(), lanes, accepts });
		await drag(cardItem('b'), bottomOf(list('todo', 'ana')));
		expect(accepts).toHaveBeenCalledWith(
			expect.objectContaining({
				card: expect.objectContaining({ id: 'b' }),
				from: expect.objectContaining({ id: 'todo' }),
				to: expect.objectContaining({ id: 'todo' }),
				fromLane: lanes[1],
				toLane: lanes[0]
			})
		);
		expect(cardsOf('todo')).toEqual(['a@ana', 'x@nobody', 'b@ana']);
	});

	test('the limit counts the column across lanes: a full column refuses every lane', async () => {
		const initial = laneBoard();
		initial[1].cards.push({ id: 'e', title: 'Echo', laneId: 'ana' });
		mount({ initial, lanes });
		await drag(cardItem('b'), bottomOf(list('done', 'ben')));
		expect(cardsOf('done')).toEqual(['d@ben', 'e@ana']);
		// A lane change inside a full column is not refused by its limit.
		await drag(cardItem('d'), bottomOf(list('done', 'ana')));
		expect(cardsOf('done')).toEqual(['e@ana', 'd@ana']);
	});

	test('a lane collapses through onLaneOpenChange, which can cancel', async () => {
		const onLaneOpenChange = vi.fn();
		mount({ initial: laneBoard(), lanes, onLaneOpenChange });
		const toggle = document.querySelector<HTMLButtonElement>(
			'[data-kanban-lane-header="ben"] button'
		)!;
		expect(toggle.getAttribute('aria-expanded')).toBe('true');
		const row = document.getElementById(toggle.getAttribute('aria-controls')!)!;
		expect(row.getAttribute('data-kanban-lane')).toBe('ben');
		await userEvent.click(toggle);
		const payload = onLaneOpenChange.mock.calls[0][0];
		expect(payload.lane).toEqual(lanes[1]);
		expect(payload.index).toBe(1);
		expect(payload.open).toBe(false);
		expect(payload.details.reason).toBe('trigger-press');
		expect(toggle.getAttribute('aria-expanded')).toBe('false');
		expect(row.hidden).toBe(true);
		expect(row.hasAttribute('data-closed')).toBe(true);
		expect(list('todo', 'ben')).toBeNull();

		onLaneOpenChange.mockImplementationOnce(({ details }) => details.cancel());
		await userEvent.click(toggle);
		expect(toggle.getAttribute('aria-expanded')).toBe('false');
		await userEvent.click(toggle);
		expect(toggle.getAttribute('aria-expanded')).toBe('true');
		expect(list('todo', 'ben')).not.toBeNull();
	});
});
