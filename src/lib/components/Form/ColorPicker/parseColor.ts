// Reads any CSS color the color fields take: hex, rgb(), hsl(), oklab(), oklch() and names.
import { parseColorName } from '#color-names';
import { parseNotation, toHslShares, type ParsedColor, type Rgb } from '$lib/utils/colorMath.js';

export { toHex, type ParsedColor, type Rgb } from '$lib/utils/colorMath.js';

let canvas: CanvasRenderingContext2D | null | undefined;

/** The browser knows the names: it writes them back as `#rrggbb`. */
function parseName(name: string): ParsedColor | null {
	if (!/^[a-z]+$/i.test(name)) return null;
	if (name.toLowerCase() === 'transparent') return { r: 0, g: 0, b: 0, alpha: 0 };
	if (parseColorName) return parseColorName(name);
	canvas ??= document.createElement('canvas').getContext('2d');
	if (!canvas) return null;
	const read = (before: string) => {
		canvas!.fillStyle = before;
		canvas!.fillStyle = name;
		return String(canvas!.fillStyle);
	};
	const hex = read('#000');
	// A name it does not know leaves the color as it was.
	return hex[0] === '#' && hex === read('#fff') ? parseColor(hex) : null;
}

export const parseColor = (input: string): ParsedColor | null =>
	parseNotation(input) ?? parseName(input);

/** Hue in degrees, saturation and lightness in percent, rounded. */
export const toHsl = (color: Rgb) => {
	const { h, s, l } = toHslShares(color);
	const whole = (value: number) => Math.round(+value.toFixed(2));
	return { h: whole(h), s: whole(s * 100), l: whole(l * 100) };
};
