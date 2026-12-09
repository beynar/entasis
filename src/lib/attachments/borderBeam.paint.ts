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

export type BorderBeamLook = 'rotate' | 'compact' | 'line';

const MOTION_PROPERTIES = {
	turn: ['<angle>', '0deg'],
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
export const LAP_MS = { rotate: 1960, compact: 1960, line: 3100 } as const;
export const HUE_RANGE = 30;

const v = (name: BeamProperty) => `var(--border-beam-${name})`;
const round = (value: number) => Math.round(value * 1000) / 1000;
const stops = new Set<number>();
const GRID = 0.5;
const stopName = (p: number) => `--border-beam-at-${`${p}`.replace('.', '_')}`;
const along = (p: number) => (stops.add(p), `var(${stopName(p)})`);

export const beamProperties = (): Record<string, readonly [string, string]> => ({
	...Object.fromEntries(
		Object.entries(MOTION_PROPERTIES).map(([name, val]) => [`--border-beam-${name}`, val])
	),
	...Object.fromEntries(
		[...stops].map((p) => [stopName(p), ['<angle>', `${round(p * 3.6)}deg`] as const])
	)
});

type Preset = { stroke: number; inner: number; bloom: number; shadow: string; saturation: number };
const S_LIGHT = 'rgba(0, 0, 0, 0.14)';
const PRESETS: Record<BorderBeamLook, { dark: Preset; light: Preset }> = {
	compact: {
		dark: {
			stroke: 0.46,
			inner: 0.24,
			bloom: 0.38,
			shadow: 'rgba(255, 255, 255, 0.3)',
			saturation: 1.2
		},
		light: { stroke: 0.12, inner: 0.3, bloom: 0.16, shadow: S_LIGHT, saturation: 1.8 }
	},
	rotate: {
		dark: {
			stroke: 0.26,
			inner: 0.42,
			bloom: 0.24,
			shadow: 'rgba(255, 255, 255, 0.27)',
			saturation: 1.2
		},
		light: { stroke: 0.12, inner: 0.26, bloom: 0.34, shadow: S_LIGHT, saturation: 1.5 }
	},
	line: {
		dark: {
			stroke: 1.14,
			inner: 0.7,
			bloom: 0.8,
			shadow: 'rgba(255, 255, 255, 0.1)',
			saturation: 1.2
		},
		light: { stroke: 0.16, inner: 0.32, bloom: 0.3, shadow: S_LIGHT, saturation: 1.95 }
	}
};

const BRIGHTNESS = 1.3;
const INTENSITY_GAIN = 4;

const C_PINK = 'rgb(255, 50, 100)';
const C_BLUE = 'rgb(40, 140, 255)';
const C_GREEN = 'rgb(50, 200, 80)';
const C_TEAL = 'rgb(30, 185, 170)';
const C_INDIGO = 'rgb(100, 70, 255)';
const C_ORANGE = 'rgb(255, 120, 40)';
const C_MAGENTA = 'rgb(240, 50, 180)';
const C_VIOLET = 'rgb(180, 40, 240)';
const C_CYAN = 'rgb(40, 180, 220)';
const C_AMBER = 'rgb(255, 160, 30)';

type Blob = readonly [string, string, string, number, number];
const RING: readonly Blob[] = [
	[C_PINK, '33%', '-7.4%', 70, 40],
	[C_BLUE, '12%', '-5%', 60, 35],
	[C_GREEN, '2.1%', '68.3%', 40, 70],
	[C_TEAL, '2.1%', '68.3%', 20, 35],
	[C_INDIGO, '74.4%', '100%', 180, 32],
	[C_BLUE, '55%', '100%', 85, 26],
	[C_ORANGE, '93.9%', '0%', 74, 32],
	[C_MAGENTA, '100%', '27.1%', 26, 42],
	[C_VIOLET, '100%', '27.1%', 52, 48]
];

const ellipse = ([, , y, w, h]: Blob, scale = 1) =>
	parseFloat(y) <= 0 || parseFloat(y) >= 100
		? `${round((w * scale * 100) / 348)}% ${Math.round(h * scale)}px`
		: `${Math.round(w * scale)}px ${round((h * scale * 100) / 122)}%`;

const COMPACT_RING: readonly (readonly [Blob, number])[] = [
	[[C_GREEN, '2%', '68%', 9, 18], 0.5],
	[[C_TEAL, '2%', '68%', 4, 8], 0.45],
	[[C_ORANGE, '72%', '-3%', 59, 9], 0.35],
	[[C_INDIGO, '74%', '100%', 42, 7], 0.35],
	[[C_MAGENTA, '100%', '27%', 10, 17], 0.3],
	[[C_VIOLET, '100%', '27%', 10, 18], 0.4],
	[[C_BLUE, '100%', '27%', 5, 10], 0.3],
	[[C_PINK, '100%', '27%', 11, 12], 0.3]
];

type Spot = readonly [string, number, number, number, number];
const LINE_STROKE: Record<'dark' | 'light', readonly Spot[]> = {
	dark: [
		[C_PINK, 36, 36, 0, 2],
		[C_CYAN, 30, 32, 39, 0],
		[C_GREEN, 33, 28, -36, 2],
		[C_VIOLET, 29, 34, -54, 0],
		[C_AMBER, 27, 30, 51, -1],
		[C_INDIGO, 36, 24, 21, 1],
		[C_BLUE, 30, 22, -21, 0],
		[C_MAGENTA, 25, 28, 66, 1],
		[C_TEAL, 23, 30, -66, -1]
	],
	light: [
		[C_PINK, 45, 36, 0, 2],
		[C_BLUE, 35, 32, 65, 0],
		[C_GREEN, 40, 28, -60, 2],
		[C_VIOLET, 35, 34, -90, 0],
		[C_TEAL, 38, 30, 85, -1],
		[C_INDIGO, 50, 24, 35, 1],
		[C_BLUE, 40, 22, -35, 0],
		[C_ORANGE, 35, 28, 110, 1],
		[C_MAGENTA, 30, 30, -110, -1]
	]
};

const LINE_INNER: readonly (readonly [Spot, number])[] = [
	[[C_PINK, 33, 30, 0, 0], 0.48],
	[[C_CYAN, 24, 26, 39, -3], 0.42],
	[[C_GREEN, 27, 24, -36, 0], 0.48],
	[[C_VIOLET, 23, 28, -54, -2], 0.42],
	[[C_AMBER, 24, 24, 51, -1], 0.5],
	[[C_INDIGO, 30, 20, 21, 0], 0.45],
	[[C_BLUE, 25, 18, -21, -2], 0.4],
	[[C_MAGENTA, 21, 24, 66, 0], 0.45],
	[[C_TEAL, 18, 26, -66, -1], 0.52]
];

type Spike = readonly [string, number, number];
const LINE_SPIKES: Record<'dark' | 'light', readonly Spike[]> = {
	dark: [
		['rgb(255, 60, 80)', 1, 1],
		['rgb(40, 190, 180)', 0.98, 0.49],
		[C_INDIGO, 1, 1],
		['rgb(255, 170, 40)', 0.59, 0.29],
		['rgb(50, 200, 100)', 1, 1],
		['rgb(200, 50, 240)', 0.91, 0.45],
		[C_BLUE, 1, 1]
	],
	light: [
		['rgb(200, 30, 60)', 1, 0.85],
		['rgb(20, 150, 140)', 1, 0.7],
		['rgb(80, 50, 200)', 1, 0.8],
		['rgb(210, 130, 0)', 0.7, 0.46],
		['rgb(30, 160, 70)', 1, 0.82],
		['rgb(160, 30, 190)', 1, 0.7],
		['rgb(30, 100, 200)', 1, 0.78]
	]
};

const alpha = (color: string, amount: number) =>
	amount >= 1 ? color : `color-mix(in srgb, ${color} ${round(amount * 100)}%, transparent)`;

const offset = (val: number) =>
	val === 0 ? '' : val > 0 ? ` + ${val}px` : ` - ${Math.abs(val)}px`;

const turning = (ink: string, pts: readonly (readonly [number, number])[]) => {
	const dense = pts.flatMap(([at, a], i) => {
		if (!i) return [[at, a]];
		const [from, before] = pts[i - 1];
		const steps = a === before ? 1 : Math.max(1, Math.round((at - from) / GRID));
		return Array.from({ length: steps }, (_, s) => {
			const t = (s + 1) / steps;
			return [round(from + (at - from) * t), round(before + (a - before) * t)];
		});
	});
	return `conic-gradient(from ${v('angle')}, transparent 0deg, ${dense
		.map(([at, a]) => `${a === 0 ? 'transparent' : `rgba(${ink}, ${a})`} ${along(at)}`)
		.join(', ')}, transparent 360deg)`;
};

const zipStops = (xs: readonly number[], ys: readonly number[]) =>
	xs.map((x, i) => [x, ys[i]] as const);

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

const STREAK_X = [54, 57, 60, 63, 66, 69, 72, 75, 78];
const STREAK = {
	dark: turning('255, 255, 255', zipStops(STREAK_X, [0, 0.1, 0.3, 0.6, 0.75, 0.6, 0.3, 0.1, 0])),
	light: turning('0, 0, 0', zipStops(STREAK_X, [0, 0.08, 0.2, 0.4, 0.55, 0.4, 0.2, 0.08, 0]))
};

const HEAD_X = [58, 62, 65, 67, 69, 70, 70.5, 71.5, 73, 75, 78, 82];
const HEAD = {
	dark: turning(
		'255, 255, 255',
		zipStops(HEAD_X, [0, 0.03, 0.08, 0.2, 0.45, 0.85, 0.85, 0.45, 0.2, 0.08, 0.03, 0])
	),
	light: turning(
		'0, 0, 0',
		zipStops(HEAD_X, [0, 0.02, 0.08, 0.2, 0.4, 0.6, 0.6, 0.4, 0.2, 0.08, 0.02, 0])
	)
};

const RING_MASK = 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)';
const EDGE_MASK =
	'linear-gradient(#000, transparent 28px, transparent calc(100% - 28px), #000), linear-gradient(to right, #000, transparent 28px, transparent calc(100% - 28px), #000)';

const lineWindow = (w: number, h: number, mid: number) =>
	`radial-gradient(ellipse calc(${w}px * ${v('w')}) calc(${h}px * ${v('h')}) at calc(${v('x')} * 100%) 100%, #000 0%, rgba(0, 0, 0, 0.5) ${mid}%, transparent 100%)`;

export type Paint = {
	inner: Record<string, string>;
	stroke: Record<string, string>;
	bloom: Record<string, string>;
	tone: string;
	bloomTone: string;
	bloomSways: boolean;
	blur: number;
};

export type PaintInput = {
	look: BorderBeamLook;
	dark: boolean;
	palette: readonly string[] | null;
	intensity: number;
	glow: number;
	width: number;
};

// [widthExpr, heightPx, xPct, yOffPx, midPct, endPct]
const SPIKE_LAYOUT = (dark: boolean) => {
	const s1 = v('spike');
	const s2 = v('spike2');
	return [
		[`0.8px * ${s1}`, 92, 8, 2, 30, 88],
		[`10px * ${s2}`, 35, 22, 4, 50, 95],
		[`2px * (2 - ${s1})`, 72, 36, 3, 40, 90],
		[`14px * ${s2}`, 28, 50, 2, 55, 96],
		[`1.2px * (2 - ${s2})`, 85, 64, 4, 35, 89],
		[`7px * ${s1}`, 45, 78, 2, 48, 94],
		[`${dark ? '0.6px' : '1px'} * (2 - ${s1})`, 60, 92, 3, 42, 91]
	] as const;
};

function lineBloom(dark: boolean, pick: (i: number, color: string) => string) {
	const h = v('h');
	const layers = LINE_SPIKES[dark ? 'dark' : 'light'].map(([color, a, b], i) => {
		const base = pick(i, color);
		const [wExpr, hPx, xPct, yOff, mid, end] = SPIKE_LAYOUT(dark)[i];
		return `radial-gradient(ellipse calc(${wExpr}) calc(${hPx}px * ${h}) at ${xPct}% calc(100% - ${yOff}px), ${alpha(base, a)}, ${alpha(base, b)} ${mid}%, transparent ${end}%)`;
	});
	if (dark) {
		layers.push(
			`radial-gradient(ellipse calc(21px * ${v('spike')}) calc(15px * ${v('spike2')}) at calc(${v('x')} * 100%) calc(100% + 1px), rgba(255, 255, 255, 1) 0%, rgba(255, 255, 255, 0.9) 20%, rgba(255, 255, 255, 0.5) 50%, transparent 100%)`,
			`radial-gradient(ellipse calc(42px * ${v('w')}) calc(40px * ${h}) at calc(${v('x')} * 100%) 100%, rgba(255, 255, 255, 0.3) 0%, rgba(255, 255, 255, 0.12) 25%, rgba(255, 255, 255, 0.03) 55%, transparent 80%)`
		);
	} else {
		layers.push(
			`radial-gradient(ellipse calc(50px * ${v('w')}) calc(32px * ${h}) at calc(${v('x')} * 100%) 100%, rgba(0, 0, 0, 0.5) 0%, rgba(0, 0, 0, 0.18) 30%, rgba(0, 0, 0, 0.03) 60%, transparent 85%)`
		);
	}
	return layers.join(', ');
}

export function paintBorderBeam({
	look,
	dark,
	palette,
	intensity,
	glow,
	width
}: PaintInput): Paint {
	const mode = dark ? 'dark' : 'light';
	const preset = PRESETS[look][mode];
	const pick = (i: number, color: string) => (palette ? palette[i % palette.length] : color);
	const glowGain = glow * 2;
	const blur = round(Math.max(0.5, 8 * (0.5 + glow)));
	const gain = intensity * INTENSITY_GAIN;
	const op = (val: number) => `${round(Math.min(1, val * gain))}`;
	const tone = `brightness(${BRIGHTNESS}) saturate(${preset.saturation})`;
	const bloomTone = `blur(${blur}px) ${tone}`;

	if (look === 'line') {
		const spotGrad = (w: number, h: number, dx: number, dy: number, color: string) =>
			`radial-gradient(ellipse calc(${w}px * ${v('w')}) calc(${h}px * ${v('h')}) at calc(${v('x')} * 100%${offset(dx)}) calc(100%${offset(dy)}), ${color}, transparent)`;
		const spots = LINE_STROKE[mode]
			.map(([c, w, h, dx, dy], i) => spotGrad(w, h, dx, dy, pick(i, c)))
			.join(', ');
		const glint = dark
			? `radial-gradient(ellipse calc(24px * ${v('w')}) calc(28px * ${v('h')}) at calc(${v('x')} * 100%) calc(100% + 2px), rgba(255, 255, 255, 0.38) 0%, rgba(255, 255, 255, 0.12) 30%, transparent 65%)`
			: `radial-gradient(ellipse calc(35px * ${v('w')}) calc(28px * ${v('h')}) at calc(${v('x')} * 100%) calc(100% + 2px), rgba(0, 0, 0, 0.6) 0%, rgba(0, 0, 0, 0.25) 35%, transparent 70%)`;
		const inner = LINE_INNER.map(([[c, w, h, dx, dy], a], i) =>
			spotGrad(w, h, dx, -Math.abs(dy), alpha(pick(i, c), a))
		).join(', ');
		const win = lineWindow(78, 60, 45);
		const edge = (val: number) => `calc(${v('edge')} * ${op(val)})`;
		return {
			stroke: {
				padding: `${width}px`,
				background: `${glint}, ${spots}`,
				mask: `${win}, ${RING_MASK}`,
				'mask-composite': 'intersect, exclude',
				opacity: edge(preset.stroke)
			},
			inner: {
				background: inner,
				'box-shadow': `inset 0 0 9px 1px ${preset.shadow}`,
				mask: `${win}, ${EDGE_MASK}`,
				'mask-composite': 'intersect, add',
				opacity: edge(preset.inner * glowGain)
			},
			bloom: {
				padding: '0',
				background: lineBloom(dark, pick),
				mask: lineWindow(84, 110, 35),
				'mask-composite': 'add',
				opacity: edge(preset.bloom * glowGain)
			},
			tone,
			bloomTone,
			bloomSways: true,
			blur
		};
	}

	const compact = look === 'compact';
	const blobGrad = (blob: Blob, size: string, color: string) =>
		`radial-gradient(ellipse ${size} at ${blob[1]} ${blob[2]}, ${color}, transparent)`;
	const stroke = (compact ? COMPACT_RING.map(([b]) => b) : RING)
		.map((b, i) => blobGrad(b, compact ? `${b[3]}px ${b[4]}px` : ellipse(b), pick(i, b[0])))
		.join(', ');
	const inner = compact
		? COMPACT_RING.map(([b, a], i) =>
				blobGrad(b, `${b[3]}px ${b[4]}px`, alpha(pick(i, b[0]), a))
			).join(', ')
		: RING.map((b, i) => blobGrad(b, ellipse(b, 0.9), alpha(pick(i, b[0]), 0.45))).join(', ');
	return {
		stroke: {
			padding: `${width}px`,
			background: `${STREAK[mode]}, ${stroke}`,
			mask: `${WINDOW}, ${RING_MASK}`,
			'mask-composite': 'intersect, exclude',
			opacity: op(preset.stroke)
		},
		inner: {
			background: inner,
			'box-shadow': `inset 0 0 ${compact ? 5 : 9}px 1px ${preset.shadow}`,
			mask: compact ? COMPACT_INNER_WINDOW : `${WINDOW}, ${EDGE_MASK}`,
			'mask-composite': compact ? 'add' : 'intersect, add',
			opacity: op(preset.inner * glowGain)
		},
		bloom: {
			padding: `${width}px`,
			background: HEAD[mode],
			mask: RING_MASK,
			'mask-composite': 'exclude',
			opacity: op(preset.bloom * glowGain)
		},
		tone,
		bloomTone,
		bloomSways: false,
		blur
	};
}

const angleAlong = (p: number) => {
	const at = p ? `${v('turn')} + ${round(p * 3.6)}deg` : v('turn');
	const sp = v('span');
	return `atan2(clamp(-1 * ${sp}, asin(sin(${at})), ${sp}), clamp(${sp} - 90deg, asin(cos(${at})), 90deg - ${sp}))`;
};

let layout: Record<string, string> | undefined;
export const beamLayout = (): Record<string, string> =>
	(layout ??= {
		'--border-beam-angle': angleAlong(0),
		...Object.fromEntries(
			[...stops].map((p) => [stopName(p), `mod(${angleAlong(p)} - ${v('angle')}, 360deg)`])
		)
	});

export const beamSpan = (w: number, h: number) => `${round((90 * w) / Math.max(1, w + h))}deg`;

type Frames = { duration: number; keyframes: Keyframe[] };
const frames = (
	prop: BeamProperty,
	pts: readonly (readonly [number, number])[],
	duration: number,
	easing = 'linear'
): Frames => ({
	duration,
	keyframes: pts.map(([offset, value]) => ({
		offset,
		[`--border-beam-${prop}`]: `${value}`,
		easing
	}))
});

export function borderBeamMotion(look: BorderBeamLook, byDistance: boolean): Frames[] {
	if (look !== 'line') {
		const prop = byDistance ? '--border-beam-turn' : '--border-beam-angle';
		return [{ duration: LAP_MS[look], keyframes: [{ [prop]: '0deg' }, { [prop]: '360deg' }] }];
	}
	const lap = LAP_MS.line;
	const spread = [0.5, 0.8, 1.1, 1.3, 1.45, 1.5, 1.45, 1.3, 1.1, 0.8, 0.5];
	return [
		frames(
			'x',
			[0.06, 0.15, 0.25, 0.35, 0.44, 0.5, 0.56, 0.65, 0.75, 0.85, 0.94].map((x, i) => [i / 10, x]),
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

export const sway = (before: string, tone: string, range: number): Keyframe[] =>
	[-range, range, -range].map((deg) => ({
		filter: `${before}hue-rotate(${deg}deg) ${tone}`,
		easing: 'ease-in-out'
	}));
