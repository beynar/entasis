import { describe, expect, it } from 'vitest';
import { generateColorPalette, type ColorPaletteOptions } from './palette.js';

const variables = (options: ColorPaletteOptions) => generateColorPalette(options).cssVariables;

describe('generateColorPalette', () => {
	it.each([
		['tomato', '#ff6347'],
		['rgb(255 99 71)', '#ff6347'],
		['hsl(210 50% 40%)', '#336699'],
		['oklch(0.7 0.15 30)', '#ed7665'],
		['#f63', '#ff6633']
	])('takes %s anywhere a color goes', (color, hex) => {
		for (const key of ['primary', 'danger-muted', 'neutral', 'surface', 'surface-raised'] as const)
			expect(variables({ [key]: color })).toEqual(variables({ [key]: hex }));
	});

	it('takes the name of a Tailwind hue for a role', () => {
		expect(variables({ primary: 'indigo' })).toEqual(variables({ primary: '#5f62ef' }));
	});

	it('says which color it cannot read', () => {
		expect(() => variables({ 'primary-muted': 'nope' })).toThrow('`primary-muted` is not a color');
		expect(() => variables({ surface: '#ggg' })).toThrow('`surface` is not a color: #ggg');
	});
});
