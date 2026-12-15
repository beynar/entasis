import '../../../app.css';
import { describe, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { checkPattern } from '$lib/testing/apg.test-helper.js';
import Harness from './ResourceListWebMCPHarness.test.svelte';
import RegressionsHarness from './ResourceListRegressionsHarness.test.svelte';
import type { ResourceListSection } from './resourceList.props.js';

const sections = (): ResourceListSection[] => [
	{
		id: 'design',
		label: 'Design',
		collapsible: true,
		items: [
			{
				id: 'jules',
				label: 'Jules Allen',
				description: 'Lead',
				actions: [{ id: 'ping', label: 'Ping' }]
			},
			{ id: 'mina', label: 'Mina Kim', description: 'Designer' },
			{ id: 'sam', label: 'Sam Rivera', description: 'Designer', disabled: true }
		]
	},
	{
		id: 'eng',
		label: 'Engineering',
		collapsible: true,
		items: [
			{ id: 'ada', label: 'Ada Lovelace', description: 'Staff Engineer' },
			{ id: 'grace', label: 'Grace Hopper', description: 'Principal Engineer' }
		]
	}
];

describe.each(['ltr', 'rtl'] as const)('ResourceList APG grid pattern (%s)', (dir) => {
	test('a11y:resource-list.apg passes checkPattern(grid) with sections, selection, disabled item, and row actions', async () => {
		const { container } = await render(Harness, {
			props: {
				dir,
				label: 'Team directory',
				selectionMode: 'multiple',
				defaultValue: ['jules'],
				sections: sections()
			}
		});

		await checkPattern(container, 'grid', { dir });
	});

	test('trailing/leading arrows enter row actions and section header controls respecting direction', async () => {
		const { container } = await render(Harness, {
			props: {
				dir,
				label: 'Team directory',
				selectionMode: 'multiple',
				sections: sections()
			}
		});

		const first = container.querySelector<HTMLElement>(
			'[data-slot="resource-list-option"][data-row-id="jules"]'
		)!;
		const rowMenuBtn = container.querySelector<HTMLElement>(
			'[data-row-id="jules"] [data-slot="resource-list-actions"] button'
		)!;
		const secCheckbox = container.querySelector<HTMLElement>(
			'[data-section="design"] [data-slot="resource-list-section-checkbox"]'
		)!;
		const secToggle = container.querySelector<HTMLElement>(
			'[data-section="design"] [data-slot="resource-list-section-toggle"]'
		)!;

		const toTrailing = dir === 'rtl' ? '{ArrowLeft}' : '{ArrowRight}';
		const toLeading = dir === 'rtl' ? '{ArrowRight}' : '{ArrowLeft}';

		first.focus();
		expect(document.activeElement).toBe(first);

		// Trailing arrow enters row actions; leading arrow returns to option.
		await userEvent.keyboard(toTrailing);
		expect(document.activeElement).toBe(rowMenuBtn);

		await userEvent.keyboard(toLeading);
		expect(document.activeElement).toBe(first);

		// Leading arrow from option enters the section's header controls; trailing steps to toggle; Escape returns to option.
		await userEvent.keyboard(toLeading);
		expect(document.activeElement).toBe(secCheckbox);

		await userEvent.keyboard(toTrailing);
		expect(document.activeElement).toBe(secToggle);

		await userEvent.keyboard('{Escape}');
		expect(document.activeElement).toBe(first);
	});
});

test('C1 / M3: collapsed, middle-collapsed, empty, and all-disabled sections stay keyboard reachable', async () => {
	// 1) All sections collapsed by default: first header gets tab stop, ArrowDown reaches second, Enter expands.
	const { container, unmount } = await render(Harness, {
		props: {
			label: 'All collapsed',
			sections: [
				{
					id: 's1',
					label: 'Alpha',
					collapsible: true,
					defaultOpen: false,
					items: [{ id: 'a1', label: 'A1' }]
				},
				{
					id: 's2',
					label: 'Beta',
					collapsible: true,
					defaultOpen: false,
					items: [{ id: 'b1', label: 'B1' }]
				}
			]
		}
	});

	const tabStops = () => [...container.querySelectorAll('[role="grid"] [tabindex="0"]')];
	expect(tabStops()).toHaveLength(1);
	const toggle1 = container.querySelector<HTMLElement>(
		'[data-section="s1"] [data-slot="resource-list-section-toggle"]'
	)!;
	const toggle2 = container.querySelector<HTMLElement>(
		'[data-section="s2"] [data-slot="resource-list-section-toggle"]'
	)!;
	expect(tabStops()[0]).toBe(toggle1);

	toggle1.focus();
	await userEvent.keyboard('{ArrowDown}');
	expect(document.activeElement).toBe(toggle2);
	await userEvent.keyboard('{Enter}');
	await expect.poll(() => container.querySelector('[data-row-id="b1"]')).toBeTruthy();
	await userEvent.keyboard('{ArrowDown}');
	expect((document.activeElement as HTMLElement)?.dataset.rowId).toBe('b1');
	await unmount();

	// 2) Middle collapsed section, empty section, and all-disabled section + ArrowUp from section C header (M3).
	const view2 = await render(Harness, {
		props: {
			label: 'Mixed sections',
			sections: [
				{
					id: 'a',
					label: 'Section A',
					collapsible: true,
					items: [{ id: 'a1', label: 'A1' }]
				},
				{
					id: 'b',
					label: 'Section B',
					collapsible: true,
					defaultOpen: false,
					items: [{ id: 'b1', label: 'B1' }]
				},
				{
					id: 'empty',
					label: 'Section Empty',
					collapsible: true,
					items: []
				},
				{
					id: 'dis',
					label: 'Section Disabled',
					collapsible: true,
					items: [{ id: 'd1', label: 'D1', disabled: true }]
				},
				{
					id: 'c',
					label: 'Section C',
					collapsible: true,
					items: [
						{ id: 'c1', label: 'C1' },
						{ id: 'c2', label: 'C2' }
					]
				}
			]
		}
	});

	const root2 = view2.container;
	const a1 = root2.querySelector<HTMLElement>(
		'[data-slot="resource-list-option"][data-row-id="a1"]'
	)!;
	const bToggle = root2.querySelector<HTMLElement>(
		'[data-section="b"] [data-slot="resource-list-section-toggle"]'
	)!;
	const emptyToggle = root2.querySelector<HTMLElement>(
		'[data-section="empty"] [data-slot="resource-list-section-toggle"]'
	)!;
	const disToggle = root2.querySelector<HTMLElement>(
		'[data-section="dis"] [data-slot="resource-list-section-toggle"]'
	)!;
	const cToggle = root2.querySelector<HTMLElement>(
		'[data-section="c"] [data-slot="resource-list-section-toggle"]'
	)!;

	a1.focus();
	await userEvent.keyboard('{ArrowDown}');
	expect(document.activeElement).toBe(bToggle);
	await userEvent.keyboard('{ArrowDown}');
	expect(document.activeElement).toBe(emptyToggle);
	await userEvent.keyboard('{ArrowDown}');
	expect(document.activeElement).toBe(disToggle);
	await userEvent.keyboard('{ArrowDown}');
	expect(document.activeElement).toBe(cToggle);
	// M3: ArrowUp from Section C's header moves UP to Section Disabled's header, never down into C's items.
	await userEvent.keyboard('{ArrowUp}');
	expect(document.activeElement).toBe(disToggle);
});

test('Law 7: single roving tab stop survives insertions, removals, reorders and disabling', async () => {
	const itemsA = [
		{ id: 'one', label: 'One' },
		{ id: 'two', label: 'Two' },
		{ id: 'three', label: 'Three' }
	];
	const { container, rerender } = await render(Harness, {
		props: { label: 'Records', items: itemsA }
	});

	const tabStops = () => [...container.querySelectorAll('[role="grid"] [tabindex="0"]')];
	const optionOf = (id: string) =>
		container.querySelector<HTMLElement>(
			`[data-slot="resource-list-option"][data-row-id="${id}"]`
		)!;

	optionOf('one').focus();
	await userEvent.keyboard('{ArrowDown}');
	expect(document.activeElement).toBe(optionOf('two'));
	expect(tabStops()).toEqual([optionOf('two')]);

	// Insert before and reorder: identity keeps tab stop on 'two'.
	await rerender({
		label: 'Records',
		items: [
			{ id: 'zero', label: 'Zero' },
			{ id: 'three', label: 'Three' },
			{ id: 'two', label: 'Two' },
			{ id: 'one', label: 'One' }
		]
	});
	expect(tabStops()).toEqual([optionOf('two')]);

	// Remove the focused item ('two'): focus moves smoothly to nearest surviving enabled option ('one') and one tab stop remains.
	await rerender({
		label: 'Records',
		items: [
			{ id: 'zero', label: 'Zero' },
			{ id: 'three', label: 'Three' },
			{ id: 'one', label: 'One' }
		]
	});
	await expect.poll(() => tabStops().length).toBe(1);
	await expect.poll(() => container.contains(document.activeElement)).toBe(true);
	expect((document.activeElement as HTMLElement).dataset.rowId).toBe('one');

	// Disable the currently focused item: tab stop and focus move to another enabled item.
	const currentId = (document.activeElement as HTMLElement).dataset.rowId!;
	await rerender({
		label: 'Records',
		items: [
			{ id: 'zero', label: 'Zero', disabled: currentId === 'zero' },
			{ id: 'three', label: 'Three', disabled: currentId === 'three' },
			{ id: 'one', label: 'One', disabled: currentId === 'one' }
		]
	});
	await expect
		.poll(() => (document.activeElement as HTMLElement)?.dataset.rowId)
		.not.toBe(currentId);
	expect(tabStops()).toHaveLength(1);
});

test('Opus v2 #1, #8, #12, #16: custom sectionHeader keeps roving tab stops, nested select works, typeahead Space stays in query, and header Escape only prevents default when moving focus', async () => {
	// 1) All collapsed collapsible sections with a custom sectionHeader snippet still expose 1 tab stop.
	const viewCollapsed = await render(RegressionsHarness, {
		props: {
			scenario: 'custom-section-header',
			sections: [
				{
					id: 's1',
					label: 'One',
					collapsible: true,
					defaultOpen: false,
					items: [{ id: 'a1', label: 'A1' }]
				},
				{
					id: 's2',
					label: 'Two',
					collapsible: true,
					defaultOpen: false,
					items: [{ id: 'b1', label: 'B1' }]
				}
			]
		}
	});
	const collapsedStops = () => [
		...viewCollapsed.container.querySelectorAll('[role="grid"] [tabindex="0"]')
	];
	expect(collapsedStops()).toHaveLength(1);
	const h1 = viewCollapsed.container.querySelector<HTMLElement>(
		'[data-section="s1"] [role="rowheader"]'
	)!;
	const h2 = viewCollapsed.container.querySelector<HTMLElement>(
		'[data-section="s2"] [role="rowheader"]'
	)!;
	expect(collapsedStops()[0]).toBe(h1);
	h1.focus();
	await userEvent.keyboard('{ArrowDown}');
	expect(document.activeElement).toBe(h2);

	// L16: Escape on a collapsed section header when there are no visible rows does NOT preventDefault().
	let escapePrevented = false;
	const onDocKeydown = (e: KeyboardEvent) => {
		if (e.key === 'Escape') escapePrevented = e.defaultPrevented;
	};
	document.addEventListener('keydown', onDocKeydown);
	await userEvent.keyboard('{Escape}');
	document.removeEventListener('keydown', onDocKeydown);
	expect(escapePrevented).toBe(false);
	await viewCollapsed.unmount();

	// 2) Open collapsible sections with custom sectionHeader: ArrowDown crosses section 2 header & nested <select> keeps ArrowDown.
	const viewOpen = await render(RegressionsHarness, {
		props: {
			scenario: 'custom-section-header',
			sections: [
				{
					id: 's1',
					label: 'One',
					collapsible: true,
					items: [{ id: 'a1', label: 'A1' }]
				},
				{
					id: 's2',
					label: 'Two',
					collapsible: true,
					items: [{ id: 'b1', label: 'B1' }]
				}
			]
		}
	});
	const optA1 = viewOpen.container.querySelector<HTMLElement>(
		'[data-slot="resource-list-option"][data-row-id="a1"]'
	)!;
	const optB1 = viewOpen.container.querySelector<HTMLElement>(
		'[data-slot="resource-list-option"][data-row-id="b1"]'
	)!;
	const hdr2 = viewOpen.container.querySelector<HTMLElement>(
		'[data-section="s2"] [role="rowheader"]'
	)!;
	optA1.focus();
	await userEvent.keyboard('{ArrowDown}');
	expect(document.activeElement).toBe(hdr2);
	expect(viewOpen.container.querySelectorAll('[role="grid"] [tabindex="0"]')).toHaveLength(1);
	await userEvent.keyboard('{ArrowDown}');
	expect(document.activeElement).toBe(optB1);

	// M8: ArrowDown inside a consumer <select> in sectionHeader is not hijacked by grid navigation.
	const selectEl = viewOpen.container.querySelector<HTMLSelectElement>(
		'[data-testid="sec-select"]'
	)!;
	selectEl.focus();
	await userEvent.keyboard('{ArrowDown}');
	expect(document.activeElement).toBe(selectEl);
	await viewOpen.unmount();

	// 3) L12: typing a space during typeahead on a collapsible section toggle does not collapse the section.
	const viewType = await render(Harness, {
		props: {
			label: 'Typeahead header',
			sections: [
				{
					id: 'sec-a',
					label: 'Alpha',
					collapsible: true,
					items: [
						{ id: 'x1', label: 'New York' },
						{ id: 'x2', label: 'New Zealand' }
					]
				}
			]
		}
	});
	const toggleA = viewType.container.querySelector<HTMLElement>(
		'[data-section="sec-a"] [data-slot="resource-list-section-toggle"]'
	)!;
	toggleA.focus();
	await userEvent.keyboard('new z');
	expect(viewType.container.querySelector('[data-section="sec-a"]')).not.toHaveAttribute(
		'data-collapsed'
	);
	expect((document.activeElement as HTMLElement)?.dataset.rowId).toBe('x2');
});
