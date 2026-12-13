import { render } from 'svelte/server';
import { expect, test } from 'vitest';
import Harness from './ThemeDensityHarness.test.svelte';

test('a server render uses the logical theme name and honors explicit density', () => {
	const props = { light: 'large', dark: 'small', defaultTheme: 'dark' } as const;
	const { body } = render(Harness, { props });
	expect(body).toContain('data-active="compact"');
	expect(body).toMatch(/data-slot="card"[^>]*data-density="compact"/);
	expect(body).toMatch(/data-slot="card"[^>]*data-density="normal"/);
	expect(body).toContain('--dnd-grid-gap: 8px');
	const forced = render(Harness, { props: { ...props, forcedTheme: 'light' } });
	expect(forced.body).toContain('data-active="comfortable"');
	expect(forced.body).toContain('--dnd-grid-gap: 16px');
});

test('system mode uses light on the server and a missing token falls back to normal', () => {
	const { body } = render(Harness, { props: { defaultTheme: 'system', light: 1.15 } });
	expect(body).toContain('data-active="comfortable"');
	expect(render(Harness).body).toContain('data-active="normal"');
});
