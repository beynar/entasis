// What the server sends against what the canvas draws: they have to be the same picture, or a page
// would change under the eyes of whoever loads it.
import { afterEach, describe, expect, test, vi } from 'vitest';
import { commands, page } from 'vitest/browser';
import { hydrate, unmount } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import type { ThemeDesignTokenMap } from '../Theme/theme.designTokens.js';
import Background from './Background.svelte';
import type { BackgroundProps } from './background.props.js';
import { SHAPES } from './background.shader.js';
import { soon } from './background.browser.test-helper.js';

declare module 'vitest/browser' {
	interface BrowserCommands {
		renderBackground: (props: BackgroundProps, tokens?: ThemeDesignTokenMap) => Promise<string>;
	}
}

const COLORS = ['#5f62ef', '#fafafa', '#f59e0b', '#dc2626'];
const BOXES = [
	[240, 160],
	[150, 260],
	[380, 110],
	[700, 70]
];
let instance: ReturnType<typeof hydrate> | undefined;
let host: HTMLElement;

const root = () => host.querySelector<HTMLElement>('[data-slot="background"]')!;
const canvas = () => root().querySelector('canvas')!;
const still = () => root().querySelector('svg');
const settings = (props: BackgroundProps, [width, height] = BOXES[0]): BackgroundProps => ({
	base: '#111113',
	colors: COLORS,
	speed: 0,
	entrance: false,
	style: `width: ${width}px; height: ${height}px`,
	...props
});

/** Puts the server's markup on the page, as it is before any script runs. */
const serve = async (props: BackgroundProps, tokens?: ThemeDesignTokenMap) => {
	host = document.body.appendChild(document.createElement('div'));
	host.innerHTML = await commands.renderBackground(props, tokens);
};
const start = async (props: BackgroundProps) => {
	instance = hydrate(Background, { target: host, recover: false, props });
	await soon(() => getComputedStyle(canvas()).opacity).toBe('1');
};
/** What is seen of it, as pixels. */
const seen = async () => {
	const base64 = await page.screenshot({ element: root(), base64: true, save: false });
	const image = new Image();
	image.src = `data:image/png;base64,${base64}`;
	await image.decode();
	const paper = document.createElement('canvas');
	[paper.width, paper.height] = [image.width, image.height];
	const context = paper.getContext('2d')!;
	context.drawImage(image, 0, 0);
	return context.getImageData(0, 0, paper.width, paper.height).data;
};
/** How far two pictures are from each other: on the whole, and where they are the farthest. */
const compare = (a: Uint8ClampedArray, b: Uint8ClampedArray) => {
	expect(a.length).toBe(b.length);
	const apart = Array.from(a, (value, index) => Math.abs(value - b[index])).sort((x, y) => x - y);
	return {
		mean: apart.reduce((sum, value) => sum + value, 0) / apart.length,
		most: apart[Math.floor(apart.length * 0.99)]
	};
};

afterEach(async () => {
	if (instance) await unmount(instance);
	instance = undefined;
	host.remove();
	document.documentElement.classList.remove('dark');
	vi.restoreAllMocks();
});

// Each of these takes many screenshots, which is slow where many tests run at once.
describe('Background from the server', { timeout: 60_000 }, () => {
	const changes: Array<[string, BackgroundProps]> = [
		['as it is', {}],
		['turned and moved', { angle: 35, x: 0.35, y: 0.65, seed: 5 }],
		['turned around, in a corner', { angle: 180, x: 0.05, y: 0.9, seed: 9 }],
		['small', { scale: 0.45, angle: -60, seed: 3 }],
		['bent', { warp: 1, amplitude: -0.6, scale: 1.6 }],
		['firm', { softness: 0.25, tail: 0, breadth: 0.4 }]
	];

	test.each(SHAPES)('the %s is the picture that is drawn', async (shape) => {
		for (const [index, [name, change]] of changes.entries())
			for (const box of [BOXES[index % 4], BOXES[(index + 1) % 4]]) {
				const props = settings({ shape, ...change }, box);
				await serve(props);
				const sent = await seen();
				await start(props);
				expect(still()).toBeNull();
				const { mean, most } = compare(sent, await seen());
				// WebKit blurs by whole pixels, which is a lot for a firm edge or a small form in a small box.
				expect(mean, `${name} ${box}`).toBeLessThan(name === 'small' ? 6 : name === 'firm' ? 5 : 4);
				expect(most, `${name} ${box}`).toBeLessThan(60);
				await unmount(instance!);
				instance = undefined;
				host.remove();
			}
	});

	test('its textures come up from the picture that was sent', async () => {
		const errors = [vi.spyOn(console, 'error'), vi.spyOn(console, 'warn')];
		const props = settings({ texture: ['halftone', 'grain'], speed: 1 });
		await serve(props);
		expect(still()).not.toBeNull();
		const sent = await seen();

		// Its first frame, before it goes on.
		const paint = vi.spyOn(CanvasRenderingContext2D.prototype, 'drawImage');
		let first: Uint8ClampedArray | undefined;
		paint.mockImplementationOnce(function (this: CanvasRenderingContext2D, ...args: unknown[]) {
			paint.mockRestore();
			(this.drawImage as (...args: unknown[]) => void)(...args);
			first = this.getImageData(0, 0, this.canvas.width, this.canvas.height).data;
		});
		await start(props);
		expect(still()).toBeNull();
		expect(compare(sent, first!).mean).toBeLessThan(4);
		await expect.poll(async () => compare(sent, await seen()).mean).toBeGreaterThan(8);
		for (const spy of errors) expect(spy).not.toHaveBeenCalled();
	});

	test.each([
		['paused', { paused: true, speed: 1 }],
		['without a speed', { speed: 0 }]
	])('one %s gets its textures at once', async (_, change) => {
		const props = settings({ texture: 'halftone', ...change });
		await serve(props);
		const sent = await seen();
		const paint = vi.spyOn(CanvasRenderingContext2D.prototype, 'drawImage');
		await start(props);
		// Not even a fade.
		expect(getComputedStyle(canvas()).transitionProperty).toBe('none');
		await soon(still).toBeNull();
		await new Promise((done) => setTimeout(done, 300));
		// Once when it is in view, once when it has its colors: nothing comes up frame by frame.
		expect(paint.mock.calls.length).toBeLessThan(5);
		paint.mockRestore();
		expect(compare(sent, await seen()).mean).toBeGreaterThan(8);
	});

	test('an entrance does not take away the picture that was sent', async () => {
		const props = settings({ entrance: true, paused: true });
		await serve(props);
		const sent = await seen();
		instance = hydrate(Background, {
			target: host,
			recover: false,
			props: { ...props, paused: false }
		});
		await soon(() => root().dataset.painted).toBe('true');
		expect(compare(sent, await seen()).mean).toBeLessThan(4);
	});

	test('where nothing can be drawn it stays', async () => {
		vi.spyOn(WebGL2RenderingContext.prototype, 'isContextLost').mockReturnValue(true);
		const props = settings({ texture: 'halftone' });
		await serve(props);
		const sent = await seen();
		instance = hydrate(Background, { target: host, recover: false, props });
		await new Promise((done) => setTimeout(done, 300));
		expect(root().dataset.painted).toBeUndefined();
		expect(compare(sent, await seen()).mean).toBeLessThan(0.1);
	});

	test('the default colors go round the way the color scheme asks for', async () => {
		const names = { primary: '#5f62ef', danger: '#dc2626', warning: '#f59e0b' };
		for (const dark of [false, true]) {
			document.documentElement.classList.toggle('dark', dark);
			const [surface, neutral] = dark ? ['#111113', '#fafafa'] : ['#fafafa', '#18181b'];
			const tokens = Object.entries({ ...names, surface, neutral })
				.map(([name, color]) => `--color-${name}: ${color}`)
				.join(';');
			const props = settings({ base: undefined, colors: undefined, shape: 'slope' });
			props.style += `;${tokens}`;
			await serve(props);
			const sent = await seen();
			await start(props);
			expect(compare(sent, await seen()).mean, dark ? 'dark' : 'light').toBeLessThan(4);
			await unmount(instance!);
			instance = undefined;
			host.remove();
		}
	});

	test('a theme with translucent colors', async () => {
		const opaque = { primary: '#5f62ef', danger: '#dc2626', warning: '#f59e0b' };
		for (const own of [
			{ surface: '#11111380' },
			{ neutral: '#fafafa66' },
			{ primary: '#5f62ef80' }
		]) {
			const colors = { ...opaque, surface: '#fafafa', neutral: '#18181b', ...own };
			const tokens = Object.entries(colors).map(([name, color]) => `--color-${name}: ${color}`);
			const props = settings({ base: undefined, colors: undefined });
			props.style += `;${tokens.join(';')}`;
			// A theme may give them either way.
			const variables = Object.fromEntries(
				Object.entries(own).map(([name, color]) => [`--color-${name}`, color])
			);
			await serve(props, { light: 'neutral' in own ? { variables } : { colors } });
			host.style.background = 'rgb(230 240 230)';
			const sent = await seen();
			await start(props);
			await soon(still).toBeNull();
			expect(compare(sent, await seen()).mean, Object.keys(own)[0]).toBeLessThan(4);
			await unmount(instance!);
			instance = undefined;
			host.remove();
		}
	});

	// The base lies under the picture already: it must not count twice, whether its name tells or not.
	test.each([
		['transparent', 'transparent'],
		['var(--own)', 'transparent'],
		['rgb(20 20 60 / 0.5)', ''],
		['var(--own)', 'rgb(20 20 60 / 0.5)'],
		['var(--own)', '#111113']
	])('a base of %s (%s) shows what is behind it', async (base, own) => {
		for (const shape of ['wave', 'ring', 'orb', 'spiral', 'flow'] as const) {
			const props = settings({ base, shape });
			props.style += `; --own: ${own}`;
			await serve(props);
			host.style.background = 'rgb(230 240 230)';
			const sent = await seen();
			if (shape === 'orb' && [base, own].includes('transparent'))
				expect([...sent.slice(0, 3)]).toEqual([230, 240, 230]);
			await start(props);
			await soon(still).toBeNull();
			expect(compare(sent, await seen()).mean, shape).toBeLessThan(5);
			await unmount(instance!);
			instance = undefined;
			host.remove();
		}
	});

	// They are laid on the base as a page does it, and one that does not exist is not there.
	test.each([
		['translucent', { colors: ['#06f8', 'rgb(255 0 0 / 0.5)', '#0a06'], base: '#ffd400' }],
		['black and white', { colors: ['#0008', '#fff8'], base: '#5f62ef' }],
		['over a translucent base', { colors: ['#5f62ef', '#18181b'], base: 'rgb(0 0 255 / 0.5)' }],
		['missing', { colors: ['#06f', 'var(--missing)', '#f60'], base: 'white' }],
		['on a base that is missing', { base: 'var(--missing)' }],
		[
			'made from a translucent one',
			{ colors: ['rgb(from #fc08 r g b)', '#5f62ef'], base: 'white' }
		],
		['those of the text', { colors: ['currentColor', '#5f62ef'], base: 'white' }]
	])('colors that are %s', async (_, change) => {
		for (const shape of ['slope', 'orb', 'flow'] as const) {
			const props = settings({ shape, ...change });
			props.style += '; color: #df0000';
			await serve(props);
			host.style.background = 'rgb(230 240 230)';
			const sent = await seen();
			await start(props);
			await soon(still).toBeNull();
			expect(compare(sent, await seen()).mean, shape).toBeLessThan(5);
			await unmount(instance!);
			instance = undefined;
			host.remove();
		}
	});

	test('it keeps its size where the page is zoomed', async () => {
		for (const shape of SHAPES) {
			const props = settings({ shape, angle: 40 });
			await serve(props);
			host.style.zoom = '1.5';
			const sent = await seen();
			await start(props);
			expect(compare(sent, await seen()).mean, shape).toBeLessThan(4);
			await unmount(instance!);
			instance = undefined;
			host.remove();
		}
	});

	test('where nothing can be drawn, other settings show as a gradient', async () => {
		vi.spyOn(WebGL2RenderingContext.prototype, 'isContextLost').mockReturnValue(true);
		const own = new SvelteMap([['shape', 'wave' as BackgroundProps['shape']]]);
		const props = {
			...settings({}),
			get shape() {
				return own.get('shape');
			}
		};
		await serve(props);
		instance = hydrate(Background, { target: host, recover: false, props });
		await new Promise((done) => setTimeout(done, 200));
		expect(still()).not.toBeNull();
		own.set('shape', 'ring');
		await soon(still).toBeNull();
		const under = canvas().previousElementSibling!;
		expect(getComputedStyle(under).backgroundImage).toContain('radial-gradient');
	});
});
