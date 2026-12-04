// The documentation's sample document, people and pages for DocumentEditor, and the in-memory
// version store of its history example.
import type { HistoryClient, HistoryVersion, JSONBlock, JSONDoc } from 'edytor';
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

export const sampleDocument = (): DocumentEditorValue => ({
	children: [
		{
			type: 'heading',
			data: { level: 'h1' },
			content: [{ text: 'Project brief' }]
		},
		{
			type: 'paragraph',
			content: [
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
			content: [{ text: 'Drag the ⋮⋮ handle to move a block.' }],
			children: [
				{
					type: 'paragraph',
					content: [
						{ text: 'Click it for the block menu, or move a block with Alt and the arrows.' }
					]
				}
			]
		},
		{ type: 'heading', data: { level: 'h2' }, content: [{ text: 'Goals' }] },
		{ type: 'todo-item', data: { checked: true }, content: [{ text: 'Ship the first draft' }] },
		{ type: 'todo-item', content: [{ text: 'Review with the team' }] },
		{ type: 'heading', data: { level: 'h2' }, content: [{ text: 'Notes' }] },
		{
			type: 'bulleted-list-item',
			content: [{ text: 'Mention someone with ' }, { text: '@', marks: { code: true } }]
		},
		{
			type: 'bulleted-list-item',
			content: [{ text: 'Link a page with ' }, { text: '[[', marks: { code: true } }]
		},
		{
			type: 'quote',
			content: [{ text: 'Simplicity is prerequisite for reliability.' }]
		}
	]
});

/** An upload that keeps the file in the page (an object URL), reporting its progress. */
export const localUpload = async (file: File, report: { progress(fraction: number): void }) => {
	for (const step of [0.25, 0.5, 0.75, 1]) {
		await new Promise((resolve) => setTimeout(resolve, 120));
		report.progress(step);
	}
	return URL.createObjectURL(file);
};

/** A saved version of the history example: the document and who wrote it. */
type Saved = { version: HistoryVersion; doc: JSONDoc };

const countBlocks = (blocks: readonly JSONBlock[]): number =>
	blocks.reduce((total, block) => total + 1 + countBlocks(block.children ?? []), 0);

const copy = (doc: JSONDoc): JSONDoc => JSON.parse(JSON.stringify(doc));

/**
 * The history example's store: edytor's `HistoryClient` over versions kept in memory, newest
 * first, and `save` for the page's "Save a version". A real app keeps them on its server.
 */
export const createMemoryHistory = () => {
	const saved: Saved[] = [];
	let restores = 0;
	const save = (doc: JSONDoc, editors: string[], at = Date.now()) => {
		const day = new Date(at);
		const date = [day.getFullYear(), day.getMonth() + 1, day.getDate()]
			.map((part) => String(part).padStart(2, '0'))
			.join('-');
		saved.unshift({
			doc: copy(doc),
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
	// Every block, nested ones too, keeps one id across versions, so the comparison matches them.
	const named = (blocks: JSONBlock[], prefix: string): JSONBlock[] =>
		blocks.map((block, index) => ({
			...block,
			id: `${prefix}-${index}`,
			...(block.children ? { children: named(block.children, `${prefix}-${index}`) } : {})
		}));
	const page: JSONDoc = {
		children: named((sampleDocument() as JSONDoc).children.slice(0, 6), 'brief')
	};
	const store = createMemoryHistory();
	const day = 24 * 60 * 60 * 1000;
	const first = copy(page);
	first.children = first.children.slice(0, 3);
	first.children[0] = { ...first.children[0]!, content: [{ text: 'Brief' }] };
	store.save(first, ['ada'], Date.now() - 2 * day - 3 * 60 * 60 * 1000);
	const second = copy(page);
	second.children = second.children.filter((block) => block.type !== 'callout');
	store.save(second, ['ada', 'grace'], Date.now() - day);
	return { page, ...store };
};
