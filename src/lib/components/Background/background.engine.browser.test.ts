// The engine without a component: what it does when WebGL is missing, lost, or asked for a lot. Each
// test gets a copy of the module, since a page has one context for good.
import { afterEach, describe, expect, test, vi } from 'vitest';
import type { BackgroundFrame, BackgroundInputs } from './background.engine.js';
import { toStop } from './background.color.js';
import type { BackgroundPull } from './background.pointer.js';
import type { BackgroundTexture } from './background.props.js';
import { ENTRANCES, ORIGINS, SHAPES, type ShaderLayer } from './background.shader.js';
import { soon } from './background.browser.test-helper.js';

let copies = 0;
const load = (): Promise<typeof import('./background.engine.js')> =>
	import(/* @vite-ignore */ `./background.engine.ts?copy=${++copies}`);

const look: Omit<BackgroundFrame, 'width' | 'height' | 'ratio' | 'time'> = {
	shape: 'wave',
	scale: 1,
	amplitude: 0.5,
	breadth: 0.6,
	softness: 1,
	tail: 0.5,
	warp: 0.2,
	angle: 0,
	x: 0.5,
	y: 0.5,
	seed: 1,
	stops: [toStop([0, 0, 0, 1]), toStop([255, 255, 255, 1]), toStop([0, 0, 0, 1])],
	layers: []
};
const getContext = HTMLCanvasElement.prototype.getContext;
/** Follows the WebGL contexts that are asked for; `refuse` gives none. */
const watchContexts = (refuse = false) => {
	const contexts: WebGL2RenderingContext[] = [];
	vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
		this: HTMLCanvasElement,
		...args: unknown[]
	) {
		if (args[0] === 'webgl2' && refuse) return null;
		const context = (getContext as (...args: unknown[]) => RenderingContext).apply(this, args);
		if (args[0] === 'webgl2') contexts.push(context as WebGL2RenderingContext);
		return context;
	} as typeof getContext);
	return contexts;
};
const frames = (ms: number) => new Promise((done) => setTimeout(done, ms));

const mount = async (inputs: Partial<BackgroundInputs> = {}) => {
	const box = document.createElement('div');
	box.style.cssText = 'width: 200px; height: 120px';
	const canvas = box.appendChild(document.createElement('canvas'));
	document.body.append(box);
	const { createBackgroundEngine } = await load();
	const onPaint = vi.fn();
	const engine = createBackgroundEngine(canvas, () => ({
		...look,
		speed: 1,
		still: false,
		onPaint,
		...inputs
	}));
	const picture = () =>
		canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
	return { engine, canvas, onPaint, picture };
};

/** Paints single pictures, and gives their pixels. */
const draw = async () => {
	const { paintBackground } = await load();
	const target = document.createElement('canvas').getContext('2d', {
		willReadFrequently: true
	})!;
	return (frame: Partial<BackgroundFrame>) => {
		const box = { width: 300, height: 200, ratio: 1, time: 0 };
		paintBackground(target, { ...look, ...box, ...frame });
		const { width, height } = target.canvas;
		return { data: target.getImageData(0, 0, width, height).data, width };
	};
};

afterEach(() => {
	vi.restoreAllMocks();
	document.body.replaceChildren();
});

// Many of these draw dozens of pictures, which is slow where the processor stands in for the GPU.
describe('Background engine', { timeout: 60_000 }, () => {
	test('without WebGL it says so once, and does not try again each frame', async () => {
		watchContexts(true);
		const { engine, onPaint } = await mount();

		await soon(() => onPaint.mock.calls.length).toBeGreaterThan(0);
		expect(onPaint).toHaveBeenLastCalledWith(false);
		await frames(100);
		onPaint.mockClear();
		await frames(200);
		expect(onPaint).not.toHaveBeenCalled();
		engine.destroy();
	});

	test('a lost context leaves the picture, and it moves again once it is back', async () => {
		const contexts = watchContexts();
		const { engine, onPaint, picture } = await mount({ speed: 4 });
		await soon(() => onPaint.mock.calls.length).toBeGreaterThan(1);
		const extension = contexts[0].getExtension('WEBGL_lose_context')!;

		extension.loseContext();
		await frames(100);
		const held = picture();
		expect(held.some((value, index) => index % 4 !== 3 && value > 128)).toBe(true);
		onPaint.mockClear();
		await frames(150);
		expect(onPaint).not.toHaveBeenCalled();

		extension.restoreContext();
		await soon(() => onPaint.mock.calls.length).toBeGreaterThan(1);
		expect(onPaint).not.toHaveBeenCalledWith(false);
		expect(picture().some((value, index) => value !== held[index])).toBe(true);
		expect(contexts).toHaveLength(1);
		engine.destroy();
	});

	describe('liquid metal', () => {
		const metal = { type: 'liquid-metal' as const, scale: 1, strength: 0.6, angle: 0 };

		test.each([
			['orb', 1],
			['spiral', 1],
			['ring', 1],
			['wave', 1],
			['wave', 2],
			['orb', 2]
		] as const)('it reflects the %s without a seam, poured %i time(s)', async (shape, times) => {
			const picture = await draw();
			const layers = [metal, { ...metal, scale: 0.6, strength: 0.5 }].slice(0, times);
			/** The largest step from one pixel to the next one. */
			const step = (ratio: number) => {
				const { data, width } = picture({ shape, layers, ratio });
				let most = 0;
				for (let i = 0; i < data.length - 4; i += 4)
					if ((i / 4 + 1) % width) most = Math.max(most, Math.abs(data[i] - data[i + 4]));
				return most;
			};
			// Seen closer, a blend gets softer from one pixel to the next. A seam does not.
			expect(step(6)).toBeLessThan(0.7 * step(2));
		});

		test('its dots grow and shrink as it moves, none pops', async () => {
			const picture = await draw();
			const layers = [metal, { type: 'halftone' as const, scale: 1, strength: 0.5, angle: 0 }];
			for (let time = 40; time < 80; time += 1.45) {
				const at = (time: number) => picture({ shape: 'flow', layers, time }).data;
				const [before, after] = [at(time), at(time + 0.0002)];
				const changed = before.filter((value, index) => Math.abs(value - after[index]) > 60);
				expect(changed.length, `at ${time}`).toBeLessThan(5);
			}
		});
	});

	const COLORS = [
		[17, 17, 19],
		[95, 98, 239],
		[250, 250, 250],
		[245, 158, 11],
		[220, 38, 38],
		[17, 17, 19]
	].map(([r, g, b]) => toStop([r, g, b, 1]));

	test.each([
		['grain', 1],
		['dither', 1],
		['halftone', 3],
		['thread', 1],
		['pixel', 1]
	] as const)('hardly any metal hardly changes the %s', async (type, scale) => {
		const picture = await draw();
		const usual = { type, scale, strength: 0.5, angle: 0 };
		const hint = { type: 'liquid-metal' as const, scale: 1, strength: 0.000001, angle: 0 };
		for (const shape of ['wave', 'ring', 'orb', 'spiral', 'flow'] as const) {
			const look = { shape, stops: COLORS, breadth: 0.2 };
			const without = picture({ ...look, layers: [usual] }).data;
			const { data } = picture({ ...look, layers: [usual, hint] });
			const changed = data.filter((value, index) => Math.abs(value - without[index]) > 6);
			expect(changed.length, shape).toBeLessThan(30);
		}
	});

	test.each([0.5, 1.5])('pixels of size %s have one color each, and clean edges', async (scale) => {
		const picture = await draw();
		const layers = [{ type: 'pixel' as const, scale, strength: 0.5, angle: 0 }];
		const { data, width } = picture({ stops: COLORS, softness: 0, layers });
		// An odd size: where two of them meet there is no pair of points in the same one.
		const cell = Math.round(18 * scale);
		let most = 0;
		for (let i = 0; i < data.length; i++) {
			const [x, y] = [(i >> 2) % width, Math.floor((i >> 2) / width)];
			const corner = (y - (y % cell)) * width + x - (x % cell);
			most = Math.max(most, Math.abs(data[i] - data[corner * 4 + (i % 4)]));
		}
		expect(most).toBeLessThanOrEqual(3);
	});

	describe.each([
		'hatching',
		'chalk',
		'linocut',
		'pointillism',
		'mosaic',
		'low-poly',
		'wireframe'
	] as const)('%s', (type) => {
		const layers = [{ type, scale: 1, strength: 0.6, angle: 0 }];
		const paper = toStop([240, 238, 232, 1]);
		const ink = toStop([30, 60, 200, 1]);
		const box = { width: 240, height: 160, stops: [paper, ink, paper], layers };
		/** How far each pixel is from the paper. */
		const inked = (data: Uint8ClampedArray) =>
			Array.from({ length: data.length / 4 }, (_, at) => Math.abs(data[at * 4] - 240));

		test('marks the band and leaves the base clean', async () => {
			const picture = await draw();
			const band = { ...box, amplitude: 0, warp: 0, breadth: 0.3, tail: 0 };
			const { data, width } = picture(band);
			const marks = inked(data);
			const rows = (from: number, to: number) => marks.slice(from * width, to * width);
			expect(rows(72, 88).some((far) => far > 120)).toBe(true);
			// Far from the band there is next to nothing.
			const far = rows(0, 24);
			expect(far.reduce((sum, value) => sum + value, 0) / far.length).toBeLessThan(12);
		});

		test('comes in from the bare base and ends on the picture itself', async () => {
			const picture = await draw();
			for (const [kind, shape] of [
				['draw', 'wave'],
				['grow', 'orb'],
				['fade', 'flow']
			] as const) {
				const at = (progress: number) =>
					picture({ ...box, shape, entering: { type: kind, from: 'start', progress } }).data;
				expect(inked(at(0)).filter((far) => far > 6).length, shape).toBe(0);
				const [end, whole] = [at(1), picture({ ...box, shape }).data];
				expect(end.filter((value, index) => Math.abs(value - whole[index]) > 3).length).toBe(0);
			}
		});

		test('fades with its strength', async () => {
			const picture = await draw();
			const clean = picture({ ...box, layers: [] }).data;
			const faint = picture({ ...box, layers: [{ ...layers[0], strength: 1e-6 }] }).data;
			expect(faint.filter((value, index) => Math.abs(value - clean[index]) > 4).length).toBe(0);
		});
	});

	describe('two textures', () => {
		const apart = (a: Uint8ClampedArray, b: Uint8ClampedArray) =>
			a.reduce((sum, value, index) => sum + Math.abs(value - b[index]), 0) / a.length;
		const layer = (type: BackgroundTexture, strength = 0.5): ShaderLayer => ({
			type,
			scale: 1,
			strength,
			angle: 0
		});

		// One pair for each way they meet.
		test.each<[BackgroundTexture, BackgroundTexture]>([
			['grain', 'wireframe'],
			['pixel', 'wireframe'],
			['hatching', 'wireframe'],
			['grain', 'halftone'],
			['hatching', 'chalk'],
			['halftone', 'linocut'],
			['dither', 'halftone'],
			['pixel', 'mosaic'],
			['pixel', 'low-poly'],
			['halftone', 'silk'],
			['thread', 'pixel']
		])('%s under %s: both show, even faint', async (under, over) => {
			const paint = await draw();
			for (const strength of [0.2, 0.5]) {
				const [first, second] = [layer(under, strength), layer(over, strength)];
				const both = paint({ layers: [first, second] }).data;
				expect(apart(both, paint({ layers: [first] }).data)).toBeGreaterThan(1);
				expect(apart(both, paint({ layers: [second] }).data)).toBeGreaterThan(1);
			}
		});

		test.each(['wireframe', 'thread'] as const)(
			'%s ends with the shape, alone or over another',
			async (lines) => {
				const paint = await draw();
				const band = { amplitude: 0, warp: 0, breadth: 0.3, tail: 0 };
				for (const under of [[], [layer('pixel')], [layer('hatching')], [layer('dither')]]) {
					const [bare, net] = [under, [...under, layer(lines)]].map(
						(layers) => paint({ ...band, layers }).data
					);
					const row = 300 * 4;
					const [far, inside] = [
						[0, 40],
						[90, 110]
					].map(([from, to]) =>
						apart(net.slice(from * row, to * row), bare.slice(from * row, to * row))
					);
					expect(far).toBeLessThan(0.05);
					expect(inside).toBeGreaterThan(2);
				}
			}
		);

		test('the last one is on top', async () => {
			const paint = await draw();
			// How many rows of a square are all of one color, over squares of the default size.
			const flat = (layers: ShaderLayer[]) => {
				const { data, width } = paint({ layers });
				let same = 0;
				for (let y = 1; y < 200; y++)
					for (let x = 0; x < width; x++)
						if (data[(y * width + x) * 4] === data[((y - 1) * width + x) * 4]) same++;
				return same / (width * 199);
			};
			const [silk, pixel] = [layer('silk', 1), layer('pixel', 1)];
			expect(flat([silk, pixel])).toBeGreaterThan(flat([pixel, silk]) + 0.1);
		});

		test('a faint print is made of fine marks, not of a haze', async () => {
			const paint = await draw();
			const { data } = paint({ layers: [layer('hatching', 0.2)] });
			const tones = data.filter((_, index) => index % 4 === 0);
			expect(Math.max(...tones)).toBeGreaterThan(200);
			expect(tones.filter((tone) => tone < 10).length / tones.length).toBeGreaterThan(0.4);
		});
	});

	describe('an entrance', () => {
		const share = (data: Uint8ClampedArray) =>
			data.filter((value, index) => index % 4 === 0 && Math.abs(value - 17) > 40).length /
			(data.length / 4);

		test.each(SHAPES)('brings the %s from the bare base to the whole picture', async (shape) => {
			const picture = await draw();
			for (const type of ENTRANCES)
				for (const texture of [undefined, 'halftone', 'silk', 'liquid-metal'] as const) {
					const layers = texture ? [{ type: texture, scale: 1, strength: 0.5, angle: 0 }] : [];
					// Only what is drawn starts somewhere.
					for (const from of type === 'draw' ? ORIGINS : ORIGINS.slice(0, 1)) {
						const at = (progress: number) =>
							picture({ shape, stops: COLORS, layers, entering: { type, from, progress } }).data;
						const name = `${type} ${from} ${texture}`;
						expect(share(at(0)), name).toBe(0);
						const [half, near] = [share(at(0.45)), share(at(0.95))];
						expect(half, name).toBeGreaterThan(0);
						expect(near, name).toBeGreaterThan(half * 0.9);
						// It ends on the picture itself: nothing jumps into place.
						const whole = picture({ shape, stops: COLORS, layers }).data;
						const end = at(1);
						const changed = end.filter((value, index) => Math.abs(value - whole[index]) > 3);
						expect(changed.length, name).toBe(0);
					}
				}
		});

		test.each(SHAPES)('starts from the bare base wherever the %s is', async (shape) => {
			const picture = await draw();
			const places = [
				[0.85, 0.5, 0],
				[0.1, 0.9, 0.6],
				[1, 0, 2.5],
				[0.2, 0.3, -1.57]
			];
			for (const type of ENTRANCES)
				// Only one that is drawn starts somewhere.
				for (const from of type === 'draw' ? ORIGINS : (['start'] as const))
					for (const texture of ['', 'ribbed-glass', 'smoke'] as const)
						for (const [x, y, angle] of texture ? places.slice(0, 1) : places) {
							const layers = texture ? [{ type: texture, scale: 1, strength: 1, angle: 0 }] : [];
							const place = { width: 150, height: 100, shape, stops: COLORS, layers, x, y, angle };
							const at = (progress: number) =>
								picture({ ...place, entering: { type, from, progress } }).data;
							const name = [shape, type, from, x, y, angle, texture].join(' ');
							expect(share(at(0)), name).toBe(0);
							const [whole, end] = [picture(place).data, at(1)];
							const changed = end.filter((value, index) => Math.abs(value - whole[index]) > 3);
							expect(changed.length, name).toBe(0);
						}
		});

		test('plays once at the pace of the screen, then a still one rests', async () => {
			const entrance = {
				type: 'draw' as const,
				from: 'start' as const,
				duration: 200,
				delay: 50,
				easing: (share: number) => share
			};
			const { engine, onPaint, picture } = await mount({ entrance, speed: 0 });
			await soon(() => onPaint.mock.calls.length).toBeGreaterThan(0);
			expect(picture().every((value, index) => index % 4 === 3 || value < 3)).toBe(true);
			await soon(() => picture().some((value) => value > 128 && value < 250)).toBe(true);
			await frames(500);
			onPaint.mockClear();
			const there = picture();
			await frames(150);
			expect(onPaint).not.toHaveBeenCalled();

			// Asked again, it is there and does not start over.
			engine.sync();
			expect(picture()).toEqual(there);
			engine.destroy();
		});

		test('waits until there is something of it to see', async () => {
			const easing = vi.fn((share: number) => share);
			const entrance = { type: 'grow' as const, from: 'start' as const, duration: 2000, delay: 0 };
			const { engine, canvas } = await mount({ entrance: { ...entrance, easing } });
			const box = canvas.parentElement!;
			box.style.marginTop = `${window.innerHeight * 2}px`;
			const progress = () => Math.max(0, ...easing.mock.calls.map(([share]) => share));
			await frames(300);
			expect(progress()).toBe(0);

			box.scrollIntoView();
			await soon(progress).toBeGreaterThan(0);
			engine.destroy();
		});

		test.each([
			['scrolls in a small box', 480, 'height: 120px; overflow: auto'],
			['is cropped', 480, 'height: 20px; overflow: hidden'],
			['shows through a path', 480, 'clip-path: inset(0 0 95% 0)'],
			['is cropped for the most part', 480, 'height: 520px; padding-top: 420px; overflow: hidden'],
			['is contained', 480, 'height: 40px; contain: paint'],
			['is much taller than the screen', 60_000, '']
		])('comes in where it %s', async (_, height, style) => {
			const easing = vi.fn((share: number) => share);
			const entrance = { type: 'fade' as const, from: 'start' as const, duration: 2000, delay: 0 };
			const { engine, canvas } = await mount({ entrance: { ...entrance, easing } });
			const box = canvas.parentElement!;
			box.style.height = `${height}px`;
			const around = document.body.appendChild(document.createElement('div'));
			around.style.cssText = `margin: ${window.innerHeight * 2}px 0; ${style}`;
			around.append(box);
			window.scrollTo(0, 0);
			const progress = () => Math.max(0, ...easing.mock.calls.map(([share]) => share));
			await frames(300);
			expect(progress()).toBe(0);

			// A little of it first, as when a page is scrolled.
			window.scrollBy(0, around.getBoundingClientRect().top - window.innerHeight + 2);
			await frames(100);
			window.scrollBy(0, window.innerHeight * 0.7);
			await soon(progress).toBeGreaterThan(0);
			engine.destroy();
			around.remove();
		});

		test.each([
			['above the page', 'position: absolute; top: -400px', ''],
			['in a corner of the page', 'position: absolute; top: -260px; left: -110px', ''],
			['below a page that does not scroll', 'position: absolute; bottom: -400px', 'hidden'],
			['on a screen it is fixed to', 'position: fixed; bottom: -400px', '']
		])('comes in where the rest of it stays %s', async (_, style, overflow) => {
			const easing = vi.fn((share: number) => share);
			const entrance = { type: 'fade' as const, from: 'start' as const, duration: 2000, delay: 0 };
			window.scrollTo(0, 0);
			document.body.style.overflow = overflow;
			const { engine, canvas } = await mount({ entrance: { ...entrance, easing } });
			canvas.parentElement!.style.cssText = `width: 200px; height: 480px; ${style}`;
			await soon(() => easing.mock.calls.some(([share]) => share > 0)).toBe(true);
			engine.destroy();
			document.body.style.overflow = '';
		});

		test.each([
			['the page', ''],
			['a panel', 'height: 100vh; overflow: auto']
		])('waits while only a little of it shows at the end of %s', async (_, style) => {
			const easing = vi.fn((share: number) => share);
			const entrance = { type: 'fade' as const, from: 'start' as const, duration: 2000, delay: 0 };
			window.scrollTo(0, 0);
			const { engine, canvas } = await mount({ entrance: { ...entrance, easing } });
			const box = canvas.parentElement!;
			const panel = document.body.appendChild(document.createElement('div'));
			panel.style.cssText = `position: absolute; inset: 0; ${style}`;
			const card = panel.appendChild(document.createElement('div'));
			card.style.cssText = `margin-top: ${window.innerHeight - 40}px; overflow: hidden`;
			box.style.height = '480px';
			card.append(box);
			await frames(400);
			expect(easing.mock.calls.every(([share]) => share === 0)).toBe(true);
			box.scrollIntoView();
			await soon(() => easing.mock.calls.some(([share]) => share > 0)).toBe(true);
			engine.destroy();
			panel.remove();
		});

		test('is skipped where nothing should move, for good', async () => {
			const easing = vi.fn((share: number) => share);
			const entrance = { type: 'fade' as const, from: 'start' as const, duration: 100, delay: 0 };
			const inputs = { entrance: { ...entrance, easing }, still: true };
			const { engine, onPaint, picture } = await mount(inputs);
			await soon(() => onPaint.mock.calls.length).toBeGreaterThan(0);
			expect(picture().some((value, index) => index % 4 !== 3 && value > 128)).toBe(true);

			inputs.still = false;
			engine.sync();
			await frames(100);
			expect(easing).not.toHaveBeenCalled();
			engine.destroy();
		});
	});

	describe('a pointer', () => {
		const at = async (x: number, y: number, pointer?: BackgroundPull) => {
			const picture = await draw();
			const pull = pointer && { ...pointer, radius: 60, strength: 0.5 };
			const { data, width } = picture({ softness: 0, pull });
			return data[(y * width + x) * 4];
		};

		test('carries what is under it, and leaves the rest', async () => {
			const pointer = { x: 150, y: 100, dragX: 0, dragY: 0, amount: 1 };
			const picture = await draw();
			const rest = picture({}).data;
			const far = (y: number, x: number) => (y * 300 + x) * 4;
			for (const type of ['', 'silk', 'halftone', 'ribbed-glass', 'pixel'] as const) {
				const layers = type ? [{ type, scale: 1, strength: 0.5, angle: 0 }] : [];
				const alone = picture({ layers }).data;
				const pulled = picture({
					layers,
					pull: { ...pointer, dragY: 24, radius: 50, strength: 0.5 }
				}).data;
				const changed = alone.filter((value, index) => Math.abs(value - pulled[index]) > 8).length;
				expect(changed, type).toBeGreaterThan(200);
				expect(pulled[far(5, 5)], type).toBe(alone[far(5, 5)]);
			}
			// None at all is the picture itself.
			expect(picture({ pull: { ...pointer, amount: 0, radius: 50, strength: 1 } }).data).toEqual(
				rest
			);
			expect(await at(5, 5, pointer)).toBe(await at(5, 5));
		});

		const pointer = { scale: 1, strength: 0.5 };
		const over = (canvas: HTMLCanvasElement, type: string, x: number, y: number) => {
			const { left, top } = canvas.parentElement!.getBoundingClientRect();
			const [clientX, clientY] = [left + x, top + y];
			if (type.startsWith('touch')) {
				const touch = new Touch({ identifier: 1, target: canvas, clientX, clientY });
				const touches = type === 'touchend' ? [] : [touch];
				window.dispatchEvent(new TouchEvent(type, { touches }));
			} else
				window.dispatchEvent(new PointerEvent(type, { clientX, clientY, pointerType: 'mouse' }));
		};

		// WebKit on a computer makes no touches.
		const fingers = (() => {
			try {
				return !!new Touch({ identifier: 1, target: document.body });
			} catch {
				return false;
			}
		})();
		test.each([
			['mouse', 'pointermove', 'pointermove'],
			...(fingers ? [['finger', 'touchmove', 'touchend']] : [])
		])('a %s moves a still one, which comes back to rest', async (_, moves, leaves) => {
			const { engine, canvas, onPaint, picture } = await mount({ speed: 0, pointer });
			await soon(() => onPaint.mock.calls.length).toBeGreaterThan(0);
			await frames(100);
			const rest = picture();
			const apart = () => {
				const now = picture();
				return rest.filter((value, index) => Math.abs(value - now[index]) > 8).length;
			};
			const rests = () =>
				soon(async () => {
					onPaint.mockClear();
					await frames(150);
					return onPaint.mock.calls.length;
				}).toBe(0);
			for (let y = 20; y <= 60; y += 5) {
				over(canvas, moves, 100, y);
				await frames(16);
			}
			await soon(apart).toBeGreaterThan(100);
			// It rests under a pointer that does.
			await rests();

			over(canvas, leaves, -500, -500);
			await soon(apart).toBe(0);
			await rests();
			engine.destroy();
			onPaint.mockClear();
			over(canvas, moves, 100, 60);
			await frames(50);
			expect(onPaint).not.toHaveBeenCalled();
		});

		test('nothing follows it while it is held, or unless it is asked to', async () => {
			for (const inputs of [{ speed: 0 }, { speed: 1, still: true, pointer }]) {
				const { engine, canvas, onPaint } = await mount(inputs);
				await soon(() => onPaint.mock.calls.length).toBeGreaterThan(0);
				await frames(100);
				onPaint.mockClear();
				over(canvas, 'pointermove', 100, 60);
				await frames(100);
				expect(onPaint).not.toHaveBeenCalled();
				engine.destroy();
			}
		});
	});

	test('its textures rise over a picture that has none, once', async () => {
		const layers = [{ type: 'halftone' as const, scale: 1, strength: 0.6, angle: 0 }];
		const plain = await mount({ speed: 0 });
		const rising = await mount({ speed: 0, layers, rises: true });
		const there = await mount({ speed: 0, layers });
		const apart = (a: Uint8ClampedArray, b: Uint8ClampedArray) =>
			a.filter((value, index) => Math.abs(value - b[index]) > 3).length;
		await soon(() => there.onPaint.mock.calls.length).toBeGreaterThan(0);
		await soon(() => rising.onPaint.mock.calls.length).toBeGreaterThan(0);
		await soon(() => plain.onPaint.mock.calls.length).toBeGreaterThan(0);
		expect(apart(there.picture(), plain.picture())).toBeGreaterThan(1000);

		await soon(() => apart(rising.picture(), there.picture())).toBe(0);
		await frames(150);
		rising.onPaint.mockClear();
		await frames(150);
		expect(rising.onPaint).not.toHaveBeenCalled();
		for (const { engine } of [plain, rising, there]) engine.destroy();
	});

	test('the shared canvas holds what is drawn, not every shape at once', async () => {
		const contexts = watchContexts();
		const { paintBackground } = await load();
		const target = document.createElement('canvas').getContext('2d')!;
		const area = () => contexts[0].canvas.width * contexts[0].canvas.height;

		expect(paintBackground(target, { ...look, width: 4096, height: 700, ratio: 1, time: 0 })).toBe(
			true
		);
		expect(paintBackground(target, { ...look, width: 700, height: 4096, ratio: 1, time: 0 })).toBe(
			true
		);
		expect(area()).toBe(4096 * 700);
		expect(paintBackground(target, { ...look, width: 800, height: 600, ratio: 1, time: 0 })).toBe(
			true
		);
		expect([target.canvas.width, target.canvas.height]).toEqual([800, 600]);
	});

	test('the memory goes with the last background', async () => {
		const contexts = watchContexts();
		const { engine, onPaint } = await mount();
		await soon(() => onPaint.mock.calls.length).toBeGreaterThan(0);
		expect(contexts[0].canvas.width).toBeGreaterThan(1);

		engine.destroy();
		expect(contexts[0].canvas.width).toBe(1);
	});
});
