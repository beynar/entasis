import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import ResourceList from './ResourceList.svelte';

describe('ResourceList SSR', () => {
	test('renders grouped grid sections, counts, selection, active item, safe links and space-safe ARIA ids', () => {
		const { body } = render(ResourceList, {
			props: {
				label: 'Design team',
				selectionMode: 'multiple',
				defaultValue: ['mina'],
				activeId: 'jules',
				sections: [
					{
						id: 'Design Team',
						label: 'Design',
						count: '3 people',
						items: [
							{
								id: 'jules',
								label: 'Jules Allen',
								description: 'Lead',
								href: '/people/jules',
								status: { color: 'success', label: 'Available' }
							},
							{
								id: 'mina',
								label: 'Mina Kim',
								description: 'Designer',
								href: 'javascript:alert(1)',
								status: { color: 'primary', srLabel: 'Unread' }
							},
							{
								id: 'sam',
								label: 'Sam Rivera',
								disabled: true
							}
						]
					}
				]
			}
		});

		expect(body).toContain('role="grid"');
		expect(body).toContain('aria-label="Design team"');
		expect(body).toContain('aria-multiselectable="true"');
		expect(body).toContain('role="rowgroup"');
		expect(body).toContain('role="row"');
		expect(body).toContain('role="gridcell"');
		expect(body).toContain('Design');
		expect(body).toContain('3 people');
		expect(body).toContain('Jules Allen');
		expect(body).toContain('href="/people/jules"');
		expect(body).not.toContain('javascript:alert(1)');
		expect(body).toContain('aria-current="true"');
		expect(body).toContain('aria-selected="true"');
		expect(body).toContain('aria-disabled="true"');
		expect(body).toContain('1 selected');
		expect(body).toContain('Unread');
		// Section IDs with spaces never produce space-separated aria-labelledby IDs.
		expect(body).toMatch(/aria-labelledby="[^"]*sec-Design_20_Team"/);
	});

	test('renders loading skeletons and empty state (including all-empty sections) without crashing on server', () => {
		const loading = render(ResourceList, {
			props: { label: 'Projects', loading: true, loadingRows: 3 }
		}).body;
		expect(loading).toContain('data-loading=""');
		expect(loading).toContain('aria-busy="true"');
		expect(loading.match(/data-slot="resource-list-skeleton"/g)?.length).toBe(3);

		const emptyFlat = render(ResourceList, {
			props: { label: 'Projects', items: [] }
		}).body;
		expect(emptyFlat).toContain('data-slot="resource-list-empty"');
		expect(emptyFlat).toContain('No items');

		const emptySections = render(ResourceList, {
			props: {
				label: 'Projects',
				sections: [{ id: 'empty', label: 'Empty group', items: [] }]
			}
		}).body;
		expect(emptySections).toContain('data-slot="resource-list-empty"');
	});
});
