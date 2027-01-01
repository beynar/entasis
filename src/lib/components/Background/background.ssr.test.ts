import { gzipSync } from 'node:zlib';
import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import type { ThemeColorTokens } from '../Theme/theme.colorTokens.js';
import Background from './Background.svelte';
import type { BackgroundProps } from './background.props.js';
import { SHAPES } from './background.shader.js';
import { stillPicture, type StillSettings } from './background.still.js';

describe('Background server rendering', () => {
	test('renders its first picture, and a canvas to draw on', () => {
		const { body } = render(Background, {
			props: {
				shape: 'slope',
				texture: ['silk', { type: 'grain', scale: 2 }],
				entrance: false,
				class: 'h-80'
			}
		});

		expect(body).toContain('data-slot="background"');
		expect(body).toContain('data-shape="slope"');
		expect(body).toContain('data-texture="silk grain"');
		expect(body).toContain('background-color: var(--color-surface)');
		expect(body).toMatch(/<div aria-hidden="true"[^>]*><!--.*?--><svg /);
		expect(body).toContain('--_1:var(--color-primary)');
		expect(body).toMatch(/<path fill="color-mix\(in oklab,/);
		expect(body).toMatch(/<canvas[^>]*aria-hidden="true"/);
	});

	test('it comes in from its base alone, unless it is there at once', () => {
		const { body } = render(Background, { props: { base: 'black' } });

		expect(body).toContain('background-color: black');
		expect(body).not.toContain('<svg');
		for (const props of [{ entrance: false }, { paused: true }])
			expect(render(Background, { props }).body).toContain('<svg');
	});

	test('an image is sent where it keeps its own colors and is there at once', () => {
		const src = '/a photo.jpg"><script>';
		const sent = (props: BackgroundProps) => render(Background, { props }).body;
		const own = sent({ image: { src, ownColors: true, fit: 'contain' }, x: 0.2, entrance: false });

		expect(own).toContain('data-shape="image"');
		expect(own).toMatch(/<img src="\/a photo\.jpg&quot;>?[^"]*" alt=""/);
		expect(own).toContain('object-position: 20% 50%');
		expect(own).toContain('object-fit: contain');
		expect(own).not.toContain('"><script');
		// In other colors, or before it comes in, the server has nothing to show.
		for (const props of [
			{ image: src, entrance: false },
			{ image: { src, ownColors: true } }
		] satisfies BackgroundProps[])
			expect(sent(props)).not.toMatch(/<img|<svg/);
	});

	test('a color is taken as it is, and cannot leave its place', () => {
		const { body } = render(Background, {
			props: {
				entrance: false,
				colors: [
					'#1F4BFF',
					'var(--brand)',
					'red"><script>alert(1)</script>',
					'rgb(0 0 0',
					"'",
					'red;'
				]
			}
		});

		const none = [3, 4, 5, 6].map((index) => `--_${index}:transparent;`).join('');
		expect(body).toContain(`--_1:#1F4BFF;--_2:var(--brand);${none}fill:#0000`);
		expect(body).not.toContain('<script');
	});

	test('it draws its colors side by side where one may let another through', () => {
		const from: StillSettings = {
			...{ shape: 'wave', scale: 1, amplitude: 0.5, breadth: 0.6, softness: 1, tail: 0.5 },
			...{ warp: 0.2, angle: 0, x: 0.5, y: 0.5, seed: 1 },
			base: 'surface',
			colors: ['primary', 'var(--_warm)']
		};
		const aside = (picture: string) => picture.includes(' stroke=');

		expect(aside(stillPicture(from))).toBe(false);
		expect(aside(stillPicture({ ...from, base: 'var(--color-surface)' }))).toBe(true);
		expect(aside(stillPicture({ ...from, colors: ['primary', '#f008'] }))).toBe(true);
		// One made from another keeps its alpha.
		expect(aside(stillPicture({ ...from, colors: ['rgb(from #fc08 r g b)'] }))).toBe(true);
		// The tokens of a theme say so, in any of its color schemes.
		const themed = (colors: ThemeColorTokens) =>
			aside(stillPicture(from, { light: {}, dark: { colors } }));
		expect(themed({ surface: '#111', primary: { base: 'rgb(1 2 3)', muted: '#1118' } })).toBe(
			false
		);
		expect(themed({ info: '#1118', surfaceRaised: '#1118' })).toBe(false);
		expect(themed({ surface: '#1118' })).toBe(true);
		expect(themed({ primary: { base: 'rgb(1 2 3 / 0.4)' } })).toBe(true);
		expect(themed({ danger: 'var(--brand)' })).toBe(true);
		// Its variables go over its colors, one way and the other.
		const over = (surface: string, own: string) =>
			aside(
				stillPicture(from, {
					light: { colors: { surface: own }, variables: { '--color-surface': surface } }
				})
			);
		expect(over('#11111380', '#111113')).toBe(true);
		expect(over('#111113', '#11111380')).toBe(false);
	});

	test('the last two colors of the theme go round a dark base', () => {
		const order = (base?: string) =>
			/\[--_warm:var\(--color-(\w+)\)\]/.exec(render(Background, { props: { base } }).body)?.[1];

		expect(order()).toBe('danger');
		expect(order('#fff')).toBe('danger');
		expect(order('#0a0a0a')).toBe('warning');
		expect(order('rgb(10, 10, 10)')).toBe('warning');
		expect(order('rgb(98% 98% 98%)')).toBe('danger');
		expect(order('oklch(0.2 0.02 280)')).toBe('warning');
		expect(order('oklch(97% 0 0)')).toBe('danger');
		expect(order('neutral')).toBe('warning');
	});

	test.each(SHAPES)('the %s is light enough to send', (shape) => {
		const { body } = render(Background, { props: { shape, entrance: false } });

		const drawn = gzipSync(body).length;
		expect(drawn).toBeLessThan(shape === 'flow' || shape === 'spiral' ? 18_000 : 5_000);
	});

	const settings: StillSettings = {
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
		base: 'surface',
		colors: ['primary', 'neutral', 'warning', 'danger']
	};
	const many = ['red', 'lime', 'blue', '#fff', '#000', 'teal', 'pink', 'gold', 'navy', 'tan'];

	test.each(SHAPES)('no setting makes the %s heavy, nor breaks its lines', (shape) => {
		for (const change of [
			{ scale: 0.25 },
			{ scale: 0.4, softness: 0 },
			{ scale: 0.05, warp: 1, amplitude: 1 },
			{ scale: 0.25, warp: 1, amplitude: -1, tail: 1, x: 0, y: 0 },
			{ base: 'transparent', colors: many },
			{ scale: 0.25, warp: 1, amplitude: 1, x: 0, y: 0, base: 'transparent', colors: many },
			{ scale: 0.6, breadth: 0.05, softness: 0.3, angle: 2 }
		] satisfies Array<Partial<StillSettings>>)
			for (const seed of [1, 7, 314]) {
				const picture = stillPicture({ ...settings, shape, ...change, seed });
				const name = JSON.stringify({ ...change, seed });
				expect(gzipSync(picture).length, name).toBeLessThan(24_000);
				// Each line goes to two other points at least.
				for (const [, line] of picture.matchAll(/M[^M"]*l([^M"]*)z/g))
					expect(line.match(/-?\d+/g)?.length, name).toBeGreaterThanOrEqual(4);
				expect(picture, name).not.toMatch(/NaN|Infinity|undefined/);
			}
	});

	test('one with too many small forms to send is left to the canvas', () => {
		expect(stillPicture({ ...settings, shape: 'spiral', scale: 0.05 })).toBe('');
		for (const shape of SHAPES) expect(stillPicture({ ...settings, shape })).toContain('<path');
	});
});
