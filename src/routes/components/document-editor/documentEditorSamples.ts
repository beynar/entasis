// The documentation's sample document, people and pages for DocumentEditor, and the in-memory
// version store of its history example.
import type { BlockSpec, JsonDoc } from 'edytor/core';
import type { HistoryClient, HistoryVersion, JSONDoc } from 'edytor';
import { toLegacyDoc } from '$lib/components/DocumentEditor/documentEditor.json.js';
import type {
	DocumentEditorPage,
	DocumentEditorPerson,
	DocumentEditorValue
} from '$lib/components/DocumentEditor/index.js';

export const people: DocumentEditorPerson[] = [
	{ id: 'ada', label: 'Ada Lovelace', description: 'Engineering', color: '#2f80ed' },
	{ id: 'grace', label: 'Grace Hopper', description: 'Compilers', color: '#27ae60' },
	{ id: 'alan', label: 'Alan Turing', description: 'Research', color: '#eb5757' }
];

export const pages: DocumentEditorPage[] = [
	{ id: 'roadmap', title: 'Roadmap', icon: '🗺️' },
	{ id: 'meeting-notes', title: 'Meeting notes', icon: '📝' },
	{ id: 'design-system', title: 'Design system', icon: '🎨' }
];

export const sampleDocument = (): JsonDoc => ({
	children: [
		{
			type: 'heading',
			data: { level: 1 },
			runs: [{ text: 'Project brief' }]
		},
		{
			type: 'paragraph',
			runs: [
				{ text: 'Type ' },
				{ text: '/', marks: { code: true } },
				{ text: ' for blocks, select text for the toolbar, or press ' },
				{ text: '⌘K', marks: { bold: true } },
				{ text: ' for the command palette.' }
			]
		},
		{
			type: 'callout',
			data: { icon: '💡' },
			runs: [{ text: 'Drag the ⋮⋮ handle to move a block.' }],
			children: [
				{
					type: 'paragraph',
					runs: [{ text: 'Click it for the block menu, or move a block with ⌘⇧↑ / ⌘⇧↓.' }]
				}
			]
		},
		{ type: 'heading', data: { level: 2 }, runs: [{ text: 'Goals' }] },
		{ type: 'todo', data: { checked: true }, runs: [{ text: 'Ship the first draft' }] },
		{ type: 'todo', runs: [{ text: 'Review with the team' }] },
		{ type: 'heading', data: { level: 2 }, runs: [{ text: 'Notes' }] },
		{
			type: 'bullet',
			runs: [{ text: 'Mention someone with ' }, { text: '@', marks: { code: true } }]
		},
		{
			type: 'bullet',
			runs: [{ text: 'Link a page with ' }, { text: '[[', marks: { code: true } }]
		},
		{
			type: 'quote',
			runs: [{ text: 'Simplicity is prerequisite for reliability.' }]
		}
	]
});

/** An upload that keeps the file in the page (an object URL). */
export const localUpload = async (file: File) => {
	await new Promise((resolve) => setTimeout(resolve, 160));
	return URL.createObjectURL(file);
};

/** A saved version of the history example: the document and who wrote it. */
type Saved = { version: HistoryVersion; doc: JSONDoc };

const countBlocks = (blocks: readonly BlockSpec[]): number =>
	blocks.reduce((total, block) => total + 1 + countBlocks(block.children ?? []), 0);

const copy = <T>(doc: T): T => JSON.parse(JSON.stringify(doc));

/**
 * The history example's store: edytor's `HistoryClient` over versions kept in memory, newest
 * first, and `save` for the page's "Save a version". A real app keeps them on its server.
 */
export const createMemoryHistory = () => {
	const saved: Saved[] = [];
	let restores = 0;
	const save = (doc: JsonDoc, editors: string[], at = Date.now()) => {
		const day = new Date(at);
		const date = [day.getFullYear(), day.getMonth() + 1, day.getDate()]
			.map((part) => String(part).padStart(2, '0'))
			.join('-');
		const legacy = toLegacyDoc(copy(doc));
		saved.unshift({
			doc: legacy,
			version: {
				key: `version-${at}-${saved.length}`,
				date,
				slot: day.getHours() < 12 ? 'am' : 'pm',
				bytes: JSON.stringify(doc).length,
				blocks: countBlocks(doc.children),
				editors,
				more: 0,
				at,
				expiresAt: null
			}
		});
		saved.sort((a, b) => b.version.at - a.version.at);
	};
	const history: HistoryClient = {
		list: async () => saved.map(({ version }) => version),
		read: async (key) => {
			const found = saved.find(({ version }) => version.key === key);
			return found ? copy(found.doc) : null;
		},
		restore: async (key) => {
			if (!saved.some(({ version }) => version.key === key)) return { status: 'refused', key };
			restores += 1;
			return { status: 'applied', key };
		},
		undo: async () => {
			if (restores === 0) return { status: 'noop' };
			restores -= 1;
			return { status: 'applied' };
		}
	};
	return { history, save };
};

/** The history example's page and two earlier versions of it, by Ada and Grace. */
export const historySample = () => {
	const named = (blocks: readonly BlockSpec[], prefix: string): BlockSpec[] =>
		blocks.map((block, index) => ({
			...block,
			id: `${prefix}-${index}`,
			...(block.children ? { children: named(block.children, `${prefix}-${index}`) } : {})
		}));
	const page: JsonDoc = {
		children: named(sampleDocument().children.slice(0, 6), 'brief')
	};
	const store = createMemoryHistory();
	const day = 24 * 60 * 60 * 1000;
	const first: JsonDoc = {
		...copy(page),
		children: copy(page)
			.children.slice(0, 3)
			.map((b, i) => (i === 0 ? { ...b, runs: [{ text: 'Brief' }] } : b))
	};
	store.save(first, ['ada'], Date.now() - 2 * day - 3 * 60 * 60 * 1000);
	const second: JsonDoc = {
		...copy(page),
		children: copy(page).children.filter((block) => block.type !== 'callout')
	};
	store.save(second, ['ada', 'grace'], Date.now() - day);
	return { page: page as DocumentEditorValue, ...store };
};
