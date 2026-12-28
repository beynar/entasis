export type Rgb = [number, number, number];
/** The same, then the alpha from 0 to 1. */
export type Rgba = [number, number, number, number];

const linear = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
let reader: CanvasRenderingContext2D | null = null;

/** A color as a browser paints it. `null` where there is no canvas to read it from. */
export function readCssRgba(value: string): Rgba | null {
	if (typeof document === 'undefined' || !value) return null;
	reader ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext(
		'2d',
		{ willReadFrequently: true }
	);
	if (!reader) return null;
	reader.clearRect(0, 0, 1, 1);
	reader.fillStyle = 'rgba(0,0,0,0)';
	reader.fillStyle = value;
	reader.fillRect(0, 0, 1, 1);
	const [r, g, b, a] = reader.getImageData(0, 0, 1, 1).data;
	return [r, g, b, a / 255];
}

/** A color without its alpha; `null` for a transparent one. */
export function readCssColor(value: string): Rgb | null {
	const [r, g, b, a] = readCssRgba(value) ?? [0, 0, 0, 0];
	return a === 0 ? null : [r, g, b];
}

export const luminance = ([r, g, b]: Rgb) =>
	0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
