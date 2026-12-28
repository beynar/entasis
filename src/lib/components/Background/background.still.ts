// The first picture of a Background as markup: what the server sends, and what a browser without
// WebGL 2 keeps. It is the picture the shader draws at its first moment, not one that looks like
// it: the same field, looked up on a grid, whose level lines become shapes filled with the colors
// of the theme. A line depends on neither the size of the box nor the palette, which are both
// unknown here, so the shapes are laid out by CSS and their colors are custom properties.
//
// `noise` and `field` are those of `background.shader.ts`, by the same names, with the
// time at 0: a change made there is made here, and `background.still.browser.test.ts` compares the
// two pictures. It wears no texture: those are measured in pixels of a box unknown here, and come up
// from nothing once it is drawn.

import type { ThemeDesignTokenMap } from '$lib/components/Theme/theme.designTokens.js';
import type { Colors } from '$lib/types/theme.js';
import { cssColor, OWN_COLORS, ROLES } from './background.color.js';
import type { BackgroundColor, BackgroundShape } from './background.props.js';
import { LONGEST, scatter } from './background.shader.js';

export interface StillSettings {
	shape: BackgroundShape;
	scale: number;
	amplitude: number;
	breadth: number;
	softness: number;
	tail: number;
	warp: number;
	/** In radians. */
	angle: number;
	x: number;
	y: number;
	seed: number;
	base: BackgroundColor;
	colors: BackgroundColor[];
}

/** The settings with the seed as the two offsets it makes into the noise. */
type Field = Omit<StillSettings, 'seed'> & { seed: [number, number] };

/** Whether a color hides what is under it, as far as the server can tell. */
type Solid = (color: BackgroundColor) => boolean;

const TAU = 2 * Math.PI;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const smoothstep = (from: number, to: number, value: number) => {
	const t = clamp((value - from) / (to - from), 0, 1);
	return t * t * (3 - 2 * t);
};
const mod = (value: number, by: number) => value - by * Math.floor(value / by);
const mix = (from: number, to: number, share: number) => from + (to - from) * share;

/** The direction of the gradient at a corner of the noise. */
function corner(x: number, y: number) {
	const step = (value: number) => (Math.imul(value, 1664525) + 1013904223) | 0;
	let [a, b] = [step(x), step(y)];
	a = (a + Math.imul(b, 1664525)) | 0;
	b = (b + Math.imul(a, 1664525)) | 0;
	a ^= a >>> 16;
	b ^= b >>> 16;
	a = (a + Math.imul(b, 1664525)) | 0;
	a ^= a >>> 16;
	return ((a >>> 0) / 4294967295) * TAU;
}

function noise(x: number, y: number) {
	const [i, j] = [Math.floor(x), Math.floor(y)];
	const [f, g] = [x - i, y - j];
	const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
	const at = (k: number, l: number) => {
		const angle = corner(i + k, j + l);
		return (f - k) * Math.cos(angle) + (g - l) * Math.sin(angle);
	};
	const u = fade(f);
	return 1.5 * mix(mix(at(0, 0), at(1, 0), u), mix(at(0, 1), at(1, 1), u), fade(g));
}

const bend = (x: number, y: number) => noise(x, y) + 0.2 * noise(x * 2.1 + 9.2, y * 2.1 + 9.2);

/** How far the plane is bent at a point, for a shape that is no band. */
function bentBy({ warp, scale, seed }: Field, X: number, Y: number): [number, number] {
	if (warp <= 0) return [0, 0];
	const [u, v] = [X / 1.1 / scale + seed[0], Y / 1.1 / scale + seed[1]];
	return [bend(u, v) * warp * 0.3, noise(u + 31.7, v + 31.7) * warp * 0.3];
}

/** The share of the way across the band, as `field` in the shader, of a point of the frame. */
function field(from: Field, X: number, Y: number): number {
	const { shape, scale, amplitude, breadth, warp, seed } = from;
	if (isBand(shape)) {
		// The frame of a band is already turned, and as long and as wide as the box is for it.
		const a = X;
		let b = Y;
		if (warp > 0) b += bend((1.5 * a) / scale + seed[0], (0.9 * b) / scale + seed[1]) * warp * 0.3;
		const lay = (curve: number, slope: number) => {
			const climb = (slope * 1.5) ** 2;
			return (
				(b - curve + 0.5 * breadth) / (breadth * Math.sqrt(1 + (0.3 * climb) / (1 + climb / 6)))
			);
		};
		if (shape === 'wave') {
			const x = a / scale + seed[0];
			const second = TAU * 1.27 * x + seed[1];
			const curve = Math.sin(TAU * 0.62 * x) + 0.22 * Math.sin(second);
			const slope = (TAU * (0.62 * Math.cos(TAU * 0.62 * x) + 0.28 * Math.cos(second))) / scale;
			return lay(curve * amplitude * 0.42, slope * amplitude * 0.42);
		}
		if (shape === 'arch') {
			const width = 0.35 + 0.65 * scale;
			const x = (a * 2) / width;
			const side = 1 + 0.16 * x ** 4;
			return lay(
				amplitude * ((0.7 * x * x) / Math.sqrt(side) - 0.36),
				(amplitude * ((2.8 * x) / (side * Math.sqrt(side)))) / width
			);
		}
		const k = 1.3 / scale;
		const tilt = Math.tanh(k * a);
		const full = (0.5 / Math.tanh(k * 0.5)) * amplitude;
		return lay(tilt * full, k * (1 - tilt * tilt) * full);
	}

	// The others are measured by the shorter side of the box.
	const [c, s] = [Math.cos(from.angle), Math.sin(from.angle)];
	const [right, down] = bentBy(from, X, Y);
	const [x, y] = [X * c + Y * s + right, Y * c - X * s + down];
	if (shape === 'flow') {
		const [u, v] = [(x / scale) * 1.15 + seed[0], (y / scale) * 1.15 + seed[1]];
		const p = u + 0.45 * noise(u * 0.8 + 3.1, v * 0.8 + 3.1);
		const q = v + 0.45 * noise(u * 0.8 + 8.4, v * 0.8 + 8.4);
		return (
			0.5 + (1.4 * amplitude * noise(p, q) + 0.4 * noise(p * 1.7 + 4.7, q * 1.7 + 4.7)) / breadth
		);
	}
	const angle = Math.atan2(y, x);
	if (shape === 'spiral') {
		const turn = mod(
			angle / TAU -
				(Math.hypot(x, y) * 1.6) / scale +
				0.25 * amplitude * noise(x * 1.4 + seed[0], y * 1.4 + seed[1]),
			1
		);
		return 0.5 + (turn - 0.5) / (clamp(breadth, 0.05, 1) * 0.96);
	}
	const r = Math.sqrt(x * x + y * y + 0.0016);
	const turn = angle + (shape === 'orb' ? 2.1 : 0);
	const lobes =
		(0.5 * Math.sin(2 * turn + seed[0]) +
			0.32 * Math.sin(3 * turn + seed[1]) +
			0.14 * Math.sin(5 * turn + seed[0] * 1.7)) *
		amplitude *
		smoothstep(0.03, 0.24, r);
	if (shape === 'ring') {
		const edge = 0.32 * scale * (1 + 0.55 * lobes);
		const reach = breadth * 0.35;
		const room = r < edge ? Math.min(reach, Math.max(edge - 0.04, 0.01)) : reach;
		return 0.5 + (0.5 * (edge - r)) / room;
	}
	const edge = 0.44 * scale * (1 + 0.4 * lobes) * Math.max(1, Math.sqrt(breadth / 0.6));
	return (edge - r) / (Math.max(edge - 0.04, 0.01) * Math.min(breadth / 0.6, 1));
}

const isBand = (shape: BackgroundShape) =>
	shape === 'wave' || shape === 'arch' || shape === 'slope';

/** Whether a shape fills the box, however large that is. */
const isEndless = (shape: BackgroundShape) => shape === 'spiral' || shape === 'flow';

/** How far a shape that is measured by the shorter side of the box goes from its place. */
function reachOf({ shape, scale, amplitude, breadth, warp }: Field) {
	const [swing, bend] = [Math.abs(amplitude), 0.45 * Math.abs(warp)];
	if (shape === 'ring') return 0.32 * scale * (1 + 0.55 * swing) + 0.35 * breadth + bend;
	if (shape === 'orb')
		return 0.44 * scale * (1 + 0.4 * swing) * Math.max(1, Math.sqrt(breadth / 0.6)) + bend;
	return Infinity;
}

/**
 * How long the band is from its leading edge to its trailing one, in units of its own picture: where
 * it is steep rather than where it spreads, or what is blurred by a share of it would melt there.
 */
function spanOf(from: Field) {
	const [near, wide] = [0.002, isBand(from.shape) ? 1 : 1.5];
	const slopes: number[] = [];
	for (let k = 0; k < 400; k++) {
		// Points all over a box a little longer than wide.
		const X = (((k % 20) + 0.5) / 20 - from.x) * wide;
		const Y = (Math.floor(k / 20) + 0.5) / 20 - from.y;
		const at = field(from, X, Y);
		if (at <= 0 || at >= 1) continue;
		const slope = Math.hypot(
			((field(from, X + near, Y) - at) / near) * (wide / 1.5),
			(field(from, X, Y + near) - at) / near
		);
		slopes.push(slope);
	}
	slopes.sort((a, b) => a - b);
	return 1 / clamp(slopes[Math.floor(slopes.length * 0.6)] ?? 1, 0.5, 200);
}

/** Where the arm of a spiral comes from: its place, moved by what bends the plane. */
function heartOf(from: Field): [number, number] {
	const [c, s] = [Math.cos(from.angle), Math.sin(from.angle)];
	let [x, y] = [0, 0];
	for (let k = 0; k < 12; k++) {
		const [right, down] = bentBy(from, x, y);
		[x, y] = [down * s - right * c, -right * s - down * c];
	}
	return [x, y];
}

/** The level of what is not in the picture. */
const OUTSIDE = -99;

/** The field on a grid. Its outermost points are `OUTSIDE`, at the same place as the next ones. */
interface Grid {
	columns: number;
	rows: number;
	values: Float64Array;
	/** Where the band starts over: the value it ends at, and how far under it the next one starts. */
	end: number;
	period: number;
	/** Whether every line goes there by the same points, for none to leave a trace between two. */
	joined: boolean;
	/** How many units the frame is wide and high, as its coordinates are whole numbers. */
	size: [width: number, height: number];
	/** How many of them a line may be off by. */
	tolerance: number;
}

/** How many times the lines of these levels cross a side of a cell: what they cost to draw. */
function crossings({ columns, values }: Grid, levels: number[]) {
	const above = values.map((at) => {
		let count = 0;
		while (count < levels.length && levels[count] <= at) count++;
		return count;
	});
	let sum = 0;
	for (let k = columns; k < above.length; k++)
		sum += Math.abs(above[k] - above[k - 1]) + Math.abs(above[k] - above[k - columns]);
	return sum;
}

/**
 * The outline of what is at or above each level, the levels in order. Outside of the grid
 * everything is below, so every line is a loop.
 */
function outlines(grid: Grid, levels: number[]): Loop[][] {
	const { columns, rows, values, end, period, joined, size, tolerance } = grid;
	const X = (i: number) => ((clamp(i, 1, columns - 2) - 1) / (columns - 3)) * size[0];
	const Y = (j: number) => ((clamp(j, 1, rows - 2) - 1) / (rows - 3)) * size[1];
	/** Where a line crosses the side of a cell: `down` from a point, or to its right. */
	const cross = (key: number, level: number): Point | null => {
		const down = key % 2;
		const point = (key - down) / 2;
		const [i, j] = [point % columns, Math.floor(point / columns)];
		const [from, to] = [values[point], values[point + (down ? columns : 1)]];
		let [aim, rise] = [level, to - from];
		const over = from > OUTSIDE && to > OUTSIDE && Math.abs(rise) > period / 2;
		if (over) {
			if (joined && (i + j) % 3) return null;
			rise -= Math.sign(rise) * period;
			aim = rise > 0 ? end : end - period;
		}
		const share = clamp((aim - from) / rise, 0, 1);
		return [
			mix(X(i), X(down ? i : i + 1), share),
			mix(Y(j), Y(down ? j + 1 : j), share),
			over && joined
		];
	};
	// From each side of a cell that a line crosses, the one it goes to.
	const links = levels.map(() => new Map<number, number>());
	for (let j = 0; j < rows - 1; j++)
		for (let i = 0; i < columns - 1; i++) {
			const point = j * columns + i;
			const [a, b] = [values[point], values[point + 1]];
			const [c, d] = [values[point + columns + 1], values[point + columns]];
			const [least, most] = [Math.min(a, b, c, d), Math.max(a, b, c, d)];
			const [top, right, bottom, left] = [
				2 * point,
				2 * point + 3,
				2 * (point + columns),
				2 * point + 1
			];
			for (let k = 0; k < levels.length; k++) {
				const level = levels[k];
				if (level > most) break;
				if (level <= least) continue;
				const next = links[k];
				const inside =
					(a >= level ? 1 : 0) + (b >= level ? 2 : 0) + (c >= level ? 4 : 0) + (d >= level ? 8 : 0);
				// What is inside stays on the right of the line.
				if (inside === 1) next.set(top, left);
				else if (inside === 2) next.set(right, top);
				else if (inside === 3) next.set(right, left);
				else if (inside === 4) next.set(bottom, right);
				else if (inside === 6) next.set(bottom, top);
				else if (inside === 7) next.set(bottom, left);
				else if (inside === 8) next.set(left, bottom);
				else if (inside === 9) next.set(top, bottom);
				else if (inside === 11) next.set(right, bottom);
				else if (inside === 12) next.set(left, right);
				else if (inside === 13) next.set(top, right);
				else if (inside === 14) next.set(left, top);
				else if (inside === 5) next.set(top, left).set(bottom, right);
				else next.set(right, top).set(left, bottom);
			}
		}
	return links.map((next, k) => {
		const loops: Loop[] = [];
		for (const start of next.keys()) {
			const line: Point[] = [];
			for (let key: number | undefined = start; key !== undefined;) {
				const point = cross(key, levels[k]);
				if (point) line.push(point);
				const to: number | undefined = next.get(key);
				next.delete(key);
				key = to;
			}
			const loop = rounded(simplify(line, tolerance));
			if (loop) loops.push(loop);
		}
		return loops;
	});
}

/** A closed line, its points in whole numbers. */
type Loop = Array<[x: number, y: number]>;

/** Some points of a line are the same in whole numbers, and a small one may be nothing at all. */
function rounded(line: Point[]): Loop | null {
	const loop = line
		.map(([x, y]): [number, number] => [Math.round(x), Math.round(y)])
		.filter(([x, y], index, all) => {
			const [X, Y] = all.at(index - 1)!;
			return x !== X || y !== Y;
		});
	const area = loop.reduce((sum, [x, y], index) => {
		const [X, Y] = loop.at(index - 1)!;
		return sum + X * y - x * Y;
	}, 0);
	return Math.abs(area) < 4 ? null : loop;
}

/** Loops as an SVG path, each point from the one before. */
const written = (loops: Loop[]) =>
	loops
		.map(
			(loop) =>
				loop.reduce((path, [x, y], index) => {
					if (!index) return `M${x} ${y}l`;
					const [right, down] = [x - loop[index - 1][0], y - loop[index - 1][1]];
					// A minus sign is enough between two numbers.
					return `${path}${index < 2 || right < 0 ? '' : ' '}${right}${down < 0 ? '' : ' '}${down}`;
				}, '') + 'z'
		)
		.join('');

/** What is between two sets of loops, without the parts they have in common. */
function between(...sets: Loop[][]): Loop[] {
	const WIDE = 1e5;
	const next = new Map<number, Set<number>>();
	const toggle = (from: number, to: number) => {
		const own = next.get(from) ?? next.set(from, new Set()).get(from)!;
		if (!own.delete(to)) own.add(to);
	};
	for (const loop of sets.flat())
		loop.forEach(([x, y], index) => {
			const [X, Y] = loop.at(index - 1)!;
			toggle(X * WIDE + Y, x * WIDE + y);
			toggle(x * WIDE + y, X * WIDE + Y);
		});
	// As many parts of a line come to a point as go from it: whichever is taken, it leads back.
	const loops: Loop[] = [];
	for (const [start, ways] of next)
		while (ways.size) {
			const loop: Loop = [];
			let at = start;
			do {
				loop.push([Math.floor(at / WIDE), at % WIDE]);
				const [to] = next.get(at)!;
				toggle(at, to);
				toggle(to, at);
				at = to;
			} while (at !== start);
			loops.push(loop);
		}
	return loops;
}

/** A point of a line, and whether it has to stay. */
type Point = [x: number, y: number, stays: boolean];

/** Leaves out the points that are on the way from one to another, within `tolerance`. */
function simplify(line: Point[], tolerance: number): Point[] {
	const keep = line.map(([, , stays], index) => stays || !index || index === line.length - 1);
	const kept = [...keep.keys()].filter((index) => keep[index]);
	const pending = kept.slice(1).map((index, k) => [kept[k], index]);
	for (let span = pending.pop(); span; span = pending.pop()) {
		const [[ax, ay], [bx, by]] = [line[span[0]], line[span[1]]];
		const length = Math.hypot(bx - ax, by - ay);
		let [farthest, most] = [0, tolerance];
		for (let k = span[0] + 1; k < span[1]; k++) {
			const [x, y] = [line[k][0] - ax, line[k][1] - ay];
			const off = length < 1 ? Math.hypot(x, y) : Math.abs(x * (by - ay) - y * (bx - ax)) / length;
			if (off > most) [farthest, most] = [k, off];
		}
		if (!farthest) continue;
		keep[farthest] = true;
		pending.push([span[0], farthest], [farthest, span[1]]);
	}
	return line.filter((_, index) => keep[index]);
}

/**
 * Whether a color is written without an alpha. What a custom property holds is not known here, and
 * a color made `from` another one keeps the alpha of that one.
 */
const isSolid: Solid = (color) =>
	/^(#(.{3}|.{6})|(?!transparent|currentcolor)[a-z]+|(rgb|hsl|hwb|lab|lch|oklab|oklch)\((?!\s*from\b)[^/,()]*\)|(rgb|hsl)\(([^/,()]*,){2}[^/,()]*\))$/i.test(
		color.trim()
	);

/**
 * The same with the roles of the theme, which hide what is under them unless its design tokens say
 * otherwise. Which theme a page will have is not always known here, so one of them is enough.
 */
function solidIn(themes: ThemeDesignTokenMap = {}): Solid {
	const sheer = new Set<string>();
	for (const theme of Object.values(themes))
		for (const role of ROLES as Set<Colors | 'surface'>) {
			const own = theme?.colors?.[role];
			// As in a Theme, its variables have the last word.
			const color =
				theme?.variables?.[`--color-${role}`] ?? (typeof own === 'object' ? own.base : own);
			if (color && !isSolid(color)) sheer.add(role);
		}
	// The last two of the theme's own colors, whichever way round they are.
	const warm = !sheer.has('danger') && !sheer.has('warning');
	return (color) => {
		if (cssColor(color) !== color) return !sheer.has(color);
		return OWN_COLORS.includes(color) ? warm : isSolid(color);
	};
}

/** A color as a declaration may hold it. One that could end it, or go on past it, is none. */
function safe(color: string) {
	let open = 0;
	for (const sign of color) {
		open += sign === '(' ? 1 : sign === ')' ? -1 : 0;
		if (open < 0) break;
	}
	return open || /["'\\;<>{}&!]|\/\*/.test(color) ? 'transparent' : color;
}

const round = (value: number, digits = 2) => Number(value.toFixed(digits));

/**
 * The places across the band where the color changes, the color from each to the next one, and how
 * much to blur them for the shades to run into each other. `count` is how many shades the band has.
 */
function steps(
	{ softness, tail, base, colors: own }: Field,
	last: number,
	count: number,
	solid: Solid
) {
	// As `across` in the shader, both ways.
	const curve = 1 + 1.6 * tail;
	const levelOf = (place: number) => (1 - (1 - place) ** curve) * last;
	const placeOf = (level: number) => 1 - (1 - clamp(level / last, 0, 1)) ** (1 / curve);
	// As `palette` there.
	const reach = Math.max(softness * 0.74, 0.002);
	const change = (k: number, level: number) =>
		smoothstep(Math.max(k - 0.5 - reach, 0), Math.min(k - 0.5 + reach, last), level);
	// The shades are as wide as each other, or the longest ones would show.
	const half = Math.min(reach, 0.5);
	let widest = 0;
	const places = Array.from({ length: last }, (_, k) => {
		const [from, to] = [placeOf(k + 0.5 - half), placeOf(k + 0.5 + half)];
		const parts = Math.max(1, Math.round((to - from) * count));
		widest = Math.max(widest, to - from);
		return Array.from({ length: parts }, (_, part) => mix(from, to, (part + 0.5) / parts));
	}).flat();
	const colors = places.map((place, index) => {
		const level = levelOf(index + 1 < places.length ? (place + places[index + 1]) / 2 : 1);
		let [color, sum] = ['', 0];
		for (let k = 0; k <= last; k++) {
			const weight = (k ? change(k, level) : 1) - (k < last ? change(k + 1, level) : 0);
			if (weight < 0.004) continue;
			// The line ends where it started, on the base.
			const index = k > own.length ? 0 : k;
			// A custom property the page does not have is a color that is not there.
			const known = solid(index ? own[index - 1] : base);
			const name = `var(--_${index}${known ? '' : ',transparent'})`;
			sum += weight;
			color = color
				? `color-mix(in oklab,${color},${name} ${round((weight / sum) * 100, 1)}%)`
				: name;
		}
		return color;
	});
	return { places, colors, blur: Math.min(0.55 / count, widest / 4) };
}

/**
 * The first picture, as the markup of an SVG to lay in a box that is a size container, whose base is
 * the custom property `--_0`. Nothing for one that would be too heavy to send, with forms so small
 * and so many that they would hardly be seen before the canvas has them.
 */
export function stillPicture(from: StillSettings, themes?: ThemeDesignTokenMap): string {
	const solid = solidIn(themes);
	const key = JSON.stringify([from, [from.base, ...from.colors].map(solid)]);
	let picture = kept.get(key);
	if (picture === undefined) {
		if (kept.size >= MAX_KEPT) kept.delete(kept.keys().next().value!);
		kept.set(key, (picture = draw(from, solid)));
	}
	return picture;
}

// A page is asked for many times, and its backgrounds hardly ever change.
const kept = new Map<string, string>();
const MAX_KEPT = 50;
/** The most characters of its lines, about three times what they weigh once compressed. */
const MAX_LENGTH = 48_000;
/** The most that its lines cross the grid: with more they are too long to follow, or to send. */
const MAX_CROSSINGS = 60_000;

type Range = [from: number, to: number];

// A picture is drawn around the place of the shape. A band is measured by the length and the width
// of the box as they are for it, the others by one length both ways: `measure` in the shader.

/** The unit of a shape that fills the box, in CSS. */
const FILLING = `max(100cqmin,${round(100 / LONGEST)}cqmax)`;

/** The cosine and the sine of the angle, 0 where they should be. */
const turnOf = ({ angle }: Field) =>
	[Math.cos(angle), Math.sin(angle)].map((turn) => round(turn, 6)) as [number, number];

/** A side of the box as a turned band sees it, in CSS. */
function side(w: number, h: number) {
	const [width, height] = [w, h].map((share) => round(Math.abs(share) * 100));
	if (!h) return '100cqw';
	return w ? `(${width}cqw + ${height}cqh)` : '100cqh';
}

/** From where to where the box goes along a direction, whatever its proportions. */
function along(box: [Range, Range], ...turns: [number, number]): Range {
	const ends = turns.flatMap((turn, k) => (turn ? box[k].map((end) => end * Math.sign(turn)) : []));
	return [Math.min(...ends), Math.max(...ends)];
}

/** From where to where the other shapes go each way: as far as the longest box does, or they do. */
function around(from: Field, box: [Range, Range]): [Range, Range] {
	const reach = reachOf(from);
	const long = isEndless(from.shape) ? LONGEST : 100;
	const [across, down] = box.map(([a, b]): Range => [
		Math.max(Math.min(a, a * long), -reach),
		Math.min(Math.max(b, b * long), reach)
	]);
	return [across, down];
}

/**
 * Where the picture goes, as the start of an SVG element whose style is left open. It is always
 * measured by shares of the box: in container units WebKit counts a CSS `zoom` around it twice. Where
 * a size takes both sides of the box, it is the share that these units are of each other.
 */
function laid(from: Field, across: Range, down: Range, [width, height]: Grid['size']) {
	const { shape, angle, x, y } = from;
	const [wide, high] = [across[1] - across[0], down[1] - down[0]];
	const percent = (share: number) => `${round(share * 100)}%`;
	const open = (view: number[], fit: string, size: string) =>
		`<svg viewBox="${view.map(Math.round).join(' ')}"${fit} fill-rule="evenodd" style="position:absolute;` +
		`left:${percent(x)};top:${percent(y)};max-width:none;${size};`;
	if (!isBand(shape) && !isEndless(shape)) {
		// A square around its place that fits in the box, as its shorter side does.
		const side = 2 * Math.max(-across[0], across[1], -down[0], down[1]);
		const unit = width / wide;
		const start = [across, down].map(([from]) => (-from - side / 2) * unit);
		const size = percent(side);
		return `${open([...start, side * unit, side * unit], '', `width:${size};height:${size}`)}transform:translate(-50%,-50%)`;
	}
	const [c, s] = turnOf(from);
	const sized = (name: string, units: number, unit: string, whole: string) => {
		if (isBand(shape) && !s) return `${name}:${percent(units)}`;
		const length = `${round(units, 3)} * ${unit}`;
		// The first is for a browser that cannot divide one length by another.
		return `${name}:calc(${length});${name}:calc(100% * tan(atan2(${length},${whole})))`;
	};
	const units = isBand(shape) ? [side(c, s), side(s, c)] : [FILLING, FILLING];
	const size = [
		sized('width', wide, units[0], '100cqw'),
		sized('height', high, units[1], '100cqh')
	];
	const turn = isBand(shape) && angle ? `rotate(${round(angle, 4)}rad) ` : '';
	return (
		open([0, 0, width, height], ' preserveAspectRatio="none"', size.join(';')) +
		`transform-origin:0 0;transform:${turn}translate(${percent(across[0] / wide)},${percent(down[0] / high)})`
	);
}

/** The field at the points of a grid. */
function lookUp(from: Field, box: [Range, Range], across: Range, down: Range, step: number) {
	const columns = Math.ceil((across[1] - across[0]) / step) + 2;
	const rows = Math.ceil((down[1] - down[0]) / step) + 2;
	const values = new Float64Array(columns * rows).fill(OUTSIDE);
	const within = (value: number, [a, b]: Range) => value > a - 0.1 && value < b + 0.1;
	for (let j = 1; j < rows - 1; j++)
		for (let i = 1; i < columns - 1; i++) {
			const X = mix(...across, (i - 1) / (columns - 3));
			const Y = mix(...down, (j - 1) / (rows - 3));
			// A box is long one way or the other: what is far both ways is in none.
			if (isBand(from.shape) || within(X, box[0]) || within(Y, box[1]))
				values[j * columns + i] = field(from, X, Y);
		}
	return { columns, rows, values };
}

function draw(settings: StillSettings, solid: Solid): string {
	const from = {
		...settings,
		scale: Math.max(0.05, settings.scale),
		breadth: Math.max(0.01, settings.breadth),
		seed: scatter(settings.seed)
	};
	const { shape, scale, breadth, x, y } = from;
	const band = isBand(shape);
	const span = spanOf(from);

	// An orb is filled: it stops at its last color. The others go back to the base.
	const last = from.colors.length + (shape === 'orb' ? 0 : 1);
	// Free forms have places that hardly change: they need more shades. Among many colors each is
	// narrow and needs fewer, as in a band that is itself narrow.
	const changing = clamp(1.48 * from.softness, 0.1, 1);
	let count = Math.min(Math.min(last * (shape === 'flow' ? 8 : 6), 45) / changing, span / 0.008);
	let { places, colors, blur } = steps(from, last, count, solid);
	let spread = blur * span;
	// Lines that are not blurred show as they are.
	const crisp = spread < 0.003;

	const box: [Range, Range] = [
		[-x, 1 - x],
		[-y, 1 - y]
	];
	const [c, s] = turnOf(from);
	// The blur would be cut along the sides if the picture stopped there.
	const [padX, padY] = [Math.max(0.03, 5 * spread), Math.max(0.03, 3 * spread)];
	let [across, down] = band ? [along(box, c, s), along(box, -s, c)] : around(from, box);
	across = [across[0] - padX, across[1] + padX];
	down = [down[0] - padY, down[1] + padY];
	const [width, height] = [across[1] - across[0], down[1] - down[0]];
	if (width <= 0 || height <= 0) return '';

	// The arm of a spiral starts over each turn. On the way there is the base, however little of it.
	const period = shape === 'spiral' ? 1 / (clamp(breadth, 0.05, 1) * 0.96) : Infinity;
	const gap = () => places[0] + period - places.at(-1)!;

	// Small forms need a finer grid, as lines that show do.
	const fine = Math.min(1, scale) * (crisp ? 0.4 : 1);
	const wide = shape === 'spiral' ? 0.024 : Math.min(Math.max(width, height) / 48, 0.045);
	const coarse = band ? 0.028 : wide;
	const apart = shape === 'spiral' ? (0.28 * scale * gap()) / period : Infinity;
	const step = Math.max(Math.min(coarse * fine, apart), band ? 0.007 : 0.012);
	const own = [from.base, ...from.colors];
	const clear = !own.every(solid);
	const units = (crisp ? 2500 : 1000) / Math.max(width, height);
	const grid: Grid = {
		...lookUp(from, box, across, down, step),
		end: Infinity,
		period,
		joined: clear,
		size: [Math.round(width * units), Math.round(height * units)],
		// What is blurred can be off by a part of that.
		tolerance: units * clamp(0.4 * spread, 0.001, 0.004)
	};
	/** The same where the band starts over at a share of the way from one turn to the next. */
	const until = (share: number): Grid => {
		if (period === Infinity) return grid;
		const end = places.at(-1)! + share * gap();
		const from = (at: number) => (at > OUTSIDE ? end - period + mod(at - end, period) : at);
		return { ...grid, end, values: grid.values.map(from) };
	};
	let paths: string[];
	for (;;) {
		const under = until(0.5);
		let cost = crossings(under, places) / MAX_CROSSINGS;
		if (cost < 1) {
			// The base goes farther than what is under it, or that would show through along their edge.
			const split = period === Infinity || clear ? places.length : -1;
			const lines = outlines(under, places.slice(0, split));
			if (split < 0) lines.push(...outlines(until(0.75), places.slice(split)));
			// Each lies over the one before, unless one could be seen through another.
			paths = !clear
				? lines.map(written)
				: lines.map((line, index) => written(between(line, lines[index + 1] ?? [])));
			cost = paths.join('').length / MAX_LENGTH;
			if (cost < 1) break;
		}
		// With one shade for each color there is nothing left to save.
		if (count <= last) return '';
		count = Math.max(last, (0.9 * count) / cost);
		({ places, colors, blur } = steps(from, last, count, solid));
		spread = blur * span;
	}
	// Side by side, the base is not laid again: the box has it already.
	// There, two smooth edges let a thread of the base through: a line makes them overlap a little.
	const shapes = paths.map((path, index) => {
		const color = colors[index];
		if (!path || (clear && /^var\(--_0\b[^()]*\)$/.test(color))) return '';
		const line = clear ? ` stroke="${color}" vector-effect="non-scaling-stroke"` : '';
		return `<path fill="${color}"${line} d="${path}"/>`;
	});
	const thick = band ? side(s, c) : isEndless(shape) ? FILLING : '100cqmin';
	const style = [
		laid(from, across, down, grid.size),
		...from.colors.map((color, index) => `--_${index + 1}:${safe(cssColor(color))}`),
		// A color that cannot be read shows nothing, not black.
		'fill:#0000',
		clear && 'stroke-width:.3px;stroke-linejoin:round',
		// One pixel less: an edge is that soft already, and WebKit blurs by whole ones.
		spread > 0.0005 &&
			`filter:blur(calc(min(${round(spread, 4)} * ${thick},${round(160 * spread)}cqmin) - 1px))`
	];
	if (shape === 'spiral') {
		// It comes out of the base.
		const [X, Y] = heartOf(from);
		const at = [(X - across[0]) / width, (Y - down[0]) / height];
		const all = HEART.at(-1)![1];
		const stops = HEART.map(([color, distance]) => `${color} ${round((distance / all) * 100)}%`);
		const [size, place] = [[all / width, all / height], at].map((shares) =>
			shares.map((share) => `${round(share * 100)}%`).join(' ')
		);
		style.push(`mask:radial-gradient(${size} at ${place},${stops.join()})`);
	}
	return `${style.filter(Boolean).join(';')}">${shapes.join('')}</svg>`;
}

/** How much of a spiral shows at each distance from its center, as `g_fade` in the shader. */
const HEART: Array<[mask: string, distance: number]> = [
	['#0000', 0],
	['#0002', 0.02],
	['#0008', 0.045],
	['#000d', 0.07],
	['#000', 0.09]
];
