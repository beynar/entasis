// A diff rendered on the client gives each overflowing code column a name and a tab stop
// (axe: scrollable-region-focusable), even though @pierre/diffs fills its shadow root after the
// render call returns.
import { expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Harness from './DiffScrollHarness.test.svelte';

const regions = () =>
	[...document.querySelectorAll('diffs-container')].flatMap((host) => [
		...(host.shadowRoot?.querySelectorAll<HTMLElement>('code[role="region"]') ?? [])
	]);

test('an overflowing code column rendered on mount is a named, focusable region', async () => {
	render(Harness);
	await expect.poll(() => regions().length, { timeout: 4000 }).toBeGreaterThan(0);
	const [region] = regions();
	expect(region.getAttribute('tabindex')).toBe('0');
	expect(region.getAttribute('aria-label')).toBeTruthy();
});

test('horizontal resize reads contentBoxSize without clientWidth or documentElement getComputedStyle reads', async () => {
	render(Harness);
	await expect.poll(() => regions().length, { timeout: 4000 }).toBeGreaterThan(0);
	const root = document.querySelector<HTMLElement>('[data-slot="diff"]')!;
	const wrapper = root.parentElement as HTMLElement;
	await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

	const cwDesc = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth')!;
	const origGetComputedStyle = window.getComputedStyle.bind(window);
	let clientWidthReads = 0;
	let docFontSizeReads = 0;
	Object.defineProperty(root, 'clientWidth', {
		configurable: true,
		get() {
			clientWidthReads += 1;
			return cwDesc.get!.call(this);
		}
	});
	window.getComputedStyle = ((el: Element, pseudo?: string | null) => {
		if (el === document.documentElement) docFontSizeReads += 1;
		return origGetComputedStyle(el, pseudo);
	}) as typeof window.getComputedStyle;

	try {
		for (const w of [640, 720, 800, 880]) {
			wrapper.style.width = `${w}px`;
			await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
		}
		expect(clientWidthReads).toBe(0);
		expect(docFontSizeReads).toBe(0);
	} finally {
		window.getComputedStyle = origGetComputedStyle;
		delete (root as unknown as Record<string, unknown>).clientWidth;
	}
});
