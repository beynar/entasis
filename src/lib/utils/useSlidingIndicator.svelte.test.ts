import '@testing-library/jest-dom/vitest';
import { tick } from 'svelte';
import { describe, expect, test, vi } from 'vitest';
import SegmentedControl from '$lib/components/SegmentedControl/SegmentedControl.svelte';
import { renderInTheme } from '$lib/components/Theme/renderInTheme.test-helper.js';
import { useSlidingIndicator } from './useSlidingIndicator.svelte.js';

// The indicator turns its transitions on two animation frames after it is first placed.
const transitionFrames = () =>
	new Promise<void>((resolve) =>
		requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
	);
const indicator = () => document.querySelector<HTMLElement>('[role="radiogroup"] > span');
const items = [
	{ value: 'day', label: 'Day' },
	{ value: 'week', label: 'Week' }
];

// Tabbar covers the same helper through its own `hidden` indicator in tabbar.fallback tests.
describe('useSlidingIndicator in SegmentedControl', () => {
	test('an indicator shown again after no item matched snaps into place first', async () => {
		const { rerender } = renderInTheme(SegmentedControl, { items, value: 'day' });
		await tick();
		await transitionFrames();
		await tick();
		expect(indicator()).toHaveAttribute('data-ready', 'true');

		await rerender({ items, value: 'month' });
		expect(indicator()).toBeNull();

		await rerender({ items, value: 'week' });

		expect(indicator()).toHaveAttribute('data-ready', 'false');
		expect(indicator()?.getAttribute('style')).toContain('transform');
		await transitionFrames();
		await tick();
		expect(indicator()).toHaveAttribute('data-ready', 'true');
	});

	test('coalesces burst ResizeObserver notifications into one rAF measurement per frame', async () => {
		const callbacks: ResizeObserverCallback[] = [];
		const OrigRO = window.ResizeObserver;
		const origRaf = window.requestAnimationFrame;
		const origCaf = window.cancelAnimationFrame;
		const rafQueue: FrameRequestCallback[] = [];

		window.ResizeObserver = class {
			constructor(cb: ResizeObserverCallback) {
				callbacks.push(cb);
			}
			observe() {}
			unobserve() {}
			disconnect() {}
		} as unknown as typeof ResizeObserver;
		window.requestAnimationFrame = ((cb: FrameRequestCallback) => {
			rafQueue.push(cb);
			return rafQueue.length;
		}) as typeof window.requestAnimationFrame;
		window.cancelAnimationFrame = vi.fn();

		const getStyle = vi.fn(() => 'transform: translateX(10px); width: 50px;');
		let cleanup: (() => void) | undefined;

		try {
			cleanup = $effect.root(() => {
				const ind = useSlidingIndicator({
					activeIndex: () => 0,
					getStyle
				});
				const container = document.createElement('div');
				const item0 = document.createElement('button');
				const item1 = document.createElement('button');
				const offItem0 = ind.itemReference(0)(item0);
				const offItem1 = ind.itemReference(1)(item1);
				const offContainer = ind.containerReference(container);
				return () => {
					offContainer?.();
					offItem0?.();
					offItem1?.();
				};
			});
			await tick();
			getStyle.mockClear();
			rafQueue.length = 0;

			// Fire 6 ResizeObserver callbacks in the same frame (container + items).
			for (let i = 0; i < 6; i += 1) {
				callbacks[0]?.([], {} as ResizeObserver);
			}
			expect(getStyle).toHaveBeenCalledTimes(0);
			expect(rafQueue.length).toBe(1);

			rafQueue.shift()?.(16);
			expect(getStyle).toHaveBeenCalledTimes(1);
		} finally {
			cleanup?.();
			window.ResizeObserver = OrigRO;
			window.requestAnimationFrame = origRaf;
			window.cancelAnimationFrame = origCaf;
		}
	});
});
