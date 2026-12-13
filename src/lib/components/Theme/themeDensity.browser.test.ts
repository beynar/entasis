import '../../../app.css';
import { expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Harness from './ThemeDensityHarness.test.svelte';

test('a live change of theme spacing updates padding, field spacing, grid geometry and digit gaps', async () => {
	const props = { forcedTheme: 'light', light: 1.15, dark: 0.8 } as const;
	const { container, rerender } = await render(Harness, { props });
	const [card, fixed] = container.querySelectorAll<HTMLElement>('[data-slot=card]');
	const grid = container.querySelector<HTMLElement>('[data-dnd-grid]')!;
	const ticker = container.querySelector<HTMLElement>('[data-slot=animated-number]')!;
	const field = container.querySelector<HTMLElement>('#standalone-field')!;
	const form = container.querySelector<HTMLElement>('[role=form]')!;
	const cssDensity = () => getComputedStyle(card).getPropertyValue('--default-density').trim();

	expect(cssDensity()).toBe('comfortable');
	expect(card.dataset.density).toBe('comfortable');
	expect(card.dataset.size).toBe('small');
	const padding = parseFloat(getComputedStyle(card).paddingTop);
	expect(form.dataset.density).toBe('comfortable');
	expect(form.querySelector('[data-label-position]')?.classList.contains('gap-xs')).toBe(true);
	expect(field.classList.contains('gap-lg')).toBe(true);
	expect(grid.style.getPropertyValue('--dnd-grid-gap').trim()).toBe('16px');
	expect(ticker.classList.contains('[--ticker-gap:0.18]')).toBe(true);
	expect(fixed.dataset.density).toBe('normal');

	await rerender({ ...props, forcedTheme: 'dark' });
	expect(cssDensity()).toBe('compact');
	expect(card.dataset.density).toBe('compact');
	expect(parseFloat(getComputedStyle(card).paddingTop)).toBeLessThan(padding);
	expect(form.dataset.density).toBe('compact');
	expect(field.classList.contains('gap-xs')).toBe(true);
	expect(grid.style.getPropertyValue('--dnd-grid-gap').trim()).toBe('8px');
	expect(ticker.classList.contains('[--ticker-gap:0.05]')).toBe(true);
	expect(fixed.dataset.density).toBe('normal');
	expect(
		container.querySelector('[data-slot=table-of-contents]')?.getAttribute('data-density')
	).toBe('0');
});

test('removing a local override resumes inheritance and removing the token restores normal', async () => {
	const props = { forcedTheme: 'light', light: 'small' } as const;
	const { container, rerender } = await render(Harness, {
		props: { ...props, local: 'normal', gap: 0 }
	});
	const card = container.querySelector<HTMLElement>('[data-slot=card]')!;
	const grid = container.querySelector<HTMLElement>('[data-dnd-grid]')!;
	expect(card.dataset.density).toBe('normal');
	expect(grid.style.getPropertyValue('--dnd-grid-gap').trim()).toBe('0px');
	await rerender({ ...props, local: undefined, gap: undefined });
	expect(card.dataset.density).toBe('compact');
	await rerender({ ...props, light: 'large' });
	expect(card.dataset.density).toBe('comfortable');
	await rerender({ ...props, override: 'normal' });
	expect(card.dataset.density).toBe('normal');
	expect(getComputedStyle(card).getPropertyValue('--default-density').trim()).toBe('normal');
	await rerender({ ...props, override: 'normal', local: 'comfortable' });
	expect(card.dataset.density).toBe('comfortable');
	await rerender({ ...props, override: undefined, local: undefined });
	expect(card.dataset.density).toBe('compact');
	await rerender({ ...props, light: undefined });
	expect(card.dataset.density).toBe('normal');
	expect(grid.style.getPropertyValue('--dnd-grid-gap').trim()).toBe('12px');
});

test('a theme without runtime spacing uses the density supplied by the Tailwind engine', async () => {
	const style = document.documentElement.style;
	style.setProperty('--default-density', 'compact');
	try {
		const { container, rerender } = await render(Harness, { props: { forcedTheme: 'light' } });
		const card = container.querySelector<HTMLElement>('[data-slot=card]')!;
		expect(card.dataset.density).toBe('compact');
		await rerender({ forcedTheme: 'light', light: 1.2 });
		expect(card.dataset.density).toBe('comfortable');
		await rerender({ forcedTheme: 'light', light: undefined });
		expect(card.dataset.density).toBe('compact');
	} finally {
		style.removeProperty('--default-density');
	}
});
