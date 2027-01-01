// Reads any CSS color the color fields take: hex, rgb(), hsl(), oklab(), oklch() and names.
import { BROWSER } from 'esm-env';
import { isValidColor, parseCSS } from 'colorizr';

export type Rgb = { r: number; g: number; b: number };
/** `alpha` is left out when the color does not say it, or says it is opaque. */
export type ParsedColor = Rgb & { alpha?: number };

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value));
const channel = (value: number) => Math.round(clamp(value, 1) * 255);

const hslToRgb = (h: number, s: number, l: number): Rgb => {
	const at = (shift: number) => {
		const k = (((shift + h / 30) % 12) + 12) % 12;
		return channel(l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
	};
	return { r: at(0), g: at(8), b: at(4) };
};

const oklabToRgb = (L: number, a: number, b: number): Rgb => {
	const l = (L + 0.3963377773761749 * a + 0.2158037573099136 * b) ** 3;
	const m = (L - 0.1055613458156586 * a - 0.0638541728258133 * b) ** 3;
	const s = (L - 0.0894841775298119 * a - 1.2914855480194092 * b) ** 3;
	const encode = (value: number) =>
		channel(value > 0.0031308 ? value ** (1 / 2.4) * 1.055 - 0.055 : value * 12.92);
	return {
		r: encode(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
		g: encode(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
		b: encode(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)
	};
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

let canvas: CanvasRenderingContext2D | null | undefined;

/** The browser knows the names: it writes them back as `#rrggbb`. */
function parseName(name: string): ParsedColor | null {
	if (!/^[a-z]+$/i.test(name)) return null;
	if (name.toLowerCase() === 'transparent') return { r: 0, g: 0, b: 0, alpha: 0 };
	if (!BROWSER) return isValidColor(name) ? parseCSS(name, 'rgb') : null;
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

export function parseColor(input: string): ParsedColor | null {
	if (/^#([\da-f]{3,4}|[\da-f]{6,8})$/i.test(input)) {
		const digits = input.length < 6 ? input.replace(/[^#]/g, '$&$&') : input;
		const [r, g, b] = [1, 3, 5].map((index) => parseInt(digits.slice(index, index + 2), 16));
		// `#f00a` and `#ff0000a` are still being typed: only the long form carries its alpha.
		const alpha = Math.round(parseInt(input.length === 9 ? input.slice(7) : 'ff', 16) / 2.55) / 100;
		return alpha < 1 ? { r, g, b, alpha } : { r, g, b };
	}
	return parseFunction(input) ?? parseName(input);
}

/** `#rrggbb`, or `#rrggbbaa` when `alpha` is under 1. */
export const toHex = ({ r, g, b }: Rgb, alpha = 1): string =>
	`#${[r, g, b, ...(alpha < 1 ? [alpha * 255] : [])]
		.map((value, index) =>
			(index < 3 ? Math.floor(value) : Math.round(value)).toString(16).padStart(2, '0')
		)
		.join('')}`;

/** Hue in degrees, saturation and lightness in percent, rounded. */
export const toHsl = ({ r, g, b }: Rgb) => {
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
	const whole = (value: number) => Math.round(+value.toFixed(2));
	return {
		h: whole((h * 60) % 360),
		s: whole(delta ? (delta / (1 - Math.abs(2 * l - 1))) * 100 : 0),
		l: whole(l * 100)
	};
};
