// The documentation's sample document, people and pages for DocumentEditor.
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
