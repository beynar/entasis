import '../../../app.css';
import { expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Harness from './ThemeScopeHarness.test.svelte';

const corner = (element: Element | null) => getComputedStyle(element!).borderTopLeftRadius;
const find = (selector: string) => document.querySelector<HTMLElement>(selector);

test('corners and density change inside the scope only, live', async () => {
	const { rerender } = await render(Harness, { props: { radius: 'none', density: 'compact' } });
	const card = (at: string) => find(`${at} [data-slot=card]`);
	expect(corner(find('#page button'))).toBe('8px');
	expect(corner(card('#page'))).toBe('12px');
	expect(corner(find('#zone button'))).toBe('0px');
	expect(corner(card('#zone'))).toBe('0px');
	expect(card('#page')?.dataset.density).toBe('normal');
	expect(card('#zone')?.dataset.density).toBe('compact');
	expect(find('#company-field')?.classList.contains('gap-xs')).toBe(true);
	// A chip stays a pill.
	expect(parseFloat(corner(find('#chip > *')))).toBeGreaterThan(100);

	await rerender({ radius: 'large', density: 'comfortable' });
	expect(corner(find('#zone button'))).toBe('12px');
	expect(card('#zone')?.dataset.density).toBe('comfortable');
	await rerender({ radius: undefined, density: undefined });
	expect(corner(find('#zone button'))).toBe('8px');
	expect(card('#zone')?.dataset.density).toBe('normal');
});

test('a scope replaces the corners the theme pins for its controls, not those of a chip', async () => {
	const { rerender } = await render(Harness, { props: { pinned: '3px', density: 'compact' } });
	// A scope that sets no radius leaves the pinned corner alone.
	expect(corner(find('#zone button'))).toBe('3px');
	await rerender({ pinned: '3px', radius: 'large' });
	expect(corner(find('#zone button'))).toBe('12px');
	expect(corner(find('#chip > *'))).toBe('3px');
	expect(corner(find('#page button'))).toBe('3px');
});

test('a nested scope keeps what it does not set, also in what it opens', async () => {
	await render(Harness, { props: { outerRadius: 'none', density: 'compact' } });
	expect(corner(find('#zone button'))).toBe('0px');
	await page.getByRole('button', { name: 'Actions' }).click();
	await expect.poll(() => find('[role=menu]')).not.toBeNull();
	const menu = find('[role=menu]')!;
	expect(find('#zone')!.contains(menu)).toBe(false);
	expect(corner(menu.closest('[data-slot=popover], .raised-3'))).toBe('0px');
});

const outside = (element: HTMLElement | null) => {
	expect(element).not.toBeNull();
	expect(find('#zone')!.contains(element)).toBe(false);
	return element!;
};

test('a floating window takes the corners of the scope it came from', async () => {
	await render(Harness, { props: { radius: 'none', floating: true } });
	await expect.poll(() => find('[role=dialog][aria-modal=false]')).not.toBeNull();
	expect(corner(outside(find('[role=dialog][aria-modal=false]')))).toBe('0px');
});

test('a dialog takes the corners of the scope it came from, and follows a change while open', async () => {
	const { rerender } = await render(Harness, { props: { radius: 'none' } });
	await page.getByRole('button', { name: 'Edit' }).click();
	const inDialog = outside(find('#in-dialog'));
	expect(corner(inDialog)).toBe('0px');
	await rerender({ radius: 'large' });
	expect(corner(inDialog)).toBe('12px');
	await rerender({ radius: undefined });
	expect(corner(inDialog)).toBe('8px');
});
