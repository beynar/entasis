import { isValidColor, parseCSS, rgb2hex, rgb2hsl } from 'colorizr';
import { describe, expect, it } from 'vitest';
import { parseColor, toHex, toHsl } from './parseColor.js';

const hexOf = (input: string) => {
	const color = parseColor(input);
	return color && toHex(color, color.alpha);
};

describe('parseColor', () => {
	it.each([
		['#f00', '#ff0000'],
		['#12AbEf', '#12abef'],
		['#11223380', '#11223380'],
		['rgb(1, 2, 3)', '#010203'],
		['rgb(1 2 3 / 50%)', '#01020380'],
		['rgba(300, -5, 3, 0.5)', '#ff000380'],
		['rgb(100%, 50%, 0%)', '#ff8000'],
		['hsl(0.5turn, 100%, 25%)', '#008080'],
		['hsla(210 50% 40% / 0)', '#33669900'],
		['oklch(0.7 0.15 30)', '#ed7665'],
		['oklab(62.8% 0.225 0.126)', '#ff0000'],
		['oklch(1% 0 0)', '#000000'],
		['rgb(1 2 3 / 1%)', '#01020303'],
		['transparent', '#00000000'],
		['#ff0000a', '#ff0000'],
		['tomato', '#ff6347'],
		// Never more than the color is read out of a longer text.
		['rgb(1, 2, 3);color:red', '#010203']
	])('reads %s', (input, hex) => expect(hexOf(input)).toBe(hex));

	it.each(['', '#12', '#ggg', 'nope', 'red;color:blue', 'rgb(1, 2', 'url(x)'])(
		'refuses %j',
		(input) => expect(parseColor(input)).toBeNull()
	);

	it('agrees with colorizr on hex, rgb and oklch', () => {
		for (let step = 0; step < 400; step++) {
			const [r, g, b] = [(step * 37) % 256, (step * 91) % 256, (step * 151) % 256];
			const oklch = `oklch(${(step % 100) / 100} ${((step * 7) % 40) / 100} ${(step * 13) % 360})`;
			for (const input of [toHex({ r, g, b }), `rgb(${r} ${g} ${b})`, oklch]) {
				expect(isValidColor(input)).toBe(true);
				const reference = parseCSS(input, 'rgb');
				const { h, s, l } = rgb2hsl(reference);
				expect(hexOf(input)).toBe(rgb2hex(reference));
				expect(toHsl(parseColor(input)!)).toEqual({
					h: Math.round(h),
					s: Math.round(s),
					l: Math.round(l)
				});
			}
		}
	});
});
