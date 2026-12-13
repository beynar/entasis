import { test, expect } from 'vitest';
import { render } from 'svelte/server';
import RadialBar from './RadialBar.svelte';

test('exposes all readings when the center and legend are hidden', () => {
	const { body } = render(RadialBar, {
		props: {
			label: 'Team',
			data: [
				{ id: 1, label: 'Used', value: 3.5 },
				{ id: 2, label: 'Free', value: NaN }
			],
			locale: 'de',
			showLegend: false,
			showValue: false
		}
	});
	expect(body.match(/role="meter"/g)).toHaveLength(1);
	expect(body).toContain('Free · Unavailable');
	expect(body).toContain('aria-valuetext="3,5 / 100 · 4\u00a0%"');
	expect(body).not.toMatch(/NaN|Infinity|animated-number/);
});
