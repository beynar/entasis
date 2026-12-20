import '../../app.css';
import { expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Harness from './TokenControlsHarness.test.svelte';

test('the popover arrow survives reload, applies to the preview and resets to Auto', async () => {
	const first = await render(Harness);
	const arrows = page.getByRole('radiogroup', { name: 'Popover arrow' });
	await arrows.getByRole('radio', { name: 'Tail' }).click();
	const saved = JSON.parse(
		first.container.querySelector<HTMLElement>('[data-snapshot]')!.dataset.snapshot!
	);
	expect(saved.popoverArrow).toBe('tail');
	await first.unmount();
	await render(Harness, { props: { saved } });
	await expect
		.element(arrows.getByRole('radio', { name: 'Tail' }))
		.toHaveAttribute('aria-checked', 'true');
	await page.getByRole('button', { name: 'Preview arrow' }).click();
	await expect.poll(() => document.querySelector('[data-arrow="tail"][data-side]')).toBeTruthy();
	await userEvent.keyboard('{Escape}');
	await page.getByRole('button', { name: 'Reset', exact: true }).click();
	await expect
		.element(arrows.getByRole('radio', { name: 'Auto' }))
		.toHaveAttribute('aria-checked', 'true');
});

test('Auto follows base spacing, a pinned density survives reload, and Reset restores Auto', async () => {
	const first = await render(Harness, { props: { saved: { spacing: 1.15 } } });
	const density = page.getByRole('radiogroup', { name: 'Component density' });
	const card = first.container.querySelector<HTMLElement>('[data-snapshot]')!;
	expect(card.dataset.density).toBe('comfortable');
	const auto = density.getByRole('radio', { name: 'Auto' });
	await expect.element(auto).toHaveAttribute('aria-checked', 'true');
	const spacing = page.getByRole('slider', { name: 'Base spacing' }).element() as HTMLInputElement;
	spacing.focus();
	await userEvent.keyboard('{Home}');
	expect(card.dataset.density).toBe('compact');
	await density.getByRole('radio', { name: 'Normal' }).click();
	expect(card.dataset.density).toBe('normal');
	const saved = JSON.parse(card.dataset.snapshot!);
	expect(saved).toMatchObject({ densityOverride: 'normal', spacing: 0.5 });
	await first.unmount();

	const second = await render(Harness, { props: { saved } });
	const restored = second.container.querySelector<HTMLElement>('[data-snapshot]')!;
	expect(restored.dataset.density).toBe('normal');
	await auto.click();
	expect(restored.dataset.density).toBe('compact');
	await page.getByRole('button', { name: 'Reset', exact: true }).click();
	expect(restored.dataset.density).toBe('normal');
	await expect.element(auto).toHaveAttribute('aria-checked', 'true');
});
