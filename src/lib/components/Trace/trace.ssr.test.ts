import { expect, test } from 'vitest';
import { renderInThemeServer } from '../Theme/renderInThemeServer.test-helper.js';
import Trace from './Trace.svelte';

test('playback uses the parent time origin and never reveals a result early', () => {
	const body = renderInThemeServer(Trace, {
		view: 'timeline',
		elapsed: 700,
		defaultValue: 'child',
		items: [
			{
				id: 'root',
				label: 'Deploy',
				start: 100,
				end: 1600,
				children: [
					{ id: 'child', label: 'Compile', start: 400, end: 1000, detail: 'Future result' }
				]
			},
			{ id: 'next', label: 'Publish', start: 1600, end: 2000 }
		]
	}).body;
	expect(body).toContain('data-depth="1"');
	expect(body).toContain('data-status="pending"');
	expect(body).toContain('300 ms');
	expect(body).not.toContain('Future result');
	expect(body).not.toMatch(/NaN|Infinity/);
});
test('pending and skipped intervals do not run during playback and first row has a tab stop', () => {
	const body = renderInThemeServer(Trace, {
		elapsed: 500,
		items: [
			{ id: 'a', label: 'Skip', start: 0, end: 800, status: 'skipped' },
			{ id: 'b', label: 'Wait', start: 0, end: 900, status: 'pending' },
			{ id: 'c', label: 'Done', start: 0, status: 'success' }
		]
	}).body;
	expect(body.match(/tabindex="0"/g)).toHaveLength(1);
	expect(body).not.toContain('data-status="running"');
	expect(body).not.toContain('500 ms');
});
