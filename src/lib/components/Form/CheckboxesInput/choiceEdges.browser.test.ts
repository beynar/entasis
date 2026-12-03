// The unchecked Checkbox box and the off Switch track are the only boundary of their control, so
// WCAG 1.4.11 asks 3:1 of their edge against every surface they sit on, light and dark. A lone
// Checkbox lines its box up with the field above it; option groups keep their inset rows.
import { describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { animationsSettled } from '$lib/testing/browser.test-helper.js';
import Harness from './ChoiceEdgeHarness.test.svelte';

const pixel = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext(
	'2d',
	{ willReadFrequently: true }
)!;
/** The sRGB pixel the layers paint, bottom first: alpha compositing as the page does it. */
const composite = (...layers: string[]) => {
	pixel.clearRect(0, 0, 1, 1);
	for (const layer of layers) {
		pixel.fillStyle = 'rgba(0,0,0,0)';
		pixel.fillStyle = layer;
		pixel.fillRect(0, 0, 1, 1);
	}
	return [...pixel.getImageData(0, 0, 1, 1).data.slice(0, 3)];
};
const linear = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const luminance = ([r, g, b]: number[]) =>
	0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
const contrast = (a: number[], b: number[]) => {
	const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (high + 0.05) / (low + 0.05);
};

/** The background layers under `element`, from the page down to it. */
const backgrounds = (element: Element) => {
	const layers: string[] = [];
	for (let node: Element | null = element; node; node = node.parentElement)
		layers.unshift(getComputedStyle(node).backgroundColor);
	return layers;
};
/** The colour of a 1px edge drawn over the element's own fill (`background-clip: border-box`). */
const edge = (element: Element) =>
	composite(...backgrounds(element), getComputedStyle(element).borderTopColor);
/** What the control sits on: the layers under its row, without the control's own fill. */
const backdrop = (element: Element) => composite(...backgrounds(element.parentElement!));

const surfaces = ['surface', 'raised', 'solid', 'soft', 'soft-primary'] as const;
const box = (name: string) =>
	page.getByRole('checkbox', { name, exact: true }).element().firstElementChild as HTMLElement;
const toggle = (name: string) =>
	page.getByRole('switch', { name, exact: true }).element() as HTMLElement;

describe.each(['light', 'dark'] as const)('control edges, %s', (scheme) => {
	test.each(surfaces)('an unchecked box and an off switch reach 3:1 on %s', async (surface) => {
		await render(Harness, { scheme });
		const track = box(`Box on ${surface}`);
		const off = toggle(`Switch on ${surface}`);
		const boxRatio = contrast(edge(track), backdrop(track.parentElement!));
		const switchRatio = contrast(edge(off), backdrop(off));
		expect(boxRatio).toBeGreaterThanOrEqual(3);
		expect(switchRatio).toBeGreaterThanOrEqual(3);
		// The two controls draw one edge: the same ink over their own fill.
		expect(getComputedStyle(off).borderTopColor).toBe(getComputedStyle(track).borderTopColor);
	});
});

test('the on switch keeps the selected fill as its edge', async () => {
	await render(Harness);
	const on = toggle('Switch on surface');
	on.click();
	await expect.poll(() => on.getAttribute('aria-checked')).toBe('true');
	await animationsSettled();
	const style = getComputedStyle(on);
	expect(style.borderTopColor).toBe(style.backgroundColor);
});

const rect = (element: Element) => element.getBoundingClientRect();
const fieldBox = (input: Element) => {
	let node: Element | null = input;
	while (node && getComputedStyle(node).borderTopWidth === '0px') node = node.parentElement;
	return node!;
};
const probe = (width: string) => {
	const element = Object.assign(document.createElement('div'), { style: `width: ${width}` });
	document.querySelector('[data-testid="form"]')!.append(element);
	const value = rect(element).width;
	element.remove();
	return value;
};

describe.each(['small', 'normal', 'large'] as const)('a lone Checkbox, %s', (size) => {
	test('lines its box up with the field above and starts its label one gap after it', async () => {
		await render(Harness, { size });
		const field = fieldBox(page.getByRole('textbox', { name: 'Email' }).element());
		const consent = page.getByRole('checkbox', { name: 'I accept the terms' }).element();
		const track = consent.firstElementChild!;
		const label = consent.querySelector('[id$="-item-label"]')!;
		expect(rect(track).left).toBe(rect(field).left);
		expect(rect(label).left - rect(track).right).toBeCloseTo(probe('var(--space-md)'), 1);
	});

	test('leaves the option rows of a group inset', async () => {
		await render(Harness, { size });
		const row = page.getByRole('checkbox', { name: 'News' }).element();
		const track = row.firstElementChild!;
		const label = row.querySelector('[id$="-item-label"]')!;
		expect(rect(track).left - rect(row).left).toBeCloseTo(probe('0.5rem'), 1);
		expect(rect(label).left - rect(row).left).toBeCloseTo(probe('var(--layout-space-xl)'), 1);
	});
});
