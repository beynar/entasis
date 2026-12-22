import { test, expect } from 'vitest';
import { renderInThemeServer } from '../Theme/renderInThemeServer.test-helper.js';
import TransferList from './TransferList.svelte';
test('each option appears in one list with only assigned values submitted before hydration', () => {
	const body = renderInThemeServer(TransferList, {
		items: [
			{ value: 'a', label: 'Ann' },
			{ value: 'b', label: 'Ben' }
		],
		defaultValue: ['b'],
		name: 'people'
	}).body;
	expect(body.match(/role="listbox"/g)).toHaveLength(2);
	expect(body.match(/role="option"/g)).toHaveLength(2);
	expect(body).toContain('name="people"');
	expect(body).toContain('value="b"');
	expect(body).not.toContain('type="hidden" name="people" value="a"');
});
