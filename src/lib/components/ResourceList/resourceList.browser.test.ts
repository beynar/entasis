import '../../../app.css';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { fr } from '$lib/i18n/fr.js';
import Harness from './ResourceListWebMCPHarness.test.svelte';
import RegressionsHarness from './ResourceListRegressionsHarness.test.svelte';
import type { ResourceListSection } from './resourceList.props.js';

const teamSections = (onRowAction?: (id: string) => void): ResourceListSection[] => [
	{
		id: 'design',
		label: 'Design',
		collapsible: true,
		items: [
			{
				id: 'jules',
				label: 'Jules Allen',
				description: 'Lead',
				meta: 'Paris',
				status: { color: 'success', label: 'Available' },
				actions: [
					{
						id: 'ping',
						label: 'Ping',
						onSelect: ({ item }) => onRowAction?.(item.id)
					}
				]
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

const rowOf = (root: Element, id: string) =>
	root.querySelector<HTMLElement>(`[data-slot="resource-list-row"][data-row-id="${id}"]`)!;

const optionOf = (root: Element, id: string) =>
	root.querySelector<HTMLElement>(`[data-slot="resource-list-option"][data-row-id="${id}"]`)!;

const checkboxOf = (root: Element, id: string) =>
	optionOf(root, id).querySelector<HTMLElement>('[data-slot="resource-list-checkbox"]')!;

const sectionCheckboxOf = (root: Element, sectionId: string) =>
	root.querySelector<HTMLElement>(
		`[data-section="${sectionId}"] [data-slot="resource-list-section-checkbox"]`
	)!;

describe('ResourceList browser behavior', () => {
	test('multi-selection, cross-section Shift+Click (extend & shrink), Cmd/Ctrl+A, section indeterminate checkbox, and bulk actions', async () => {
		const onValueChange = vi.fn();
		const onBulk = vi.fn();
		const { container } = await render(Harness, {
			props: {
				label: 'Team directory',
				selectionMode: 'multiple',
				defaultValue: ['jules'],
				onValueChange,
				sections: teamSections(),
				bulkActions: [{ id: 'archive', label: 'Archive', onSelect: onBulk }]
			}
		});

		// Initial uncontrolled defaultValue renders selected without firing onValueChange.
		expect(onValueChange).not.toHaveBeenCalled();
		expect(rowOf(container, 'jules')).toHaveAttribute('aria-selected', 'true');
		expect(sectionCheckboxOf(container, 'design')).toHaveAttribute('aria-checked', 'mixed');
		expect(sectionCheckboxOf(container, 'design')).toHaveAttribute('data-indeterminate');
		expect(container.querySelector('[data-slot="resource-list-bulk-count"]')).toHaveTextContent(
			'1 selected'
		);
		// L6: bulk bar uses role="group" (not toolbar without roving keys).
		expect(container.querySelector('[data-slot="resource-list-bulk-bar"]')).toHaveAttribute(
			'role',
			'group'
		);

		// Click checkbox on 'jules' twice to establish anchor at 'jules' (checked), then Shift+Click across sections to 'ada'.
		await userEvent.click(checkboxOf(container, 'jules'));
		expect(onValueChange).toHaveBeenLastCalledWith([]);
		await userEvent.click(checkboxOf(container, 'jules'));
		expect(onValueChange).toHaveBeenLastCalledWith(['jules']);

		// Shift+Click 'ada' selects jules, mina, ada (skipping disabled 'sam').
		await userEvent.keyboard('{Shift>}');
		await userEvent.click(checkboxOf(container, 'ada'));
		await userEvent.keyboard('{/Shift}');
		expect(onValueChange).toHaveBeenLastCalledWith(['jules', 'mina', 'ada']);
		expect(rowOf(container, 'sam')).toHaveAttribute('aria-selected', 'false');
		expect(sectionCheckboxOf(container, 'design')).toHaveAttribute('aria-checked', 'true');
		expect(sectionCheckboxOf(container, 'eng')).toHaveAttribute('aria-checked', 'mixed');

		// Shift+Click back to 'mina' shrinks the range to ['jules', 'mina'].
		await userEvent.keyboard('{Shift>}');
		await userEvent.click(checkboxOf(container, 'mina'));
		await userEvent.keyboard('{/Shift}');
		expect(onValueChange).toHaveBeenLastCalledWith(['jules', 'mina']);

		// Section checkbox on Engineering selects all enabled items in Engineering.
		await userEvent.click(sectionCheckboxOf(container, 'eng'));
		expect(onValueChange).toHaveBeenLastCalledWith(['jules', 'mina', 'ada', 'grace']);
		expect(sectionCheckboxOf(container, 'eng')).toHaveAttribute('aria-checked', 'true');

		// Bulk action runs with selected IDs and items.
		const archiveBtn = container.querySelector<HTMLElement>(
			'[data-slot="resource-list-bulk-actions"] button'
		)!;
		await userEvent.click(archiveBtn);
		expect(onBulk).toHaveBeenCalledTimes(1);
		expect(onBulk.mock.calls[0]![0].ids).toEqual(['jules', 'mina', 'ada', 'grace']);

		// H3: Clear selection button hides the bulk bar and restores focus into the grid (never body).
		const clearBtn = container.querySelector<HTMLElement>(
			'[data-slot="resource-list-bulk-bar"] button[aria-label="Clear selection"]'
		)!;
		clearBtn.focus();
		await userEvent.click(clearBtn);
		expect(onValueChange).toHaveBeenLastCalledWith([]);
		await expect
			.poll(() => container.querySelector('[data-slot="resource-list-bulk-bar"]'))
			.toBeNull();
		await expect.poll(() => container.contains(document.activeElement)).toBe(true);

		// Cmd/Ctrl+A selects all visible enabled rows.
		optionOf(container, 'jules').focus();
		await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}');
		expect(onValueChange).toHaveBeenLastCalledWith(['jules', 'mina', 'ada', 'grace']);
	});

	test('click arbitration: clicking checkbox or row actions menu never activates the row', async () => {
		const onActivate = vi.fn();
		const onRowAction = vi.fn();
		const onValueChange = vi.fn();

		const { container } = await render(Harness, {
			props: {
				label: 'Team directory',
				selectionMode: 'multiple',
				onActivate,
				onValueChange,
				sections: teamSections(onRowAction)
			}
		});

		// Clicking the row checkbox selects without firing onActivate.
		await userEvent.click(checkboxOf(container, 'jules'));
		expect(onValueChange).toHaveBeenCalledWith(['jules']);
		expect(onActivate).not.toHaveBeenCalled();

		// Clicking the row's ⋯ menu trigger opens the menu and invokes action without activating the row.
		const menuTrigger = container.querySelector<HTMLElement>(
			'[data-row-id="jules"] [data-slot="resource-list-actions"] button'
		)!;
		await userEvent.click(menuTrigger);
		await expect
			.poll(() => document.querySelector('[role="menuitem"], [role="option"][data-highlighted]'))
			.toBeTruthy();
		const pingItem = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find((el) =>
			el.textContent?.includes('Ping')
		)!;
		await userEvent.click(pingItem);
		expect(onRowAction).toHaveBeenCalledWith('jules');
		expect(onActivate).not.toHaveBeenCalled();

		// M4: entire row height is clickable (option fills row height, no dead padding zone).
		const rowRect = rowOf(container, 'jules').getBoundingClientRect();
		const optRect = optionOf(container, 'jules').getBoundingClientRect();
		expect(Math.abs(rowRect.height - optRect.height)).toBeLessThanOrEqual(2);

		// Clicking the row body activates the row without toggling selection.
		await userEvent.click(optionOf(container, 'jules'));
		expect(onActivate).toHaveBeenCalledTimes(1);
		expect(onActivate.mock.calls[0]![0]).toMatchObject({
			item: { id: 'jules' },
			index: 0,
			sectionId: 'design'
		});
		expect(onValueChange).toHaveBeenCalledTimes(1);
	});

	test('collapsible sections hide/show items, skip collapsed sections during Cmd+A, and handle prototype-key section ids', async () => {
		const onValueChange = vi.fn();
		const onSectionAction = vi.fn();
		const { container } = await render(Harness, {
			props: {
				label: 'Team directory',
				selectionMode: 'multiple',
				onValueChange,
				sections: [
					...teamSections(),
					{
						// L4: 'constructor' must not read Object.prototype.constructor as collapsed.
						id: 'constructor',
						label: 'Builders',
						collapsible: true,
						items: [
							{ id: 'bob', label: 'Bob' },
							{ id: 'locked', label: 'Locked', disabled: true }
						],
						actions: [{ id: 'archive-sec', label: 'Archive section', onSelect: onSectionAction }]
					}
				]
			}
		});

		expect(container.querySelector('[data-section="constructor"]')).not.toHaveAttribute(
			'data-collapsed'
		);
		expect(optionOf(container, 'bob')).toBeTruthy();

		// M6: section.actions passes enabled items only and includes sectionId.
		const secMenuBtn = container.querySelector<HTMLElement>(
			'[data-section="constructor"] [data-slot="resource-list-section-header"] button[aria-haspopup]'
		)!;
		await userEvent.click(secMenuBtn);
		await expect.poll(() => document.querySelector('[role="menuitem"]')).toBeTruthy();
		const secActionItem = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
			(el) => el.textContent?.includes('Archive section')
		)!;
		await userEvent.click(secActionItem);
		expect(onSectionAction).toHaveBeenCalledTimes(1);
		expect(onSectionAction.mock.calls[0]![0]).toMatchObject({
			ids: ['bob'],
			sectionId: 'constructor'
		});

		const engToggle = container.querySelector<HTMLElement>(
			'[data-section="eng"] [data-slot="resource-list-section-toggle"]'
		)!;
		await userEvent.click(engToggle);
		expect(container.querySelector('[data-section="eng"]')).toHaveAttribute('data-collapsed');
		await expect.poll(() => container.querySelector('[data-row-id="ada"]')).toBeNull();

		// Cmd/Ctrl+A only selects enabled items in expanded sections.
		optionOf(container, 'jules').focus();
		await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}');
		expect(onValueChange).toHaveBeenLastCalledWith(['jules', 'mina', 'bob']);
	});

	test('single selection, controlled value, safe/unsafe href, H4 Enter+href+onActivate, H8/H9/H10 narrow layout & loading/empty', async () => {
		const onValueChange = vi.fn();
		const onActivate = vi.fn();
		const { container, rerender } = await render(Harness, {
			props: {
				label: 'Files',
				selectionMode: 'single',
				value: ['a'],
				onValueChange,
				onActivate,
				sections: [
					{
						id: 'Design Team',
						label: 'Design Team',
						items: [
							{
								id: 'a',
								label: 'Alpha Resource Title',
								description: 'Lead',
								href: '#alpha-target',
								avatar: { name: 'Alpha' },
								meta: 'Paris',
								status: { color: 'success', label: 'Available' },
								actions: [{ id: 'open', label: 'Open' }]
							},
							{ id: 'b', label: 'Beta', href: 'javascript:alert(1)' },
							{ id: 'c', label: 'Gamma', status: { color: 'primary' } }
						]
					}
				]
			}
		});

		expect(optionOf(container, 'a').tagName).toBe('A');
		expect(optionOf(container, 'b').tagName).toBe('DIV');
		expect(optionOf(container, 'b').getAttribute('href')).toBeNull();

		// H8: section id with spaces produces valid space-free aria-labelledby ID that resolves cleanly.
		const groupEl = container.querySelector<HTMLElement>('[data-section="Design Team"]')!;
		const labelledBy = groupEl.getAttribute('aria-labelledby')!;
		expect(labelledBy).not.toContain(' ');
		expect(document.getElementById(labelledBy)?.textContent?.trim()).toBe('Design Team');

		// H9 / L18: row text includes label, description, meta and status; label-less status uses localized sr-only text.
		expect(optionOf(container, 'a').textContent).toContain('Paris');
		expect(optionOf(container, 'a').textContent).toContain('Available');
		expect(optionOf(container, 'c').querySelector('.sr-only')?.textContent?.trim()).toBe(
			'Highlighted'
		);

		// H4: Enter on an <a href> with onActivate fires onActivate once AND navigates.
		window.location.hash = '';
		optionOf(container, 'a').focus();
		await userEvent.keyboard('{Enter}');
		expect(onActivate).toHaveBeenCalledTimes(1);
		expect(window.location.hash).toBe('#alpha-target');

		// H10: narrow 260px container with avatar, meta, status, and actions keeps title readable (never 0px) with no overflow.
		container.style.width = '260px';
		const titleEl = optionOf(container, 'a').querySelector<HTMLElement>(
			'[data-slot="resource-list-title"]'
		)!;
		expect(titleEl.getBoundingClientRect().width).toBeGreaterThanOrEqual(80);
		const root = container.querySelector<HTMLElement>('[data-slot="resource-list"]')!;
		expect(root.scrollWidth).toBeLessThanOrEqual(262);
		container.style.width = '';

		// Parent updates controlled value silently (Law: silent parent updates).
		await rerender({
			label: 'Files',
			selectionMode: 'single',
			value: ['c'],
			onValueChange,
			items: [
				{ id: 'a', label: 'Alpha', href: '#alpha-target' },
				{ id: 'b', label: 'Beta', href: 'javascript:alert(1)' },
				{ id: 'c', label: 'Gamma' }
			]
		});
		expect(onValueChange).not.toHaveBeenCalled();
		expect(rowOf(container, 'c')).toHaveAttribute('aria-selected', 'true');

		// Loading state renders skeletons.
		await rerender({
			label: 'Files',
			loading: true,
			loadingRows: 3,
			sections: undefined,
			items: []
		});
		expect(container.querySelectorAll('[data-slot="resource-list-skeleton"]')).toHaveLength(3);

		// Empty state renders fallback Empty component (flat and all-empty sections - L5).
		await rerender({ label: 'Files', loading: false, sections: undefined, items: [] });
		expect(container.querySelector('[data-slot="resource-list-empty"]')).toHaveTextContent(
			'No items'
		);
		await rerender({
			label: 'Files',
			loading: false,
			sections: [{ id: 'empty-sec', label: 'Empty', items: [] }]
		});
		expect(container.querySelector('[data-slot="resource-list-empty"]')).toHaveTextContent(
			'No items'
		);
	});

	test('H1, H2, H6: nested control Enter/Space, no focus theft across loading, and bind:value starting as undefined', async () => {
		// H6: bind:value starting as undefined is written when user selects.
		const viewBind = await render(RegressionsHarness, {
			props: {
				scenario: 'bind-undefined',
				items: [
					{ id: 'r0', label: 'Zero' },
					{ id: 'r1', label: 'One' }
				]
			}
		});
		await userEvent.click(checkboxOf(viewBind.container, 'r1'));
		expect(viewBind.container.querySelector('[data-testid="bound-value"]')).toHaveTextContent(
			'["r1"]'
		);
		await viewBind.unmount();

		// H1: nested button inside trailing snippet fires on Enter and Space without activating row or toggling selection.
		const onNestedClick = vi.fn();
		const onActivate = vi.fn();
		const onValueChange = vi.fn();
		const viewNested = await render(RegressionsHarness, {
			props: {
				scenario: 'nested-control',
				items: [{ id: 'r0', label: 'Zero' }],
				onNestedClick,
				onActivate,
				onValueChange
			}
		});
		const nestedBtn = viewNested.container.querySelector<HTMLElement>('[data-nested-btn="r0"]')!;
		nestedBtn.focus();
		await userEvent.keyboard('{Enter}');
		await userEvent.keyboard(' ');
		expect(onNestedClick).toHaveBeenCalledTimes(2);
		expect(onActivate).not.toHaveBeenCalled();
		expect(onValueChange).not.toHaveBeenCalled();
		await viewNested.unmount();

		// H2: focus on r2 -> loading -> type in external input -> load results without r2 -> focus stays in external input!
		const viewExt = await render(RegressionsHarness, {
			props: {
				scenario: 'loading-external',
				loading: false,
				items: [
					{ id: 'r0', label: 'Zero' },
					{ id: 'r1', label: 'One' },
					{ id: 'r2', label: 'Two' }
				]
			}
		});
		optionOf(viewExt.container, 'r2').focus();
		await viewExt.rerender({
			scenario: 'loading-external',
			loading: true,
			items: []
		});
		const extInput = viewExt.container.querySelector<HTMLInputElement>(
			'[data-testid="external-search"]'
		)!;
		extInput.focus();
		await userEvent.keyboard('he');
		await viewExt.rerender({
			scenario: 'loading-external',
			loading: false,
			items: [
				{ id: 'r0', label: 'Zero' },
				{ id: 'r1', label: 'One' }
			]
		});
		await userEvent.keyboard('llo');
		expect(document.activeElement).toBe(extInput);
		expect(extInput.value).toBe('hello');
	});

	test('H3, H5, M1, M2, M5, M11: row menu delete focus restore, stale range baseline reset, Shift+Arrow anchor rules, removed selected count, and disabled layout stability', async () => {
		const onValueChange = vi.fn();
		const items6 = ['r0', 'r1', 'r2', 'r3', 'r4', 'r5'].map((id) => ({ id, label: `Row ${id}` }));

		// H5: stale range baseline is discarded when parent changes controlled value externally.
		const view = await render(Harness, {
			props: {
				label: 'Range test',
				selectionMode: 'multiple',
				value: ['r2'],
				onValueChange,
				items: items6
			}
		});

		await userEvent.click(checkboxOf(view.container, 'r3'));
		await userEvent.keyboard('{Shift>}');
		await userEvent.click(checkboxOf(view.container, 'r4'));
		await userEvent.keyboard('{/Shift}');
		// Parent externally replaces controlled value with ['r0'].
		await view.rerender({
			label: 'Range test',
			selectionMode: 'multiple',
			value: ['r0'],
			onValueChange,
			items: items6
		});
		await userEvent.keyboard('{Shift>}');
		await userEvent.click(checkboxOf(view.container, 'r5'));
		await userEvent.keyboard('{/Shift}');
		expect(onValueChange.mock.calls.at(-1)![0]).toEqual(['r0', 'r3', 'r4', 'r5']);

		// M1: unshifted ArrowDown resets range anchor so subsequent Shift+ArrowDown starts from current row.
		await view.rerender({
			label: 'Range test',
			selectionMode: 'multiple',
			value: [],
			onValueChange,
			items: items6
		});
		await userEvent.click(checkboxOf(view.container, 'r0'));
		optionOf(view.container, 'r0').focus();
		await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
		expect((document.activeElement as HTMLElement).dataset.rowId).toBe('r3');
		await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
		expect(onValueChange.mock.calls.at(-1)![0]).toEqual(['r0', 'r3', 'r4']);

		// M5: removing a selected item updates bulk bar count and payload cleanly.
		await view.rerender({
			label: 'Range test',
			selectionMode: 'multiple',
			value: ['r0', 'r3'],
			onValueChange,
			items: [
				{ id: 'r0', label: 'Row r0' },
				{ id: 'r1', label: 'Row r1' }
			]
		});
		expect(
			view.container.querySelector('[data-slot="resource-list-bulk-count"]')
		).toHaveTextContent('1 selected');

		// H3: removing a row while focus is on its ⋯ action button restores focus to surviving row (not body).
		const itemsWithActions = [
			{ id: 'x1', label: 'X1', actions: [{ id: 'del', label: 'Delete' }] },
			{ id: 'x2', label: 'X2', actions: [{ id: 'del', label: 'Delete' }] }
		];
		await view.rerender({
			label: 'Actions delete',
			selectionMode: 'none',
			items: itemsWithActions
		});
		const triggerX1 = view.container.querySelector<HTMLElement>(
			'[data-row-id="x1"] [data-slot="resource-list-actions"] button'
		)!;
		triggerX1.focus();
		await view.rerender({
			label: 'Actions delete',
			selectionMode: 'none',
			items: [itemsWithActions[1]!]
		});
		await expect.poll(() => (document.activeElement as HTMLElement)?.dataset.rowId).toBe('x2');

		// M11: disabling the root keeps section checkboxes mounted (no layout shift).
		await view.rerender({
			label: 'Disabled test',
			selectionMode: 'multiple',
			disabled: true,
			sections: teamSections()
		});
		expect(sectionCheckboxOf(view.container, 'design')).toBeTruthy();
		expect(sectionCheckboxOf(view.container, 'design')).toBeDisabled();
	});

	test('Law 3 (M10): consumer onclick & onkeydown run first and preventDefault() cancels built-in behavior (including bulk bar)', async () => {
		const consumerKeydown = vi.fn((event: KeyboardEvent) => {
			if (event.key === 'ArrowDown') event.preventDefault();
		});
		const consumerClick = vi.fn((event: MouseEvent) => {
			event.preventDefault();
		});
		const onActivate = vi.fn();

		const { container } = await render(Harness, {
			props: {
				label: 'Items',
				selectionMode: 'multiple',
				defaultValue: ['a'],
				items: [
					{ id: 'a', label: 'Alpha' },
					{ id: 'b', label: 'Beta' }
				],
				onActivate,
				onclick: consumerClick,
				onkeydown: consumerKeydown
			}
		});

		// Consumer onclick prevents built-in activation.
		await userEvent.click(optionOf(container, 'a'));
		expect(consumerClick).toHaveBeenCalledTimes(1);
		expect(onActivate).not.toHaveBeenCalled();

		// Consumer onkeydown cancels ArrowDown navigation.
		const first = optionOf(container, 'a');
		first.focus();
		await userEvent.keyboard('{ArrowDown}');
		expect(consumerKeydown).toHaveBeenCalledTimes(1);
		expect(document.activeElement).toBe(first);

		// Consumer onkeydown also receives keydown events from the bulk bar.
		const clearBtn = container.querySelector<HTMLElement>(
			'[data-slot="resource-list-bulk-bar"] button[aria-label="Clear selection"]'
		)!;
		clearBtn.focus();
		await userEvent.keyboard('{ArrowDown}');
		expect(consumerKeydown).toHaveBeenCalledTimes(2);
	});

	test('Opus v2 #2: deleting a row from its real ⋯ PopupMenu (pointer, keyboard, and via loading) keeps focus inside the list', async () => {
		let currentItems = [
			{ id: 'r1', label: 'Row 1' },
			{ id: 'r2', label: 'Row 2' },
			{ id: 'r3', label: 'Row 3' }
		];
		const rerenderRef: { fn?: (props: Record<string, unknown>) => Promise<void> } = {};

		const buildItems = (withLoading: boolean) =>
			currentItems.map((it) => ({
				...it,
				actions: [
					{
						id: 'remove',
						label: 'Remove',
						onSelect: () => {
							const next = currentItems.filter((x) => x.id !== it.id);
							currentItems = next;
							if (withLoading) {
								void rerenderRef.fn?.({
									scenario: 'menu-delete-focus',
									loading: true,
									items: buildItems(true)
								});
							} else {
								void rerenderRef.fn?.({
									scenario: 'menu-delete-focus',
									loading: false,
									items: buildItems(false)
								});
							}
						}
					}
				]
			}));

		const view = await render(RegressionsHarness, {
			props: {
				scenario: 'menu-delete-focus',
				loading: false,
				items: buildItems(false)
			}
		});
		rerenderRef.fn = view.rerender;
		const afterBtn = view.container.querySelector<HTMLElement>('[data-testid="after-list"]')!;

		// 1) Pointer path: open r2's ⋯ menu and click Remove -> focus lands on r3, NOT afterBtn.
		const triggerR2 = view.container.querySelector<HTMLElement>(
			'[data-row-id="r2"] [data-slot="resource-list-actions"] button'
		)!;
		await userEvent.click(triggerR2);
		await expect.poll(() => document.querySelector('[role="menuitem"]')).toBeTruthy();
		const removeItem1 = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
			(el) => el.textContent?.includes('Remove')
		)!;
		await userEvent.click(removeItem1);
		await expect.poll(() => (document.activeElement as HTMLElement)?.dataset.rowId).toBe('r3');
		expect(document.activeElement).not.toBe(afterBtn);

		// 2) Keyboard path: open r1's ⋯ menu with Enter and press Enter on Remove -> focus lands on r3, NOT afterBtn.
		const triggerR1 = view.container.querySelector<HTMLElement>(
			'[data-row-id="r1"] [data-slot="resource-list-actions"] button'
		)!;
		triggerR1.focus();
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => document.activeElement?.closest('[role="menu"]')).toBeTruthy();
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => (document.activeElement as HTMLElement)?.dataset.rowId).toBe('r3');
		expect(document.activeElement).not.toBe(afterBtn);

		// 3) Async loading path: open menu, click Remove (sets loading=true), then loading=false with item removed -> focus lands on surviving row.
		currentItems = [
			{ id: 'k1', label: 'K1' },
			{ id: 'k2', label: 'K2' }
		];
		await view.rerender({
			scenario: 'menu-delete-focus',
			loading: false,
			items: buildItems(true)
		});
		const triggerK1 = view.container.querySelector<HTMLElement>(
			'[data-row-id="k1"] [data-slot="resource-list-actions"] button'
		)!;
		await userEvent.click(triggerK1);
		await expect.poll(() => document.querySelector('[role="menuitem"]')).toBeTruthy();
		const removeItem3 = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
			(el) => el.textContent?.includes('Remove')
		)!;
		await userEvent.click(removeItem3);
		await expect
			.poll(() => view.container.querySelector('[data-slot="resource-list-loading"]'))
			.toBeTruthy();
		expect(document.activeElement).not.toBe(afterBtn);
		await view.rerender({
			scenario: 'menu-delete-focus',
			loading: false,
			items: buildItems(true)
		});
		await expect.poll(() => (document.activeElement as HTMLElement)?.dataset.rowId).toBe('k2');
		expect(document.activeElement).not.toBe(afterBtn);
	});

	test('Opus v2 #4, #5, #6: Shift+Space/Shift+Click range works after arrows, plain activation resets Shift+Arrow anchor, and no-op range baseline invalidates on external clear', async () => {
		const onValueChange = vi.fn();
		const onActivate = vi.fn();
		const rows = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, label: `Item ${id}` }));

		const view = await render(Harness, {
			props: {
				label: 'Range semantics',
				selectionMode: 'multiple',
				defaultValue: [],
				onValueChange,
				onActivate,
				items: rows
			}
		});

		// #5: Space on 'a', ArrowDown twice to 'c', Shift+Space selects a..c.
		optionOf(view.container, 'a').focus();
		await userEvent.keyboard(' ');
		expect(onValueChange).toHaveBeenLastCalledWith(['a']);
		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		expect((document.activeElement as HTMLElement).dataset.rowId).toBe('c');
		await userEvent.keyboard('{Shift>} {/Shift}');
		expect(onValueChange).toHaveBeenLastCalledWith(['a', 'b', 'c']);

		// #5: Shift+Click after unshifted arrows also extends from last toggled row.
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{Shift>}');
		await userEvent.click(checkboxOf(view.container, 'e'));
		await userEvent.keyboard('{/Shift}');
		expect(onValueChange).toHaveBeenLastCalledWith(['a', 'b', 'c', 'd', 'e']);

		// #4: with onActivate and multiple, tick 'a', plain click 'e', then Shift+ArrowDown -> ['a', 'e', 'f'] (not b..d).
		await view.unmount();
		onValueChange.mockClear();
		const view2 = await render(Harness, {
			props: {
				label: 'Plain activation anchor',
				selectionMode: 'multiple',
				defaultValue: [],
				onValueChange,
				onActivate,
				items: rows
			}
		});
		await userEvent.click(checkboxOf(view2.container, 'a'));
		expect(onValueChange).toHaveBeenLastCalledWith(['a']);
		await userEvent.click(optionOf(view2.container, 'e'));
		expect(onActivate).toHaveBeenCalled();
		optionOf(view2.container, 'e').focus();
		await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
		expect(onValueChange).toHaveBeenLastCalledWith(['a', 'e', 'f']);
		await view2.unmount();

		// #6: bound ['a','b','f'], no-op Shift+ArrowDown from 'a' to 'b', parent clears to [], next Shift+ArrowDown does NOT resurrect 'f'.
		onValueChange.mockClear();
		const view3 = await render(Harness, {
			props: {
				label: 'External clear baseline',
				selectionMode: 'multiple',
				value: ['a', 'b', 'f'],
				onValueChange,
				items: rows
			}
		});
		optionOf(view3.container, 'a').focus();
		await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
		expect(onValueChange).not.toHaveBeenCalled();
		await view3.rerender({
			label: 'External clear baseline',
			selectionMode: 'multiple',
			value: [],
			onValueChange,
			items: rows
		});
		await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
		expect(onValueChange).toHaveBeenLastCalledWith(['a', 'b', 'c']);
	});

	test('Opus v2 #7, #8, #9, #10, #13, #14, #15, #18: mid-width layout, nested label/summary/empty radios, composed pointer/focus handlers, bulk loading focus, modality, disabled bulk bar, and French status', async () => {
		// #7: mid-width containers (386px, 450px, 520px) keep realistic titles wide without collapsing or clipping status.
		const viewWidth = await render(Harness, {
			props: {
				label: 'Deployments',
				selectionMode: 'multiple',
				items: [
					{
						id: 'd1',
						label: 'Production API Gateway Cluster EU-West',
						description: 'Kubernetes deployment running behind edge load balancer',
						avatar: { name: 'EU' },
						meta: 'Updated 14 minutes ago · v4.12.0',
						status: { color: 'success', label: 'Healthy' },
						actions: [{ id: 'open', label: 'Open' }]
					}
				]
			}
		});
		for (const width of [386, 450, 520]) {
			viewWidth.container.style.width = `${width}px`;
			const titleRect = viewWidth.container
				.querySelector<HTMLElement>('[data-slot="resource-list-title"]')!
				.getBoundingClientRect();
			const statusRect = viewWidth.container
				.querySelector<HTMLElement>('[data-slot="resource-list-status"]')!
				.getBoundingClientRect();
			const rootEl = viewWidth.container.querySelector<HTMLElement>('[data-slot="resource-list"]')!;
			expect(titleRect.width).toBeGreaterThanOrEqual(140);
			expect(statusRect.right).toBeLessThanOrEqual(rootEl.getBoundingClientRect().right + 2);
		}
		viewWidth.container.style.width = '';
		await viewWidth.unmount();

		// #9, #10, #18: nested <label>/<summary> in trailing, composed onpointerdown/onfocusin/onfocusout, and French status fallback.
		const onActivate = vi.fn();
		const onValueChange = vi.fn();
		const onPointerDown = vi.fn();
		const onFocusIn = vi.fn();
		const onFocusOut = vi.fn();
		const viewWidgets = await render(RegressionsHarness, {
			props: {
				scenario: 'nested-widgets',
				items: [
					{ id: 'w1', label: 'Widget 1', status: { color: 'success' } },
					{ id: 'w2', label: 'Widget 2' }
				],
				i18n: fr,
				onActivate,
				onValueChange,
				onpointerdown: onPointerDown,
				onfocusin: onFocusIn,
				onfocusout: onFocusOut
			}
		});
		// L18: French localized sr-only status text instead of raw English token.
		expect(
			optionOf(viewWidgets.container, 'w1').querySelector('.sr-only')?.textContent?.trim()
		).toBe('Actif');

		// M9: clicking nested <label> or <summary> never activates the row or toggles row selection.
		const nestedLabel = viewWidgets.container.querySelector<HTMLElement>(
			'[data-nested-label="w1"]'
		)!;
		const nestedChk = viewWidgets.container.querySelector<HTMLInputElement>(
			'[data-nested-checkbox="w1"]'
		)!;
		await userEvent.click(nestedLabel);
		expect(nestedChk.checked).toBe(true);
		expect(onActivate).not.toHaveBeenCalled();
		expect(onValueChange).not.toHaveBeenCalled();

		const summary = viewWidgets.container.querySelector<HTMLElement>('[data-nested-summary="w1"]')!;
		summary.focus();
		await userEvent.keyboard('{Enter}');
		expect(onActivate).not.toHaveBeenCalled();

		// M10: consumer pointerdown, focusin, focusout all fire.
		expect(onPointerDown).toHaveBeenCalled();
		expect(onFocusIn).toHaveBeenCalled();
		optionOf(viewWidgets.container, 'w1').focus();
		optionOf(viewWidgets.container, 'w1').blur();
		expect(onFocusOut).toHaveBeenCalled();

		// M8: empty snippet radio arrow keys are NOT prevented by ResourceList.
		await viewWidgets.rerender({
			scenario: 'nested-widgets',
			items: []
		});
		const radioA = viewWidgets.container.querySelector<HTMLInputElement>(
			'[data-testid="empty-radio-a"]'
		)!;
		radioA.focus();
		let radioArrowPrevented = false;
		const onRadioKey = (e: KeyboardEvent) => {
			if (e.key === 'ArrowRight') radioArrowPrevented = e.defaultPrevented;
		};
		document.addEventListener('keydown', onRadioKey);
		await userEvent.keyboard('{ArrowRight}');
		document.removeEventListener('keydown', onRadioKey);
		expect(radioArrowPrevented).toBe(false);
		await viewWidgets.unmount();

		// L13, L14, L15 & disabled bulk bar aria-disabled:
		const viewBulk = await render(RegressionsHarness, {
			props: {
				scenario: 'bulk-loading-focus',
				defaultValue: ['b1'],
				loading: false,
				disabled: true,
				items: [
					{ id: 'b1', label: 'B1', href: '#b1' },
					{ id: 'b2', label: 'B2' }
				],
				bulkActions: [{ id: 'arch', label: 'Archive' }]
			}
		});
		expect(
			viewBulk.container.querySelector('[data-slot="resource-list-bulk-bar"]')
		).toHaveAttribute('aria-disabled', 'true');

		// L14: clicking static bulk-count text does NOT pull focus into list when selection clears later.
		await viewBulk.rerender({
			scenario: 'bulk-loading-focus',
			defaultValue: ['b1'],
			loading: false,
			disabled: false,
			items: [
				{ id: 'b1', label: 'B1', href: '#b1' },
				{ id: 'b2', label: 'B2' }
			],
			bulkActions: [{ id: 'arch', label: 'Archive' }]
		});
		const bulkCount = viewBulk.container.querySelector<HTMLElement>(
			'[data-slot="resource-list-bulk-count"]'
		)!;
		await userEvent.click(bulkCount);
		// Now trigger a loading phase from clicking the actual bulk Archive button (L13).
		const archBtn = viewBulk.container.querySelector<HTMLElement>(
			'[data-slot="resource-list-bulk-actions"] button'
		)!;
		archBtn.focus();
		await userEvent.click(archBtn);
		await viewBulk.rerender({
			scenario: 'bulk-loading-focus',
			defaultValue: ['b1'],
			loading: true,
			disabled: false,
			items: [{ id: 'b2', label: 'B2' }],
			bulkActions: [{ id: 'arch', label: 'Archive' }]
		});
		await viewBulk.rerender({
			scenario: 'bulk-loading-focus',
			defaultValue: ['b1'],
			loading: false,
			disabled: false,
			items: [{ id: 'b2', label: 'B2' }],
			bulkActions: [{ id: 'arch', label: 'Archive' }]
		});
		await expect.poll(() => (document.activeElement as HTMLElement)?.dataset.rowId).toBe('b2');

		// L15: keyboard Enter on a link row keeps data-modality="keyboard".
		await viewBulk.rerender({
			scenario: 'bulk-loading-focus',
			defaultValue: [],
			loading: false,
			disabled: false,
			items: [
				{ id: 'b1', label: 'B1', href: '#b1' },
				{ id: 'b2', label: 'B2' }
			],
			bulkActions: [{ id: 'arch', label: 'Archive' }]
		});
		optionOf(viewBulk.container, 'b1').focus();
		await userEvent.keyboard('{ArrowDown}{ArrowUp}');
		await userEvent.keyboard('{Enter}');
		expect(viewBulk.container.querySelector('[data-slot="resource-list"]')).toHaveAttribute(
			'data-modality',
			'keyboard'
		);
	});

	test('Opus v3 M1, M2, M3, M4, M5, L1, L2: Shift+Arrow re-anchoring, Shift+Click preserving Shift+Arrow rows, section primary control swap focus, disabled toggle focus restore, long status truncation, and WebKit bulk bar pointer cleanup', async () => {
		const onValueChange = vi.fn();
		const rows = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((id) => ({
			id,
			label: `Row ${id}`,
			href: `#row-${id}`
		}));

		// M1 (link rows without onActivate): Shift+↓ a->b, click link f, Shift+↓ -> a,b,f,g (not c..e).
		const viewM1 = await render(Harness, {
			props: {
				label: 'Link ranges',
				selectionMode: 'multiple',
				defaultValue: [],
				onValueChange,
				items: rows
			}
		});
		optionOf(viewM1.container, 'a').focus();
		await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
		expect(onValueChange).toHaveBeenLastCalledWith(['a', 'b']);
		await userEvent.click(optionOf(viewM1.container, 'f'));
		optionOf(viewM1.container, 'f').focus();
		await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
		expect(onValueChange).toHaveBeenLastCalledWith(['a', 'b', 'f', 'g']);
		await viewM1.unmount();

		// M2: Click a checkbox, Shift+Click b, arrow to e, Shift+↓ to f -> a,b,e,f, then Shift+Click c -> keeps e and f.
		onValueChange.mockClear();
		const viewM2 = await render(Harness, {
			props: {
				label: 'Mixed ranges',
				selectionMode: 'multiple',
				defaultValue: [],
				onValueChange,
				items: rows.map(({ id, label }) => ({ id, label }))
			}
		});
		await userEvent.click(checkboxOf(viewM2.container, 'a'));
		await userEvent.keyboard('{Shift>}');
		await userEvent.click(checkboxOf(viewM2.container, 'b'));
		await userEvent.keyboard('{/Shift}');
		expect(onValueChange).toHaveBeenLastCalledWith(['a', 'b']);
		optionOf(viewM2.container, 'b').focus();
		await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
		expect((document.activeElement as HTMLElement).dataset.rowId).toBe('e');
		await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
		expect(onValueChange).toHaveBeenLastCalledWith(['a', 'b', 'e', 'f']);
		await userEvent.keyboard('{Shift>}');
		await userEvent.click(checkboxOf(viewM2.container, 'c'));
		await userEvent.keyboard('{/Shift}');
		expect(onValueChange).toHaveBeenLastCalledWith(['a', 'b', 'e', 'f', 'c']);
		await viewM2.unmount();

		// M3 & L2: emptying a non-collapsible section or turning selectionMode off while section checkbox has focus keeps focus in the list (never body).
		const viewM3 = await render(Harness, {
			props: {
				label: 'Section swap',
				selectionMode: 'multiple',
				sections: [
					{
						id: 'sec1',
						label: 'First',
						items: [{ id: 'i1', label: 'One' }]
					},
					{
						id: 'sec2',
						label: 'Second',
						items: [{ id: 'i2', label: 'Two' }]
					}
				]
			}
		});
		const sec1Cb = sectionCheckboxOf(viewM3.container, 'sec1');
		sec1Cb.focus();
		expect(document.activeElement).toBe(sec1Cb);
		// Emptying sec1 removes its checkbox -> primaryControl swaps to rowheader -> focus lands on sec1 rowheader after tick().
		await viewM3.rerender({
			label: 'Section swap',
			selectionMode: 'multiple',
			sections: [
				{ id: 'sec1', label: 'First', items: [] },
				{ id: 'sec2', label: 'Second', items: [{ id: 'i2', label: 'Two' }] }
			]
		});
		await expect.poll(() => viewM3.container.contains(document.activeElement)).toBe(true);
		expect(document.activeElement).not.toBe(document.body);

		// L2: turning selectionMode off while sec2 checkbox has focus keeps focus inside the list.
		const sec2Cb = sectionCheckboxOf(viewM3.container, 'sec2');
		sec2Cb.focus();
		await viewM3.rerender({
			label: 'Section swap',
			selectionMode: 'none',
			sections: [
				{ id: 'sec1', label: 'First', items: [] },
				{ id: 'sec2', label: 'Second', items: [{ id: 'i2', label: 'Two' }] }
			]
		});
		await expect.poll(() => viewM3.container.contains(document.activeElement)).toBe(true);
		expect(document.activeElement).not.toBe(document.body);
		await viewM3.unmount();

		// M4: toggling disabled around a row removal restores focus to the surviving row.
		const viewM4 = await render(Harness, {
			props: {
				label: 'Disable roundtrip',
				disabled: false,
				items: [
					{ id: 'd1', label: 'First', href: '#d1' },
					{ id: 'd2', label: 'Second', href: '#d2' }
				]
			}
		});
		optionOf(viewM4.container, 'd1').focus();
		await viewM4.rerender({
			label: 'Disable roundtrip',
			disabled: true,
			items: [{ id: 'd2', label: 'Second', href: '#d2' }]
		});
		await viewM4.rerender({
			label: 'Disable roundtrip',
			disabled: false,
			items: [{ id: 'd2', label: 'Second', href: '#d2' }]
		});
		await expect.poll(() => (document.activeElement as HTMLElement)?.dataset.rowId).toBe('d2');
		await viewM4.unmount();

		// M5: long 40-char status labels truncate cleanly without overlapping title or overflowing at 260px and 520px, while short "Healthy" status stays untruncated.
		const viewM5 = await render(Harness, {
			props: {
				label: 'Long status layout',
				selectionMode: 'multiple',
				items: [
					{
						id: 'long-s',
						label: 'Production API Gateway Cluster EU-West',
						avatar: { name: 'EU' },
						meta: 'Updated 14 minutes ago',
						status: {
							color: 'warning',
							label: 'Waiting for security review and sign-off'
						},
						actions: [{ id: 'open', label: 'Open' }]
					},
					{
						id: 'short-s',
						label: 'Production API Gateway Cluster US-East',
						avatar: { name: 'US' },
						meta: 'Updated 14 minutes ago · v4.12.0',
						status: { color: 'success', label: 'Healthy' },
						actions: [{ id: 'open', label: 'Open' }]
					}
				]
			}
		});
		for (const width of [260, 520]) {
			viewM5.container.style.width = `${width}px`;
			const longRow = rowOf(viewM5.container, 'long-s');
			const longTitle = longRow
				.querySelector<HTMLElement>('[data-slot="resource-list-title"]')!
				.getBoundingClientRect();
			const longStatus = longRow
				.querySelector<HTMLElement>('[data-slot="resource-list-status"]')!
				.getBoundingClientRect();
			const actionsRect = longRow
				.querySelector<HTMLElement>('[data-slot="resource-list-actions"]')!
				.getBoundingClientRect();
			expect(longStatus.right).toBeLessThanOrEqual(actionsRect.left + 2);
			if (width === 520) {
				expect(longStatus.left).toBeGreaterThanOrEqual(longTitle.right - 1);
				const shortStatusLabel = rowOf(viewM5.container, 'short-s').querySelector<HTMLElement>(
					'[data-slot="resource-list-status"] > span:last-child'
				)!;
				expect(shortStatusLabel.scrollWidth).toBeLessThanOrEqual(shortStatusLabel.clientWidth + 1);
			}
		}
		viewM5.container.style.width = '';
		await viewM5.unmount();

		// L1: clicking an Export bulk button that keeps bulk bar open, then clicking page and parent clearing selection does NOT pull focus into list.
		const onExport = vi.fn();
		const viewL1 = await render(Harness, {
			props: {
				label: 'Export list',
				selectionMode: 'multiple',
				value: ['e1'],
				items: [
					{ id: 'e1', label: 'E1' },
					{ id: 'e2', label: 'E2' }
				],
				bulkActions: [{ id: 'export', label: 'Export', onSelect: onExport }]
			}
		});
		const exportBtn = viewL1.container.querySelector<HTMLElement>(
			'[data-slot="resource-list-bulk-actions"] button'
		)!;
		await userEvent.click(exportBtn);
		expect(onExport).toHaveBeenCalledTimes(1);
		// Click outside on body so focus is page-level.
		await userEvent.click(document.body);
		await viewL1.rerender({
			label: 'Export list',
			selectionMode: 'multiple',
			value: [],
			items: [
				{ id: 'e1', label: 'E1' },
				{ id: 'e2', label: 'E2' }
			],
			bulkActions: [{ id: 'export', label: 'Export', onSelect: onExport }]
		});
		expect(viewL1.container.contains(document.activeElement)).toBe(false);
	});

	test('motion: interruptible section collapse, bulk bar enter/exit, and row add/remove/re-insert stay interactive and focus-safe', async () => {
		const { container, rerender } = await render(Harness, {
			props: {
				label: 'Animated list',
				selectionMode: 'multiple',
				defaultValue: [],
				sections: [
					{
						id: 'g1',
						label: 'Group 1',
						collapsible: true,
						items: [
							{ id: 'a', label: 'Alpha' },
							{ id: 'b', label: 'Beta' }
						]
					}
				]
			}
		});

		// Interruptible section collapse: click collapse then immediately re-open mid-animation -> panel recovers cleanly and stays open & interactive.
		const toggle = container.querySelector<HTMLElement>(
			'[data-section="g1"] [data-slot="resource-list-section-toggle"]'
		)!;
		await userEvent.click(toggle);
		expect(container.querySelector('[data-section="g1"]')).toHaveAttribute('data-collapsed');
		await userEvent.click(toggle);
		expect(container.querySelector('[data-section="g1"]')).not.toHaveAttribute('data-collapsed');
		await expect
			.poll(() =>
				container.querySelector('[data-slot="resource-list-items"]')?.hasAttribute('inert')
			)
			.toBe(false);
		expect(optionOf(container, 'a')).toBeTruthy();

		// Bulk bar animates in on first selection (with a real running animation) and animates out cleanly on deselect.
		await userEvent.click(checkboxOf(container, 'a'));
		const bulkBar = container.querySelector<HTMLElement>('[data-slot="resource-list-bulk-bar"]')!;
		expect(bulkBar).toBeTruthy();
		expect(bulkBar.getAnimations().length).toBeGreaterThan(0);
		await userEvent.click(checkboxOf(container, 'a'));
		expect(bulkBar.getAnimations().length).toBeGreaterThan(0);
		await expect
			.poll(() => container.querySelector('[data-slot="resource-list-bulk-bar"]'))
			.toBeNull();

		// Row remove then rapid re-insert with the same ID clears inert/aria-hidden and stays selectable.
		await rerender({
			label: 'Animated list',
			selectionMode: 'multiple',
			defaultValue: [],
			sections: [
				{ id: 'g1', label: 'Group 1', collapsible: true, items: [{ id: 'b', label: 'Beta' }] }
			]
		});
		await rerender({
			label: 'Animated list',
			selectionMode: 'multiple',
			defaultValue: [],
			sections: [
				{
					id: 'g1',
					label: 'Group 1',
					collapsible: true,
					items: [
						{ id: 'a', label: 'Alpha' },
						{ id: 'b', label: 'Beta' }
					]
				}
			]
		});
		await expect.poll(() => rowOf(container, 'a')?.hasAttribute('inert')).toBe(false);
		await userEvent.click(checkboxOf(container, 'a'));
		expect(rowOf(container, 'a')).toHaveAttribute('aria-selected', 'true');
	});
});
