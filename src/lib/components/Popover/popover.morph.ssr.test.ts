// `morph` on the server: nothing to play there, so the markup is the one of any other popover.
import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import PopoverMorphHarness from './PopoverMorphHarness.test.svelte';

describe('A morphing popover on the server', () => {
	test.each(['popover', 'menu'] as const)('renders the trigger of a %s, visible', (kind) => {
		const { body } = render(PopoverMorphHarness, { props: { kind } });
		expect(body).toContain('data-testid="trigger"');
		expect(body).toContain('Open');
		expect(body).not.toContain('data-testid="content"');
		expect(body).not.toMatch(/opacity:\s*0/);
	});

	test('one created open renders its trigger too', () => {
		const { body } = render(PopoverMorphHarness, { props: { defaultOpen: true } });
		expect(body).toContain('data-testid="trigger"');
		expect(body).not.toMatch(/opacity:\s*0/);
	});
});
