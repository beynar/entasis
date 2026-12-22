import { expect, test } from 'vitest';
import { createRawSnippet } from 'svelte';
import CommentPin from './CommentPin.svelte';
import { renderInThemeServer } from '../Theme/renderInThemeServer.test-helper.js';

test('markers are positioned, labelled buttons before hydration', () => {
	const body = renderInThemeServer(CommentPin, {
		items: [{ id: '1', x: -1, y: 200, label: 'Intro', resolved: true }],
		children: createRawSnippet(() => ({ render: () => '<p>Body</p>' }))
	}).body;
	expect(body).toContain('aria-label="Intro, Resolved"');
	expect(body).toContain('aria-expanded="false"');
	expect(body).toContain('aria-haspopup="dialog"');
	expect(body).toMatch(/left:\s*0%/);
	expect(body).toMatch(/top:\s*100%/);
	expect(body).not.toContain('Body');
});
