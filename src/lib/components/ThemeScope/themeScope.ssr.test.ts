import { render } from 'svelte/server';
import { expect, test } from 'vitest';
import Harness from './ThemeScopeHarness.test.svelte';

test('the server writes the corners and the density of the scope', () => {
	const { body } = render(Harness, { props: { radius: 'none', density: 'compact' } });
	const zone = body.match(/<section[^>]*id="zone"[^>]*>/)?.[0] ?? '';
	expect(zone).toContain('--radius-md:0rem');
	expect(zone).toContain('--button-radius:initial');
	expect(zone).toContain('--default-density:compact');
	expect(zone).toContain('color: red');
	const densities = [...body.matchAll(/data-slot="card"[^>]*data-density="(\w+)"/g)];
	expect(densities.map(([, density]) => density)).toEqual(['normal', 'compact', 'comfortable']);
});

test('a scope that sets nothing writes no style', () => {
	const { body } = render(Harness, { props: {} });
	expect(body.match(/<div[^>]*id="outer"[^>]*>/)?.[0]).not.toContain('style');
});
