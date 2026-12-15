import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { isAgentAction } from '$lib/utils/webmcp/webmcp.agent.js';
import Harness from './ResourceListWebMCPHarness.test.svelte';
import RegressionsHarness from './ResourceListRegressionsHarness.test.svelte';
import type { ResourceListSection } from './resourceList.props.js';

type Tool = {
	name: string;
	description: string;
	annotations?: Record<string, boolean>;
	inputSchema: { properties: Record<string, unknown>; required?: string[] };
	execute: (input: Record<string, unknown>, options: object) => Promise<Record<string, unknown>>;
};

let tools: Map<string, Tool>;

beforeEach(() => {
	tools = new Map();
	Object.defineProperty(document, 'modelContext', {
		configurable: true,
		value: {
			registerTool: (t: Tool, { signal }: { signal: AbortSignal }) => {
				tools.set(t.name, t);
				signal.addEventListener('abort', () => {
					if (tools.get(t.name) === t) tools.delete(t.name);
				});
				return Promise.resolve();
			}
		}
	});
});

afterEach(() => {
	delete (document as unknown as { modelContext?: unknown }).modelContext;
});

const getTool = async (name: string): Promise<Tool> => {
	await expect.poll(() => tools.has(name), { timeout: 5_000 }).toBe(true);
	return tools.get(name)!;
};

const settle = () => new Promise((r) => setTimeout(r, 120));

const sampleSections = (
	onRowAction?: (id: string) => void,
	onSectionAction?: (payload: { ids: string[]; sectionId?: string }) => void
): ResourceListSection[] => [
	{
		id: 'design',
		label: 'Design',
		collapsible: true,
		actions: [
			{
				id: 'export',
				label: 'Export section',
				onSelect: ({ ids, sectionId }) => onSectionAction?.({ ids, sectionId })
			}
		],
		items: [
			{
				id: 'jules',
				label: 'Jules Allen',
				description: 'Lead',
				status: { color: 'success', label: 'Available' },
				actions: [
					{
						id: 'ping',
						label: 'Ping',
						onSelect: ({ item }) => onRowAction?.(item.id)
					},
					{
						id: 'locked',
						label: 'Locked',
						disabled: true
					}
				]
			},
			{
				id: 'mina',
				label: 'Mina Kim',
				description: 'Designer'
			},
			{
				id: 'sam',
				label: 'Sam Rivera',
				disabled: true
			}
		]
	},
	{
		id: 'archived',
		label: 'Archived',
		collapsible: true,
		defaultOpen: false,
		items: [{ id: 'old-1', label: 'Legacy record' }]
	}
];

describe('ResourceList WebMCP', () => {
	test('reads sections and items, selects with isAgentAction() preserving existing ids (H7), expands collapsed sections & runs section/row/bulk actions (M8)', async () => {
		const changes: Array<{ value: string[]; agent: boolean }> = [];
		const activations: Array<{ id: string; agent: boolean }> = [];
		const rowActions: Array<{ id: string; agent: boolean }> = [];
		const sectionActions: Array<{ ids: string[]; sectionId?: string; agent: boolean }> = [];
		const bulkCalls: Array<{ ids: string[]; agent: boolean }> = [];

		await render(Harness, {
			props: {
				webmcp: true,
				label: 'Design team',
				selectionMode: 'multiple',
				defaultValue: ['sam', 'offpage-id'],
				sections: sampleSections(
					(id) => rowActions.push({ id, agent: isAgentAction() }),
					(payload) => sectionActions.push({ ...payload, agent: isAgentAction() })
				),
				onValueChange: (val: string[]) => changes.push({ value: val, agent: isAgentAction() }),
				onActivate: ({ item }) => activations.push({ id: item.id, agent: isAgentAction() }),
				bulkActions: [
					{
						id: 'archive',
						label: 'Archive',
						onSelect: ({ ids }) => bulkCalls.push({ ids, agent: isAgentAction() })
					}
				]
			}
		});

		const read = await getTool('read_resource_list');
		expect(read.annotations).toMatchObject({ readOnlyHint: true, untrustedContentHint: true });
		const snapshot = await read.execute({}, {});
		expect(snapshot).toMatchObject({
			status: 'done',
			selectionMode: 'multiple',
			totalVisible: 3
		});
		expect((snapshot.items as Array<{ id: string }>).map((i) => i.id)).toEqual([
			'jules',
			'mina',
			'sam'
		]);

		// Invalid section filter refuses with available sections.
		const badSec = await read.execute({ sectionId: 'nope' }, {});
		expect(badSec.status).toBe('invalid');
		expect(badSec.message).toContain('"design"');

		// Selection with isAgentAction() and refusal on disabled/collapsed/missing ids.
		const select = await getTool('select_resource_list_items');
		const refusedDisabled = await select.execute({ action: 'select', ids: ['sam'] }, {});
		expect(refusedDisabled.status).toBe('refused');
		expect(refusedDisabled.message).toContain('"jules"');

		// M8: targeting an item in a collapsed section explains how to expand it.
		const refusedCollapsed = await select.execute({ action: 'select', ids: ['old-1'] }, {});
		expect(refusedCollapsed.status).toBe('refused');
		expect(refusedCollapsed.message).toContain('"archived"');

		const invalidId = await select.execute({ action: 'select', ids: ['ghost'] }, {});
		expect(invalidId.status).toBe('invalid');

		// H7: select preserves pre-existing disabled/offpage IDs instead of silently dropping them.
		const selected = await select.execute({ action: 'select', ids: ['jules', 'mina'] }, {});
		expect(selected).toMatchObject({
			status: 'done',
			selectedIds: ['sam', 'offpage-id', 'jules', 'mina']
		});
		expect(changes.at(-1)).toEqual({
			value: ['sam', 'offpage-id', 'jules', 'mina'],
			agent: true
		});

		// M8: toggle_resource_list_section expands the collapsed section so the agent can reach its items.
		const toggleSection = await getTool('toggle_resource_list_section');
		const expanded = await toggleSection.execute({ sectionId: 'archived', collapsed: false }, {});
		expect(expanded).toMatchObject({ status: 'done', sectionId: 'archived', collapsed: false });
		const afterExpand = await read.execute({ sectionId: 'archived' }, {});
		expect((afterExpand.items as Array<{ id: string }>).map((i) => i.id)).toEqual(['old-1']);

		// M8: run_resource_list_section_action invokes section actions with isAgentAction().
		const secAct = await getTool('run_resource_list_section_action');
		expect(await secAct.execute({ sectionId: 'design', actionId: 'export' }, {})).toMatchObject({
			status: 'done',
			sectionId: 'design',
			actionId: 'export'
		});
		expect(sectionActions).toEqual([{ ids: ['jules', 'mina'], sectionId: 'design', agent: true }]);

		// Activation and row action.
		const activate = await getTool('activate_resource_list_item');
		expect(await activate.execute({ id: 'jules' }, {})).toMatchObject({
			status: 'done',
			id: 'jules'
		});
		expect(activations).toEqual([{ id: 'jules', agent: true }]);

		expect(await activate.execute({ id: 'jules', actionId: 'ping' }, {})).toMatchObject({
			status: 'done',
			id: 'jules',
			actionId: 'ping'
		});
		expect(rowActions).toEqual([{ id: 'jules', agent: true }]);

		expect((await activate.execute({ id: 'jules', actionId: 'locked' }, {})).status).toBe(
			'refused'
		);

		// Bulk action uses existing selected items (excludes 'offpage-id').
		const bulk = await getTool('run_resource_list_bulk_action');
		expect(await bulk.execute({ actionId: 'archive' }, {})).toMatchObject({
			status: 'done',
			actionId: 'archive',
			ids: ['jules', 'mina', 'sam']
		});
		expect(bulkCalls).toEqual([{ ids: ['jules', 'mina', 'sam'], agent: true }]);

		// Clear selection refuses subsequent bulk action.
		await select.execute({ action: 'clear' }, {});
		expect((await bulk.execute({ actionId: 'archive' }, {})).status).toBe('refused');
	});

	test('M7 & M9: refuses no-op activation, omits bulkActions in none mode, and custom item snippet hides unrendered fields', async () => {
		const view1 = await render(Harness, {
			props: {
				webmcp: true,
				label: 'Actions only',
				selectionMode: 'none',
				bulkActions: [{ id: 'archive', label: 'Archive' }],
				items: [
					{
						id: 'a',
						label: 'Alpha',
						actions: [{ id: 'ping', label: 'Ping' }]
					},
					{ id: 'b', label: 'Beta' }
				]
			}
		});
		const read = await getTool('read_resource_list');
		const snap = await read.execute({}, {});
		// M9: bulkActions omitted when selectionMode is 'none'.
		expect(snap.bulkActions).toBeUndefined();

		// M7: activating row 'b' with no onActivate, href, or selection refuses cleanly.
		const activate = await getTool('activate_resource_list_item');
		const resA = await activate.execute({ id: 'a' }, {});
		expect(resA.status).toBe('refused');
		expect(resA.message).toContain('"ping"');
		const resB = await activate.execute({ id: 'b' }, {});
		expect(resB.status).toBe('refused');
		await view1.unmount();

		// M9: custom item snippet does not leak raw description/meta/status that the snippet omits.
		const view2 = await render(RegressionsHarness, {
			props: {
				scenario: 'custom-item-webmcp',
				items: [
					{
						id: 's1',
						label: 'Public Name',
						description: 'Secret internal note',
						meta: 'Hidden meta',
						status: { color: 'danger', label: 'Hidden status' }
					}
				]
			}
		});
		const read2 = await getTool('read_resource_list');
		const snap2 = await read2.execute({}, {});
		const first = (snap2.items as Array<Record<string, unknown>>)[0]!;
		expect(first.label).toBe('Public Name');
		expect(first.description).toBeUndefined();
		expect(first.meta).toBeUndefined();
		expect(first.status).toBeUndefined();
		await view2.unmount();
	});

	test('respects data-webmcp-off, tool={false}, disabled, and custom tool name', async () => {
		const view = await render(Harness, {
			props: {
				webmcp: true,
				label: 'Hidden list',
				off: true,
				items: [{ id: 'a', label: 'Alpha' }]
			}
		});
		await settle();
		expect(tools.has('read_resource_list')).toBe(false);
		await view.unmount();

		const view2 = await render(Harness, {
			props: {
				webmcp: true,
				label: 'Opted out',
				tool: false,
				items: [{ id: 'a', label: 'Alpha' }]
			}
		});
		await settle();
		expect(tools.has('read_resource_list')).toBe(false);
		await view2.unmount();

		await render(Harness, {
			props: {
				webmcp: true,
				label: 'Custom named',
				tool: { name: 'inspect_members' },
				disabled: true,
				selectionMode: 'multiple',
				items: [{ id: 'a', label: 'Alpha' }],
				onActivate: vi.fn()
			}
		});
		await getTool('inspect_members');
		expect(tools.has('select_resource_list_items')).toBe(false);
		expect(tools.has('activate_resource_list_item')).toBe(false);
	});

	test('Opus v2 #3 & #11: withdraws mutating tools while loading, exposes section description/count and leading/trailing/custom header text, and hides empty-state sections', async () => {
		const onBulk = vi.fn();
		const onSecAction = vi.fn();
		const onActivate = vi.fn();
		const sections: ResourceListSection[] = [
			{
				id: 'active',
				label: 'Active services',
				description: 'Production clusters',
				count: '42+',
				collapsible: true,
				actions: [{ id: 'sync', label: 'Sync', onSelect: onSecAction }],
				items: [{ id: 'api', label: 'Gateway API' }]
			}
		];

		// #3: while loading=true with defaultValue, mutating tools must NOT be registered.
		const view = await render(RegressionsHarness, {
			props: {
				scenario: 'webmcp-rich',
				loading: true,
				defaultValue: ['api'],
				sections,
				bulkActions: [{ id: 'restart', label: 'Restart', onSelect: onBulk }],
				onActivate
			}
		});
		const read = await getTool('read_resource_list');
		await settle();
		expect(tools.has('select_resource_list_items')).toBe(false);
		expect(tools.has('activate_resource_list_item')).toBe(false);
		expect(tools.has('toggle_resource_list_section')).toBe(false);
		expect(tools.has('run_resource_list_section_action')).toBe(false);
		expect(tools.has('run_resource_list_bulk_action')).toBe(false);
		expect((await read.execute({}, {})).loading).toBe(true);

		// Once loaded, read_resource_list exposes section description, custom count, and leading/trailing snippet text.
		await view.rerender({
			scenario: 'webmcp-rich',
			loading: false,
			defaultValue: ['api'],
			sections,
			bulkActions: [{ id: 'restart', label: 'Restart', onSelect: onBulk }],
			onActivate
		});
		await getTool('select_resource_list_items');
		const snap = await read.execute({}, {});
		expect((snap.sections as Array<Record<string, unknown>>)[0]).toMatchObject({
			id: 'active',
			label: 'Active services',
			description: 'Production clusters',
			count: '42+'
		});
		expect((snap.items as Array<Record<string, unknown>>)[0]).toMatchObject({
			id: 'api',
			leading: 'Lead:api',
			trailing: 'Trail:api'
		});

		// #11: when all sections are empty (empty state renders), sections & section tools are hidden from agents.
		await view.rerender({
			scenario: 'webmcp-rich',
			loading: false,
			defaultValue: [],
			sections: [
				{
					id: 'active',
					label: 'Active services',
					collapsible: true,
					actions: [{ id: 'sync', label: 'Sync', onSelect: onSecAction }],
					items: []
				}
			],
			bulkActions: [{ id: 'restart', label: 'Restart', onSelect: onBulk }],
			onActivate
		});
		await settle();
		const emptySnap = await read.execute({}, {});
		expect(emptySnap.sections).toEqual([]);
		expect(tools.has('toggle_resource_list_section')).toBe(false);
		expect(tools.has('run_resource_list_section_action')).toBe(false);
		await view.unmount();

		// #11: custom sectionHeader snippet text is reflected in read_resource_list.
		const viewHdr = await render(RegressionsHarness, {
			props: {
				scenario: 'webmcp-custom-sec-header',
				sections: [
					{
						id: 's1',
						label: 'Raw Title',
						items: [{ id: 'i1', label: 'Item 1' }]
					}
				]
			}
		});
		const readHdr = await getTool('read_resource_list');
		const hdrSnap = await readHdr.execute({}, {});
		expect((hdrSnap.sections as Array<Record<string, unknown>>)[0]?.label).toBe(
			'Rendered Heading s1'
		);
		await viewHdr.unmount();
	});
});
