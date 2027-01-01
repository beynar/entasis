// The colors of a Background, from what a person writes to what the shader blends: roles and CSS
// colors are read from the page, then carried to OKLab, where a straight line between two colors
// looks like an even blend.

import type { Colors } from '$lib/types/theme.js';
import { luminance, readCssRgba, type Rgb, type Rgba } from '$lib/utils/cssColor.js';
import type { BackgroundColor, BackgroundProps } from './background.props.js';

/** A color the shader blends: OKLab times its alpha, then the alpha. */
export type Stop = [number, number, number, number];

export const ROLES = new Set<string>([
	'primary',
	'secondary',
	'danger',
	'success',
	'warning',
	'info',
	'neutral',
	'surface'
] satisfies Array<Colors | 'surface'>);

/** The most colors a background takes, its base aside. */
export const MAX_COLORS = 10;

/** What a color is in CSS: a role is its custom property, anything else is itself. */
export const cssColor = (color: BackgroundColor) =>
	ROLES.has(color) ? `var(--color-${color})` : color;

/**
 * The theme's colors in the order that suits the base: a cool leading edge, the base's opposite,
 * then the warm ones, from the one nearest to it in lightness to the one nearest to the base.
 */
export const themeColors = (dark: boolean): BackgroundColor[] =>
	dark ? ['primary', 'neutral', 'warning', 'danger'] : ['primary', 'neutral', 'danger', 'warning'];

/** The same as custom properties: `ground` in the theme says which way round the last two go. */
export const OWN_COLORS: BackgroundColor[] = ['primary', 'neutral', 'var(--_warm)', 'var(--_last)'];

/**
 * Which way round the theme's colors go over a base, as far as its name tells: the server knows no
 * more, and the browser has to agree with it. Over any other base they follow the color scheme.
 */
export function groundOf(base: BackgroundColor): 'light' | 'dark' | 'page' | 'inverse' {
	if (base === 'neutral') return 'inverse';
	const name = base.trim().toLowerCase();
	const of = (dark: boolean) => (dark ? 'dark' : 'light');
	if (name === 'black' || name === 'white') return of(name === 'black');
	const hex = /^#([\da-f]{3}|[\da-f]{6})$/.exec(name)?.[1];
	if (hex) {
		const wide = hex.length === 6;
		const read = (k: number) => parseInt(wide ? hex.slice(2 * k, 2 * k + 2) : hex[k].repeat(2), 16);
		return of(isDark([read(0), read(1), read(2)]));
	}
	const [, space, list] = /^(rgb|oklab|oklch)\(([^/a-z()]*)\)$/.exec(name) ?? [];
	const parts = list?.trim().split(/[\s,]+/) ?? [];
	const [first, ...rest] = parts.map((part) => parseFloat(part) / (part.endsWith('%') ? 100 : 1));
	if (rest.length !== 2 || [first, ...rest].some(Number.isNaN)) return 'page';
	// The lightness whose cube is the luminance `isDark` draws the line at.
	if (space !== 'rgb') return of(first < 0.565);
	const scale = list.includes('%') ? 255 : 1;
	return of(isDark([first * scale, rest[0] * scale, rest[1] * scale]));
}

const linear = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/**
 * The colors of a band, the base at both ends. What lets the base through is laid on it by the
 * shader, so a translucent base is nothing here: it would count twice.
 */
export function toStops([base, ...colors]: Rgba[]): Stop[] {
	const end = toStop(base[3] < 1 ? [0, 0, 0, 0] : base);
	return [end, ...colors.map(toStop), end];
}

const lightness = ([r, g, b]: Rgba) => toStop([r, g, b, 1])[0];

/** The colors of a page for a picture: from the nearest to the base in lightness to the farthest. */
export function byTone(base: Rgba, colors: Rgba[]): Rgba[] {
	const far = (color: Rgba) => Math.abs(lightness(color) - lightness(base));
	return [...colors].sort((a, b) => far(a) - far(b));
}

/**
 * Whether the base stands for the light tones of a picture: it is lighter than what goes on it. A
 * base that shows what is behind is as light as its `text` is dark.
 */
export function isLightBase(base: Rgba, colors: Rgba[], text: Rgba): boolean {
	if (base[3] < 0.5) return lightness(text) < 0.6;
	const mean = colors.reduce((sum, color) => sum + lightness(color), 0) / colors.length;
	return lightness(base) > (colors.length ? mean : 0.6);
}

export function toStop([r, g, b, a]: Rgba): Stop {
	const [R, G, B] = [linear(r), linear(g), linear(b)];
	const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
	const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
	const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
	return [
		a * (0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s),
		a * (1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s),
		a * (0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s),
		a
	];
}

/** The colors as `node` sees them, so a scoped palette applies. */
export function readColors(node: HTMLElement, colors: BackgroundColor[]): Rgba[] {
	const probe = node.ownerDocument.createElement('span');
	probe.style.display = 'none';
	node.append(probe);
	const style = getComputedStyle(probe);
	const read = colors.map((color): Rgba => {
		probe.style.backgroundColor = '';
		probe.style.backgroundColor = cssColor(color);
		return readCssRgba(style.backgroundColor) ?? [0, 0, 0, 0];
	});
	probe.remove();
	return read;
}

export const isDark = ([r, g, b]: Rgb | Rgba) => luminance([r, g, b]) < 0.18;

/**
 * What stands in where nothing can be drawn and the server sent no picture: the same colors over
 * the same part of the box, as far as a CSS gradient goes.
 */
export function cssGradient(
	colors: BackgroundColor[],
	{
		shape,
		breadth,
		angle,
		x,
		y
	}: Required<Pick<BackgroundProps, 'shape' | 'breadth' | 'angle' | 'x' | 'y'>>
): string {
	const percent = (value: number) => `${Math.round(value * 1000) / 10}%`;
	const list = colors.map(cssColor);
	if (shape === 'orb' || shape === 'ring') {
		const inside = [...(shape === 'orb' ? [] : ['transparent']), ...[...list].reverse()];
		return `radial-gradient(circle at ${percent(x)} ${percent(y)}, ${inside.join(', ')}, transparent 60%)`;
	}
	const from = y - breadth / 2;
	const step = breadth / (list.length + 1);
	const stops = ['transparent', ...list, 'transparent'].map(
		(color, index) => `${color} ${percent(from + index * step)}`
	);
	return `linear-gradient(${180 + angle}deg, ${stops.join(', ')})`;
}
