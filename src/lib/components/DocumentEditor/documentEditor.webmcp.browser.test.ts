// DocumentEditor under `<Theme webmcp>`, in real engines: `read_editor_document` (outline, blocks with
// ids, markdown or text, ranges and the note on what was left out), `search_editor_document`, and the
// edits (`insert_blocks`, `replace_block`, `delete_block`) going through the view as a person's do,
// reported as an agent's in `onValueChange`, refused with what is there, absent when `readOnly`,
// out of an off zone, and written as suggestions while a shared document is suggesting.
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { createDocument, type JSONBlock, type JSONDoc } from 'edytor';
import { isAgentAction } from '$lib/utils/webmcp/webmcp.agent.js';
import Harness from './DocumentEditorHarness.test.svelte';
import type { DocumentEditorApi } from './documentEditor.api.js';
import type { DocumentEditorProps } from './documentEditor.props.js';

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
const settle = () => new Promise((resolve) => setTimeout(resolve, 150));

const heading = (id: string, text: string, level = 'h1'): JSONBlock => ({
	id,
	type: 'heading',
	data: { level },
	content: [{ text }]
});
const paragraph = (id: string, text: string): JSONBlock => ({
	id,
	type: 'paragraph',
	content: [{ text }]
});
const sample = (): JSONDoc => ({
	children: [
		heading('title', 'Launch plan'),
		paragraph('intro', 'We ship in March.'),
		heading('risks', 'Risks', 'h2'),
		paragraph('risk-1', 'The venue may be late.')
	]
});

const editorText = () => document.querySelector('[data-edytor]')?.textContent ?? '';

type Mounted = {
	api: DocumentEditorApi;
	changes: { value: unknown; agent: boolean }[];
};

const mount = async (props: Partial<DocumentEditorProps> & { off?: boolean } = {}) => {
	let api: DocumentEditorApi | undefined;
	const changes: { value: unknown; agent: boolean }[] = [];
	render(Harness, {
		props: {
			webmcp: true,
			defaultValue: sample(),
			label: 'Launch plan',
			onApi: (handle: DocumentEditorApi) => (api = handle),
			onValueChange: (value: unknown) => changes.push({ value, agent: isAgentAction() }),
			...props
		}
	});
	await expect.poll(() => api?.ready).toBe(true);
	return { api: api!, changes } satisfies Mounted;
};

describe('DocumentEditor WebMCP', () => {
	test('webmcp:document-editor.read read_editor_document gives the outline and the blocks with their ids, as markdown', async () => {
		await mount();
		const read = await tool('read_editor_document');
		expect(read.annotations).toMatchObject({ readOnlyHint: true, untrustedContentHint: true });
		expect(read.description).toContain('"Launch plan"');
		const result = await read.execute({}, {});
		expect(result).toMatchObject({
			status: 'done',
			readOnly: false,
			suggesting: false,
			format: 'markdown',
			totalBlocks: 4,
			outline: [
				{ id: 'title', level: 1, text: 'Launch plan' },
				{ id: 'risks', level: 2, text: 'Risks' }
			]
		});
		expect(result.blocks).toEqual([
			{ id: 'title', type: 'heading', content: '# Launch plan' },
			{ id: 'intro', type: 'paragraph', content: 'We ship in March.' },
			{ id: 'risks', type: 'heading', content: '## Risks' },
			{ id: 'risk-1', type: 'paragraph', content: 'The venue may be late.' }
		]);
		expect(result.leftOut).toBeUndefined();
	});

	test('read_editor_document reads a range as text, and refuses an id it does not hold', async () => {
		await mount();
		const read = await tool('read_editor_document');
		const range = await read.execute({ format: 'text', from: 'risks', to: 'risk-1' }, {});
		expect(range.blocks).toEqual([
			{ id: 'risks', type: 'heading', content: 'Risks' },
			{ id: 'risk-1', type: 'paragraph', content: 'The venue may be late.' }
		]);
		const missing = await read.execute({ from: 'nope' }, {});
		expect(missing.status).toBe('invalid');
		expect(missing.message).toContain('No block "nope"');
		expect(missing.message).toContain('"title", "intro", "risks", "risk-1"');
		expect((await read.execute({ format: 'html' }, {})).status).toBe('invalid');
	});

	test('a long document comes in parts, saying how many blocks were left out and where to go on', async () => {
		const children = Array.from({ length: 260 }, (_, index) =>
			paragraph(`p${index}`, `Paragraph number ${index}`)
		);
		await mount({ defaultValue: { children } });
		const read = await tool('read_editor_document');
		const first = await read.execute({}, {});
		expect((first.blocks as unknown[]).length).toBe(200);
		expect(first.leftOut).toBe(60);
		expect(first.message).toContain('from: "p200"');
		const rest = await read.execute({ from: 'p200' }, {});
		expect((rest.blocks as unknown[]).length).toBe(60);
		expect(rest.leftOut).toBeUndefined();
	});

	test('a markdown value still reports the edit as an agent action once converted', async () => {
		const { changes } = await mount({ format: 'markdown', defaultValue: '# Notes\n\nFirst line' });
		const insert = await tool('insert_blocks');
		expect((await insert.execute({ content: 'Second line', format: 'text' }, {})).status).toBe(
			'done'
		);
		await expect.poll(() => String(changes.at(-1)?.value ?? '')).toContain('Second line');
		expect(changes.at(-1)?.agent).toBe(true);
	});

	test('search_editor_document finds blocks at any depth', async () => {
		await mount();
		const search = await tool('search_editor_document');
		expect(await search.execute({ query: 'venue' }, {})).toEqual({
			status: 'done',
			total: 1,
			matches: [{ id: 'risk-1', type: 'paragraph', text: 'The venue may be late.' }]
		});
		expect((await search.execute({ query: 'VENUE', caseSensitive: true }, {})).total).toBe(0);
		expect((await search.execute({ query: ' ' }, {})).status).toBe('invalid');
	});

	test('webmcp:document-editor.edits insert_blocks writes markdown at the end, reported as an agent action', async () => {
		const { api, changes } = await mount();
		const insert = await tool('insert_blocks');
		const result = await insert.execute(
			{ content: '## Budget\n\n- Venue\n- Catering', format: 'markdown' },
			{}
		);
		expect(result).toMatchObject({ status: 'done' });
		expect((result.ids as string[]).length).toBe(3);
		expect(result.message).toContain('Mod+Z');
		await expect.poll(() => editorText()).toContain('Catering');
		expect(api.outline().map((one) => one.text)).toEqual(['Launch plan', 'Risks', 'Budget']);
		expect(changes.at(-1)?.agent).toBe(true);
		expect(JSON.stringify(changes.at(-1)?.value)).toContain('Catering');
		// Undone as a person's edit is.
		api.undo();
		await expect.poll(() => editorText()).not.toContain('Catering');
	});

	test('insert_blocks after a block, as text, a paragraph a line', async () => {
		const { api } = await mount();
		const insert = await tool('insert_blocks');
		await insert.execute({ content: 'One\nTwo', format: 'text', after: 'intro' }, {});
		await expect.poll(() => api.getText()).toContain('One');
		expect(api.getText().split('\n')).toEqual([
			'Launch plan',
			'We ship in March.',
			'One',
			'Two',
			'Risks',
			'The venue may be late.'
		]);
		const missing = await insert.execute({ content: 'x', after: 'nope' }, {});
		expect(missing.status).toBe('invalid');
		expect(missing.message).toContain('call read_editor_document');
		expect((await insert.execute({ content: '' }, {})).status).toBe('invalid');
	});

	test('replace_block rewrites a block in place, keeping its id, or with several', async () => {
		const { api, changes } = await mount();
		const replace = await tool('replace_block');
		expect(replace.annotations).toMatchObject({ consequentialHint: true });
		const one = await replace.execute({ id: 'intro', content: 'We ship in **April**.' }, {});
		expect(one).toMatchObject({ status: 'done', ids: ['intro'] });
		await expect.poll(() => api.getText()).toContain('We ship in April.');
		expect(JSON.stringify(api.getJSON())).toContain('"bold":true');
		expect(changes.at(-1)?.agent).toBe(true);
		const several = await replace.execute(
			{ id: 'risk-1', content: 'The venue may be late.\n\nThe band may cancel.' },
			{}
		);
		expect(several.status).toBe('done');
		await expect.poll(() => api.getText()).toContain('The band may cancel.');
		expect(api.getText()).toContain('The venue may be late.');
		expect((await replace.execute({ id: 'nope', content: 'x' }, {})).status).toBe('invalid');
	});

	test('delete_block deletes a block', async () => {
		const { api } = await mount();
		const remove = await tool('delete_block');
		expect(await remove.execute({ id: 'risk-1' }, {})).toMatchObject({ status: 'done' });
		await expect.poll(() => api.getText()).not.toContain('venue');
		expect((await remove.execute({ id: 'risk-1' }, {})).status).toBe('invalid');
	});

	test('webmcp:document-editor.read-only a read-only document offers reading only, and an edit refuses with the reason', async () => {
		await mount();
		const insert = await tool('insert_blocks');
		await userEvent.click(document.querySelector<HTMLElement>('[data-testid="lock"]')!);
		await expect.poll(() => tools.has('insert_blocks')).toBe(false);
		expect(tools.has('replace_block')).toBe(false);
		expect(tools.has('delete_block')).toBe(false);
		// A call already on its way when the document turned read-only.
		const refused = await insert.execute({ content: 'Late' }, {});
		expect(refused).toEqual({
			status: 'refused',
			message: 'This document is read-only: it can be read, not changed.'
		});
		const read = await tool('read_editor_document');
		const result = await read.execute({}, {});
		expect(result).toMatchObject({ status: 'done', readOnly: true });
		expect(result.note).toContain('read-only');
		expect(editorText()).not.toContain('Late');
	});

	test('nothing reaches agents from a data-webmcp-off zone', async () => {
		await mount({ off: true });
		await settle();
		expect(tools.has('read_editor_document')).toBe(false);
	});

	test('tool={false} keeps the document from agents', async () => {
		await mount({ tool: false });
		await settle();
		expect(tools.has('read_editor_document')).toBe(false);
		expect(tools.has('insert_blocks')).toBe(false);
	});

	test('the tool prop names the read tool and tunes the edits', async () => {
		await mount({ tool: { name: 'read_brief', consequential: true } });
		await tool('read_brief');
		expect((await tool('insert_blocks')).annotations).toMatchObject({ consequentialHint: true });
	});
});

describe('DocumentEditor WebMCP with suggestions', () => {
	test('webmcp:document-editor.suggestions while suggesting, an edit is written as a suggestion a person decides on', async () => {
		const shared = createDocument({
			actor: { id: 'ada', name: 'Ada' },
			value: sample()
		});
		try {
			let api: DocumentEditorApi | undefined;
			render(Harness, {
				props: {
					webmcp: true,
					people: [{ id: 'ada', label: 'Ada Lovelace' }],
					user: 'ada',
					commandPalette: false,
					collaboration: { document: shared },
					onApi: (handle: DocumentEditorApi) => (api = handle)
				}
			});
			await expect.poll(() => api?.ready, { timeout: 10_000 }).toBe(true);
			await expect
				.poll(() => document.querySelector('[data-slot="document-editor-review"] button'))
				.toBeTruthy();
			await userEvent.click(
				document.querySelector<HTMLElement>('[data-slot="document-editor-review"] button')!
			);
			await tool('insert_blocks');
			await expect.poll(() => tools.get('insert_blocks')?.description).toContain('suggesting');
			const result = await tools
				.get('insert_blocks')!
				.execute({ content: 'Suggested line', format: 'text' }, {});
			expect(result).toMatchObject({ status: 'done', suggested: true });
			expect(result.message).toContain('suggestion');
			const read = await (await tool('read_editor_document')).execute({}, {});
			expect(read.suggesting).toBe(true);
			expect(read.pendingSuggestions).toBeGreaterThan(0);
			// Accept all and Reject all show while it waits.
			await expect
				.poll(() => document.querySelectorAll('[data-slot="document-editor-review"] button').length)
				.toBe(3);
		} finally {
			shared.destroy();
		}
	});
});
