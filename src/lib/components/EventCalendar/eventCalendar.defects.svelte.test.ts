// Defect witnesses for bounded corrections made during the redesign. Each test reproduces a
// confirmed baseline defect (see EVENT_CALENDAR_REDESIGN_EVIDENCE.md, D01–D04) and asserts the
// corrected contract — not the historical buggy behaviour.
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { en } from '$lib/i18n/en.js';
import { createAttachmentKey } from 'svelte/attachments';
import { flushSync } from 'svelte';
import { afterEach, describe, expect, test, vi } from 'vitest';
import EventCalendarTestHarness from './EventCalendarTestHarness.test.svelte';
import type { EventCalendarRecurrenceOptions } from './eventCalendar.props.js';
import {
	EMPTY_EVENT_CALENDAR_SELECTION,
	EventCalendarState
} from './eventCalendar.state.svelte.js';
import { eventCalendarTheme } from './eventCalendar.theme.js';
import { createRecurringOccurrenceKey } from './eventCalendar.items.js';
import type {
	EventCalendarExpandedOccurrence,
	EventCalendarInteractionBlockedInfo,
	EventCalendarItem,
	EventCalendarProposedUpdate,
	EventCalendarResource,
	EventCalendarSelection,
	EventCalendarUpdateResult,
	EventCalendarView
} from './eventCalendar.types.js';

const ANCHOR = new Date('2026-07-15T10:00:00.000Z'); // a Wednesday

type SetupOptions = {
	items?: EventCalendarItem[];
	resources?: EventCalendarResource[];
	recurrenceOptions?: EventCalendarRecurrenceOptions;
	disabled?: boolean;
	loading?: boolean;
	onItemsChange?: (payload: { items: readonly EventCalendarItem[] }) => void;
	onItemUpdate?: (proposal: EventCalendarProposedUpdate) => EventCalendarUpdateResult;
};

const teardowns: Array<() => void> = [];
afterEach(() => {
	cleanup();
	while (teardowns.length > 0) teardowns.pop()?.();
});

const setup = (options: SetupOptions = {}) => {
	let items = $state<EventCalendarItem[]>(options.items ?? []);
	let resources = $state<EventCalendarResource[]>(options.resources ?? []);
	let view = $state<EventCalendarView>('month');
	let date = $state(ANCHOR);
	const selection = $state<EventCalendarSelection>(EMPTY_EVENT_CALENDAR_SELECTION);
	const blocked: EventCalendarInteractionBlockedInfo[] = [];
	const harness = {
		blocked,
		calendar: undefined as unknown as EventCalendarState,
		get items() {
			return items;
		},
		replaceItems: (next: EventCalendarItem[]) => {
			items = next;
			flushSync();
		},
		replaceResources: (next: EventCalendarResource[]) => {
			resources = next;
			flushSync();
		}
	};
	const disabled = $state(options.disabled ?? false);
	const loading = $state(options.loading ?? false);
	const stop = $effect.root(() => {
		harness.calendar = new EventCalendarState<Record<never, never>, Record<never, never>>(
			'defect-test',
			{
				get items() {
					return items;
				},
				set items(value) {
					items = value;
				},
				get view() {
					return view;
				},
				set view(value) {
					view = value;
				},
				views: ['month', 'week', 'day', 'days', 'agenda', 'resource'],
				get date() {
					return date;
				},
				set date(value) {
					date = value;
				},
				dayCount: 3,
				get selection() {
					return selection;
				},
				set selection(_value: EventCalendarSelection) {},
				get resources() {
					return resources;
				},
				timeZone: 'UTC',
				messages: en,
				density: 'normal',
				classes: eventCalendarTheme,
				showWeekends: true,
				weekendDays: [0, 6],
				agendaDayCount: 30,
				direction: 'ltr',
				allowOverlap: true,
				historyLimit: 50,
				renderers: {},
				get recurrenceOptions() {
					return options.recurrenceOptions;
				},
				get onItemUpdate() {
					return options.onItemUpdate;
				},
				get disabled() {
					return disabled;
				},
				get loading() {
					return loading;
				},
				eventHandlers: {
					get onItemsChange() {
						return options.onItemsChange;
					},
					onInteractionBlocked: (info) => blocked.push(info)
				},
				scrollMode: 'contained',
				stickyHeader: false,
				showDatePicker: false
			}
		);
	});
	teardowns.push(stop);
	flushSync();
	return harness;
};

describe('D01 — reentrant model writes during final publication validation', () => {
	test('an items replacement inside the custom expander aborts the commit as stale', () => {
		const series: EventCalendarItem = {
			id: 'series',
			title: 'Daily',
			start: new Date('2026-07-15T09:00:00.000Z'),
			end: new Date('2026-07-15T10:00:00.000Z'),
			recurrence: { freq: 'daily' },
			recurrenceTimeZone: 'UTC'
		};
		const replacement: EventCalendarItem = {
			id: 'externally-set',
			title: 'External',
			start: new Date('2026-07-16T09:00:00.000Z'),
			end: new Date('2026-07-16T10:00:00.000Z')
		};
		let armed = false;
		let setItems: ((next: EventCalendarItem[]) => void) | null = null;
		const h = setup({
			items: [series],
			recurrenceOptions: {
				expand: ({ item }): readonly EventCalendarExpandedOccurrence[] => {
					if (armed && setItems) {
						armed = false;
						setItems([replacement]);
					}
					const start = item.start as Date;
					const end = item.end as Date;
					return [{ allDay: false as const, originalStart: start, start, end }];
				}
			}
		});
		setItems = h.replaceItems;
		armed = true;

		h.calendar.addItem({
			id: 'added',
			title: 'Added',
			start: new Date('2026-07-17T09:00:00.000Z'),
			end: new Date('2026-07-17T10:00:00.000Z')
		});
		flushSync();

		// The expander's replacement must win; the aborted commit reports `stale`.
		expect(h.items.map((item) => item.id)).toEqual(['externally-set']);
		expect(h.blocked.some((info) => info.reason === 'stale')).toBe(true);
	});

	test('a resource replacement inside the custom expander aborts the commit as stale', () => {
		const series: EventCalendarItem = {
			id: 'series',
			title: 'Daily',
			start: new Date('2026-07-15T09:00:00.000Z'),
			end: new Date('2026-07-15T10:00:00.000Z'),
			recurrence: { freq: 'daily' },
			recurrenceTimeZone: 'UTC'
		};
		const replacement: EventCalendarResource = {
			id: 'replacement-room',
			title: 'Replacement room'
		};
		let armed = false;
		let replaceResources: ((next: EventCalendarResource[]) => void) | null = null;
		const h = setup({
			items: [series],
			resources: [{ id: 'original-room', title: 'Original room' }],
			recurrenceOptions: {
				expand: ({ item }): readonly EventCalendarExpandedOccurrence[] => {
					if (armed && replaceResources) {
						armed = false;
						replaceResources([replacement]);
					}
					const start = item.start as Date;
					const end = item.end as Date;
					return [{ allDay: false as const, originalStart: start, start, end }];
				}
			}
		});
		replaceResources = h.replaceResources;
		armed = true;

		h.calendar.addItem({
			id: 'added',
			title: 'Added',
			start: new Date('2026-07-17T09:00:00.000Z'),
			end: new Date('2026-07-17T10:00:00.000Z')
		});
		flushSync();

		expect(h.items.map((item) => item.id)).toEqual(['series']);
		expect(h.calendar.resourceModel.structure.leaves.map((resource) => resource.id)).toEqual([
			'replacement-room'
		]);
		expect(h.blocked.some((info) => info.reason === 'stale')).toBe(true);
	});
});

describe('D02 — occurrence-scope edits of an existing exception keep its custom fields', () => {
	test('editing an existing exception preserves exception-only fields', () => {
		const series: EventCalendarItem = {
			id: 'series',
			title: 'Daily',
			start: new Date('2026-07-15T09:00:00.000Z'),
			end: new Date('2026-07-15T10:00:00.000Z'),
			recurrence: { freq: 'daily' },
			recurrenceTimeZone: 'UTC'
		};
		const origin = new Date('2026-07-16T09:00:00.000Z');
		const exception: EventCalendarItem = {
			id: 'series-x',
			title: 'Moved once',
			start: new Date('2026-07-16T11:00:00.000Z'),
			end: new Date('2026-07-16T12:00:00.000Z'),
			recurringItemId: 'series',
			originalStart: origin,
			customTag: 'keep-me'
		} as EventCalendarItem;
		const h = setup({ items: [series, exception] });

		h.calendar.updateOccurrence(createRecurringOccurrenceKey('series', origin), {
			start: new Date('2026-07-16T13:00:00.000Z'),
			end: new Date('2026-07-16T14:00:00.000Z')
		});
		flushSync();

		const committed = h.items.find((item) => item.id === 'series-x');
		expect(committed).toBeDefined();
		expect((committed?.start as Date).getTime()).toBe(
			new Date('2026-07-16T13:00:00.000Z').getTime()
		);
		expect((committed as { customTag?: string } | undefined)?.customTag).toBe('keep-me');
	});
});

describe('D03 — attachment symbols, null prop validation, popups, menus, tooltips, and regions', () => {
	test('forwards {@attach} symbols onto the root element and rejects null validated props', () => {
		const attached = vi.fn();
		const attachKey = createAttachmentKey();
		const { container } = render(EventCalendarTestHarness, {
			[attachKey]: (node: HTMLElement) => {
				attached(node.dataset.eventCalendarPart);
			}
		} as Record<PropertyKey, unknown>);
		expect(attached).toHaveBeenCalledWith('root');
		expect(container.querySelector('[data-event-calendar-part="root"]')).not.toBeNull();

		cleanup();
		expect(() =>
			render(EventCalendarTestHarness, {
				resources: null as unknown as EventCalendarResource[]
			})
		).toThrow();
	});

	test('overflow popover closes without ghosting on navigation and never steals focus on outside click', async () => {
		const items: EventCalendarItem[] = [1, 2, 3].map((n) => ({
			id: `ov-${n}`,
			title: `Overflow ${n}`,
			allDay: true,
			start: '2026-07-15',
			end: '2026-07-16'
		}));
		const { container, component } = render(EventCalendarTestHarness, {
			items,
			month: { maxItemsPerCell: 1 }
		});
		const trigger = container.querySelector<HTMLButtonElement>(
			'[data-event-calendar-part="overflow"]'
		)!;
		expect(trigger.getAttribute('aria-controls')).toBeTruthy();

		await fireEvent.click(trigger);
		const dialogId = trigger.getAttribute('aria-controls')!;
		const dialog = document.getElementById(dialogId);
		expect(dialog).not.toBeNull();
		expect(dialog?.getAttribute('role')).toBe('dialog');
		expect(dialog?.getAttribute('aria-label')).toBeTruthy();

		// Navigating away resets overflow state; returning does not resurrect a ghost popover.
		component.getApi()?.next();
		flushSync();
		expect(document.getElementById(dialogId)).toBeNull();
		component.getApi()?.previous();
		flushSync();
		expect(document.querySelector('[data-event-calendar-overflow-content]')).toBeNull();

		// Re-open and click an external button: outside click must NOT steal focus back to trigger.
		const nextTrigger = container.querySelector<HTMLButtonElement>(
			'[data-event-calendar-part="overflow"]'
		)!;
		await fireEvent.click(nextTrigger);
		expect(document.querySelector('[data-event-calendar-overflow-content]')).not.toBeNull();
		const outsideBtn = document.createElement('button');
		outsideBtn.textContent = 'Outside';
		document.body.appendChild(outsideBtn);
		try {
			outsideBtn.focus();
			await fireEvent.pointerDown(outsideBtn);
			flushSync();
			expect(document.querySelector('[data-event-calendar-overflow-content]')).toBeNull();
			expect(document.activeElement).toBe(outsideBtn);
		} finally {
			outsideBtn.remove();
		}
	});

	test('mobile view menu follows APG Menu Button keyboard rules without a dialog wrapper', async () => {
		const { container } = render(EventCalendarTestHarness);
		const navGroup = container.querySelector('[data-event-calendar-part="navigation"]');
		expect(navGroup).toHaveAttribute('role', 'group');

		const switcher = container.querySelector('[role="radiogroup"]')!;
		expect(switcher).toHaveAttribute('aria-orientation', 'horizontal');
		expect(switcher).toHaveAttribute('data-color');

		const activeRadio = switcher.querySelector<HTMLButtonElement>('[data-selected="true"]')!;
		expect(activeRadio).toHaveAttribute('aria-checked', 'true');
		// Modified arrow keys must be ignored.
		await fireEvent.keyDown(activeRadio, { key: 'ArrowRight', ctrlKey: true });
		expect(activeRadio).toHaveAttribute('aria-checked', 'true');

		const menuTrigger = container.querySelector<HTMLButtonElement>('button[aria-haspopup="menu"]')!;
		const menuId = menuTrigger.getAttribute('aria-controls')!;
		expect(menuId).toBeTruthy();

		// ArrowUp opens and focuses the last menuitemradio.
		await fireEvent.keyDown(menuTrigger, { key: 'ArrowUp' });
		flushSync();
		const menu = document.getElementById(menuId)!;
		expect(menu).not.toBeNull();
		expect(menu.getAttribute('role')).toBe('menu');
		expect(menu.closest('[role="dialog"]')).toBeNull();
		const items = [...menu.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')];
		expect(document.activeElement).toBe(items.at(-1));
		expect(items.at(-1)).toHaveAttribute('tabindex', '0');
		expect(items[0]).toHaveAttribute('tabindex', '-1');

		// Escape closes and restores focus to trigger.
		await fireEvent.keyDown(menu, { key: 'Escape' });
		flushSync();
		expect(document.getElementById(menuId)).toBeNull();
		expect(document.activeElement).toBe(menuTrigger);
	});

	test('scrollable regions in agenda and time-grid are keyboard-focusable', () => {
		const agenda = render(EventCalendarTestHarness, {
			view: 'agenda',
			items: [
				{
					id: 'ag-1',
					title: 'Agenda item',
					allDay: true,
					start: '2026-07-15',
					end: '2026-07-16'
				}
			]
		});
		const agendaRegion = agenda.container.querySelector('[role="region"][tabindex="0"]');
		expect(agendaRegion).not.toBeNull();
		cleanup();

		const week = render(EventCalendarTestHarness, { view: 'week' });
		const weekRegion = week.container.querySelector('[role="region"][tabindex="0"]');
		expect(weekRegion).not.toBeNull();
	});
});
