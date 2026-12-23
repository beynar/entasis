// Nothing to measure or play on the server: the box renders with its content and no size of its own.
import { render } from 'svelte/server';
import { expect, test } from 'vitest';
import TransitionSizeHarness from './TransitionSizeHarness.test.svelte';

test('renders the box at its natural size on the server', () => {
	const { body } = render(TransitionSizeHarness, { props: { options: { axis: 'both' } } });
	const box = body.match(/<div data-testid="box"[^>]*>/)?.[0];
	expect(box).toBeDefined();
	expect(box).not.toMatch(/overflow|height|width/);
	expect(body).toContain('First');
});
