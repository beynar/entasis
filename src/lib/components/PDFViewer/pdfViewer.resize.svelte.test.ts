import { render } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { PDFViewerState } from './pdfViewer.state.svelte.js';
import Harness from './PDFViewerLoadHarness.test.svelte';

describe('PDFViewerState resize debouncing', () => {
	const origRO = window.ResizeObserver;
	let roCallbacks: ResizeObserverCallback[] = [];

	beforeEach(() => {
		vi.useFakeTimers();
		roCallbacks = [];
		window.ResizeObserver = class {
			constructor(cb: ResizeObserverCallback) {
				roCallbacks.push(cb);
			}
			observe() {}
			unobserve() {}
			disconnect() {}
		} as unknown as typeof ResizeObserver;
	});

	afterEach(() => {
		vi.useRealTimers();
		window.ResizeObserver = origRO;
	});

	test('debounces ResizeObserver bursts into one applyFit call and skips unchanged width', () => {
		let state!: PDFViewerState;
		render(Harness, {
			props: {
				options: {
					src: '',
					page: 1,
					scale: 1,
					rotation: 0,
					totalPages: 0,
					fit: 'width',
					mode: 'scroll',
					orientation: 'vertical',
					minScale: 0.25,
					maxScale: 4
				},
				onReady: (s) => {
					state = s;
				}
			}
		});
		state.baseWidth = 600;
		state.baseHeight = 800;

		const scroller = document.createElement('div');
		const content = document.createElement('div');
		scroller.appendChild(content);
		let liveW = 600;
		Object.defineProperty(scroller, 'clientWidth', { configurable: true, get: () => liveW });
		Object.defineProperty(scroller, 'clientHeight', { configurable: true, get: () => 800 });

		const offAttach = state.attach(content);
		const applySpy = vi.spyOn(state, 'applyFit');

		try {
			// Same width as initial fit (600): ignored immediately without scheduling a timer.
			roCallbacks[0]?.(
				[
					{
						target: scroller,
						contentBoxSize: [{ inlineSize: 600, blockSize: 800 }],
						contentRect: { width: 600, height: 800 }
					} as unknown as ResizeObserverEntry
				],
				{} as ResizeObserver
			);
			vi.advanceTimersByTime(200);
			expect(applySpy).not.toHaveBeenCalled();

			// Continuous 60fps resize burst (10 frames): 0 applyFit calls during burst, 1 after settle.
			for (let i = 1; i <= 10; i += 1) {
				liveW = 600 + i * 20;
				roCallbacks[0]?.(
					[
						{
							target: scroller,
							contentBoxSize: [{ inlineSize: liveW, blockSize: 800 }],
							contentRect: { width: liveW, height: 800 }
						} as unknown as ResizeObserverEntry
					],
					{} as ResizeObserver
				);
				vi.advanceTimersByTime(16);
			}
			expect(applySpy).not.toHaveBeenCalled();

			vi.advanceTimersByTime(150);
			expect(applySpy).toHaveBeenCalledTimes(1);
			expect(state.scale).toBeCloseTo(800 / 600, 2);

			// Pending timer is cancelled cleanly on unmount.
			applySpy.mockClear();
			liveW = 900;
			roCallbacks[0]?.(
				[
					{
						target: scroller,
						contentBoxSize: [{ inlineSize: 900, blockSize: 800 }],
						contentRect: { width: 900, height: 800 }
					} as unknown as ResizeObserverEntry
				],
				{} as ResizeObserver
			);
			offAttach?.();
			vi.advanceTimersByTime(200);
			expect(applySpy).not.toHaveBeenCalled();
		} finally {
			offAttach?.();
		}
	});
});
