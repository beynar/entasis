// Background in real engines: every shape and texture draws, the colors are the theme's, and the
// drawing holds still when it should.
import { afterEach, describe, expect, test, vi } from 'vitest';
import { createRawSnippet } from 'svelte';
import { render } from 'vitest-browser-svelte';
import Background from './Background.svelte';
import { SHAPES } from './background.shader.js';
import type { BackgroundProps, BackgroundTexture } from './background.props.js';
import { soon } from './background.browser.test-helper.js';

const TEXTURES: BackgroundTexture[] = [
	'grain',
	'dither',
	'halftone',
	'thread',
	'pixel',
	'ribbed-glass',
	'smoke',
	'silk',
	'liquid-metal',
	'hatching',
	'chalk',
	'linocut',
	'pointillism',
	'mosaic',
	'low-poly',
	'wireframe'
];
const BASE = [10, 20, 30];
const SIZE = 'width: 240px; height: 160px';

const root = () => document.querySelector<HTMLElement>('[data-slot="background"]')!;
const canvas = () => root().querySelector('canvas')!;
const pixels = () => {
	const node = canvas();
	return node.getContext('2d')!.getImageData(0, 0, node.width, node.height).data;
};
/** The share of the pixels for which `is` holds, of their red, green, blue and alpha. */
const share = (is: (r: number, g: number, b: number, a: number) => boolean) => {
	const data = pixels();
	let count = 0;
	for (let i = 0; i < data.length; i += 4)
		if (is(data[i], data[i + 1], data[i + 2], data[i + 3])) count++;
	return count / (data.length / 4);
};
const far = ([r, g, b]: number[]) => share((R, G, B) => Math.hypot(R - r, G - g, B - b) > 60);

const settings = (props: BackgroundProps): BackgroundProps => ({
	base: `rgb(${BASE.join(' ')})`,
	colors: ['#1F4BFF', '#FFF0DC', '#FF8F2B', '#E8382C'],
	speed: 0,
	entrance: false,
	style: SIZE,
	...props
});
const drawn = () => soon(() => getComputedStyle(canvas()).opacity).toBe('1');
/** The largest difference between two pictures, on any channel. */
const difference = (a: Uint8ClampedArray, b: Uint8ClampedArray) =>
	a.reduce((most, value, index) => Math.max(most, Math.abs(value - b[index])), 0);
const frames = (ms: number) => new Promise((done) => setTimeout(done, ms));

afterEach(() => {
	document.documentElement.style.removeProperty('--color-primary');
	vi.restoreAllMocks();
});

describe('Background', () => {
	test.each(SHAPES)('the %s lays the colors down and leaves some of the base', async (shape) => {
		render(Background, { props: settings({ shape }) });

		await drawn();
		expect(far(BASE)).toBeGreaterThan(0.1);
		expect(far(BASE)).toBeLessThan(0.98);
	});

	test.each(TEXTURES)('%s draws, and changes with its scale and its strength', async (type) => {
		const errors = vi.spyOn(console, 'error');
		const view = await render(Background, { props: settings({ texture: type }) });

		await drawn();
		expect(far(BASE)).toBeGreaterThan(0.1);
		expect(root().dataset.texture).toBe(type);

		const usual = pixels();
		await view.rerender({ texture: { type, scale: 2 } });
		expect(pixels()).not.toEqual(usual);
		// Pixels have a size and nothing else.
		if (type !== 'pixel') {
			await view.rerender({ texture: { type, strength: 1 } });
			expect(pixels()).not.toEqual(usual);
		}
		expect(errors).not.toHaveBeenCalled();
	});

	test('a texture without strength is no texture, alone or over another', async () => {
		const view = await render(Background, { props: settings({ shape: 'orb', breadth: 0.2 }) });
		await drawn();

		for (const under of [undefined, 'grain', 'dither', 'smoke'] as const) {
			await view.rerender({ texture: under });
			const usual = pixels();
			for (const type of TEXTURES) {
				await view.rerender({ texture: [...(under ? [under] : []), { type, strength: 0 }] });
				expect(difference(pixels(), usual), `${type} over ${under}`).toBeLessThanOrEqual(3);
			}
		}
	});

	test.each(['dither', 'halftone'] as const)('%s leaves the base clean', async (type) => {
		await render(Background, { props: settings({ texture: { type, strength: 1 }, y: 1 }) });
		await drawn();

		const node = canvas();
		const { data } = node.getContext('2d')!.getImageData(0, 0, node.width, 16);
		for (let i = 0; i < data.length; i += 4)
			for (let k = 0; k < 3; k++) expect(Math.abs(data[i + k] - BASE[k])).toBeLessThanOrEqual(2);
	});

	test('free forms follow the settings of a shape too', async () => {
		const view = await render(Background, { props: settings({ shape: 'flow' }) });
		await drawn();
		const usual = pixels();
		for (const change of [{ angle: 90 }, { warp: 1 }, { amplitude: -0.5 }]) {
			await view.rerender({ angle: 0, warp: 0.2, amplitude: 0.5, ...change });
			expect(difference(pixels(), usual), JSON.stringify(change)).toBeGreaterThan(60);
		}
		// Below 0 they turn inside out, without a jump on the way.
		await view.rerender({ amplitude: -0.001 });
		const before = pixels();
		await view.rerender({ amplitude: 0.001 });
		expect(difference(pixels(), before)).toBeLessThan(16);
	});

	test('textures stack', async () => {
		const errors = vi.spyOn(console, 'error');
		const view = await render(Background, {
			props: settings({ texture: ['silk', 'ribbed-glass', 'dither', 'thread', 'grain'] })
		});

		await drawn();
		expect(root().dataset.texture).toBe('silk ribbed-glass dither thread grain');
		expect(far(BASE)).toBeGreaterThan(0.1);

		// Twice the same one is not an error either.
		await view.rerender({ texture: ['smoke', { type: 'smoke', scale: 0.5 }, 'grain', 'grain'] });
		expect(far(BASE)).toBeGreaterThan(0.1);
		expect(errors).not.toHaveBeenCalled();
	});

	test('the same settings draw the same picture, another seed another one', async () => {
		const view = await render(Background, { props: settings({ texture: 'smoke', seed: 7 }) });
		await drawn();
		const first = pixels();

		await view.rerender({ seed: 8 });
		expect(pixels()).not.toEqual(first);
		await view.rerender({ seed: 7 });
		expect(pixels()).toEqual(first);
	});

	test('the colors are read from where it is, and again when the theme changes', async () => {
		const green = () => share((r, g, b) => g > r + 60 && g > b + 60);
		document.documentElement.style.setProperty('--color-primary', 'rgb(255 0 255)');
		render(Background, { props: settings({ colors: ['primary'] }) });
		await drawn();
		expect(green()).toBe(0);

		document.documentElement.style.setProperty('--color-primary', 'rgb(0 220 0)');
		await soon(green).toBeGreaterThan(0.1);
	});

	test('a palette of its own part of the page is followed', async () => {
		const zone = document.createElement('div');
		zone.style.setProperty('--color-primary', 'rgb(255 0 255)');
		document.body.append(zone);
		const green = () => share((r, g, b) => g > r + 60 && g > b + 60);
		render(Background, { target: zone, props: settings({ colors: ['primary'] }) });
		await drawn();
		expect(green()).toBe(0);

		zone.style.setProperty('--color-primary', 'rgb(0 220 0)');
		await soon(green).toBeGreaterThan(0.1);
		// And one set on itself, by someone else than its props.
		root().style.setProperty('--color-primary', 'rgb(255 0 255)');
		await soon(green).toBe(0);
	});

	test('a translucent color lies on the base, a translucent base on the page', async () => {
		const view = await render(Background, {
			props: settings({ colors: ['rgb(255 0 0 / 0.5)'], breadth: 1.5, softness: 0 })
		});
		await drawn();
		expect(share((r, g, b, a) => a === 255)).toBe(1);
		// Half of the red, half of the base.
		expect(share((r) => Math.abs(r - 133) < 6)).toBeGreaterThan(0.2);

		await view.rerender({ base: 'rgb(0 0 255 / 0.5)' });
		await soon(() => share((r, g, b, a) => Math.abs(a - 128) < 4)).toBeGreaterThan(0.1);
		expect(getComputedStyle(root()).backgroundColor).toBe('rgba(0, 0, 0, 0)');
	});

	test('a transparent base shows what is behind it', async () => {
		render(Background, { props: settings({ base: 'transparent' }) });

		await drawn();
		expect(share((r, g, b, a) => a === 0)).toBeGreaterThan(0.1);
		expect(share((r, g, b, a) => a === 255)).toBeGreaterThan(0.1);
	});

	test('it moves, holds still while paused, and goes on from there', async () => {
		const view = await render(Background, { props: settings({ speed: 4 }) });
		await drawn();
		const first = pixels();
		await soon(() => pixels().some((value, index) => value !== first[index])).toBe(true);

		await view.rerender({ paused: true });
		const held = pixels();
		await frames(150);
		expect(pixels()).toEqual(held);

		await view.rerender({ paused: false });
		await soon(() => pixels().some((value, index) => value !== held[index])).toBe(true);
	});

	test('a change made while it stops shows', async () => {
		const view = await render(Background, { props: settings({ speed: 1 }) });
		await drawn();
		await frames(50);

		await view.rerender({ paused: true, colors: ['rgb(0 220 0)'] });
		await frames(100);
		expect(share((r, g, b) => g > r + 60 && g > b + 60)).toBeGreaterThan(0.1);
	});

	test('it comes in once, out of its base, and ends on its own picture', async () => {
		const view = await render(Background, { props: settings({}) });
		await drawn();
		const whole = pixels();
		view.unmount();

		const entrance = { duration: 400, easing: 'linear' } as const;
		// Read as it is painted: a poll comes late on a busy machine, with the entrance well on its way.
		let first: number | undefined;
		const seen = new MutationObserver(() => {
			if (root()?.dataset.painted) first ??= far(BASE);
		});
		seen.observe(document.body, {
			subtree: true,
			childList: true,
			attributeFilter: ['data-painted']
		});
		const again = await render(Background, { props: settings({ entrance }) });
		await soon(() => first).toBeLessThan(0.05);
		seen.disconnect();
		await soon(() => difference(pixels(), whole)).toBeLessThanOrEqual(2);

		// Another one does not bring it in again, once it is there.
		await new Promise((done) => setTimeout(done, 200));
		await again.rerender({ entrance: 'fade' });
		expect(difference(pixels(), whole)).toBeLessThanOrEqual(2);
	});

	test('it comes in unless it is told not to', async () => {
		const view = await render(Background, { props: settings({ entrance: undefined }) });
		await soon(() => root().dataset.painted).toBe('true');
		const start = pixels();
		await soon(() => far(BASE)).toBeGreaterThan(0.1);
		expect(difference(start, pixels())).toBeGreaterThan(60);
		view.unmount();

		render(Background, { props: settings({ entrance: false }) });
		await soon(() => root().dataset.painted).toBe('true');
		expect(far(BASE)).toBeGreaterThan(0.1);
	});

	test('paused, it does not come in: it is there', async () => {
		render(Background, { props: settings({ entrance: true, paused: true }) });
		await drawn();
		expect(far(BASE)).toBeGreaterThan(0.1);
	});

	test('where it cannot be drawn a gradient stands in, until it can', async () => {
		const lost = vi.spyOn(WebGL2RenderingContext.prototype, 'isContextLost').mockReturnValue(true);
		const view = await render(Background, { props: settings({ entrance: true }) });
		const under = () => {
			const node = canvas().previousElementSibling;
			return node ? getComputedStyle(node).backgroundImage : null;
		};
		await soon(under).toMatch(/^linear-gradient\(.*rgb\(31, 75, 255\)/);
		expect(root().dataset.painted).toBeUndefined();
		await view.rerender({ shape: 'orb' });
		expect(under()).toMatch(/^radial-gradient/);

		lost.mockRestore();
		await view.rerender({ seed: 2 });
		await drawn();
		await soon(under).toBeNull();
	});

	test('it stops drawing out of view and follows its box', async () => {
		const draw = vi.spyOn(CanvasRenderingContext2D.prototype, 'drawImage');
		await render(Background, { props: settings({ speed: 1 }) });
		await drawn();
		const ratio = () => canvas().width / root().clientWidth;
		const before = ratio();

		root().style.width = '320px';
		await soon(() => canvas().width).toBe(Math.round(320 * before));

		root().style.marginTop = '4000px';
		await frames(200);
		draw.mockClear();
		await frames(200);
		expect(draw).not.toHaveBeenCalled();
	});

	test('the content sits on it and gives it its size', async () => {
		render(Background, {
			props: {
				children: createRawSnippet(() => ({ render: () => '<p style="height: 90px">Hello</p>' }))
			}
		});

		await drawn();
		const text = document.querySelector('p')!;
		expect(root().clientHeight).toBeGreaterThanOrEqual(90);
		const box = text.getBoundingClientRect();
		expect(document.elementFromPoint(box.x + 10, box.y + 10)).toBe(text);
	});
});
