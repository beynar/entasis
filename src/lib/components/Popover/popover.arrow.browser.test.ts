import { expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { animationsSettled } from '$lib/testing/browser.test-helper.js';
import PopoverArrowHarness from './PopoverArrowHarness.test.svelte';

async function pointerPixels(arrow: HTMLElement) {
	const shot = await page.screenshot({ element: arrow, base64: true, save: false });
	const bitmap = await createImageBitmap(
		await (await fetch(`data:image/png;base64,${shot}`)).blob()
	);
	const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;
	context.drawImage(bitmap, 0, 0);
	bitmap.close();
	return context;
}

test('pointers stay visible and meet the shadow ring without a brighter join', async () => {
	await render(PopoverArrowHarness);
	const arrows = () => document.querySelectorAll<HTMLElement>('[data-arrow][data-side="bottom"]');
	await expect.poll(() => arrows().length).toBe(3);
	await animationsSettled();
	for (const arrow of arrows()) {
		const panel = getComputedStyle(arrow.parentElement!);
		expect(panel.borderTopWidth).toBe('0px');
		expect(panel.boxShadow).toContain('0px 0px 0px 1px');
		expect(getComputedStyle(arrow).filter).toContain('drop-shadow');
		// Exclude both the trigger and the straight panel edge. A missing stroke
		// leaves the strip the same colour as the page in Vercel dark.
		const context = await pointerPixels(arrow);
		const { width, height } = context.canvas;
		const { data } = context.getImageData(
			0,
			Math.ceil(height * 0.1),
			width,
			Math.floor(height * 0.28)
		);
		const lightness = data.filter((_, index) => index % 4 === 0);
		expect(Math.max(...lightness) - Math.min(...lightness), arrow.dataset.arrow).toBeGreaterThan(
			12
		);
		if (arrow.dataset.arrow === 'triangle') continue;

		// In Vercel dark, painting the translucent ring twice produces bright spots
		// at the two joins. Compare that strip with a single coat on the same surface.
		const join = context.getImageData(0, Math.floor(height * 0.4), width, Math.ceil(height * 0.2));
		context.fillStyle = panel.backgroundColor;
		context.fillRect(0, 0, 1, 1);
		context.fillStyle = panel.getPropertyValue('--elevation-3-outline');
		context.fillRect(0, 0, 1, 1);
		const reference = context.getImageData(0, 0, 1, 1).data[0];
		const brightest = Math.max(...join.data.filter((_, index) => index % 4 === 0));
		expect.soft(brightest, arrow.dataset.arrow).toBeLessThanOrEqual(reference + 3);
	}
});

test('the panel edge does not show through a curved pointer on a short side', async () => {
	await render(PopoverArrowHarness, { props: { side: 'left' } });
	const arrows = () => document.querySelectorAll<HTMLElement>('[data-arrow][data-side="left"]');
	await expect.poll(() => arrows().length).toBe(3);
	await animationsSettled();
	for (const arrow of arrows()) {
		if (arrow.dataset.arrow === 'triangle') continue;
		const context = await pointerPixels(arrow);
		const { width, height } = context.canvas;
		// Cross the join through the interior of each shape, clear of the curved outline.
		const y = Math.floor(height * (arrow.dataset.arrow === 'tail' ? 0.68 : 0.5));
		const { data } = context.getImageData(Math.floor(width * 0.36), y, Math.ceil(width * 0.24), 1);
		expect.soft(Math.min(...data), arrow.dataset.arrow).toBeGreaterThanOrEqual(254);
	}
});

test('the default triangle clears the trigger', async () => {
	await render(PopoverArrowHarness);
	const trigger = page.getByRole('button', { name: 'triangle' });
	await expect.element(trigger).toBeVisible();
	await animationsSettled();
	const arrow = document.querySelector<HTMLElement>('[data-arrow="triangle"]')!;
	expect(arrow.getBoundingClientRect().top).toBeGreaterThan(
		trigger.element().getBoundingClientRect().bottom
	);
});
