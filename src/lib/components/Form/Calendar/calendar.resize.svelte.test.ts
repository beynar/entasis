import '@testing-library/jest-dom/vitest';
import { tick } from 'svelte';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { renderInTheme } from '$lib/components/Theme/renderInTheme.test-helper.js';
import CalendarPrimitive from './CalendarPrimitive.svelte';

describe('CalendarPrimitive resize optimization', () => {
	const origRO = window.ResizeObserver;
	let observed: { target: Element; cb: ResizeObserverCallback }[] = [];

	beforeEach(() => {
		observed = [];
		window.ResizeObserver = class {
			cb: ResizeObserverCallback;
			constructor(cb: ResizeObserverCallback) {
				this.cb = cb;
			}
			observe(target: Element) {
				observed.push({ target, cb: this.cb });
			}
			unobserve() {}
			disconnect() {}
		} as unknown as typeof ResizeObserver;
	});

	afterEach(() => {
		window.ResizeObserver = origRO;
	});

	test('single view installs no width ResizeObserver on the calendar root', async () => {
		renderInTheme(CalendarPrimitive, { type: 'calendar', view: 'single' });
		await tick();
		const root = document.querySelector<HTMLElement>('[role="group"]')!;
		expect(observed.filter((o) => o.target === root)).toHaveLength(0);
	});

	test('double view uses borderBoxSize without offsetWidth reads and toggles only across 576px', async () => {
		renderInTheme(CalendarPrimitive, { type: 'calendar', view: 'double' });
		await tick();
		const root = document.querySelector<HTMLElement>('[role="group"]')!;
		const rootObs = observed.find((o) => o.target === root);
		expect(rootObs).toBeDefined();

		const target = root;
		const owSpy = vi.spyOn(target, 'offsetWidth', 'get').mockReturnValue(700);

		try {
			// Above 576px: switches to 2 month grids without reading offsetWidth.
			rootObs!.cb(
				[
					{
						target,
						borderBoxSize: [{ inlineSize: 640, blockSize: 320 }],
						contentRect: { width: 640, height: 320 }
					} as unknown as ResizeObserverEntry
				],
				{} as ResizeObserver
			);
			await tick();
			expect(document.querySelectorAll('[role="grid"]').length).toBe(2);

			// Further resizes above 576px do not read offsetWidth or collapse double view.
			for (const w of [680, 720, 800]) {
				rootObs!.cb(
					[
						{
							target,
							borderBoxSize: [{ inlineSize: w, blockSize: 320 }],
							contentRect: { width: w, height: 320 }
						} as unknown as ResizeObserverEntry
					],
					{} as ResizeObserver
				);
			}
			await tick();
			expect(owSpy).not.toHaveBeenCalled();
			expect(document.querySelectorAll('[role="grid"]').length).toBe(2);

			// Crossing below 576px collapses to 1 month grid without offsetWidth reads.
			rootObs!.cb(
				[
					{
						target,
						borderBoxSize: [{ inlineSize: 480, blockSize: 320 }],
						contentRect: { width: 480, height: 320 }
					} as unknown as ResizeObserverEntry
				],
				{} as ResizeObserver
			);
			await tick();
			expect(owSpy).not.toHaveBeenCalled();
			expect(document.querySelectorAll('[role="grid"]').length).toBe(1);
		} finally {
			owSpy.mockRestore();
		}
	});
});
