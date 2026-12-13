import { expect, test } from 'vitest';
import { render } from 'svelte/server';
import Funnel from './Funnel.svelte';

test('the first stage is the default rate denominator and widths use the largest stage', () => {
	const { body } = render(Funnel, {
		props: {
			label: 'Leads',
			locale: 'en',
			data: [
				{ id: 1, label: 'Visits', value: 50 },
				{ id: 2, label: 'Returns', value: 100 },
				{ id: 3, label: 'Sales', value: 20 }
			]
		}
	});
	expect(body).toContain('aria-label="Leads"');
	expect(body).toContain('Returns · 100 · 200% · Compared with Visits (50)');
	expect(body).toContain('Sales · 20 · 40% · Compared with Visits (50)');
	expect(body).toContain('polygon(25% 0, 75% 0, 100% 100%, 0% 100%)');
});
test('empty, invalid and zero stages never produce a broken percentage', () => {
	const { body } = render(Funnel, {
		props: {
			label: 'Visits',
			data: [
				{ id: 1, label: 'Start', value: -1 },
				{ id: 2, label: 'End', value: Infinity }
			]
		}
	});
	expect(body).toContain('End · Unavailable · —');
	expect(body).not.toMatch(/Infinity|NaN/);
	expect(render(Funnel, { props: { label: 'Empty', data: [] } }).body).not.toContain(
		'data-slot="funnel-stage"'
	);
});
