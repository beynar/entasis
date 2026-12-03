// SortableList server rendering: rows, the default handle and no keyboard live region until a
// handle takes focus in the browser.
import { render } from 'svelte/server';
import { expect, test } from 'vitest';
import SortableList from './SortableList.svelte';

const items = [
	{ id: 'a', label: 'Alpha' },
	{ id: 'b', label: 'Bravo' }
];

test('renders the rows and their handles, without a live region', () => {
	const { body } = render(SortableList, { props: { items, handle: true } });
	expect(body.match(/<li/g)).toHaveLength(2);
	expect(body.match(/aria-label="Drag to reorder"/g)).toHaveLength(2);
	expect(body).toContain('Alpha');
	expect(body).not.toContain('role="status"');
	expect(body).not.toContain('aria-describedby');
});

test('renders the empty slot when there are no rows', () => {
	const { body } = render(SortableList, { props: { items: [], empty: 'Nothing here' } });
	expect(body).toContain('Nothing here');
});
