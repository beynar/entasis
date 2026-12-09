// DndGrid under `<Theme webmcp>`, in real engines: `read_grid_layout` (ids, labels, cells, what
// each item allows) and `place_grid_item` held to a person's rules (static and locked items,
// bounds, collisions), reported through `onValueChange` as an agent's change, and absent from a
// read-only grid.
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { isAgentAction } from '$lib/utils/webmcp/webmcp.agent.js';
import DndGridHarness from './DndGridHarness.test.svelte';
import type { DndGridItem } from './dndGrid.props.js';

type Tool = {
	name: string;
	inputSchema: { properties: Record<string, { enum?: string[] }>; required?: string[] };
	annotations?: Record<string, boolean>;
	execute: (input: Record<string, unknown>, options: object) => Promise<Record<string, unknown>>;
};

let tools: Map<string, Tool>;

beforeEach(() => {
	tools = new Map();
	Object.defineProperty(document, 'modelContext', {
		configurable: true,
		value: {
			registerTool: (tool: Tool, { signal }: { signal: AbortSignal }) => {
				tools.set(tool.name, tool);
				signal.addEventListener('abort', () => {
					if (tools.get(tool.name) === tool) tools.delete(tool.name);
				});
				return Promise.resolve();
			}
		}
	});
});
afterEach(() => {
	delete (document as unknown as { modelContext?: unknown }).modelContext;
});

const tool = async (name: string): Promise<Tool> => {
	await expect.poll(() => tools.has(name), { timeout: 10_000 }).toBe(true);
	return tools.get(name)!;
};

const items = (): DndGridItem[] => [
	{ id: 'a', label: 'Alpha', x: 0, y: 0, w: 2, h: 2 },
	{ id: 'b', label: 'Bravo', x: 2, y: 0, w: 2, h: 2, resizable: false },
	{ id: 's', label: 'Pinned', x: 4, y: 0, w: 2, h: 1, static: true }
];
const layout = () =>
	JSON.parse(document.querySelector('[data-testid="layout"]')!.textContent!) as DndGridItem[];

describe('DndGrid WebMCP tools', () => {
	test('read_grid_layout lists the items, their cells and what they allow', async () => {
		render(DndGridHarness, { props: { initial: items(), webmcp: true } });
		const read = await tool('read_grid_layout');
		const result = await read.execute({}, {});
		expect(result.columns).toBe(6);
		expect(result.items).toEqual([
			expect.objectContaining({
				id: 'a',
				label: 'Alpha',
				x: 0,
				y: 0,
				w: 2,
				h: 2,
				movable: true,
				resizable: true
			}),
			expect.objectContaining({ id: 'b', movable: true, resizable: false }),
			expect.objectContaining({ id: 's', movable: false, resizable: false })
		]);
	});

	test('place_grid_item moves and resizes as a person would, as an agent', async () => {
		const agent: boolean[] = [];
		render(DndGridHarness, {
			props: { initial: items(), webmcp: true, onValueChange: () => agent.push(isAgentAction()) }
		});
		const place = await tool('place_grid_item');
		expect(place.inputSchema.properties.id.enum).toEqual(['a', 'b']);
		const moved = await place.execute({ id: 'a', x: 2, y: 0 }, {});
		expect(moved).toMatchObject({ status: 'done', id: 'a', x: 2, y: 0, w: 2, h: 2 });
		await expect.poll(() => layout().find((item) => item.id === 'a')).toMatchObject({ x: 2, y: 0 });
		const resized = await place.execute({ id: 'a', h: 3 }, {});
		expect(resized).toMatchObject({ status: 'done', x: 2, y: 0, w: 2, h: 3 });
		// Three columns from column 2 would cover the static item.
		expect(await place.execute({ id: 'a', w: 3 }, {})).toMatchObject({ status: 'refused' });
		expect(agent).toEqual([true, true]);
	});

	test('refusals say why: a locked size, a static item, no room', async () => {
		render(DndGridHarness, { props: { initial: items(), webmcp: true, maxRows: 2 } });
		const place = await tool('place_grid_item');
		expect(await place.execute({ id: 'b', w: 3 }, {})).toMatchObject({
			status: 'refused',
			message: 'This item cannot be resized.'
		});
		expect(await place.execute({ id: 's', x: 0 }, {})).toMatchObject({
			status: 'refused',
			message: 'This item cannot be moved.'
		});
		expect(await place.execute({ id: 'a', h: 3 }, {})).toMatchObject({
			status: 'done',
			h: 2,
			message: "The grid's bounds, sizes and packing adjusted h (asked 3, now 2)."
		});
		// Bravo onto Alpha would push Alpha past the last row.
		expect(await place.execute({ id: 'b', x: 0 }, {})).toMatchObject({ status: 'refused' });
		expect(await place.execute({ id: 'zz', x: 1 }, {})).toMatchObject({ status: 'invalid' });
	});

	test('a read-only grid offers no place_grid_item', async () => {
		render(DndGridHarness, { props: { initial: items(), webmcp: true, readOnly: true } });
		await tool('read_grid_layout');
		await new Promise((resolve) => setTimeout(resolve, 150));
		expect(tools.has('place_grid_item')).toBe(false);
	});

	test('place_grid_item moves and resizes at once, sized at the new place', async () => {
		render(DndGridHarness, {
			props: {
				initial: [{ id: 'a', label: 'Alpha', x: 4, y: 0, w: 2, h: 1 }],
				webmcp: true
			}
		});
		const place = await tool('place_grid_item');
		const result = await place.execute({ id: 'a', x: 0, y: 0, w: 5 }, {});
		expect(result).toMatchObject({ status: 'done', x: 0, y: 0, w: 5, h: 1 });
		await expect.poll(() => layout()[0]).toMatchObject({ x: 0, w: 5 });
	});

	test('repeating the place of an item that cannot move still resizes it', async () => {
		render(DndGridHarness, {
			props: {
				initial: [{ id: 'a', label: 'Alpha', x: 0, y: 0, w: 2, h: 1, draggable: false }],
				webmcp: true
			}
		});
		const place = await tool('place_grid_item');
		const result = await place.execute({ id: 'a', x: 0, y: 0, w: 3 }, {});
		expect(result).toMatchObject({ status: 'done', w: 3 });
	});
});
