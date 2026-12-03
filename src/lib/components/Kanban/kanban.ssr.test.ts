// Kanban server rendering: a board without the new props renders as it always did (no roles, tab
// stops or live region), and lanes, the keyboard model and the selection are already in the
// server markup, so the first painted frame needs no hydration to be right.
import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import Kanban from './Kanban.svelte';
import type { KanbanColumnData, KanbanLane } from './kanban.props.js';

type Card = { id: string; title: string; laneId?: string };

const columns = (): KanbanColumnData<Card>[] => [
	{
		id: 'todo',
		title: 'Todo',
		limit: 4,
		cards: [
			{ id: 'a', title: 'Alpha', laneId: 'ana' },
			{ id: 'b', title: 'Bravo', laneId: 'ben' }
		]
	},
	{ id: 'done', title: 'Done', cards: [{ id: 'c', title: 'Charlie', laneId: 'ana' }] }
];
const lanes: KanbanLane[] = [
	{ id: 'ana', title: 'Ana' },
	{ id: 'ben', title: 'Ben', defaultOpen: false }
];

const html = (props: Record<string, unknown>) =>
	render(Kanban, { props: { columns: columns(), ...props } }).body;

describe('Kanban server rendering', () => {
	test('a board without the new props has no roles, tab stops or live region', () => {
		const body = html({});
		expect(body).toContain('Alpha');
		expect(body).toContain('2 / 4');
		expect(body).not.toContain('role="listbox"');
		expect(body).not.toContain('role="option"');
		expect(body).not.toContain('tabindex');
		expect(body).not.toContain('role="status"');
		expect(body).not.toContain('data-selected');
		expect(body).not.toContain('data-kanban-card');
	});

	test('the keyboard model renders listboxes with one tab stop and the instructions', () => {
		const body = html({ keyboard: true });
		expect(body.match(/role="listbox"/g)).toHaveLength(2);
		expect(body.match(/tabindex="0"/g)).toHaveLength(1);
		expect(body).toMatch(
			/data-kanban-card="a"[^>]*tabindex="0"|tabindex="0"[^>]*data-kanban-card="a"/
		);
		expect(body).toContain('role="status"');
		expect(body).toContain('Press Space or Enter to pick up.');
	});

	test('a selection renders data-selected and aria-selected', () => {
		const body = html({ selectionMode: 'multiple', defaultSelection: ['b'] });
		expect(body).toContain('aria-multiselectable="true"');
		expect(body.match(/data-selected/g)).toHaveLength(1);
		expect(body).toMatch(/data-kanban-card="b"[^>]*data-selected=""/);
		expect(body).toMatch(/data-kanban-card="a"[^>]*aria-selected="false"/);
	});

	test('lanes render one header row, lane toggles and only the open lanes’ cards', () => {
		const body = html({ lanes });
		expect(body.match(/data-dnd-handle=""/g)).toHaveLength(2);
		expect(body).toMatch(/data-kanban-lane-header="ana"[^>]*data-open=""/);
		expect(body).toMatch(/aria-expanded="false"[^>]*aria-controls="[^"]+-lane-1"/);
		expect(body).toContain('Alpha');
		expect(body).toContain('Charlie');
		// The collapsed lane keeps its row (aria-controls points at it) but renders no cards.
		expect(body).not.toContain('Bravo');
		expect(body).toMatch(/id="[^"]+-lane-1"[^>]*hidden/);
	});
});
