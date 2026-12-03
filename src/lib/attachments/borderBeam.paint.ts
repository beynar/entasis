/**
 * @license
 * Adapted from border-beam by Jakub Antalik (https://github.com/Jakubantalik/Libraries.dev,
 * packages/border-beam; npm `border-beam` 1.4.1).
 *
 * MIT License
 *
 * Copyright (c) 2026 Jakub Antalik
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

// What the beam paints. The light is a set of coloured blobs pinned around the border; a wide
// mask turning around the element (`--border-beam-angle`) shows the blobs it passes over, so the
// colour changes as the light travels. Three layers carry it: a stroke on the border, a soft
// inner glow along the inside of the border, and a blurred white bloom at the head of the light.
// The `line` variant has no rotation: a light slides along the bottom edge and breathes.
//
// The values are the original's, tuned by hand for a dark and a light surface. With theme
// colours, each blob takes the roles in turn instead of its rainbow colour.

export type BorderBeamLook = 'rotate' | 'compact' | 'line';

const MOTION_PROPERTIES = {
	// How far the light has gone around the border: 360deg is one lap.
	turn: ['<angle>', '0deg'],
	// The element's proportions: the share of a quarter lap (90deg) that half its width takes.
	span: ['<angle>', '45deg'],
	angle: ['<angle>', '0deg'],
	x: ['<number>', '0.5'],
	w: ['<number>', '1'],
	h: ['<number>', '1'],
	spike: ['<number>', '1'],
	spike2: ['<number>', '1'],
	edge: ['<number>', '1']
} as const;

export type BeamProperty = keyof typeof MOTION_PROPERTIES;

const v = (name: BeamProperty) => `var(--border-beam-${name})`;

// The turning gradients are laid out along the border by distance, not by angle. Seen from the
// element's centre, a short side of a wide element covers a small angle: a gradient turned as a
// rigid wheel would sweep the light across it several times faster than along a long side. So
// each stop of those gradients has its own angle, a custom property: the angle, from the
// gradient's start, at which the border has run that stop's share of its length. The browser
// works those angles out on every frame (`beamLayout`), and every part of the light keeps one
// speed on every side.
const stops = new Set<number>();

// Between two stops a conic gradient still blends by angle, and near a corner of a long element
// that is far from blending by distance: a fade's edge would lag, then jump across the corner.
// So a fade gets a stop every half percent of the border, close enough to stray by a pixel or two.
const GRID = 0.5;

const stopName = (percent: number) => `--border-beam-at-${`${percent}`.replace('.', '_')}`;

// The angle of the point `percent` of the way along the border from the gradient's start.
const along = (percent: number) => {
	stops.add(percent);
	return `var(${stopName(percent)})`;
};

/** Custom properties the beam moves, as name → [syntax, initial value]. Registered, so they interpolate. */
export const beamProperties = (): Record<string, readonly [string, string]> => ({
	...Object.fromEntries(
		Object.entries(MOTION_PROPERTIES).map(([name, value]) => [`--border-beam-${name}`, value])
	),
	// Unmoved, the stops are an even wheel.
	...Object.fromEntries(
		[...stops].map((percent) => [
			stopName(percent),
			['<angle>', `${round(percent * 3.6)}deg`] as const
		])
	)
});

/** One lap of the light, in ms. */
export const LAP_MS = { rotate: 1960, compact: 1960, line: 3100 } as const;

type Preset = {
	stroke: number;
	inner: number;
	bloom: number;
	shadow: string;
	saturation: number;
};

const PRESETS: Record<BorderBeamLook, { dark: Preset; light: Preset }> = {
	compact: {
		dark: {
			stroke: 0.46,
			inner: 0.24,
			bloom: 0.38,
			shadow: 'rgba(255, 255, 255, 0.3)',
			saturation: 1.2
		},
		light: { stroke: 0.12, inner: 0.3, bloom: 0.16, shadow: 'rgba(0, 0, 0, 0.14)', saturation: 1.8 }
	},
	rotate: {
		dark: {
			stroke: 0.26,
			inner: 0.42,
			bloom: 0.24,
			shadow: 'rgba(255, 255, 255, 0.27)',
			saturation: 1.2
		},
		light: {
			stroke: 0.12,
			inner: 0.26,
			bloom: 0.34,
			shadow: 'rgba(0, 0, 0, 0.14)',
			saturation: 1.5
		}
	},
	line: {
		dark: {
			stroke: 1.14,
			inner: 0.7,
			bloom: 0.8,
			shadow: 'rgba(255, 255, 255, 0.1)',
			saturation: 1.2
		},
		light: {
			stroke: 0.16,
			inner: 0.32,
			bloom: 0.3,
			shadow: 'rgba(0, 0, 0, 0.14)',
			saturation: 1.95
		}
	}
};

const BRIGHTNESS = 1.3;
/** How many times the original's opacities full intensity reaches. */
const INTENSITY_GAIN = 4;
/** How far the rainbow's hues sway, in degrees either way. */
export const HUE_RANGE = 30;

// [colour, x, y, width, height]: an ellipse pinned on the border.
type Blob = readonly [string, string, string, number, number];

const RING: readonly Blob[] = [
	['rgb(255, 50, 100)', '33%', '-7.4%', 70, 40],
	['rgb(40, 140, 255)', '12%', '-5%', 60, 35],
	['rgb(50, 200, 80)', '2.1%', '68.3%', 40, 70],
	['rgb(30, 185, 170)', '2.1%', '68.3%', 20, 35],
	['rgb(100, 70, 255)', '74.4%', '100%', 180, 32],
	['rgb(40, 140, 255)', '55%', '100%', 85, 26],
	['rgb(255, 120, 40)', '93.9%', '0%', 74, 32],
	['rgb(240, 50, 180)', '100%', '27.1%', 26, 42],
	['rgb(180, 40, 240)', '100%', '27.1%', 52, 48]
];

// The original sizes its blobs in px, for a card of this size, and places them in percent: on a
// longer side they would drift apart and leave dark gaps between two colours. So along its edge
// a blob takes the share of the side it has on that card, and neighbours overlap the same way on
// any element. Its depth, into the element, stays in px.
const DESIGN = { width: 348, height: 122 };

const ellipse = ([, , y, w, h]: Blob, scale = 1) => {
	const onTopOrBottom = parseFloat(y) <= 0 || parseFloat(y) >= 100;
	return onTopOrBottom
		? `${round((w * scale * 100) / DESIGN.width)}% ${Math.round(h * scale)}px`
		: `${Math.round(w * scale)}px ${round((h * scale * 100) / DESIGN.height)}%`;
};

// [blob, inner alpha]
const COMPACT_RING: readonly (readonly [Blob, number])[] = [
	[['rgb(50, 200, 80)', '2%', '68%', 9, 18], 0.5],
	[['rgb(30, 185, 170)', '2%', '68%', 4, 8], 0.45],
	[['rgb(255, 120, 40)', '72%', '-3%', 59, 9], 0.35],
	[['rgb(100, 70, 255)', '74%', '100%', 42, 7], 0.35],
	[['rgb(240, 50, 180)', '100%', '27%', 10, 17], 0.3],
	[['rgb(180, 40, 240)', '100%', '27%', 10, 18], 0.4],
	[['rgb(40, 140, 255)', '100%', '27%', 5, 10], 0.3],
	[['rgb(255, 50, 100)', '100%', '27%', 11, 12], 0.3]
];

// [colour, width, height, x offset, y offset]: blobs riding with the light on the bottom edge.
type Spot = readonly [string, number, number, number, number];

const LINE_STROKE: Record<'dark' | 'light', readonly Spot[]> = {
	dark: [
		['rgb(255, 50, 100)', 36, 36, 0, 2],
		['rgb(40, 180, 220)', 30, 32, 39, 0],
		['rgb(50, 200, 80)', 33, 28, -36, 2],
		['rgb(180, 40, 240)', 29, 34, -54, 0],
		['rgb(255, 160, 30)', 27, 30, 51, -1],
		['rgb(100, 70, 255)', 36, 24, 21, 1],
		['rgb(40, 140, 255)', 30, 22, -21, 0],
		['rgb(240, 50, 180)', 25, 28, 66, 1],
		['rgb(30, 185, 170)', 23, 30, -66, -1]
	],
	light: [
		['rgb(255, 50, 100)', 45, 36, 0, 2],
		['rgb(40, 140, 255)', 35, 32, 65, 0],
		['rgb(50, 200, 80)', 40, 28, -60, 2],
		['rgb(180, 40, 240)', 35, 34, -90, 0],
		['rgb(30, 185, 170)', 38, 30, 85, -1],
		['rgb(100, 70, 255)', 50, 24, 35, 1],
		['rgb(40, 140, 255)', 40, 22, -35, 0],
		['rgb(255, 120, 40)', 35, 28, 110, 1],
		['rgb(240, 50, 180)', 30, 30, -110, -1]
	]
};

// [spot, alpha]: the inner glow under the light, always just above the bottom edge.
const LINE_INNER: readonly (readonly [Spot, number])[] = [
	[['rgb(255, 50, 100)', 33, 30, 0, 0], 0.48],
	[['rgb(40, 180, 220)', 24, 26, 39, -3], 0.42],
	[['rgb(50, 200, 80)', 27, 24, -36, 0], 0.48],
	[['rgb(180, 40, 240)', 23, 28, -54, -2], 0.42],
	[['rgb(255, 160, 30)', 24, 24, 51, -1], 0.5],
	[['rgb(100, 70, 255)', 30, 20, 21, 0], 0.45],
	[['rgb(40, 140, 255)', 25, 18, -21, -2], 0.4],
	[['rgb(240, 50, 180)', 21, 24, 66, 0], 0.45],
	[['rgb(30, 185, 170)', 18, 26, -66, -1], 0.52]
];

// The bloom's light spikes along the bottom edge: [colour, core alpha, tail alpha].
type Spike = readonly [string, number, number];

const LINE_SPIKES: Record<'dark' | 'light', { lead: readonly Spike[]; spikes: readonly Spike[] }> =
	{
		dark: {
			lead: [
				['rgb(255, 60, 80)', 1, 1],
				['rgb(40, 190, 180)', 0.98, 0.49]
			],
			spikes: [
				['rgb(100, 70, 255)', 1, 1],
				['rgb(255, 170, 40)', 0.59, 0.29],
				['rgb(50, 200, 100)', 1, 1],
				['rgb(200, 50, 240)', 0.91, 0.45],
				['rgb(40, 140, 255)', 1, 1]
			]
		},
		light: {
			lead: [
				['rgb(200, 30, 60)', 1, 0.85],
				['rgb(20, 150, 140)', 1, 0.7]
			],
			spikes: [
				['rgb(80, 50, 200)', 1, 0.8],
				['rgb(210, 130, 0)', 0.7, 0.46],
				['rgb(30, 160, 70)', 1, 0.82],
				['rgb(160, 30, 190)', 1, 0.7],
				['rgb(30, 100, 200)', 1, 0.78]
			]
		}
	};

const round = (value: number) => Math.round(value * 1000) / 1000;

const alpha = (color: string, amount: number) =>
	amount >= 1 ? color : `color-mix(in srgb, ${color} ${round(amount * 100)}%, transparent)`;

const offset = (value: number) =>
	value === 0 ? '' : value > 0 ? ` + ${value}px` : ` - ${Math.abs(value)}px`;

// A conic gradient travelling with the light: [percent of the border, alpha] stops in `ink`.
// Where the alpha changes between two stops, more stops are added on the grid.
const turning = (ink: string, stops: readonly (readonly [number, number])[]) => {
	const dense = stops.flatMap(([at, a], index) => {
		if (index === 0) return [[at, a]];
		const [from, before] = stops[index - 1];
		const steps = a === before ? 1 : Math.max(1, Math.round((at - from) / GRID));
		return Array.from({ length: steps }, (_, step) => {
			const share = (step + 1) / steps;
			return [round(from + (at - from) * share), round(before + (a - before) * share)];
		});
	});
	return `conic-gradient(from ${v('angle')}, transparent 0deg, ${dense
		.map(([at, a]) => `${a === 0 ? 'transparent' : `rgba(${ink}, ${a})`} ${along(at)}`)
		.join(', ')}, transparent 360deg)`;
};

// The window through which the light shows: most of the turn, fading at both ends.
const WINDOW = turning('0, 0, 0', [
	[30, 0],
	[36, 0.1],
	[44, 0.35],
	[52, 1],
	[80, 1],
	[86, 0.35],
	[92, 0.1],
	[95, 0]
]);

const COMPACT_INNER_WINDOW = turning('0, 0, 0', [
	[22, 0],
	[28, 0.12],
	[36, 0.4],
	[46, 1],
	[82, 1],
	[88, 0.4],
	[94, 0.12],
	[97, 0]
]);

// A white (black, on a light surface) streak at the head of the light.
const STREAK = {
	dark: turning('255, 255, 255', [
		[54, 0],
		[57, 0.1],
		[60, 0.3],
		[63, 0.6],
		[66, 0.75],
		[69, 0.6],
		[72, 0.3],
		[75, 0.1],
		[78, 0]
	]),
	light: turning('0, 0, 0', [
		[54, 0],
		[57, 0.08],
		[60, 0.2],
		[63, 0.4],
		[66, 0.55],
		[69, 0.4],
		[72, 0.2],
		[75, 0.08],
		[78, 0]
	])
};

const HEAD = {
	dark: turning('255, 255, 255', [
		[58, 0],
		[62, 0.03],
		[65, 0.08],
		[67, 0.2],
		[69, 0.45],
		[70, 0.85],
		[70.5, 0.85],
		[71.5, 0.45],
		[73, 0.2],
		[75, 0.08],
		[78, 0.03],
		[82, 0]
	]),
	light: turning('0, 0, 0', [
		[58, 0],
		[62, 0.02],
		[65, 0.08],
		[67, 0.2],
		[69, 0.4],
		[70, 0.6],
		[70.5, 0.6],
		[71.5, 0.4],
		[73, 0.2],
		[75, 0.08],
		[78, 0.02],
		[82, 0]
	])
};

// Everything inside the padding is masked away, leaving a ring as wide as the padding.
const RING_MASK = 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)';
// The inner glow keeps to a band 28px wide along each edge.
const EDGE_MASK =
	'linear-gradient(#000, transparent 28px, transparent calc(100% - 28px), #000), linear-gradient(to right, #000, transparent 28px, transparent calc(100% - 28px), #000)';

const lineWindow = (w: number, h: number, mid: number) =>
	`radial-gradient(ellipse calc(${w}px * ${v('w')}) calc(${h}px * ${v('h')}) at calc(${v('x')} * 100%) 100%, #000 0%, rgba(0, 0, 0, 0.5) ${mid}%, transparent 100%)`;

export type Paint = {
	/** Layer styles, as CSS property → value. */
	inner: Record<string, string>;
	stroke: Record<string, string>;
	bloom: Record<string, string>;
	/** The filter the colour layers sway through (and the bloom's, for `line`), without the hue. */
	tone: string;
	bloomTone: string;
	/** Whether the bloom's filter sways too. */
	bloomSways: boolean;
	/** The bloom's blur, in px. */
	blur: number;
};

export type PaintInput = {
	look: BorderBeamLook;
	dark: boolean;
	/** Theme colours (CSS values) taking the blobs in turn, or null for the rainbow. */
	palette: readonly string[] | null;
	intensity: number;
	/** 0 to 1, 0.5 being the original's glow. */
	glow: number;
	width: number;
};

export function paintBorderBeam({
	look,
	dark,
	palette,
	intensity,
	glow,
	width
}: PaintInput): Paint {
	const preset = PRESETS[look][dark ? 'dark' : 'light'];
	const pick = (index: number, color: string) =>
		palette ? palette[index % palette.length] : color;
	// Glow 0.5 is the original; 1 doubles the glow layers and widens the bloom by half.
	const glowGain = glow * 2;
	const blur = round(Math.max(0.5, 8 * (0.5 + glow)));
	// The original's light is faint. `intensity` runs from nothing to four times its opacities
	// (each kept to 1), so 0.25 is the original's level.
	const gain = intensity * INTENSITY_GAIN;
	const opacity = (value: number) => `${round(Math.min(1, value * gain))}`;
	const tone = `brightness(${BRIGHTNESS}) saturate(${preset.saturation})`;

	if (look === 'line') {
		const spots = LINE_STROKE[dark ? 'dark' : 'light']
			.map(
				([color, w, h, dx, dy], i) =>
					`radial-gradient(ellipse calc(${w}px * ${v('w')}) calc(${h}px * ${v('h')}) at calc(${v('x')} * 100%${offset(dx)}) calc(100%${offset(dy)}), ${pick(i, color)}, transparent)`
			)
			.join(', ');
		const glint = dark
			? `radial-gradient(ellipse calc(24px * ${v('w')}) calc(28px * ${v('h')}) at calc(${v('x')} * 100%) calc(100% + 2px), rgba(255, 255, 255, 0.38) 0%, rgba(255, 255, 255, 0.12) 30%, transparent 65%)`
			: `radial-gradient(ellipse calc(35px * ${v('w')}) calc(28px * ${v('h')}) at calc(${v('x')} * 100%) calc(100% + 2px), rgba(0, 0, 0, 0.6) 0%, rgba(0, 0, 0, 0.25) 35%, transparent 70%)`;
		const inner = LINE_INNER.map(
			([[color, w, h, dx, dy], a], i) =>
				`radial-gradient(ellipse calc(${w}px * ${v('w')}) calc(${h}px * ${v('h')}) at calc(${v('x')} * 100%${offset(dx)}) calc(100%${offset(-Math.abs(dy))}), ${alpha(pick(i, color), a)}, transparent)`
		).join(', ');
		const window = lineWindow(78, 60, 45);
		const edge = (value: number) => `calc(${v('edge')} * ${round(Math.min(1, value * gain))})`;
		return {
			stroke: {
				padding: `${width}px`,
				background: `${glint}, ${spots}`,
				mask: `${window}, ${RING_MASK}`,
				'mask-composite': 'intersect, exclude',
				opacity: edge(preset.stroke)
			},
			inner: {
				background: inner,
				'box-shadow': `inset 0 0 9px 1px ${preset.shadow}`,
				mask: `${window}, ${EDGE_MASK}`,
				'mask-composite': 'intersect, add',
				opacity: edge(preset.inner * glowGain)
			},
			bloom: {
				padding: '0',
				background: lineBloom(dark, (i, color) => pick(i, color)),
				mask: lineWindow(84, 110, 35),
				'mask-composite': 'add',
				opacity: edge(preset.bloom * glowGain)
			},
			tone,
			bloomTone: `blur(${blur}px) ${tone}`,
			bloomSways: true,
			blur
		};
	}

	const compact = look === 'compact';
	const blobs = compact ? COMPACT_RING.map(([blob]) => blob) : RING;
	const stroke = blobs
		.map((blob, i) => {
			const [color, x, y, w, h] = blob;
			const size = compact ? `${w}px ${h}px` : ellipse(blob);
			return `radial-gradient(ellipse ${size} at ${x} ${y}, ${pick(i, color)}, transparent)`;
		})
		.join(', ');
	const inner = compact
		? COMPACT_RING.map(
				([[color, x, y, w, h], a], i) =>
					`radial-gradient(ellipse ${w}px ${h}px at ${x} ${y}, ${alpha(pick(i, color), a)}, transparent)`
			).join(', ')
		: RING.map((blob, i) => {
				const [color, x, y] = blob;
				return `radial-gradient(ellipse ${ellipse(blob, 0.9)} at ${x} ${y}, ${alpha(pick(i, color), 0.45)}, transparent)`;
			}).join(', ');
	return {
		stroke: {
			padding: `${width}px`,
			background: `${STREAK[dark ? 'dark' : 'light']}, ${stroke}`,
			mask: `${WINDOW}, ${RING_MASK}`,
			'mask-composite': 'intersect, exclude',
			opacity: opacity(preset.stroke)
		},
		inner: {
			background: inner,
			'box-shadow': `inset 0 0 ${compact ? 5 : 9}px 1px ${preset.shadow}`,
			mask: compact ? COMPACT_INNER_WINDOW : `${WINDOW}, ${EDGE_MASK}`,
			'mask-composite': compact ? 'add' : 'intersect, add',
			opacity: opacity(preset.inner * glowGain)
		},
		bloom: {
			padding: `${width}px`,
			background: HEAD[dark ? 'dark' : 'light'],
			mask: RING_MASK,
			'mask-composite': 'exclude',
			opacity: opacity(preset.bloom * glowGain)
		},
		tone,
		bloomTone: `blur(${blur}px) ${tone}`,
		bloomSways: false,
		blur
	};
}

// The `line` bloom: thin light spikes standing on the bottom edge, a glint under the light and,
// on a light surface, a soft shade under it.
function lineBloom(dark: boolean, pick: (index: number, color: string) => string) {
	const { lead, spikes } = LINE_SPIKES[dark ? 'dark' : 'light'];
	const tint = ([color, a, b]: Spike, index: number): [string, string] => {
		const base = pick(index, color);
		return [alpha(base, a), alpha(base, b)];
	};
	const [p1, p2] = tint(lead[0], 0);
	const [s1, s2] = tint(lead[1], 1);
	const n = spikes.map((spike, i) => tint(spike, i + 2));
	const spike = v('spike');
	const spike2 = v('spike2');
	const h = v('h');
	const layers = [
		`radial-gradient(ellipse calc(0.8px * ${spike}) calc(92px * ${h}) at 8% calc(100% - 2px), ${p1}, ${p2} 30%, transparent 88%)`,
		`radial-gradient(ellipse calc(10px * ${spike2}) calc(35px * ${h}) at 22% calc(100% - 4px), ${s1}, ${s2} 50%, transparent 95%)`,
		`radial-gradient(ellipse calc(2px * (2 - ${spike})) calc(72px * ${h}) at 36% calc(100% - 3px), ${n[0][0]}, ${n[0][1]} 40%, transparent 90%)`,
		`radial-gradient(ellipse calc(14px * ${spike2}) calc(28px * ${h}) at 50% calc(100% - 2px), ${n[1][0]}, ${n[1][1]} 55%, transparent 96%)`,
		`radial-gradient(ellipse calc(1.2px * (2 - ${spike2})) calc(85px * ${h}) at 64% calc(100% - 4px), ${n[2][0]}, ${n[2][1]} 35%, transparent 89%)`,
		`radial-gradient(ellipse calc(7px * ${spike}) calc(45px * ${h}) at 78% calc(100% - 2px), ${n[3][0]}, ${n[3][1]} 48%, transparent 94%)`,
		`radial-gradient(ellipse calc(${dark ? '0.6px' : '1px'} * (2 - ${spike})) calc(60px * ${h}) at 92% calc(100% - 3px), ${n[4][0]}, ${n[4][1]} 42%, transparent 91%)`
	];
	if (dark) {
		layers.push(
			`radial-gradient(ellipse calc(21px * ${spike}) calc(15px * ${spike2}) at calc(${v('x')} * 100%) calc(100% + 1px), rgba(255, 255, 255, 1) 0%, rgba(255, 255, 255, 0.9) 20%, rgba(255, 255, 255, 0.5) 50%, transparent 100%)`,
			`radial-gradient(ellipse calc(42px * ${v('w')}) calc(40px * ${h}) at calc(${v('x')} * 100%) 100%, rgba(255, 255, 255, 0.3) 0%, rgba(255, 255, 255, 0.12) 25%, rgba(255, 255, 255, 0.03) 55%, transparent 80%)`
		);
	} else {
		layers.push(
			`radial-gradient(ellipse calc(50px * ${v('w')}) calc(32px * ${h}) at calc(${v('x')} * 100%) 100%, rgba(0, 0, 0, 0.5) 0%, rgba(0, 0, 0, 0.18) 30%, rgba(0, 0, 0, 0.03) 60%, transparent 85%)`
		);
	}
	return layers.join(', ');
}

// The angle, seen from the element's centre, of the point `percent` of the border further along
// than the light's start. Going around a rectangle at an even speed, x and y are triangle waves
// (`asin(sin())`) cut flat (`clamp()`) while the point runs along a side.
const angleAlong = (percent: number) => {
	const at = percent ? `${v('turn')} + ${round(percent * 3.6)}deg` : v('turn');
	const x = `clamp(-1 * ${v('span')}, asin(sin(${at})), ${v('span')})`;
	const y = `clamp(${v('span')} - 90deg, asin(cos(${at})), 90deg - ${v('span')})`;
	return `atan2(${x}, ${y})`;
};

let layout: Record<string, string> | undefined;

/**
 * Where the gradients start and where each of their stops is, as CSS the browser works out from
 * how far the light has turned (`--border-beam-turn`) and the element's proportions
 * (`--border-beam-span`): the light keeps an even speed along the border.
 */
export const beamLayout = (): Record<string, string> =>
	(layout ??= {
		'--border-beam-angle': angleAlong(0),
		...Object.fromEntries(
			[...stops].map((percent) => [
				stopName(percent),
				`mod(${angleAlong(percent)} - ${v('angle')}, 360deg)`
			])
		)
	});

/** The element's proportions, for `--border-beam-span`. */
export const beamSpan = (width: number, height: number) =>
	`${round((90 * width) / Math.max(1, width + height))}deg`;

type Frames = { duration: number; keyframes: Keyframe[] };

const frames = (
	property: BeamProperty,
	stops: readonly (readonly [number, number])[],
	duration: number,
	easing = 'linear'
): Frames => ({
	duration,
	keyframes: stops.map(([at, value]) => ({
		offset: at,
		[`--border-beam-${property}`]: `${value}`,
		easing
	}))
});

/**
 * The animations that move the light, one lap each at speed 1. Laid out by distance, the turn
 * moves the light along the border; otherwise it turns the gradients as a wheel.
 */
export function borderBeamMotion(look: BorderBeamLook, byDistance: boolean): Frames[] {
	if (look !== 'line') {
		const property = byDistance ? '--border-beam-turn' : '--border-beam-angle';
		return [
			{ duration: LAP_MS[look], keyframes: [{ [property]: '0deg' }, { [property]: '360deg' }] }
		];
	}
	const lap = LAP_MS.line;
	const travel = [0.06, 0.15, 0.25, 0.35, 0.44, 0.5, 0.56, 0.65, 0.75, 0.85, 0.94];
	const spread = [0.5, 0.8, 1.1, 1.3, 1.45, 1.5, 1.45, 1.3, 1.1, 0.8, 0.5];
	return [
		frames(
			'x',
			travel.map((x, i) => [i / 10, x]),
			lap
		),
		frames(
			'w',
			spread.map((w, i) => [i / 10, w]),
			lap
		),
		frames(
			'edge',
			[
				[0, 0],
				[0.125, 0],
				[0.325, 1],
				[0.675, 1],
				[0.875, 0],
				[1, 0]
			],
			lap
		),
		frames(
			'h',
			[
				[0, 0.8],
				[0.25, 1.25],
				[0.55, 0.85],
				[0.8, 1.3],
				[1, 0.8]
			],
			lap * 1.3,
			'ease-in-out'
		),
		frames(
			'spike',
			[
				[0, 0.8],
				[0.25, 1.3],
				[0.5, 0.9],
				[0.75, 1.4],
				[1, 0.8]
			],
			lap * 1.33,
			'ease-in-out'
		),
		frames(
			'spike2',
			[
				[0, 1.2],
				[0.25, 0.7],
				[0.5, 1.4],
				[0.75, 0.8],
				[1, 1.2]
			],
			lap * 1.7,
			'ease-in-out'
		)
	];
}

/** The rainbow's slow sway through nearby hues, over `filter` (`before` goes first, a blur). */
export const sway = (before: string, tone: string, range: number): Keyframe[] =>
	[-range, range, -range].map((deg) => ({
		filter: `${before}hue-rotate(${deg}deg) ${tone}`,
		easing: 'ease-in-out'
	}));
