// The arithmetic of colors, shared by the color fields and the palette generator. No names here:
// a browser knows them and a server needs a list (`parseColor.ts`). The Tailwind plugin loads this
// file from its source, so it imports nothing.

export type Rgb = { r: number; g: number; b: number };
/** `alpha` is left out when the color does not say it, or says it is opaque. */
export type ParsedColor = Rgb & { alpha?: number };
/** Lightness from 0 to 1, chroma, hue in degrees. */
export type Oklch = { l: number; c: number; h: number };

export const HEX_COLOR = /^#([\da-f]{3,4}|[\da-f]{6,8})$/i;

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value));
const channel = (value: number) => Math.round(clamp(value, 1) * 255);

/** Saturation and lightness from 0 to 1. */
const hslToRgb = (h: number, s: number, l: number): Rgb => {
	const at = (shift: number) => {
		const k = (((shift + h / 30) % 12) + 12) % 12;
		return channel(l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
	};
	return { r: at(0), g: at(8), b: at(4) };
};

/** Hue in degrees, saturation and lightness from 0 to 1. */
export const toHslShares = ({ r, g, b }: Rgb) => {
	const [red, green, blue] = [r / 255, g / 255, b / 255];
	const max = Math.max(red, green, blue);
	const delta = max - Math.min(red, green, blue);
	const l = max - delta / 2;
	let h = 0;
	if (delta) {
		if (max === red) h = (green - blue) / delta + 6;
		else if (max === green) h = (blue - red) / delta + 2;
		else h = (red - green) / delta + 4;
	}
	return { h: (h * 60) % 360, s: delta ? delta / (1 - Math.abs(2 * l - 1)) : 0, l };
};

const encode = (value: number) =>
	value > 0.0031308 ? value ** (1 / 2.4) * 1.055 - 0.055 : value * 12.92;
const decode = (value: number) =>
	value > 0.04045 ? ((value + 0.055) / 1.055) ** 2.4 : value / 12.92;

/** The light of each channel, out of 0 to 1 when sRGB cannot show the color. */
const oklabToLinear = (L: number, a: number, b: number) => {
	const l = (L + 0.3963377773761749 * a + 0.2158037573099136 * b) ** 3;
	const m = (L - 0.1055613458156586 * a - 0.0638541728258133 * b) ** 3;
	const s = (L - 0.0894841775298119 * a - 1.2914855480194092 * b) ** 3;
	return [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
	];
};
const oklabToRgb = (L: number, a: number, b: number): Rgb => {
	const [red, green, blue] = oklabToLinear(L, a, b).map((value) => channel(encode(value)));
	return { r: red, g: green, b: blue };
};
const oklchToLinear = ({ l, c, h }: Oklch) => {
	const angle = (h * Math.PI) / 180;
	return oklabToLinear(l, c * Math.cos(angle), c * Math.sin(angle));
};

const TURN: Record<string, number> = { grad: 0.9, rad: 180 / Math.PI, turn: 360 };
const VALUE = '\\s*[,/\\s]\\s*(none|[-+.\\d]+(?:e-?\\d+)?)(%|deg|grad|rad|turn)?';
const FUNCTION = new RegExp(
	`(rgb|hsl|oklab|oklch)a?\\(${VALUE.replace('[,/\\s]', '')}${VALUE.repeat(2)}(?:${VALUE})?\\s*\\)`,
	'i'
);

function parseFunction(input: string): ParsedColor | null {
	const match = FUNCTION.exec(input);
	if (!match) return null;
	const model = match[1].toLowerCase();
	const [first, second, third, alpha] = [2, 4, 6, 8].map((index) => {
		const value = parseFloat(match[index]) || 0;
		return { value: value * (TURN[match[index + 1]?.toLowerCase()] ?? 1), unit: match[index + 1] };
	});
	/** From 0 to 1. A number over 1 is taken for a percentage without its sign. */
	const share = ({ value, unit }: typeof first) =>
		unit === '%' || value > 1 ? value / 100 : value;
	// 40 % of the way out is the edge of the axes a, b and of the chroma.
	const chroma = ({ value, unit }: typeof first) => (unit ? value * 0.004 : value);
	let rgb: Rgb;
	if (model === 'rgb') {
		const [r, g, b] = [first, second, third].map(({ value, unit }) =>
			clamp(unit === '%' ? Math.round((value / 100) * 255) : value, 255)
		);
		rgb = { r, g, b };
	} else if (model === 'hsl')
		rgb = hslToRgb(first.value, clamp(second.value, 100) / 100, clamp(third.value, 100) / 100);
	else {
		const light = share(first);
		if (model === 'oklab') rgb = oklabToRgb(light, chroma(second), chroma(third));
		else {
			const angle = (third.value * Math.PI) / 180;
			const c = chroma(second);
			rgb = oklabToRgb(light, c * Math.cos(angle), c * Math.sin(angle));
		}
	}
	const opacity = clamp(share(alpha), 1);
	return match[8] && opacity < 1 ? { ...rgb, alpha: opacity } : rgb;
}

/** Hex, rgb(), hsl(), oklab() and oklch(). */
export function parseNotation(input: string): ParsedColor | null {
	if (!HEX_COLOR.test(input)) return parseFunction(input);
	const digits = input.length < 6 ? input.replace(/[^#]/g, '$&$&') : input;
	const [r, g, b] = [1, 3, 5].map((index) => parseInt(digits.slice(index, index + 2), 16));
	// `#f00a` and `#ff0000a` are still being typed: only the long form carries its alpha.
	const alpha = Math.round(parseInt(input.length === 9 ? input.slice(7) : 'ff', 16) / 2.55) / 100;
	return alpha < 1 ? { r, g, b, alpha } : { r, g, b };
}

/** `#rrggbb`, or `#rrggbbaa` when `alpha` is under 1. */
export const toHex = ({ r, g, b }: Rgb, alpha = 1): string =>
	`#${[r, g, b, ...(alpha < 1 ? [alpha * 255] : [])]
		.map((value, index) =>
			(index < 3 ? Math.floor(value) : Math.round(value)).toString(16).padStart(2, '0')
		)
		.join('')}`;

// What follows works on hex colors, and leaves their alpha out.

const shares = (hex: string) => {
	const { r, g, b } = parseNotation(hex)!;
	return [r / 255, g / 255, b / 255];
};

/** The WCAG contrast of two colors, from 1 to 21. */
export const contrastOf = (left: string, right: string): number => {
	const [low, high] = [left, right]
		.map((hex) => {
			const [r, g, b] = shares(hex).map(decode);
			return Math.round((0.2126 * r + 0.7152 * g + 0.0722 * b) * 1e4) / 1e4;
		})
		.sort((a, b) => a - b);
	return Math.round(((high + 0.05) / (low + 0.05)) * 100) / 100;
};

/** Adds points of saturation and lightness, out of 100. */
export const shiftHsl = (hex: string, by: { s?: number; l?: number }): string => {
	const { h, s, l } = toHslShares(parseNotation(hex)!);
	const moved = (share: number, points = 0) => clamp(+(share * 100).toFixed(2) + points, 100) / 100;
	return toHex(hslToRgb(+h.toFixed(2), moved(s, by.s), moved(l, by.l)));
};

const toOklab = (hex: string) => {
	const [r, g, b] = shares(hex).map(decode);
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	return [
		0.210454268309314 * l + 0.7936177747023054 * m - 0.0040720430116193 * s,
		1.9779985324311684 * l - 2.4285922420485799 * m + 0.450593709617411 * s,
		0.0259040424655478 * l + 0.7827717124575296 * m - 0.8086757549230774 * s
	];
};

/** Five digits: a number that is written in a stylesheet, or comes from one. */
const short = (value: number): number => {
	const whole = Math.trunc(Math.abs(value));
	const factor = 10 ** (5 - (whole ? String(whole).length : 0));
	return Math.floor(value * factor + 0.5) / factor;
};

export const toOklabText = (hex: string): string => {
	const [l, a, b] = toOklab(hex).map(short);
	return `oklab(${short(l * 100)}% ${a} ${b})`;
};

export const toOklch = (hex: string): Oklch => {
	const [l, a, b] = toOklab(hex);
	const c = Math.sqrt(a ** 2 + b ** 2);
	return { l, c, h: c < 1e-6 ? 0 : ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 };
};

/** Each channel out of reach stops at its edge, which may move the hue. */
export const oklchToHex = (color: Oklch): string => {
	const [r, g, b] = oklchToLinear(color).map((value) => channel(encode(value)));
	return toHex({ r, g, b });
};

/** The same lightness and hue, with the most of the chroma that sRGB can show. */
export const fitOklch = (color: Oklch): string => {
	const l = short(short(color.l) * 100) / 100;
	if (l <= 0) return '#000000';
	if (l >= 1) return '#ffffff';
	const at = (c: number) => ({ l, c, h: short(color.h) });
	const shows = (c: number) =>
		oklchToLinear(at(c)).every((value) => value >= -1e-6 && value <= 1 + 1e-6);
	let high = short(color.c);
	let low = shows(high) ? high : 0;
	while (high - low > 1e-6) {
		const middle = (low + high) / 2;
		if (shows(middle)) low = middle;
		else high = middle;
	}
	return oklchToHex(at(low));
};
