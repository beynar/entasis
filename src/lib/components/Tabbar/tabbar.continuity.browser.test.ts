import { tick } from 'svelte';
import { expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { nextFrame } from '$lib/testing/browser.test-helper.js';
import Harness from './TabbarContinuityHarness.test.svelte';

const marker = () => document.querySelector<HTMLElement>('[data-slot="tabbar-indicator"]')!;
test('a remounted section starts at its previous indicator and slides to the active tab', async () => {
	await render(Harness, {
		props: { page: 'overview', indicatorKey: 'workspace' }
	});
	await expect.poll(() => marker().dataset.ready).toBe('true');
	const before = marker();
	const start = before.style.transform;
	document.querySelectorAll<HTMLElement>('[role=tab]')[1].click();
	await tick();
	expect(marker()).not.toBe(before);
	expect(marker().style.transform).toBe(start);
	await expect.poll(() => marker().style.transform).not.toBe(start);
	await nextFrame();
	expect(marker().getAnimations().length).toBeGreaterThan(0);
	await expect
		.poll(() =>
			Math.abs(
				marker().getBoundingClientRect().left -
					document.querySelector('[aria-selected="true"]')!.getBoundingClientRect().left
			)
		)
		.toBeLessThan(1);
});

test('unrelated tab bars never share an indicator', async () => {
	const { rerender } = await render(Harness, {
		props: { page: 'overview', indicatorKey: 'first' }
	});
	await expect.poll(() => marker().dataset.ready).toBe('true');
	const start = marker().style.transform;
	await rerender({ page: 'team', indicatorKey: 'second' });
	expect(marker().style.transform).not.toBe(start);
});

test('a route that finishes loading mid-transition picks up the moving indicator', async () => {
	const { rerender } = await render(Harness, {
		props: { page: 'overview', indicatorKey: 'deferred', defer: true }
	});
	await expect.poll(() => marker().dataset.ready).toBe('true');
	const before = marker();
	before.style.transitionDuration = '1s';
	const start = before.getBoundingClientRect().left;
	const tab = document.querySelectorAll<HTMLElement>('[role=tab]')[1];
	const end = tab.getBoundingClientRect().left;
	tab.click();
	await expect.poll(() => before.getBoundingClientRect().left).toBeGreaterThan(start + 2);
	await nextFrame();
	const atNavigation = before.getBoundingClientRect().left;
	expect(atNavigation).toBeLessThan(end - 1);
	await rerender({ page: 'team' });
	expect(marker()).not.toBe(before);
	expect(Math.abs(marker().getBoundingClientRect().left - atNavigation)).toBeLessThan(8);
});
