// How a DocumentEditor appears to AI agents: `read_editor_document` (its outline and its blocks, as
// markdown or text, with their ids), `search_editor_document`, then `insert_blocks`, `replace_block` and
// `delete_block`, which edit through the view as a person's typing does: held by `readOnly`, undone
// with Mod+Z, and written as suggestions while the editor is suggesting. A document's words are not
// instructions: they stay out of what the tools say about themselves.

import type { JSONBlock } from 'edytor';
import { watchWebMCPTool, type WebMCPExpose } from '$lib/utils/webmcp/webmcp.exposure.svelte.js';
import { exposureOf, toolOptions, toolText } from '$lib/utils/webmcp/webmcp.registry.js';
import { actAsAgent } from '$lib/utils/webmcp/webmcp.agent.js';
import { isAgentOff, isDecorative } from '$lib/utils/webmcp/webmcp.dom.js';
import type { WebMCPToolProp } from '$lib/utils/webmcp/webmcp.types.js';
import type { DocumentEditorHeading } from './documentEditor.api.js';

/** What an edit did: the view's answer, with the ids of the blocks it wrote. */
export type DocumentEditorEdit = {
	status: 'applied' | 'noop' | 'refused';
	ids: readonly string[];
	reason?: string;
};

/** The format agents read and write blocks in. */
export type DocumentEditorToolFormat = 'markdown' | 'text';

export type DocumentEditorToolSource = {
	readonly tool: WebMCPToolProp | undefined;
	/** The editor's root: the tools go while it sits in a `data-webmcp-off` or `aria-hidden` zone. */
	readonly root?: HTMLElement | null;
	/** The document's accessible name. */
	readonly label: unknown;
	/** The editor is mounted and its document ready. */
	readonly ready: boolean;
	/** `readOnly`, or a view that refuses edits (a shared document not yet hydrated). */
	readonly readOnly: boolean;
	/** Edits are written as suggestions (the review bar's Suggesting). */
	readonly suggesting: boolean;
	/** How many suggestions wait for a decision. */
	readonly pending: number;
	/** The top-level blocks, as shown. */
	readonly blocks: () => readonly JSONBlock[];
	readonly outline: () => DocumentEditorHeading[];
	/** Each block as markdown, in the editor's kinds. */
	readonly markdown: (blocks: readonly JSONBlock[]) => Promise<string[]>;
	/** Content an agent sent, as blocks. */
	readonly parse: (content: string, format: DocumentEditorToolFormat) => Promise<JSONBlock[]>;
	/** Whether block `id` is in the document. */
	readonly has: (id: string) => boolean;
	readonly insert: (blocks: readonly JSONBlock[], after: string | null) => DocumentEditorEdit;
	readonly replace: (id: string, blocks: readonly JSONBlock[]) => DocumentEditorEdit;
	readonly remove: (id: string) => DocumentEditorEdit;
};

/** What `read_editor_document` returns at most, by characters and by blocks. */
const MAX_TEXT = 20_000;
const MAX_BLOCKS = 200;
const MAX_HEADINGS = 200;
const MAX_MATCHES = 50;
/** The longest content an edit takes. */
const MAX_CONTENT = 100_000;
/** How many ids a refusal lists. */
const LISTED = 20;

const READ_ONLY = 'This document is read-only: it can be read, not changed.';
const HIDDEN = 'This document is out of reach right now.';

const textOf = (block: JSONBlock): string =>
	(block.content ?? []).map((part) => ('text' in part ? part.text : '')).join('');

/** A block's text with its children's, a line each. */
const deepText = (block: JSONBlock): string =>
	[textOf(block), ...(block.children ?? []).map(deepText)].filter(Boolean).join('\n');

const walk = (blocks: readonly JSONBlock[], visit: (block: JSONBlock) => void) => {
	for (const block of blocks) {
		visit(block);
		if (block.children) walk(block.children, visit);
	}
};

/** The top-level block holding `id` (itself when it is one), by index. */
const topIndexOf = (blocks: readonly JSONBlock[], id: string): number =>
	blocks.findIndex((block) => {
		let found = false;
		walk([block], (inner) => (found ||= inner.id === id));
		return found;
	});

/** What a refusal says about the ids there are. */
const idsThere = (source: DocumentEditorToolSource): string => {
	const ids = source
		.blocks()
		.map((block) => block.id)
		.filter((id): id is string => !!id);
	if (ids.length === 0) return 'The document is empty: call insert_blocks without `after`.';
	const listed = ids
		.slice(0, LISTED)
		.map((id) => `"${id}"`)
		.join(', ');
	const more = ids.length > LISTED ? ` and ${ids.length - LISTED} more` : '';
	return `Its top-level blocks are ${listed}${more}: call read_editor_document for the current ids.`;
};

const missing = (source: DocumentEditorToolSource, id: unknown) => ({
	status: 'invalid',
	message: `No block "${String(id)}" in the document. ${idsThere(source)}`
});

/** Why an edit cannot run now, or nothing. */
const blocked = (source: DocumentEditorToolSource) => {
	if (isAgentOff(source.root) || isDecorative(source.root))
		return { status: 'refused', message: HIDDEN };
	if (!source.ready)
		return { status: 'unavailable', message: 'The document is still loading: try again.' };
	if (source.readOnly) return { status: 'refused', message: READ_ONLY };
	return null;
};

const formatOf = (format: unknown): DocumentEditorToolFormat | null =>
	format === undefined || format === 'markdown' ? 'markdown' : format === 'text' ? 'text' : null;

/** Checks an edit's content and turns it into blocks, or says why not. */
async function blocksFrom(
	source: DocumentEditorToolSource,
	content: unknown,
	format: unknown
): Promise<{ blocks: JSONBlock[] } | { status: string; message: string }> {
	const as = formatOf(format);
	if (!as) return { status: 'invalid', message: 'format is "markdown" (the default) or "text".' };
	if (typeof content !== 'string' || !content.trim())
		return { status: 'invalid', message: 'Send the content to write, in markdown or text.' };
	if (content.length > MAX_CONTENT)
		return {
			status: 'invalid',
			message: `The content is ${content.length} characters long; send at most ${MAX_CONTENT} at a time.`
		};
	const blocks = await source.parse(content, as);
	if (blocks.length === 0)
		return { status: 'invalid', message: 'The content holds no block to write.' };
	return { blocks };
}

/** An edit's answer to the agent. */
const answer = (source: DocumentEditorToolSource, edit: DocumentEditorEdit, done: string) => {
	if (edit.status === 'refused')
		return {
			status: 'refused',
			message: source.readOnly
				? READ_ONLY
				: `The editor refused this change${edit.reason ? ` (${edit.reason})` : ''}: read the document and try another place.`
		};
	if (edit.status === 'noop') return { status: 'done', message: 'Nothing changed.' };
	return {
		status: 'done',
		ids: edit.ids,
		...(source.suggesting
			? {
					suggested: true,
					message: `${done} as a suggestion: a person accepts or rejects it in the review bar.`
				}
			: { message: `${done}. A person can undo it with Mod+Z.` })
	};
};

type ReadInput = { format?: unknown; from?: unknown; to?: unknown };

async function read(source: DocumentEditorToolSource, input: ReadInput) {
	if (isAgentOff(source.root) || isDecorative(source.root))
		return { status: 'refused', message: HIDDEN };
	const format = formatOf(input.format);
	if (!format)
		return { status: 'invalid', message: 'format is "markdown" (the default) or "text".' };
	const all = source.blocks();
	for (const key of ['from', 'to'] as const) {
		const id = input[key];
		if (id !== undefined && (typeof id !== 'string' || topIndexOf(all, id) === -1))
			return missing(source, id);
	}
	const start = typeof input.from === 'string' ? topIndexOf(all, input.from) : 0;
	const end = typeof input.to === 'string' ? topIndexOf(all, input.to) : all.length - 1;
	if (end < start)
		return { status: 'invalid', message: '`to` comes before `from` in the document.' };
	const range = all.slice(start, end + 1).slice(0, MAX_BLOCKS);
	const contents =
		format === 'markdown' ? await source.markdown(range) : range.map((block) => deepText(block));
	const blocks: { id: string | undefined; type: string; content: string }[] = [];
	let length = 0;
	for (const [index, block] of range.entries()) {
		const content = contents[index] ?? '';
		// The first block always comes, cut if it alone is too long.
		if (blocks.length > 0 && length + content.length > MAX_TEXT) break;
		blocks.push({ id: block.id, type: block.type, content: content.slice(0, MAX_TEXT) });
		length += content.length;
	}
	const wanted = end - start + 1;
	const left = wanted - blocks.length;
	const next = all[start + blocks.length]?.id;
	const headings = source.outline();
	return {
		status: 'done',
		readOnly: source.readOnly,
		suggesting: source.suggesting,
		...(source.pending > 0 ? { pendingSuggestions: source.pending } : {}),
		outline: headings.slice(0, MAX_HEADINGS),
		...(headings.length > MAX_HEADINGS ? { outlineLeftOut: headings.length - MAX_HEADINGS } : {}),
		format,
		blocks,
		totalBlocks: all.length,
		...(left > 0
			? {
					leftOut: left,
					message: `${blocks.length} of the ${wanted} blocks asked for are here, ${left} left out: call read_editor_document with from: "${next}" to read on.`
				}
			: {}),
		...(source.readOnly ? { note: READ_ONLY } : {})
	};
}

function search(source: DocumentEditorToolSource, query: unknown, caseSensitive: unknown) {
	if (isAgentOff(source.root) || isDecorative(source.root))
		return { status: 'refused', message: HIDDEN };
	if (typeof query !== 'string' || !query.trim())
		return { status: 'invalid', message: 'Send the text to look for.' };
	const exact = caseSensitive === true;
	const needle = exact ? query : query.toLowerCase();
	const matches: { id: string | undefined; type: string; text: string }[] = [];
	let total = 0;
	walk(source.blocks(), (block) => {
		const text = textOf(block);
		const at = (exact ? text : text.toLowerCase()).indexOf(needle);
		if (at === -1) return;
		total += 1;
		if (matches.length >= MAX_MATCHES) return;
		// The match with some words around it.
		const from = Math.max(0, at - 80);
		const to = Math.min(text.length, at + needle.length + 80);
		const excerpt = `${from > 0 ? '…' : ''}${text.slice(from, to)}${to < text.length ? '…' : ''}`;
		matches.push({ id: block.id, type: block.type, text: excerpt });
	});
	return {
		status: 'done',
		total,
		matches,
		...(total > MAX_MATCHES
			? {
					message: `The first ${MAX_MATCHES} blocks of ${total} are here: search for a longer phrase to narrow them down.`
				}
			: {})
	};
}

export const expose: WebMCPExpose<DocumentEditorToolSource> = (source, config) => {
	const exposure = () => ({
		exposedTo: exposureOf(source.tool, config),
		modal: config.surface
	});
	const named = () => {
		const label = toolText(source.label);
		return label ? `the document "${label}"` : 'the document';
	};
	const consequential = (fallback: boolean) => toolOptions(source.tool).consequential ?? fallback;
	/** What every edit's input takes besides its own fields. */
	const content = {
		content: {
			type: 'string',
			minLength: 1,
			maxLength: MAX_CONTENT,
			description: 'Markdown (headings, lists, to-dos, quotes, code, tables), or plain text.'
		},
		format: {
			type: 'string',
			enum: ['markdown', 'text'],
			description: 'How `content` is written: markdown (the default), or text, a paragraph a line.'
		}
	};
	/** Runs an edit as the agent's, after its content was read (the read is async). */
	const edit = async (
		run: (blocks: JSONBlock[]) => ReturnType<typeof answer> | { status: string; message: string },
		input: { content?: unknown; format?: unknown }
	) => {
		const refusal = blocked(source);
		if (refusal) return refusal;
		const parsed = await blocksFrom(source, input.content, input.format);
		if (!('blocks' in parsed)) return parsed;
		// The document may have changed hands while the content converted.
		return blocked(source) ?? actAsAgent(() => run(parsed.blocks));
	};
	const editable = () =>
		source.ready && !source.readOnly && !isAgentOff(source.root) && !isDecorative(source.root);

	const stops = [
		watchWebMCPTool(() => {
			if (!source.ready || isAgentOff(source.root) || isDecorative(source.root)) return null;
			const options = toolOptions(source.tool);
			return {
				name: options.name ?? 'read_editor_document',
				title: options.title,
				description:
					options.description ??
					`Reads ${named()}: its outline (the headings, with their ids) and its top-level blocks, each with its id, its type and its content as markdown (the default) or text. \`from\` and \`to\` (block ids) read a range; a long document comes in parts, with how many blocks were left out.`,
				inputSchema: {
					type: 'object',
					properties: {
						format: content.format,
						from: { type: 'string', description: 'The id of the first block to read.' },
						to: { type: 'string', description: 'The id of the last block to read.' }
					},
					additionalProperties: false
				},
				annotations: { readOnlyHint: true, untrustedContentHint: true },
				execute: (input: ReadInput) => read(source, input)
			};
		}, exposure),
		watchWebMCPTool(() => {
			if (!source.ready || isAgentOff(source.root) || isDecorative(source.root)) return null;
			return {
				name: 'search_editor_document',
				description: `Finds the blocks of ${named()} whose text holds a phrase, with their ids, at any depth.`,
				inputSchema: {
					type: 'object',
					properties: {
						query: { type: 'string', minLength: 1 },
						caseSensitive: { type: 'boolean', description: 'Defaults to false.' }
					},
					required: ['query'],
					additionalProperties: false
				},
				annotations: { readOnlyHint: true, untrustedContentHint: true },
				execute: ({ query, caseSensitive }: { query?: unknown; caseSensitive?: unknown }) =>
					search(source, query, caseSensitive)
			};
		}, exposure),
		watchWebMCPTool(() => {
			if (!editable()) return null;
			return {
				name: 'insert_blocks',
				description: `Writes new blocks into ${named()}: at the end, or right after the block (or heading) \`after\`. Read the document first for its ids.${source.suggesting ? ' The editor is suggesting: the blocks are written as a suggestion.' : ''}`,
				inputSchema: {
					type: 'object',
					properties: {
						...content,
						after: {
							type: 'string',
							description: 'The id of the block the new ones follow. Defaults to the end.'
						}
					},
					required: ['content'],
					additionalProperties: false
				},
				annotations: { consequentialHint: consequential(false) },
				execute: (input: { content?: unknown; format?: unknown; after?: unknown }) => {
					const { after } = input;
					if (after !== undefined && (typeof after !== 'string' || !source.has(after)))
						return missing(source, after);
					return edit(
						(blocks) =>
							answer(
								source,
								source.insert(blocks, typeof after === 'string' ? after : null),
								`Inserted ${blocks.length} block${blocks.length === 1 ? '' : 's'}`
							),
						input
					);
				}
			};
		}, exposure),
		watchWebMCPTool(() => {
			if (!editable()) return null;
			return {
				name: 'replace_block',
				description: `Rewrites one block of ${named()}, children included, with new content (one block or several). Read the document first for its ids.${source.suggesting ? ' The editor is suggesting: the change is written as a suggestion.' : ''}`,
				inputSchema: {
					type: 'object',
					properties: { id: { type: 'string', description: 'The block to rewrite.' }, ...content },
					required: ['id', 'content'],
					additionalProperties: false
				},
				annotations: { consequentialHint: consequential(true) },
				execute: (input: { id?: unknown; content?: unknown; format?: unknown }) => {
					const { id } = input;
					if (typeof id !== 'string' || !source.has(id)) return missing(source, id);
					return edit((blocks) => {
						if (!source.has(id)) return missing(source, id);
						return answer(source, source.replace(id, blocks), 'Replaced the block');
					}, input);
				}
			};
		}, exposure),
		watchWebMCPTool(() => {
			if (!editable()) return null;
			return {
				name: 'delete_block',
				description: `Deletes one block of ${named()}, with its children. Read the document first for its ids.${source.suggesting ? ' The editor is suggesting: the deletion is written as a suggestion.' : ''}`,
				inputSchema: {
					type: 'object',
					properties: { id: { type: 'string', description: 'The block to delete.' } },
					required: ['id'],
					additionalProperties: false
				},
				annotations: { consequentialHint: consequential(true) },
				execute: ({ id }: { id?: unknown }) => {
					const refusal = blocked(source);
					if (refusal) return refusal;
					if (typeof id !== 'string' || !source.has(id)) return missing(source, id);
					return answer(source, source.remove(id), 'Deleted the block');
				}
			};
		}, exposure)
	];
	return () => {
		for (const stop of stops) stop();
	};
};
