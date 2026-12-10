import { createRawSnippet } from 'svelte';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { ResizableState } from './resizable.state.svelte.js';

const panelContent = createRawSnippet(() => ({ render: () => '<div></div>' }));

describe('ResizableState resize optimization', () => {
	const origRO = window.ResizeObserver;
	const origRaf = window.requestAnimationFrame;
	let roCb: ResizeObserverCallback | null = null;
	let rafQueue: FrameRequestCallback[] = [];

	beforeEach(() => {
		roCb = null;
		rafQueue = [];
		window.ResizeObserver = class {
			constructor(cb: ResizeObserverCallback) {
				roCb = cb;
			}
			observe() {}
			unobserve() {}
			disconnect() {}
		} as unknown as typeof ResizeObserver;
		window.requestAnimationFrame = ((cb: FrameRequestCallback) => {
			rafQueue.push(cb);
			return rafQueue.length;
		}) as typeof window.requestAnimationFrame;
	});

	afterEach(() => {
		window.ResizeObserver = origRO;
		window.requestAnimationFrame = origRaf;
	});

	test('percentage-only panels skip getBoundingClientRect and rAF on ResizeObserver', () => {
		let cleanup: (() => void) | undefined;
		const node = document.createElement('div');
		const rectSpy = vi
			.spyOn(node, 'getBoundingClientRect')
			.mockReturnValue(new DOMRect(0, 0, 800, 400));

		try {
			cleanup = $effect.root(() => {
				const state = new ResizableState({
					id: 'resizable-test-h',
					orientation: 'horizontal',
					collapsedPanels: [],
					panels: [
						{ id: 'a', content: panelContent, defaultSize: 30, minSize: 10 },
						{ id: 'b', content: panelContent, defaultSize: 70, minSize: 10 }
					]
				});
				return state.root(node);
			});
			rectSpy.mockClear();
			rafQueue.length = 0;

			for (const w of [820, 860, 900, 940]) {
				roCb?.(
					[
						{
							target: node,
							borderBoxSize: [{ inlineSize: w, blockSize: 400 }],
							contentRect: { width: w, height: 400 }
						} as unknown as ResizeObserverEntry
					],
					{} as ResizeObserver
				);
			}
			expect(rectSpy).not.toHaveBeenCalled();
			expect(rafQueue.length).toBe(0);
		} finally {
			cleanup?.();
			rectSpy.mockRestore();
		}
	});

	test('pixel collapsedSize panels ignore cross-axis resizes and coalesce main-axis bursts into one rAF', () => {
		let cleanup: (() => void) | undefined;
		const node = document.createElement('div');
		const rectSpy = vi
			.spyOn(node, 'getBoundingClientRect')
			.mockReturnValue(new DOMRect(0, 0, 800, 400));

		try {
			cleanup = $effect.root(() => {
				const state = new ResizableState({
					id: 'resizable-test-v',
					orientation: 'vertical',
					collapsedPanels: [],
					panels: [
						{
							id: 'a',
							content: panelContent,
							defaultSize: 30,
							collapsible: true,
							collapsedSize: '48px'
						},
						{ id: 'b', content: panelContent, defaultSize: 70 }
					]
				});
				return state.root(node);
			});
			rectSpy.mockClear();
			rafQueue.length = 0;

			// Establish baseline blockSize (400px), then change only inlineSize (horizontal sidebar collapse).
			roCb?.(
				[
					{
						target: node,
						borderBoxSize: [{ inlineSize: 800, blockSize: 400 }],
						contentRect: { width: 800, height: 400 }
					} as unknown as ResizeObserverEntry
				],
				{} as ResizeObserver
			);
			expect(rafQueue.length).toBe(1);
			rafQueue.shift()?.(16);
			rectSpy.mockClear();

			for (const w of [840, 880, 920]) {
				roCb?.(
					[
						{
							target: node,
							borderBoxSize: [{ inlineSize: w, blockSize: 400 }],
							contentRect: { width: w, height: 400 }
						} as unknown as ResizeObserverEntry
					],
					{} as ResizeObserver
				);
			}
			expect(rafQueue.length).toBe(0);
			expect(rectSpy).not.toHaveBeenCalled();

			// Multiple main-axis (height) updates in one frame coalesce into a single rAF.
			for (const h of [420, 440, 460]) {
				roCb?.(
					[
						{
							target: node,
							borderBoxSize: [{ inlineSize: 920, blockSize: h }],
							contentRect: { width: 920, height: h }
						} as unknown as ResizeObserverEntry
					],
					{} as ResizeObserver
				);
			}
			expect(rafQueue.length).toBe(1);
		} finally {
			cleanup?.();
			rectSpy.mockRestore();
		}
	});
});
