// A soft Card in real engines, light and dark. A neutral one inks its title and figures in the
// plain foreground, so they read darker than the `text-neutral/70` body copy instead of the grey
// `muted-readable` tone; coloured ones keep their tinted ink. And what a dashboard tile puts on a
// soft card stays visible on it: the hairline of outline Buttons and Chips, a Meter track, and a
// primary-muted tile on a neutral card all used to match the card's fill exactly (1.00:1).
import { describe, expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Harness from './CardSoftHarness.test.svelte';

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

const byTestId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
const card = () => document.querySelector<HTMLElement>('[data-slot="card"]')!;
/** The background layers under `element`, from the page down to it. */
const backgrounds = (element: Element) => {
	const layers: string[] = [];
	for (let node: Element | null = element; node; node = node.parentElement)
		layers.unshift(getComputedStyle(node).backgroundColor);
	return layers;
};
const fill = (element: Element) => composite(...backgrounds(element));
const ink = (element: Element) =>
	composite(...backgrounds(element), getComputedStyle(element).color);
const edge = (element: Element) =>
	composite(...backgrounds(element), getComputedStyle(element).borderTopColor);
/** A token resolved where `element` sits, as the colour it paints. */
const token = (element: Element, name: string) => {
	const probe = document.createElement('span');
	probe.style.color = `var(${name})`;
	element.append(probe);
	const value = getComputedStyle(probe).color;
	probe.remove();
	return value;
};

describe.each(['light', 'dark'] as const)('soft Card, %s', (scheme) => {
	test('a neutral one inks its title and figures in the plain foreground', async () => {
		await render(Harness, { scheme });
		const neutral = token(byTestId('page'), '--color-neutral');
		expect(getComputedStyle(byTestId('title')).color).toBe(neutral);
		expect(getComputedStyle(byTestId('heading')).color).toBe(neutral);
		// Title and figures now out-contrast the secondary body copy; the description is that copy.
		const surface = fill(card());
		const title = contrast(ink(byTestId('title')), surface);
		const body = contrast(ink(byTestId('body')), surface);
		expect(title).toBeGreaterThan(body * 1.5);
		expect(getComputedStyle(byTestId('description')).color).toBe(
			getComputedStyle(byTestId('body')).color
		);
	});

	test('a coloured one keeps its tinted fill and ink', async () => {
		await render(Harness, { scheme, color: 'primary' });
		const root = card();
		expect(getComputedStyle(root).backgroundColor).toBe(token(root, '--color-primary-muted'));
		expect(getComputedStyle(byTestId('title')).color).toBe(
			token(root, '--color-primary-muted-readable')
		);
	});

	test.each(['neutral', 'primary'] as const)(
		'outline edges and a Meter track stand off a %s soft card',
		async (color) => {
			await render(Harness, { scheme, color });
			const surface = fill(card());
			const button = byTestId('button').firstElementChild!;
			const chip = byTestId('chip').firstElementChild!;
			const track = byTestId('meter').querySelector('[class*="bg-neutral-muted"]')!;
			// They matched the card's fill (1.00:1); now they clear the hairline's weight on the
			// light page (1.14:1).
			expect(contrast(edge(button), surface)).toBeGreaterThanOrEqual(1.12);
			expect(contrast(edge(chip), surface)).toBeGreaterThanOrEqual(1.12);
			expect(contrast(fill(track), surface)).toBeGreaterThanOrEqual(1.05);
		}
	);

	test('a primary-muted tile stays visible on a neutral soft card, which stays off the page', async () => {
		await render(Harness, { scheme });
		const surface = fill(card());
		expect(contrast(fill(byTestId('tile')), surface)).toBeGreaterThanOrEqual(1.05);
		expect(contrast(surface, fill(byTestId('page')))).toBeGreaterThanOrEqual(1.05);
	});
});
