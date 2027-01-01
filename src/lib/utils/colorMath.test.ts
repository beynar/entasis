// The palettes of every app come out of these: they are held to the values `colorizr` gives.
import {
	contrast,
	darken,
	formatCSS,
	hex2oklch,
	lighten,
	oklch2hex,
	saturate,
	toGamut
} from 'colorizr';
import { describe, expect, it } from 'vitest';
import {
	contrastOf,
	fitOklch,
	oklchToHex,
	shiftHsl,
	toHex,
	toOklabText,
	toOklch
} from './colorMath.js';

const colors = Array.from({ length: 500 }, (_, step) =>
	toHex({ r: (step * 37) % 256, g: (step * 91) % 256, b: (step * 151) % 256 })
).concat('#000000', '#ffffff', '#808080', '#ff0000', '#00ff00', '#0000ff', '#abc');

describe('colorMath agrees with colorizr', () => {
	it('on the contrast of two colors', () => {
		colors.forEach((color, index) => {
			const other = colors.at(-1 - index)!;
			expect(contrastOf(color, other)).toBe(contrast(color, other));
		});
	});

	it('on a color made lighter, darker or more vivid', () => {
		for (const color of colors) {
			expect(shiftHsl(color, { l: 15 })).toBe(lighten(color, 15));
			expect(shiftHsl(color, { l: -15 })).toBe(darken(color, 15));
			expect(shiftHsl(color, { s: 20 })).toBe(saturate(color, 20));
		}
	});

	it('on oklab and oklch', () => {
		for (const color of colors) {
			expect(toOklabText(color)).toBe(formatCSS(color as `#${string}`, { format: 'oklab' }));
			const { c, h } = hex2oklch(color);
			expect(toOklch(color).c).toBeCloseTo(c, 12);
			expect(toOklch(color).h).toBeCloseTo(h, 9);
			for (const l of [0.05, 0.4, 0.78, 0.985, 1]) {
				expect(oklchToHex({ l, c, h })).toBe(oklch2hex({ l, c, h }));
				expect(fitOklch({ l, c, h })).toBe(
					toGamut(formatCSS({ l, c, h }, { format: 'oklch' }), 'hex')
				);
			}
		}
	});
});
