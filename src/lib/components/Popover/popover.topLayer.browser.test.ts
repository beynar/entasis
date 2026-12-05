// `topLayer`: the panel stays where the popover renders, shown in the browser's top layer, so it
// paints above a fixed bar at the highest z-index and escapes its clipped container, while it
// inherits what that container sets (a custom property, the writing direction).
import { expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { animationsSettled } from '$lib/testing/browser.test-helper.js';
import PopoverTopLayerHarness from './PopoverTopLayerHarness.test.svelte';

const content = () => document.querySelector<HTMLElement>('[data-testid="content"]');

test('a topLayer panel stays in place, in the top layer, above the page', async () => {
	render(PopoverTopLayerHarness);
	await expect.poll(() => content()?.getBoundingClientRect().height).toBe(80);
	await animationsSettled();
	const clip = document.querySelector('[data-testid="clip"]')!;
	const panel = content()!;
	const root = panel.closest('[popover]') as HTMLElement;
	expect(clip.contains(panel)).toBe(true);
	expect(root.matches(':popover-open')).toBe(true);
	expect(getComputedStyle(panel).getPropertyValue('--probe').trim()).toBe('inherited');
	expect(getComputedStyle(panel).direction).toBe('rtl');
	// Placed under its anchor, past the clipped container's bottom edge and over the cover.
	const anchor = document.querySelector('[data-testid="anchor"]')!.getBoundingClientRect();
	const box = panel.parentElement!.getBoundingClientRect();
	expect(Math.abs(box.top - anchor.bottom)).toBeLessThanOrEqual(1);
	expect(box.bottom).toBeGreaterThan(140);
	const hit = document.elementFromPoint(box.left + 10, box.bottom - 10);
	expect(panel.contains(hit)).toBe(true);
	expect(getComputedStyle(root).overflow).toBe('visible');
});

test('without topLayer the panel portals to the end of the page', async () => {
	render(PopoverTopLayerHarness, { props: { topLayer: false } });
	await expect.poll(() => content()?.getBoundingClientRect().height).toBe(80);
	const clip = document.querySelector('[data-testid="clip"]')!;
	expect(clip.contains(content())).toBe(false);
	expect(content()!.closest('[popover]')).toBeNull();
});
