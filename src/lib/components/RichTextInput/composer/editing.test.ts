import { createEditor } from 'edytor/core';
import { describe, expect, test } from 'vitest';
import {
	ensureNonEmptyDoc,
	insertDocAtSelection,
	insertTextAtSelection,
	insertTokenAtSelection,
	placeCaretAtEnd
} from './editing.js';
import { docToMarkdown, isDocEmpty, markdownToDoc } from './markdown.js';

describe('empty-document editing', () => {
	test('ensureNonEmptyDoc provides one empty paragraph for an empty JsonDoc', () => {
		const doc = ensureNonEmptyDoc({ children: [] });
		expect(doc.children).toEqual([{ type: 'paragraph', runs: [] }]);
		expect(isDocEmpty(doc)).toBe(true);
		expect(docToMarkdown(doc)).toBe('');
	});

	test('placeCaretAtEnd materializes a paragraph on a blockless editor without polluting undo', () => {
		const editor = createEditor({ initial: { children: [] } });
		expect(editor.doc.order()).toEqual([]);
		expect(editor.selection).toBeNull();

		placeCaretAtEnd(editor);

		const order = editor.doc.order();
		expect(order).toHaveLength(1);
		expect(editor.selection).toMatchObject({
			kind: 'range',
			anchor: { block: order[0], offset: 0 },
			focus: { block: order[0], offset: 0 }
		});
		expect(editor.backend.canUndo()).toBe(false);
		editor.destroy();
	});

	test('placeCaretAtEnd does not mutate a readonly blockless editor', () => {
		const editor = createEditor({ initial: { children: [] }, readonly: true });
		placeCaretAtEnd(editor);
		expect(editor.doc.order()).toEqual([]);
		expect(editor.selection).toBeNull();
		editor.destroy();
	});

	test('insertTextAtSelection writes into a blockless editor and undoes in one step', () => {
		const editor = createEditor({ initial: { children: [] } });
		expect(insertTextAtSelection(editor, '@')).toBe(true);
		expect(docToMarkdown(editor.doc.toJSON())).toBe('@');
		expect(editor.backend.canUndo()).toBe(true);

		editor.backend.undo();
		expect(isDocEmpty(editor.doc.toJSON())).toBe(true);
		expect(editor.backend.canUndo()).toBe(false);
		editor.destroy();
	});

	test('insertTokenAtSelection writes into a blockless editor', () => {
		const editor = createEditor({ initial: { children: [] } });
		expect(insertTokenAtSelection(editor, { kind: 'mention', id: 'ada', label: 'Ada' })).toBe(true);
		expect(docToMarkdown(editor.doc.toJSON())).toBe('<Mention id="ada" label="Ada" />');
		editor.destroy();
	});

	test('insertDocAtSelection writes multi-block markdown into a blockless editor', () => {
		const editor = createEditor({ initial: { children: [] } });
		expect(insertDocAtSelection(editor, markdownToDoc('- one\n- two'))).toBe(true);
		expect(docToMarkdown(editor.doc.toJSON())).toBe('- one\n- two');
		editor.destroy();
	});
});
