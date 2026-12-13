import { test, expect } from 'vitest';
import { render } from 'svelte/server';
import BulletChart from './BulletChart.svelte';

test('keeps the localized target when the measurement is unavailable', () => {
	const { body } = render(BulletChart, {
		props: {
			label: 'Ventes',
			value: NaN,
			min: 5,
			target: 17.5,
			locale: 'fr',
			targetLabel: 'Objectif'
		}
	});
	expect(body).toContain('aria-label="Ventes · Unavailable · Objectif 17,5"');
	expect(body).not.toContain('aria-valuenow');
	expect(body).not.toContain('data-slot="bullet-chart-marker"');
	expect(body).not.toContain('data-slot="bullet-chart-bar"');
	expect(body).not.toContain('NaN');
});
