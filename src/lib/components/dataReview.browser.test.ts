// What the review of the data, scheduling and drag code found, in real engines.
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { nextFrame } from '$lib/testing/browser.test-helper.js';
import { middleOf, pickUp } from '$lib/testing/drag.test-helper.js';
import Harness from './DataReviewHarness.test.svelte';

const one = <T extends HTMLElement = HTMLElement>(selector: string) =>
	document.querySelector<T>(selector)!;
const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
const outside = () => one<HTMLInputElement>('[aria-label="Outside"]');
const focused = () => document.activeElement as HTMLElement;
const frames = async (count = 4) => {
	for (let index = 0; index < count; index += 1) await nextFrame();
};
const rows = (...ids: string[]) => ids.map((id) => ({ id, label: id.toUpperCase() }));

/** What is thrown from here on, read once: an effect throws to the window. */
const caughtErrors = () => {
	const errors: string[] = [];
	const listen = (event: ErrorEvent) => {
		errors.push(event.message);
		event.preventDefault();
	};
	window.addEventListener('error', listen);
	return () => {
		window.removeEventListener('error', listen);
		return errors;
	};
};

beforeEach(() => page.viewport(1100, 900));

describe('drags', () => {
	const row = (id: string) =>
		all(`[data-dnd-item="${id}"]`).find((element) => !element.closest('[inert]'))!;
	const lists = (screen: { component: { getLists: () => string[] } }) =>
		screen.component.getLists();

	test('an item over a list that goes away comes back home', async () => {
		const onDragEnd = vi.fn();
		const screen = await render(Harness, {
			props: { kind: 'lists', first: rows('a', 'b'), second: rows('x', 'y'), onDragEnd }
		});
		const held = await pickUp(row('a'));
		await held.over(() => middleOf(row('y')));
		await screen.rerender({ showSecond: false });
		await held.over({ x: 5, y: 5 });
		await held.drop();
		expect(lists(screen)).toEqual(['a,b', 'x,y']);
		expect(onDragEnd).toHaveBeenCalledOnce();
	});

	test('and can still be dropped somewhere else in it', async () => {
		const screen = await render(Harness, {
			props: { kind: 'lists', first: rows('a', 'b', 'c'), second: rows('x', 'y') }
		});
		const held = await pickUp(row('a'));
		await held.over(() => middleOf(row('y')));
		await screen.rerender({ showSecond: false });
		await held.over(() => {
			const { left, width, bottom } = row('c').getBoundingClientRect();
			return { x: left + width / 2, y: bottom - 4 };
		});
		await held.drop();
		expect(lists(screen)[0]).toBe('b,c,a');
	});

	test('an item its owner deletes meanwhile does not come back in the other list', async () => {
		const onDragEnd = vi.fn();
		const screen = await render(Harness, {
			props: { kind: 'lists', first: rows('a', 'b'), second: rows('x', 'y'), onDragEnd }
		});
		const held = await pickUp(row('a'));
		await held.over(() => middleOf(row('y')));
		await screen.rerender({ first: rows('b') });
		await held.over(() => middleOf(row('y')));
		await held.drop();
		expect(lists(screen)).toEqual(['b', 'x,y']);
		expect(onDragEnd).toHaveBeenCalledWith(expect.objectContaining({ dropped: false }));
	});

	test('a keyboard drag ends with its list', async () => {
		const onDragEnd = vi.fn();
		const before = document.body.childElementCount;
		const screen = await render(Harness, {
			props: { kind: 'lists', first: rows('a', 'b'), handle: true, onDragEnd }
		});
		const mounted = document.body.childElementCount;
		row('a').querySelector<HTMLElement>('[data-dnd-handle]')!.focus();
		await userEvent.keyboard(' ');
		await userEvent.keyboard('{ArrowDown}');
		await screen.rerender({ showFirst: false });
		await expect.poll(() => onDragEnd.mock.calls.length).toBe(1);
		expect(onDragEnd).toHaveBeenCalledWith(expect.objectContaining({ dropped: false }));
		expect(document.body.childElementCount).toBeLessThanOrEqual(mounted);
		expect(mounted).toBeGreaterThan(before);
	});
});

describe('GanttChart', () => {
	const day = (value: number, month = 6) => new Date(Date.UTC(2026, month, value));
	const plan = () => [
		{ id: 'a', title: 'Alpha', start: day(1), end: day(3), progress: 0.4 },
		{ id: 'b', title: 'Bravo', start: day(3), end: day(5), progress: 0.2 },
		{ id: 'c', title: 'Charlie', start: day(5), end: day(7), progress: 0 }
	];
	const bar = (id: string) => one(`[data-gantt-task-group="${id}"] [data-gantt-chart-part="task"]`);
	const cell = (id: string, column: string) =>
		one(
			`[data-task-id="${id}"] [data-column-id="${column}"], [data-task-id="${id}"][data-column-id="${column}"]`
		);
	const editable = {
		layout: {
			grid: {
				columns: [
					{ id: 'title', editable: true },
					{ id: 'progress', editable: true },
					{ id: 'start', editable: true, sortDirection: 'descending' as const, sortable: true }
				]
			}
		}
	};

	test('a task that leaves does not take the focus somebody has in a field', async () => {
		const screen = await render(Harness, { props: { kind: 'gantt', tasks: plan() } });
		await expect.poll(() => bar('b')).toBeTruthy();
		bar('b').focus();
		await frames();
		outside().focus();
		await screen.rerender({ tasks: plan().filter((task) => task.id !== 'b') });
		await frames();
		expect(focused()).toBe(outside());
	});

	test('a task deleted from the keyboard leaves the focus on its neighbour', async () => {
		await render(Harness, { props: { kind: 'gantt', tasks: plan() } });
		await expect.poll(() => bar('b')).toBeTruthy();
		bar('b').focus();
		await userEvent.keyboard('{Delete}');
		await expect.poll(() => bar('b')).toBeNull();
		await expect
			.poll(() => focused().closest<HTMLElement>('[data-task-id]')?.dataset.taskId)
			.toBe('c');
	});

	test('a disabled chart takes a selection, and a click on a cell', async () => {
		const errors = caughtErrors();
		await render(Harness, {
			props: {
				kind: 'gantt',
				tasks: plan(),
				gantt: {
					disabled: true,
					defaultSelection: { kind: 'task', taskId: 'a', dependencyId: null, cell: null }
				}
			}
		});
		await expect.poll(() => cell('b', 'title')).toBeTruthy();
		cell('b', 'title').focus();
		await frames();
		expect(errors()).toEqual([]);
	});

	test('fits a project that runs past the valid range', async () => {
		const screen = await render(Harness, {
			props: {
				kind: 'gantt',
				tasks: [...plan(), { id: 'late', title: 'Late', start: day(8), end: day(20) }],
				gantt: { schedule: { validRange: { start: day(1), end: day(12) } } }
			}
		});
		await expect.poll(() => bar('a')).toBeTruthy();
		const errors = caughtErrors();
		expect(screen.component.getChart().fitProject()).toBe(true);
		await frames();
		expect(errors()).toEqual([]);
		// The eleven days left fill the pane: two of them are more than a tenth of it.
		const pane = one('[data-gantt-chart-part="timeline-viewport"]').clientWidth;
		expect(bar('a').getBoundingClientRect().width).toBeGreaterThan(pane / 10);
	});

	test('Tab gets into the grid', async () => {
		await render(Harness, { props: { kind: 'gantt', tasks: plan() } });
		const stops = () => all('[role="gridcell"][tabindex="0"]').map((el) => el.dataset.columnId);
		await expect.poll(stops).toEqual(['wbs']);
	});

	test('progress is edited in percent, as it is shown', async () => {
		const screen = await render(Harness, {
			props: { kind: 'gantt', tasks: plan(), gantt: editable }
		});
		await expect.poll(() => cell('a', 'progress')).toBeTruthy();
		cell('a', 'progress').focus();
		await userEvent.keyboard('{F2}');
		const editor = () => cell('a', 'progress').querySelector('input');
		await expect.poll(() => editor()?.value).toBe('40');
		await userEvent.fill(editor()!, '55');
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => editor()).toBeNull();
		expect(screen.component.getTasks()[0].progress).toBe(0.55);
		await expect.poll(() => focused()).toBe(cell('a', 'progress'));
	});

	test.each(['', 'abc', '400'])(
		'a progress of "%s" is refused, and kept to correct',
		async (typed) => {
			const screen = await render(Harness, {
				props: { kind: 'gantt', tasks: plan(), gantt: editable }
			});
			await expect.poll(() => cell('a', 'progress')).toBeTruthy();
			cell('a', 'progress').focus();
			await userEvent.keyboard('{F2}');
			const editor = () => cell('a', 'progress').querySelector('input');
			await expect.poll(() => editor()).toBeTruthy();
			await userEvent.fill(editor()!, typed);
			await userEvent.keyboard('{Enter}');
			await frames();
			expect(editor()?.value).toBe(typed);
			expect(screen.component.getTasks()[0].progress).toBe(0.4);
			await userEvent.keyboard('{Escape}');
			await expect.poll(() => focused()).toBe(cell('a', 'progress'));
		}
	);

	test('Enter that ends a Japanese word does not end the edit', async () => {
		await render(Harness, { props: { kind: 'gantt', tasks: plan(), gantt: editable } });
		await expect.poll(() => cell('a', 'title')).toBeTruthy();
		cell('a', 'title').focus();
		await userEvent.keyboard('{F2}');
		const editor = () => cell('a', 'title').querySelector('input');
		await expect.poll(() => editor()).toBeTruthy();
		editor()!.dispatchEvent(
			new KeyboardEvent('keydown', {
				key: 'Enter',
				isComposing: true,
				bubbles: true,
				cancelable: true
			})
		);
		await frames();
		expect(editor()).toBeTruthy();
	});

	test('a click on a header replaces the order the columns came with', async () => {
		await render(Harness, {
			props: {
				kind: 'gantt',
				tasks: plan(),
				gantt: {
					layout: {
						grid: {
							columns: [
								{ id: 'title', sortable: true },
								{ id: 'start', sortable: true, sortDirection: 'descending' }
							]
						}
					}
				}
			}
		});
		const order = () =>
			all('[role="gridcell"][data-column-id="title"]').map((el) => el.textContent!.trim());
		await expect.poll(order).toEqual(['Charlie', 'Bravo', 'Alpha']);
		const header = one('[role="columnheader"]:has(button)');
		header.querySelector('button')!.click();
		await expect.poll(order).toEqual(['Alpha', 'Bravo', 'Charlie']);
		expect(all('[aria-sort="descending"], [aria-sort="ascending"]')).toHaveLength(1);
	});

	test('Alt+Shift+ArrowDown goes past a summary, not into it', async () => {
		const screen = await render(Harness, {
			props: {
				kind: 'gantt',
				tasks: [
					{ id: 'a', title: 'Alpha', start: day(1), end: day(3) },
					{ id: 's', title: 'Sum', type: 'summary' },
					{ id: 'in', title: 'Inside', parentId: 's', start: day(3), end: day(5) }
				]
			}
		});
		await expect.poll(() => cell('a', 'title')).toBeTruthy();
		cell('a', 'title').focus();
		await userEvent.keyboard('{Alt>}{Shift>}{ArrowDown}{/Shift}{/Alt}');
		await expect
			.poll(() => screen.component.getTasks().map((task) => task.id))
			.toEqual(['s', 'in', 'a']);
		expect(screen.component.getTasks()[2].parentId).toBeUndefined();
	});

	test('an empty project opens on today', async () => {
		const screen = await render(Harness, { props: { kind: 'gantt', tasks: [] } });
		await expect.poll(() => screen.component.getChart()).toBeTruthy();
		const { start, end } = screen.component.getChart().getVisibleRange();
		expect(start.getTime()).toBeLessThan(Date.now());
		expect(end.getTime()).toBeGreaterThan(Date.now());
	});
});

describe('EventCalendar', () => {
	const at = (value: string) => new Date(`2026-07-${value}.000Z`);
	const event = (key: string) => one(`[data-occurrence-key="${key}"]`);

	test('an event that leaves does not take the focus somebody has in a field', async () => {
		const screen = await render(Harness, {
			props: {
				kind: 'calendar',
				events: [{ id: 'e', title: 'Meeting', start: at('15T09:00:00'), end: at('15T10:00:00') }]
			}
		});
		await expect.poll(() => event('e')).toBeTruthy();
		event('e').focus();
		await frames();
		outside().focus();
		await screen.rerender({ events: [] });
		await expect.poll(() => event('e')).toBeNull();
		await frames();
		expect(focused()).toBe(outside());
	});

	test('a bar of several days follows the day it is held by', async () => {
		const screen = await render(Harness, {
			props: {
				kind: 'calendar',
				events: [{ id: 'e', title: 'Trip', start: at('13T10:00:00'), end: at('15T12:00:00') }]
			}
		});
		await expect.poll(() => event('e')).toBeTruthy();
		const box = event('e').getBoundingClientRect();
		const width = box.width / 3;
		const y = box.top + box.height / 2;
		const fire = (target: EventTarget, type: string, x: number) =>
			target.dispatchEvent(
				new PointerEvent(type, {
					bubbles: true,
					cancelable: true,
					composed: true,
					pointerId: 5,
					pointerType: 'mouse',
					button: type === 'pointermove' ? -1 : 0,
					buttons: type === 'pointerup' ? 0 : 1,
					clientX: x,
					clientY: y
				})
			);
		const from = box.right - width / 2;
		fire(event('e'), 'pointerdown', from);
		for (const step of [10, width / 2, width, width]) {
			fire(event('e'), 'pointermove', from + step);
			await frames(2);
		}
		fire(event('e'), 'pointerup', from + width);
		await expect
			.poll(() => (screen.component.getEvents()[0].start as Date).toISOString())
			.toBe('2026-07-14T10:00:00.000Z');
	});

	test('an event that leaves under the pointer does not start the last drag again', async () => {
		const onSelect = vi.fn();
		const events = [{ id: 'e', title: 'Trip', start: at('15T10:00:00'), end: at('15T12:00:00') }];
		const screen = await render(Harness, {
			props: { kind: 'calendar', events, calendar: { selectable: true, onSelect } }
		});
		const day = (date: number) =>
			one(`[data-event-calendar-part="month-cell"][data-day="2026-07-${date}"]`);
		await expect.poll(() => event('e')).toBeTruthy();
		const root = one('[data-event-calendar-part="root"]');
		const fire = (target: Element, type: string, over: Element) => {
			const { x, y } = middleOf(over);
			target.dispatchEvent(
				new PointerEvent(type, {
					bubbles: true,
					cancelable: true,
					composed: true,
					pointerId: 6,
					pointerType: 'mouse',
					button: type === 'pointermove' ? -1 : 0,
					buttons: type === 'pointerup' ? 0 : 1,
					clientX: x,
					clientY: y
				})
			);
		};
		const drag = async (from: Element, between?: () => Promise<unknown>) => {
			fire(from, 'pointerdown', from);
			await between?.();
			for (const over of [day(21), day(22), day(23)]) {
				fire(root, 'pointermove', over);
				await frames(2);
			}
			fire(root, 'pointerup', day(23));
			await frames();
		};
		await drag(day(20));
		expect(onSelect).toHaveBeenCalledOnce();
		await drag(event('e'), () => screen.rerender({ events: [] }));
		expect(onSelect).toHaveBeenCalledOnce();
	});

	test('Escape after a click on a day is left to what is around', async () => {
		await render(Harness, { props: { kind: 'calendar', events: [] } });
		const day = () => one('[data-event-calendar-part="month-cell"][data-day="2026-07-15"]');
		await expect.poll(day).toBeTruthy();
		await userEvent.click(day());
		const root = one('[data-event-calendar-part="root"]');
		await expect.poll(() => root.dataset.interactionKind).toBe('slot-create');
		outside().focus();
		const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
		outside().dispatchEvent(escape);
		expect(escape.defaultPrevented).toBe(false);
		await expect.poll(() => root.dataset.interactionKind).toBeUndefined();
	});
});

describe('tables and lists', () => {
	const people = (count: number) =>
		Array.from({ length: count }, (_, index) => ({
			id: `p${index}`,
			name: `Person ${index}`,
			dept: `Dept ${index % 4}`
		}));
	const pages = () => all('nav button').map((button) => button.textContent!.trim());

	test('a column over the header of the actions goes last, not first', async () => {
		const column = (id: string) => ({ id, accessor: 'name', header: id, reorderable: true });
		const screen = await render(Harness, {
			props: {
				kind: 'table',
				people: people(2),
				table: {
					columns: ['one', 'two', 'three'].map(column) as never,
					rowActions: 'Rename'
				}
			}
		});
		const header = (id: string) => one(`th[data-column-id="${id}"]`);
		const order = () => all('th[data-column-id]').map((element) => element.dataset.columnId);
		for (const [id, inset, after] of [
			['three', 0.9, ['one', 'two', 'three', '__actions']],
			['one', 0.1, ['two', 'three', 'one', '__actions']]
		] as const) {
			const held = await pickUp(header(id).querySelector('[data-dnd-handle]') ?? header(id));
			await held.over(() => {
				const { left, width, top, height } = header('__actions').getBoundingClientRect();
				return { x: left + width * inset, y: top + height / 2 };
			});
			await held.drop();
			expect(order()).toEqual(after);
		}
		void screen;
	});

	test('the headers without a text are named in the language of the page', async () => {
		await render(Harness, {
			props: {
				kind: 'table',
				locale: 'fr',
				people: people(1),
				table: { selectionMode: 'single', rowActions: 'Rename' }
			}
		});
		await expect
			.poll(() => all('th .sr-only').map((element) => element.textContent))
			.toEqual(['Sélection', 'Actions']);
	});

	test('Tab leaves a grid by its last cell, and Shift+Tab by its first', async () => {
		await render(Harness, {
			props: {
				kind: 'table',
				people: people(2),
				table: { interactionMode: 'grid', pagination: false }
			}
		});
		const cell = (column: number) => one(`[data-grid-row="0"] [data-grid-column="${column}"]`);
		await expect.poll(() => cell(1)).toBeTruthy();
		const tab = (target: HTMLElement, shiftKey = false) => {
			target.focus();
			const event = new KeyboardEvent('keydown', {
				key: 'Tab',
				shiftKey,
				bubbles: true,
				cancelable: true
			});
			target.dispatchEvent(event);
			return event.defaultPrevented;
		};
		expect(tab(cell(0))).toBe(true);
		expect(tab(cell(1))).toBe(false);
		expect(tab(cell(0), true)).toBe(false);
	});

	test('pages count the rows that show, not those of closed groups', async () => {
		await render(Harness, {
			props: {
				kind: 'table',
				people: people(60),
				table: { initialState: { grouping: ['dept'] }, pagination: { pageSize: 25 } }
			}
		});
		await expect.poll(() => pages().length).toBeGreaterThan(0);
		expect(pages()).toContain('1');
		expect(pages()).not.toContain('2');
	});

	test('a page that empties gives way to the last one left', async () => {
		const screen = await render(Harness, {
			props: {
				kind: 'table',
				people: people(21),
				table: {
					initialState: { pagination: { page: 3, pageSize: 10 } },
					pagination: { pageSize: 10 }
				}
			}
		});
		await expect.element(screen.getByText('Person 20', { exact: true })).toBeVisible();
		await screen.rerender({ people: people(20) });
		await expect.element(screen.getByText('Person 19', { exact: true })).toBeVisible();
		// Rows on their way: the page is kept for them.
		await screen.rerender({ people: [] });
		await frames();
		await screen.rerender({ people: people(20) });
		await expect.element(screen.getByText('Person 19', { exact: true })).toBeVisible();
	});

	test('an empty cell keeps its column', async () => {
		await render(Harness, {
			props: {
				kind: 'cells',
				cells: {
					header: { name: 'Name', email: 'Email', role: 'Role' },
					items: [{ cells: { name: 'Ada', email: '', role: 'Admin' } }],
					footer: { name: '', email: '', role: 'End' }
				}
			}
		});
		expect(all('tbody td').map((cell) => cell.textContent!.trim())).toEqual(['Ada', '', 'Admin']);
		expect(all('tfoot td')).toHaveLength(3);
	});

	test('a row moved to another section can still be reached', async () => {
		const item = { id: 'm', label: 'Moved', href: '#moved' };
		const stays = (id: string) => ({ id, label: `Stays ${id}` });
		const screen = await render(Harness, {
			props: {
				kind: 'resources',
				sections: [
					{ id: 'one', label: 'One', items: [stays('s1'), item] },
					{ id: 'two', label: 'Two', items: [stays('s2')] }
				]
			}
		});
		await expect.element(screen.getByText('Moved')).toBeVisible();
		await screen.rerender({
			sections: [
				{ id: 'one', label: 'One', items: [stays('s1')] },
				{ id: 'two', label: 'Two', items: [stays('s2'), item] }
			]
		});
		await expect
			.poll(() => all('[data-row-id="m"]').length, { timeout: 4000 })
			.toBeLessThanOrEqual(2);
		await new Promise((done) => setTimeout(done, 700));
		const first = all('[data-row-id="s1"]').at(-1)!;
		(first.matches('[tabindex]')
			? first
			: first.querySelector<HTMLElement>('[tabindex], a, button')!
		).focus();
		await userEvent.keyboard('{End}');
		await expect
			.poll(() => focused().closest<HTMLElement>('[data-row-id]')?.dataset.rowId)
			.toBe('m');
	});
});
