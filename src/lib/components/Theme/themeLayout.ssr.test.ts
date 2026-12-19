import { render } from 'svelte/server';
import { expect, test } from 'vitest';
import Harness from './ThemeLayoutHarness.test.svelte';
test('page utilities replace defaults at every width within one Theme only', () => {
	const components = {
		'page-shell': {
			headerInner: { base: 'page-gutter' },
			contentInner: { padding: { normal: 'page-padding' } }
		}
	};
	const html = (scoped: boolean) =>
		render(Harness, {
			props: {
				components,
				classGroups: scoped ? { px: ['page-gutter'], p: ['page-padding'] } : undefined
			}
		}).body;
	const scoped = html(true);
	expect(scoped).toContain('page-gutter');
	expect(scoped).toContain('page-padding');
	expect(scoped).not.toContain('px-[var(--page-shell-gutter,var(--_header-gutter)');
	expect(scoped).not.toContain('py-(--_page-padding)');
	expect(html(false)).toContain('py-(--_page-padding)');
});
