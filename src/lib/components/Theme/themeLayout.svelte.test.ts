import { render } from '@testing-library/svelte';
import { expect, test, vi } from 'vitest';
import Harness from './ThemeLayoutHarness.test.svelte';

test('warn about unknown components and slots, including ones not yet mounted', () => {
	const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
	try {
		render(Harness, {
			props: {
				components: {
					kanbann: {},
					kanban: { badPart: {}, card: { base: 'text-sm' } },
					'page-shell': { headerInner: { base: 'page-gutter' } }
				}
			}
		});
		expect(warn.mock.calls.flat().join(' ')).toContain('kanbann');
		expect(warn.mock.calls.flat().join(' ')).toContain('kanban.badPart');
		expect(warn.mock.calls.flat().join(' ')).not.toContain('page-shell.headerInner');
	} finally {
		warn.mockRestore();
	}
});

test.each(['toggle-button', 'toggleButton'])('themes a component named %s', (name) => {
	const { container } = render(Harness, {
		props: { components: { [name]: { root: { base: 'tracking-widest' } } }, toggle: true }
	});
	expect(container.querySelector('button')).toHaveClass('tracking-widest');
});
