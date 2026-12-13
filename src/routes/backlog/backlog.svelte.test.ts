import { expect, test } from 'vitest';
import { render } from '@testing-library/svelte';
import Backlog from './+page.svelte';
import { proposals } from './proposals.js';

test('each backlog proposal has a named SVG and a stable link', () => {
	const page = render(Backlog);
	expect(proposals.map((item) => item.id)).toEqual(['data-list', 'color-scale']);
	expect(page.getAllByRole('img')).toHaveLength(proposals.length);
	for (const item of proposals) {
		expect(page.getByRole('link', { name: item.name }).getAttribute('href')).toBe('#' + item.id);
		expect(page.getByRole('img', { name: item.alt }).tagName).toBe('svg');
	}
});
