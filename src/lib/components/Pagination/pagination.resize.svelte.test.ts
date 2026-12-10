import '@testing-library/jest-dom/vitest';
import { tick } from 'svelte';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { renderInTheme } from '$lib/components/Theme/renderInTheme.test-helper.js';
import Pagination from './Pagination.svelte';

describe('Pagination resize optimization', () => {
	const origRO = window.ResizeObserver;
	const origRaf = window.requestAnimationFrame;
	let observed: { target: Element; cb: ResizeObserverCallback }[] = [];
	let rafQueue: FrameRequestCallback[] = [];

	beforeEach(() => {
		observed = [];
		rafQueue = [];
		window.ResizeObserver = class {
			cb: ResizeObserverCallback;
			constructor(cb: ResizeObserverCallback) {
				this.cb = cb;
			}
			observe(el: Element) {
				observed.push({ target: el, cb: this.cb });
			}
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

	test('siblingCount={0} installs no fitPages ResizeObserver on the pagination list', async () => {
		renderInTheme(Pagination, { totalPages: 20, value: 10, siblingCount: 0 });
		await tick();
		const list = document.querySelector('nav ul')!;
		expect(observed.filter((o) => o.target === list)).toHaveLength(0);
	});

	test('growing host while unwrapped skips clientWidth/offsetTop reads and rAF scheduling', async () => {
		renderInTheme(Pagination, { totalPages: 20, value: 10, siblingCount: 1 });
		await tick();
		const list = document.querySelector<HTMLElement>('nav ul')!;
		const host = list.closest('nav')!.parentElement as HTMLElement;
		const fitObs = observed.find((o) => o.target === host);
		expect(fitObs).toBeDefined();

		const hostCwSpy = vi.spyOn(host, 'clientWidth', 'get').mockReturnValue(600);
		const firstChild = list.children[0] as HTMLElement;
		const offsetTopSpy = vi.spyOn(firstChild, 'offsetTop', 'get').mockReturnValue(0);
		rafQueue.length = 0;

		try {
			// Growing host width while not tight and list unchanged: zero rAFs, zero layout reads.
			for (const w of [640, 680, 720, 760]) {
				fitObs!.cb(
					[
						{
							target: host,
							contentBoxSize: [{ inlineSize: w, blockSize: 40 }],
							contentRect: { width: w, height: 40 }
						} as unknown as ResizeObserverEntry
					],
					{} as ResizeObserver
				);
			}
			expect(rafQueue.length).toBe(0);
			expect(hostCwSpy).not.toHaveBeenCalled();
			expect(offsetTopSpy).not.toHaveBeenCalled();

			// Shrinking schedules one coalesced rAF and still reads width from contentBoxSize.
			fitObs!.cb(
				[
					{
						target: host,
						contentBoxSize: [{ inlineSize: 300, blockSize: 40 }],
						contentRect: { width: 300, height: 40 }
					} as unknown as ResizeObserverEntry
				],
				{} as ResizeObserver
			);
			fitObs!.cb(
				[
					{
						target: host,
						contentBoxSize: [{ inlineSize: 280, blockSize: 40 }],
						contentRect: { width: 280, height: 40 }
					} as unknown as ResizeObserverEntry
				],
				{} as ResizeObserver
			);
			expect(rafQueue.length).toBe(1);
			rafQueue.shift()?.(16);
			expect(hostCwSpy).not.toHaveBeenCalled();
		} finally {
			hostCwSpy.mockRestore();
			offsetTopSpy.mockRestore();
		}
	});
});
