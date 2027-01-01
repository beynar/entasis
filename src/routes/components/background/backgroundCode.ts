import { SUITED } from '$lib/components/Background/background.shader.js';
import type {
	BackgroundColor,
	BackgroundEntrance,
	BackgroundEntranceOptions,
	BackgroundShape,
	BackgroundTexture
} from '$lib/components/Background/index.js';

/** One of the two textures the generator stacks. */
export type TextureSettings = {
	type: BackgroundTexture | 'none';
	scale: number;
	strength: number;
	angle: number;
};

/** How the background comes in: as suits its shape, in a way of its own, or not at all. */
export type EntranceSettings = Required<Omit<BackgroundEntranceOptions, 'type' | 'duration'>> & {
	type: 'none' | 'auto' | BackgroundEntrance;
	duration: number;
};

/** Whether the background follows the pointer, how far around it, and how strongly. */
export type PointerSettings = { on: boolean; scale: number; strength: number };

/** A picture in place of the shape. `path` is what the code says for it. */
export type PictureSettings = {
	src: string;
	path: string;
	fit: 'cover' | 'contain';
	ownColors: boolean;
};

/** Everything the generator sets. `colors` is `null` while the theme's own are used. */
export type BackgroundSettings = {
	shape: BackgroundShape;
	picture: PictureSettings | null;
	scale: number;
	amplitude: number;
	breadth: number;
	softness: number;
	tail: number;
	warp: number;
	angle: number;
	x: number;
	y: number;
	seed: number;
	speed: number;
	textures: [TextureSettings, TextureSettings];
	colors: BackgroundColor[] | null;
	base: BackgroundColor;
	entrance: EntranceSettings;
	pointer: PointerSettings;
};

const CLEAN: TextureSettings = { type: 'none', scale: 1, strength: 0.5, angle: 0 };

/** The defaults of a Background. */
export const DEFAULTS: BackgroundSettings = {
	shape: 'wave',
	picture: null,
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
	speed: 1,
	textures: [CLEAN, CLEAN],
	colors: null,
	base: 'surface',
	entrance: { type: 'auto', duration: 2000, delay: 0, easing: 'enter', from: 'start' },
	pointer: { on: false, scale: 1, strength: 0.5 }
};

/** What the generator opens on, and goes back to. */
export const INITIAL: BackgroundSettings = {
	...DEFAULTS,
	textures: [{ ...CLEAN, type: 'grain' }, CLEAN]
};

export const SHAPES: BackgroundShape[] = ['wave', 'arch', 'slope', 'ring', 'orb', 'spiral', 'flow'];

const photo = (id: string) =>
	`https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&q=80`;
/** The pictures of the examples. */
export const PHOTOS = {
	hills: photo('1500534314209-a25ddb2bd429'),
	lake: photo('1477322524744-0eece9e79640'),
	stone: '/examples/rock.webp'
};
export const PICTURES: Array<{ label: string; src: string; fit: PictureSettings['fit'] }> = [
	{ label: 'Hills', src: PHOTOS.hills, fit: 'cover' },
	{ label: 'Lake', src: PHOTOS.lake, fit: 'cover' },
	{ label: 'Stone', src: PHOTOS.stone, fit: 'contain' }
];

export const TEXTURES: Array<{ value: BackgroundTexture | 'none'; label: string }> = [
	{ value: 'none', label: 'Clean' },
	{ value: 'grain', label: 'Grain' },
	{ value: 'dither', label: 'Dither' },
	{ value: 'halftone', label: 'Halftone' },
	{ value: 'smoke', label: 'Smoke' },
	{ value: 'ribbed-glass', label: 'Ribbed glass' },
	{ value: 'silk', label: 'Silk' },
	{ value: 'pixel', label: 'Pixel' },
	{ value: 'liquid-metal', label: 'Liquid metal' },
	{ value: 'thread', label: 'Thread' },
	{ value: 'hatching', label: 'Hatching' },
	{ value: 'chalk', label: 'Chalk' },
	{ value: 'linocut', label: 'Linocut' },
	{ value: 'pointillism', label: 'Pointillism' },
	{ value: 'mosaic', label: 'Mosaic' },
	{ value: 'low-poly', label: 'Low poly' },
	{ value: 'wireframe', label: 'Wireframe' }
];

export const ENTRANCES: Array<{ value: EntranceSettings['type']; label: string }> = [
	{ value: 'auto', label: 'Auto' },
	{ value: 'draw', label: 'Draw' },
	{ value: 'grow', label: 'Grow' },
	{ value: 'fade', label: 'Fade' },
	{ value: 'none', label: 'None' }
];

export const EASINGS: Array<{ value: EntranceSettings['easing']; label: string }> = [
	{ value: 'enter', label: 'Enter' },
	{ value: 'standard', label: 'Standard' },
	{ value: 'emphasized', label: 'Emphasized' },
	{ value: 'linear', label: 'Linear' },
	{ value: 'sineInOut', label: 'Sine in and out' },
	{ value: 'quintOut', label: 'Quint out' },
	{ value: 'quintInOut', label: 'Quint in and out' },
	{ value: 'expoOut', label: 'Expo out' }
];

/** Whether it is drawn along its shape, and so starts somewhere. */
export const isDrawn = ({ entrance, shape, picture }: BackgroundSettings) =>
	(entrance.type === 'auto' ? (picture ? 'grow' : SUITED[shape]) : entrance.type) === 'draw';

/** The textures whose pattern has a direction. */
export const ANGLED: string[] = [
	'ribbed-glass',
	'halftone',
	'silk',
	'hatching',
	'chalk',
	'linocut'
];

/** How far the dials of a shape go: past that it leaves the box, or nothing changes. */
export const limits = (shape: BackgroundShape) => ({
	scale: ({ ring: 1.6, orb: 2, spiral: 2 } as Record<string, number>)[shape] ?? 3,
	breadth: shape === 'spiral' ? 1 : 1.5
});

/** The settings with another shape, inside its limits. */
export function withShape(from: BackgroundSettings, shape: BackgroundShape): BackgroundSettings {
	const { scale, breadth } = limits(shape);
	return {
		...from,
		shape,
		picture: null,
		scale: Math.min(from.scale, scale),
		breadth: Math.min(from.breadth, breadth)
	};
}

/** The settings with a picture in place of the shape, laid out as it is. */
export const withPicture = (
	from: BackgroundSettings,
	picture: PictureSettings
): BackgroundSettings => {
	const { scale, amplitude, breadth, softness, warp, angle, x, y } = DEFAULTS;
	const own = { ...picture, ownColors: from.picture?.ownColors ?? picture.ownColors };
	const place = from.picture ? {} : { amplitude, breadth, softness, warp, angle, x, y };
	return { ...from, ...place, scale: picture.fit === 'contain' ? 0.9 : scale, picture: own };
};

const NUMBERS = [
	'scale',
	'amplitude',
	'breadth',
	'softness',
	'tail',
	'warp',
	'angle',
	'x',
	'y',
	'seed',
	'speed'
] as const;

/** The settings as the props of a Background. */
export function toProps({
	textures,
	colors,
	entrance,
	pointer,
	picture,
	...rest
}: BackgroundSettings) {
	const { type, ...times } = entrance;
	return {
		...rest,
		image: picture
			? { src: picture.src, fit: picture.fit, ownColors: picture.ownColors }
			: undefined,
		entrance: type !== 'none' && { ...times, type: type === 'auto' ? undefined : type },
		interactive: pointer.on && { scale: pointer.scale, strength: pointer.strength },
		colors: colors ?? undefined,
		texture: textures.flatMap(({ type, ...own }) => (type === 'none' ? [] : [{ type, ...own }]))
	};
}

/** The code that draws them, with only what differs from the defaults. */
export function toCode(settings: BackgroundSettings): string {
	const quote = (value: string) => `'${value}'`;
	const lines: string[] = [];
	const { picture } = settings;
	if (picture) {
		const own = [
			`src: ${quote(picture.path)}`,
			picture.fit !== 'cover' && `fit: ${quote(picture.fit)}`,
			picture.ownColors && 'ownColors: true'
		].filter(Boolean);
		lines.push(own.length > 1 ? `image={{ ${own.join(', ')} }}` : `image="${picture.path}"`);
	} else if (settings.shape !== DEFAULTS.shape) lines.push(`shape="${settings.shape}"`);
	for (const name of NUMBERS)
		if (settings[name] !== DEFAULTS[name] && !(picture && name === 'tail'))
			lines.push(`${name}={${settings[name]}}`);
	if (settings.colors) lines.push(`colors={[${settings.colors.map(quote).join(', ')}]}`);
	if (settings.base !== DEFAULTS.base) lines.push(`base="${settings.base}"`);
	const layers = toProps(settings).texture.map(({ type, scale, strength, angle }) => {
		const own = [
			scale !== CLEAN.scale && `scale: ${scale}`,
			strength !== CLEAN.strength && `strength: ${strength}`,
			angle !== CLEAN.angle && ANGLED.includes(type) && `angle: ${angle}`
		].filter(Boolean);
		return own.length ? `{ type: ${quote(type)}, ${own.join(', ')} }` : quote(type);
	});
	if (layers.length > 1) lines.push(`texture={[${layers.join(', ')}]}`);
	else if (layers[0]?.startsWith("'")) lines.push(`texture="${layers[0].slice(1, -1)}"`);
	else if (layers.length) lines.push(`texture={${layers[0]}}`);
	const { type, ...times } = settings.entrance;
	if (type === 'none') lines.push('entrance={false}');
	else {
		const own = Object.entries(times).filter(
			([name, value]) =>
				value !== DEFAULTS.entrance[name as keyof typeof times] &&
				(name !== 'from' || isDrawn(settings))
		);
		const set = own.map(
			([name, value]) => `${name}: ${typeof value === 'string' ? quote(value) : value}`
		);
		if (set.length)
			lines.push(
				`entrance={{ ${[...(type === 'auto' ? [] : [`type: ${quote(type)}`]), ...set].join(', ')} }}`
			);
		else if (type !== 'auto') lines.push(`entrance="${type}"`);
	}
	const { on, ...pull } = settings.pointer;
	if (on) {
		const own = (['scale', 'strength'] as const)
			.filter((name) => pull[name] !== DEFAULTS.pointer[name])
			.map((name) => `${name}: ${pull[name]}`);
		lines.push(own.length ? `interactive={{ ${own.join(', ')} }}` : 'interactive');
	}
	lines.push('class="h-96"');
	return `<Background\n${lines.map((line) => `\t${line}`).join('\n')}\n/>`;
}

type Range = [min: number, max: number];

const between = ([min, max]: Range, step = 0.05) =>
	Number((Math.round((min + Math.random() * (max - min)) / step) * step).toFixed(2));
const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

// Where each one still looks composed.
const SCALES: Record<BackgroundShape, Range> = {
	wave: [0.7, 1.8],
	arch: [0.7, 1.6],
	slope: [0.8, 1.8],
	ring: [0.8, 1.3],
	orb: [0.8, 1.4],
	spiral: [0.7, 1.4],
	flow: [0.7, 1.6]
};
const LOOKS: Record<BackgroundTexture, { scale: Range; strength: Range }> = {
	grain: { scale: [0.8, 1.8], strength: [0.35, 0.9] },
	dither: { scale: [0.6, 1.4], strength: [0.4, 0.9] },
	halftone: { scale: [0.6, 1.4], strength: [0.5, 1] },
	thread: { scale: [0.7, 1.5], strength: [0.35, 0.9] },
	pixel: { scale: [0.6, 1.4], strength: [0.4, 0.7] },
	'ribbed-glass': { scale: [0.6, 1.6], strength: [0.35, 0.8] },
	smoke: { scale: [0.8, 1.5], strength: [0.4, 0.8] },
	silk: { scale: [0.8, 1.6], strength: [0.4, 0.8] },
	'liquid-metal': { scale: [0.8, 1.5], strength: [0.4, 0.75] },
	hatching: { scale: [0.8, 1.4], strength: [0.4, 0.8] },
	chalk: { scale: [0.8, 1.6], strength: [0.4, 0.8] },
	linocut: { scale: [0.7, 1.4], strength: [0.35, 0.7] },
	pointillism: { scale: [0.7, 1.5], strength: [0.4, 0.8] },
	mosaic: { scale: [0.7, 1.5], strength: [0.4, 0.8] },
	'low-poly': { scale: [0.7, 1.5], strength: [0.4, 0.8] },
	wireframe: { scale: [0.7, 1.4], strength: [0.4, 0.9] }
};
// What goes well over another texture.
const OVER: BackgroundTexture[] = [
	'grain',
	'grain',
	'thread',
	'halftone',
	'ribbed-glass',
	'silk',
	'wireframe'
];

const shuffled = (type: BackgroundTexture | 'none'): TextureSettings =>
	type === 'none'
		? CLEAN
		: {
				...CLEAN,
				type,
				scale: between(LOOKS[type].scale, 0.1),
				strength: between(LOOKS[type].strength)
			};

/** Other settings, inside the range where a background still looks composed. The colors stay. */
export function shuffle(from: BackgroundSettings): BackgroundSettings {
	const shape = pick(SHAPES);
	const centered = shape === 'ring' || shape === 'orb' || shape === 'spiral';
	const first = pick(TEXTURES).value;
	const second = pick(OVER);
	const stacked = first !== 'none' && first !== second && Math.random() < 0.3;
	const dressed = {
		seed: Math.ceil(Math.random() * 999),
		textures: [shuffled(first), stacked ? shuffled(second) : CLEAN] as [
			TextureSettings,
			TextureSettings
		]
	};
	// A picture is already composed: only what it is made of changes.
	if (from.picture) return { ...from, ...dressed };
	return {
		...from,
		...dressed,
		shape,
		scale: between(SCALES[shape]),
		amplitude: between([0.2, 0.8]) * (shape !== 'flow' && Math.random() < 0.4 ? -1 : 1),
		breadth: between([0.45, 0.9]),
		softness: Math.random() < 0.15 ? between([0, 0.5]) : 1,
		tail: between([0.2, 0.9]),
		warp: between([0, 0.5]),
		angle: centered ? 0 : pick([0, 0, -30, 30, 180, 90, -60]),
		x: between([0.3, 0.7]),
		y: between([0.35, 0.7])
	};
}
