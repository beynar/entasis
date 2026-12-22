// The sliding indicator covers its item exactly in real engines (Chromium and WebKit), also when
// the item sits at a fractional offset and width that `offsetLeft`/`offsetWidth` would round.
import { describe, expect, onTestFinished, test } from 'vitest';
import { tick } from 'svelte';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { nextFrame } from '$lib/testing/browser.test-helper.js';
import Harness from './SlidingIndicatorHarness.test.svelte';

/** The indicator's box from its own style, in its container's padding box. */
const styledBox = (indicator: HTMLElement) => {
	const [, x, y] = indicator.style.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\)/) ?? [];
	return {
		x: Number(x),
		y: Number(y),
		width: parseFloat(indicator.style.width),
		height: parseFloat(indicator.style.height)
	};
};

/** The item's box in the same padding box, from layout. */
const layoutBox = (item: HTMLElement, container: HTMLElement) => {
	const box = item.getBoundingClientRect();
	const frame = container.getBoundingClientRect();
	return {
		x: box.left - frame.left - container.clientLeft,
		y: box.top - frame.top - container.clientTop,
		width: box.width,
		height: box.height
	};
};

const expectCovers = (indicator: HTMLElement, item: HTMLElement, container: HTMLElement) => {
	const styled = styledBox(indicator);
	const layout = layoutBox(item, container);
	// The item really has a fractional width, or the test proves nothing.
	expect(layout.width % 1).not.toBe(0);
	for (const side of ['x', 'y', 'width', 'height'] as const) {
		expect(Math.abs(styled[side] - layout[side]), side).toBeLessThan(0.02);
	}
};

describe('fractional indicator placement', () => {
	test('SegmentedControl', async () => {
		await render(Harness);
		await nextFrame();
		const group = page.getByRole('radiogroup', { name: 'Segments' }).element() as HTMLElement;
		const indicator = group.querySelector<HTMLElement>('span[aria-hidden="true"][style]');
		expect(indicator).not.toBeNull();
		expect(getComputedStyle(indicator!).willChange).toBe('auto');
		expectCovers(indicator!, group.querySelector('[aria-checked="true"]')!, group);
	});

	test('Tabbar', async () => {
		await render(Harness);
		await nextFrame();
		const list = page.getByRole('tablist', { name: 'Tabs' }).element() as HTMLElement;
		const indicator = list.querySelector<HTMLElement>('[data-slot="tabbar-indicator"][style]');
		expect(indicator).not.toBeNull();
		expect(getComputedStyle(indicator!).willChange).toBe('auto');
		expectCovers(indicator!, list.querySelector('[aria-selected="true"]')!, list);
	});
});

describe('no fly-in from top-left on reveal or resize', () => {
	const segIndicator = () =>
		document.querySelector<HTMLElement>('[role="radiogroup"] > span[aria-hidden="true"][style]');
	const tabIndicator = () =>
		document.querySelector<HTMLElement>('[role="tablist"] > [data-slot="tabbar-indicator"][style]');

	test('mounted inside display:none snaps cleanly when revealed, then animates on selection', async () => {
		const view = await render(Harness, { hidden: true });
		// Wait past the normal 2-frame arming window while still hidden.
		await nextFrame();
		await nextFrame();
		await nextFrame();
		// Must not have armed a 0x0 indicator at (0, 0) while hidden.
		expect(segIndicator()).toBeNull();
		expect(tabIndicator()).toBeNull();

		await view.rerender({ hidden: false });
		await expect.poll(() => segIndicator()).not.toBeNull();
		await expect.poll(() => tabIndicator()).not.toBeNull();

		const group = page.getByRole('radiogroup', { name: 'Segments' }).element() as HTMLElement;
		const list = page.getByRole('tablist', { name: 'Tabs' }).element() as HTMLElement;
		const segInd = segIndicator()!;
		const tabInd = tabIndicator()!;
		expect(segInd.getAnimations()).toHaveLength(0);
		expect(tabInd.getAnimations()).toHaveLength(0);
		expectCovers(segInd, group.querySelector('[aria-checked="true"]')!, group);
		expectCovers(tabInd, list.querySelector('[aria-selected="true"]')!, list);

		// Once settled, selecting another item slides smoothly.
		await expect.poll(() => segInd.dataset.ready).toBe('true');
		await expect.poll(() => tabInd.dataset.ready).toBe('true');
		group.querySelectorAll<HTMLElement>('[role="radio"]')[0].click();
		list.querySelectorAll<HTMLElement>('[role="tab"]')[0].click();
		await nextFrame();
		expect(segInd.getAnimations().length).toBeGreaterThan(0);
		expect(tabInd.getAnimations().length).toBeGreaterThan(0);
	});

	test('hiding and revealing again never flies in from (0, 0)', async () => {
		const view = await render(Harness, { hidden: false });
		await expect.poll(() => segIndicator()?.dataset.ready).toBe('true');
		await expect.poll(() => tabIndicator()?.dataset.ready).toBe('true');

		await view.rerender({ hidden: true });
		await expect.poll(() => segIndicator()).toBeNull();
		await expect.poll(() => tabIndicator()).toBeNull();

		await view.rerender({ hidden: false });
		await expect.poll(() => segIndicator()).not.toBeNull();
		await expect.poll(() => tabIndicator()).not.toBeNull();
		const group = page.getByRole('radiogroup', { name: 'Segments' }).element() as HTMLElement;
		const list = page.getByRole('tablist', { name: 'Tabs' }).element() as HTMLElement;
		expect(segIndicator()!.getAnimations()).toHaveLength(0);
		expect(tabIndicator()!.getAnimations()).toHaveLength(0);
		expectCovers(segIndicator()!, group.querySelector('[aria-checked="true"]')!, group);
		expectCovers(tabIndicator()!, list.querySelector('[aria-selected="true"]')!, list);
	});

	test('layout resize snaps the indicator without triggering a slide transition', async () => {
		const view = await render(Harness, { itemWidth: 40.37 });
		await expect.poll(() => segIndicator()?.dataset.ready).toBe('true');
		await expect.poll(() => tabIndicator()?.dataset.ready).toBe('true');

		const group = page.getByRole('radiogroup', { name: 'Segments' }).element() as HTMLElement;
		const list = page.getByRole('tablist', { name: 'Tabs' }).element() as HTMLElement;
		const segInd = segIndicator()!;
		const tabInd = tabIndicator()!;
		let segTransitions = 0;
		let tabTransitions = 0;
		const onSeg = () => segTransitions++;
		const onTab = () => tabTransitions++;
		segInd.addEventListener('transitionrun', onSeg);
		tabInd.addEventListener('transitionrun', onTab);

		await view.rerender({ itemWidth: 80.37 });
		await expect
			.poll(() => {
				const segBox = layoutBox(group.querySelector('[aria-checked="true"]')!, group);
				const tabBox = layoutBox(list.querySelector('[aria-selected="true"]')!, list);
				return (
					Math.abs(styledBox(segInd).x - segBox.x) < 0.02 &&
					Math.abs(styledBox(tabInd).x - tabBox.x) < 0.02
				);
			})
			.toBe(true);
		expect(segTransitions).toBe(0);
		expect(tabTransitions).toBe(0);
		expect(segInd.getAnimations()).toHaveLength(0);
		expect(tabInd.getAnimations()).toHaveLength(0);
		expectCovers(segInd, group.querySelector('[aria-checked="true"]')!, group);
		expectCovers(tabInd, list.querySelector('[aria-selected="true"]')!, list);

		// Selection changes still animate after the resize settles.
		await expect.poll(() => segInd.dataset.ready).toBe('true');
		await expect.poll(() => tabInd.dataset.ready).toBe('true');
		group.querySelectorAll<HTMLElement>('[role="radio"]')[0].click();
		list.querySelectorAll<HTMLElement>('[role="tab"]')[0].click();
		await nextFrame();
		expect(segInd.getAnimations().length).toBeGreaterThan(0);
		expect(tabInd.getAnimations().length).toBeGreaterThan(0);

		segInd.removeEventListener('transitionrun', onSeg);
		tabInd.removeEventListener('transitionrun', onTab);
	});
});

// WebKit in nested scroll containers draws a sliding `transform` over the siblings above it, unless
// they have a compositing layer of their own. That layer must exist from the first frame of the
// slide, and only for its duration.
describe('the labels have their own layer while the indicator slides', () => {
	const willChange = (items: Iterable<Element>) =>
		new Set([...items].map((item) => getComputedStyle(item).willChange));

	for (const [name, role, item, indicator] of [
		['SegmentedControl', 'radiogroup', 'radio', 'span[aria-hidden="true"][style]'],
		['Tabbar', 'tablist', 'tab', '[data-slot="tabbar-indicator"][style]']
	] as const) {
		test(name, async () => {
			await render(Harness);
			const root = document.querySelector<HTMLElement>(`[role="${role}"]`)!;
			const items = root.querySelectorAll<HTMLElement>(`[role="${item}"]`);
			await expect
				.poll(() => root.querySelector<HTMLElement>(indicator)?.dataset.ready)
				.toBe('true');
			const pill = root.querySelector<HTMLElement>(indicator)!;
			expect(willChange(items)).toEqual(new Set(['auto']));

			items[0].click();
			await tick();
			expect(willChange(items)).toEqual(new Set(['transform']));
			expect(pill.getAnimations().length).toBeGreaterThan(0);
			// The pill itself keeps the layer the transition gives it, nothing more.
			expect(getComputedStyle(pill).willChange).toBe('auto');

			// Another choice during the slide keeps the layers until the last one ends.
			await nextFrame();
			items[1].click();
			await tick();
			await nextFrame();
			expect(willChange(items)).toEqual(new Set(['transform']));

			await Promise.all(pill.getAnimations().map((animation) => animation.finished));
			await expect.poll(() => willChange(items)).toEqual(new Set(['auto']));
		});
	}

	test('a selection that does not animate leaves none behind', async () => {
		await render(Harness);
		const root = document.querySelector<HTMLElement>('[role="radiogroup"]')!;
		await expect
			.poll(() => root.querySelector<HTMLElement>('span[aria-hidden="true"]')?.dataset.ready)
			.toBe('true');
		// A stylesheet: the component rewrites the indicator's own `style`.
		const still = document.createElement('style');
		still.textContent = '[role="radiogroup"] > span { transition: none !important; }';
		document.head.append(still);
		onTestFinished(() => still.remove());
		root.querySelectorAll<HTMLElement>('[role="radio"]')[0].click();
		await tick();
		expect(root.hasAttribute('data-sliding')).toBe(true);
		await nextFrame();
		await tick();
		expect(root.hasAttribute('data-sliding')).toBe(false);
	});
});
