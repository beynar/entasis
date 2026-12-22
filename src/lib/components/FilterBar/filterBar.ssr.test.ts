import { expect, test } from 'vitest';
import { renderInThemeServer } from '../Theme/renderInThemeServer.test-helper.js';
import FilterBar from './FilterBar.svelte';
test('SSR resolves display labels and locked values without loading suggestions', () => {
	const html = renderInThemeServer(FilterBar, {
		fields: [
			{
				key: 'status',
				label: 'Status',
				type: 'select',
				items: [{ value: 'open', label: 'In progress' }]
			},
			{
				key: 'person',
				label: 'Person',
				type: 'select',
				items: () => {
					throw Error('should not load');
				}
			}
		],
		locked: [{ id: 'a', field: 'person', value: '123', valueLabel: 'Nina', operator: 'eq' }],
		defaultValue: {
			join: 'and',
			rules: [{ id: 'b', field: 'status', value: 'open', operator: 'eq' }]
		}
	}).body;
	expect(html).toContain('In progress');
	expect(html).toContain('Nina');
	expect(html).toContain('data-locked');
	expect(html).not.toContain('Remove Person');
});
