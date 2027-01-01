import { expect, test } from 'vitest';
import { renderInBrowser } from '../Theme/renderInBrowser.test-helper.js';
import Harness from './PDFSurfaceHarness.test.svelte';

/** For each page on its way in or out: whether it slides, or waits under the one that does. */
const slides = () =>
	[...document.querySelectorAll('.pdf-page')].map((page) =>
		page
			.getAnimations()
			.flatMap((animation) => (animation.effect as KeyframeEffect).getKeyframes())
			.some(({ transform }) => String(transform).includes('translateX'))
	);

test('a single page slides in from the end going forward and back out going back', async () => {
	const view = await renderInBrowser(Harness, { page: 1 });
	expect(slides()).toEqual([false]);
	await view.rerender({ page: 2 });
	// The page that leaves stays under the one that comes.
	await expect.poll(slides).toEqual([false, true]);
	await expect.poll(slides, { timeout: 2000 }).toEqual([false]);
	await view.rerender({ page: 1 });
	await expect.poll(slides).toEqual([true, false]);
});

test('pageTransition={false} swaps the page at once', async () => {
	const view = await renderInBrowser(Harness, { page: 1, pageTransition: false });
	await view.rerender({ page: 2 });
	await expect.poll(() => document.querySelectorAll('.pdf-page').length).toBe(1);
	expect(slides()).toEqual([false]);
});
