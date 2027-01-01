// A picture in place of the shape: its tones place the colors, it loads late, and it may never come.
import { afterEach, describe, expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Background from './Background.svelte';
import { soon } from './background.browser.test-helper.js';
import type { BackgroundProps, BackgroundTexture } from './background.props.js';
import { ENTRANCES } from './background.shader.js';

const TEXTURES: BackgroundTexture[] = [
	...(['grain', 'dither', 'halftone', 'thread', 'pixel', 'ribbed-glass', 'smoke', 'silk'] as const),
	...(['liquid-metal', 'hatching', 'chalk', 'linocut', 'pointillism', 'mosaic'] as const),
	...(['low-poly', 'wireframe'] as const)
];

/** A picture of two halves, left and right. */
const halves = (left: string, right: string, width = 120, height = 80) => {
	const canvas = document.createElement('canvas');
	[canvas.width, canvas.height] = [width, height];
	const context = canvas.getContext('2d')!;
	[left, right].forEach((color, side) => {
		context.fillStyle = color;
		context.fillRect((side * width) / 2, 0, width / 2, height);
	});
	return canvas.toDataURL();
};
const TONES = halves('#000', '#fff');

const root = () => document.querySelector<HTMLElement>('[data-slot="background"]')!;
const canvas = () => root().querySelector('canvas')!;
const drawn = () => soon(() => getComputedStyle(canvas()).opacity).toBe('1');
/** The color at a place of the box, from 0 to 1 both ways. */
const at = (x: number, y = 0.5) => {
	const { width, height } = canvas();
	const place = [Math.floor(x * width), Math.floor(y * height)] as const;
	return [
		...canvas()
			.getContext('2d')!
			.getImageData(...place, 1, 1).data
	].slice(0, 3);
};
const near = ([r, g, b]: number[], [R, G, B]: number[]) => Math.hypot(r - R, g - G, b - B) < 12;
const settings = (props: BackgroundProps): BackgroundProps => ({
	image: TONES,
	base: '#f0ece4',
	colors: ['#1030d0'],
	warp: 0,
	speed: 0,
	entrance: false,
	style: 'width: 240px; height: 160px',
	...props
});
const PAPER = [240, 236, 228];
const INK = [16, 48, 208];

afterEach(() => vi.restoreAllMocks());

describe('Background image', { timeout: 60_000 }, () => {
	test('its dark tones take the last color on a light base, its light ones on a dark base', async () => {
		const view = await render(Background, { props: settings({}) });
		await drawn();
		expect(root().dataset.shape).toBe('image');
		expect(near(at(0.2), INK)).toBe(true);
		expect(near(at(0.8), PAPER)).toBe(true);

		await view.rerender({ base: '#101010', colors: ['#ffd060'] });
		await soon(() => near(at(0.8), [255, 208, 96])).toBe(true);
		expect(near(at(0.2), [16, 16, 16])).toBe(true);

		// Its negative.
		await view.rerender({ amplitude: -0.5 });
		await soon(() => near(at(0.2), [255, 208, 96])).toBe(true);
	});

	test('the colors go from the base to the last one, those of the theme by their lightness', async () => {
		const greys = halves('#000', '#777');
		const colors = ['#f0c040', '#101010'];
		const view = await render(Background, { props: settings({ colors, softness: 0 }) });
		await drawn();
		expect(near(at(0.2), [16, 16, 16])).toBe(true);
		await view.rerender({ colors: [...colors].reverse() });
		await soon(() => near(at(0.2), [240, 192, 64])).toBe(true);

		const style =
			'width: 240px; height: 160px; --color-primary: #888; --color-neutral: #111; --color-danger: #aaa; --color-warning: #ccc';
		await view.rerender({ colors: undefined, image: greys, style });
		await soon(() => near(at(0.2), [17, 17, 17])).toBe(true);
	});

	test('keeps its own colors, all of it on the base with contain', async () => {
		const src = halves('#c02020', '#20a040', 80, 80);
		render(Background, {
			props: settings({ image: { src, ownColors: true, fit: 'contain' } })
		});
		await drawn();
		await soon(() => near(at(0.35), [192, 32, 32])).toBe(true);
		expect(near(at(0.65), [32, 160, 64])).toBe(true);
		// A square in a box of three to two leaves a sixth of it on each side.
		for (const x of [0.05, 0.95]) expect(near(at(x), PAPER)).toBe(true);
	});

	test.each(['#f0ece4', '#101010'])('a logo shows on %s, whatever its tone', async (base) => {
		const logo =
			'data:image/svg+xml,' +
			encodeURIComponent(
				'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>'
			);
		render(Background, { props: settings({ base, image: { src: logo, fit: 'contain' } }) });
		await drawn();
		await soon(() => near(at(0.5), INK)).toBe(true);
		expect(near(at(0.5), at(0.02))).toBe(false);
	});

	test.each(TEXTURES)('%s prints it, in the colors of the theme and in its own', async (type) => {
		const errors = vi.spyOn(console, 'error');
		const src = halves('#702010', '#fff');
		const view = await render(Background, { props: settings({ image: src, texture: type }) });
		await drawn();
		/** How far each half is from the base, on average. */
		const marked = (from: number) => {
			const { width, height } = canvas();
			const area = [Math.floor(from * width), 0, Math.floor(width * 0.4), height] as const;
			const { data } = canvas()
				.getContext('2d')!
				.getImageData(...area);
			let sum = 0;
			for (let i = 0; i < data.length; i += 4)
				sum += Math.hypot(data[i] - PAPER[0], data[i + 1] - PAPER[1], data[i + 2] - PAPER[2]);
			return sum / (data.length / 4);
		};
		await soon(() => marked(0)).toBeGreaterThan(10);
		expect(marked(0)).toBeGreaterThan(marked(0.6) * 1.5);

		await view.rerender({ image: { src, ownColors: true } });
		await soon(() => marked(0)).toBeGreaterThan(10);
		const { data } = canvas()
			.getContext('2d')!
			.getImageData(0, 0, canvas().width * 0.4, canvas().height);
		const sums = data.reduce((all, value, index) => ((all[index % 4] += value), all), [0, 0, 0, 0]);
		// Its own red, not the blue it was given.
		expect(sums[0]).toBeGreaterThan(sums[2]);
		expect(errors).not.toHaveBeenCalled();
	});

	test.each(ENTRANCES)('%s brings it in once it has loaded', async (type) => {
		render(Background, { props: settings({ entrance: { type, duration: 400 } }) });
		await soon(() => root().dataset.painted).toBe('true');
		await soon(() => near(at(0.2), INK)).toBe(true);
		expect(near(at(0.8), PAPER)).toBe(true);
	});

	test('comes in as it is asked to', async () => {
		const entrance = { type: 'draw' as const, duration: 12_000, easing: 'linear' as const };
		const image = halves('#000', '#000');
		render(Background, { props: settings({ entrance, image, colors: ['#1030d0'] }) });
		await soon(() => root().dataset.painted).toBe('true');
		// Drawn from the left: there is ink there long before there is any on the right.
		await soon(() => near(at(0.001), PAPER)).toBe(false);
		expect(near(at(0.5), PAPER)).toBe(true);
	});

	test('one that cannot be had is shown as it is, and the next one is drawn', async () => {
		const missing = '/no-such-picture.png';
		const view = await render(Background, { props: settings({ image: missing }) });
		await soon(() => root().querySelector('img')?.getAttribute('src')).toBe(missing);
		expect(root().querySelector('img')!.alt).toBe('');
		expect(root().dataset.painted).toBeUndefined();

		await view.rerender({ image: TONES });
		await soon(() => root().dataset.painted).toBe('true');
		await soon(() => root().querySelector('img')).toBeNull();
		expect(near(at(0.2), INK)).toBe(true);

		await view.rerender({ image: undefined, shape: 'orb', amplitude: 0 });
		await soon(() => root().dataset.shape).toBe('orb');
		await soon(() => near(at(0.5), INK)).toBe(true);
	});

	test('several share one, which goes with the last of them', async () => {
		const deleted = vi.spyOn(WebGL2RenderingContext.prototype, 'deleteTexture');
		const sent = vi.spyOn(WebGL2RenderingContext.prototype, 'texImage2D');
		const src = halves('#111', '#eee');
		const [first, second] = [
			await render(Background, { props: settings({ image: src }) }),
			await render(Background, { props: settings({ image: src, texture: 'grain' }) })
		];
		await soon(() => document.querySelectorAll('[data-painted]').length).toBe(2);
		expect(sent).toHaveBeenCalledTimes(1);

		await first.unmount();
		await new Promise((done) => setTimeout(done, 50));
		expect(deleted).not.toHaveBeenCalled();
		await second.unmount();
		await soon(() => deleted.mock.calls.length).toBe(1);
	});
});
