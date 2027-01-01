// A diagram beside a text starts no larger than its own size, so its labels are not bigger than the
// text. What is too large for the frame is still shown whole, and full screen still fills the screen.
import { afterEach, expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import MermaidImagesHarness from './MermaidImagesHarness.test.svelte';

const win = window as unknown as { pele?: unknown };
const draw = (width: number, height: number) => {
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}"/></svg>`;
	win.pele = { render: () => ({ svg, width, height, type: 'flowchart' }) };
};
const host = (within: ParentNode = document) =>
	within.querySelector<SVGSVGElement>('svg[role="img"]')!;
const scale = (within?: ParentNode) =>
	new DOMMatrix(getComputedStyle(host(within)).transform).a || 1;
const button = (name: string) =>
	document.querySelector<HTMLElement>(`button[aria-label="${name}"]`)!;

afterEach(() => {
	delete win.pele;
});

test('a small diagram starts at its own size, and the fit button enlarges it', async () => {
	draw(100, 50);
	await render(MermaidImagesHarness, { chart: 'graph LR; A-->B' });
	await expect.poll(() => host()?.querySelector('rect')).toBeTruthy();
	expect(scale()).toBe(1);
	button('Zoom to fit').click();
	await expect.poll(() => scale()).toBeGreaterThan(1.5);
});

test('a large one is shown whole', async () => {
	draw(4000, 400);
	await render(MermaidImagesHarness, { chart: 'graph LR; A-->B' });
	await expect.poll(() => host()?.querySelector('rect')).toBeTruthy();
	expect(scale()).toBeLessThan(1);
});

test('full screen fills the screen', async () => {
	draw(100, 50);
	await render(MermaidImagesHarness, { chart: 'graph LR; A-->B' });
	await expect.poll(() => host()?.querySelector('rect')).toBeTruthy();
	button('Fullscreen').click();
	const dialog = () => document.querySelector('[role="dialog"]');
	await expect.poll(() => dialog() && host(dialog()!)?.querySelector('rect')).toBeTruthy();
	await expect.poll(() => scale(dialog()!)).toBeGreaterThan(1.5);
});
