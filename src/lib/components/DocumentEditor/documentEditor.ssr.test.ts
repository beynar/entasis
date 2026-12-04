// DocumentEditor renders on the server: the document's text in edytor's markup, read without a
// browser global, whether it is local, collaborative (its code loads in the browser only) or
// waiting for the markdown converter.
import { describe, expect, test } from 'vitest';
import { renderInThemeServer } from '../Theme/renderInThemeServer.test-helper.js';
import DocumentEditor from './DocumentEditor.svelte';

const doc = {
	children: [
		{ type: 'heading', data: { level: 'h1' }, content: [{ text: 'Launch plan' }] },
		{ type: 'paragraph', content: [{ text: 'Ship small, ship often.' }] }
	]
};

describe('DocumentEditor server rendering', () => {
	test('a local document renders its text and its styling hooks', () => {
		const { body } = renderInThemeServer(DocumentEditor, { defaultValue: doc, size: 'large' });

		expect(body).toContain('data-entasis-document-editor');
		expect(body).toContain('data-size="large"');
		expect(body).toContain('Launch plan');
		expect(body).toContain('Ship small, ship often.');
		expect(body).not.toContain('data-collaborative');
	});

	test('a collaborative editor shows its snapshot read-only until its code loads', () => {
		const { body } = renderInThemeServer(DocumentEditor, {
			defaultValue: doc,
			collaboration: { room: 'doc-42', server: 'wss://sync.example.com/rooms' }
		});

		expect(body).toContain('data-collaborative');
		expect(body).toContain('Launch plan');
		expect(body).not.toContain('contenteditable="true"');
	});

	test('a markdown value waits for its converter with a loading state', () => {
		const { body } = renderInThemeServer(DocumentEditor, {
			format: 'markdown',
			defaultValue: '# Launch plan'
		});

		expect(body).toContain('data-entasis-document-editor');
		expect(body).toContain('role="status"');
	});
});
