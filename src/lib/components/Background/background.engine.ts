// Draws backgrounds and keeps them moving. It reads its inputs through a function each frame, so
// a changing prop never restarts it, and it stops drawing while the box is off screen, the page is
// hidden, or nothing moves.

import { easingFunctions } from '$lib/transitions/easingFunctions.js';
import type { Rgba } from '$lib/utils/cssColor.js';
import type { Stop } from './background.color.js';
import type { BackgroundPicture } from './background.picture.js';
import {
	followPointer,
	type BackgroundPointer,
	type BackgroundPull
} from './background.pointer.js';
import type {
	BackgroundEntrance,
	BackgroundEntranceOptions,
	BackgroundShape
} from './background.props.js';
import {
	ENTRANCES,
	fragmentShader,
	MAX_STOPS,
	ORIGINS,
	scatter,
	shaderKey,
	SHAPES,
	VERTEX_SHADER,
	type ShaderLayer
} from './background.shader.js';

export interface BackgroundFrame {
	/** The box, in CSS pixels. */
	width: number;
	height: number;
	/** Device pixels per CSS pixel. */
	ratio: number;
	/** Its own clock, in seconds. */
	time: number;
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
	/** The palette, the base at both ends. */
	stops: Stop[];
	/** The base as the page has it, where any of these lets it through. */
	ground?: Rgba;
	layers: ShaderLayer[];
	/** The picture that takes the place of the shape, if there is one. */
	picture?: {
		image: BackgroundPicture;
		/** Whether the base stands for its light tones instead of its dark ones. */
		light: boolean;
		/** Whether it keeps its own colors. */
		own: boolean;
		/** Whether all of it is shown instead of covering the box. */
		whole: boolean;
	};
	/** Where it is on its way in; nothing once it is there. */
	entering?: { type: BackgroundEntrance; from: Origin; progress: number };
	/** What a pointer does to it: how far around it, in pixels, and how strongly, from 0 to 1. */
	pull?: BackgroundPull & { radius: number; strength: number };
}

type Origin = NonNullable<BackgroundEntranceOptions['from']>;

export type BackgroundInputs = Omit<
	BackgroundFrame,
	'width' | 'height' | 'ratio' | 'time' | 'entering' | 'pull'
> & {
	/** How it comes in, its times in milliseconds. */
	entrance?: {
		type: BackgroundEntrance;
		from: Origin;
		duration: number;
		delay: number;
		easing: (share: number) => number;
	} | null;
	/** Whether its textures come up from nothing, over a picture that has none. */
	rises?: boolean;
	speed: number;
	/** Whether it follows the pointer: how far around it, and how strongly. */
	pointer?: { scale: number; strength: number } | null;
	/** Whether its clock is held. */
	still: boolean;
	/** Whether its picture is still on its way: there is nothing to draw until then. */
	waiting?: boolean;
	onPaint: (painted: boolean) => void;
};

export interface BackgroundEngine {
	/** Takes the current inputs into account: draws a frame and starts or stops the loop. */
	sync: () => void;
	destroy: () => void;
}

/** How much larger a pointer shows what is under it, at its strongest. */
const LENS = 0.6;
/** The most device pixels drawn a frame: past them a box is drawn a little less sharp. */
const MAX_PIXELS = 3_200_000;
/** The same for dots over a texture that bends, which look around each point several times. */
const MAX_HEAVY_PIXELS = 1_600_000;

const UNIFORMS = [
	'size',
	'ratio',
	'time',
	'seed',
	'shape',
	'scale',
	'amplitude',
	'breadth',
	'warp',
	'place',
	'turn',
	'softness',
	'tail',
	'count',
	'stops',
	'ground',
	'layers',
	'entrance',
	'entered',
	'origin',
	'pull',
	'drag',
	'picture',
	'tones',
	'cut'
] as const;

interface Program {
	program: WebGLProgram;
	at: Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
}

interface Shared {
	canvas: HTMLCanvasElement;
	gl: WebGL2RenderingContext;
	/**
	 * One per set of textures, the last one used at the end; `null` for one that would not compile.
	 */
	programs: Map<string, Program | null>;
	/** The pictures it holds, until they are let go. */
	pictures: Map<BackgroundPicture, WebGLTexture>;
	vertex: WebGLShader | null;
}

/** The programs kept: a generator goes through many sets of textures, a page through a few. */
const MAX_PROGRAMS = 24;

// One WebGL context draws every background of the page, each copied onto its own 2D canvas: a
// browser keeps only so many contexts alive (16 in Chromium) and drops the oldest. `undefined`
// until first asked for, `null` where WebGL 2 is not available.
let shared: Shared | null | undefined;
/** The backgrounds on the page. */
const engines = new Set<BackgroundEngine>();

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
	const shader = gl.createShader(type);
	if (!shader) return null;
	gl.shaderSource(shader, source);
	gl.compileShader(shader);
	if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
	if (!gl.isContextLost()) console.error('[entasis] Background:', gl.getShaderInfoLog(shader));
	gl.deleteShader(shader);
	return null;
}

/** What a context holds besides its programs; it all goes with a lost context. */
function setUp(gl: WebGL2RenderingContext) {
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	// One triangle that covers the whole canvas.
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
	return compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
}

function createShared(): Shared | null {
	const canvas = document.createElement('canvas');
	const gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: true });
	if (!gl) return null;
	const created: Shared = {
		canvas,
		gl,
		vertex: setUp(gl),
		programs: new Map(),
		pictures: new Map()
	};
	// A browser gives a lost context back only when it is asked to. Until then each background keeps
	// its last picture.
	canvas.addEventListener('webglcontextlost', (event) => event.preventDefault());
	canvas.addEventListener('webglcontextrestored', () => {
		created.programs.clear();
		created.pictures.clear();
		created.vertex = setUp(gl);
		for (const engine of engines) engine.sync();
	});
	return created;
}

/** Puts a picture where the shader reads it, sent once to the graphics card. */
function bindPicture({ gl, pictures }: Shared, image: BackgroundPicture) {
	gl.activeTexture(gl.TEXTURE0);
	const known = pictures.get(image);
	gl.bindTexture(gl.TEXTURE_2D, known ?? null);
	if (known) return;
	const texture = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image.canvas);
	gl.generateMipmap(gl.TEXTURE_2D);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
	// A texture that bends looks past the edges: it finds the picture again there.
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
	pictures.set(image, texture);
}

/** Lets go of a picture no background shows any more. */
export function forgetPicture(image: BackgroundPicture) {
	const texture = shared?.pictures.get(image);
	if (!texture) return;
	shared?.gl.deleteTexture(texture);
	shared?.pictures.delete(image);
}

function createProgram(
	{ gl, vertex }: Shared,
	layers: ShaderLayer[],
	picture: boolean
): Program | null {
	const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentShader(layers, picture));
	const program = fragment && gl.createProgram();
	if (!vertex || !fragment || !program) return null;
	gl.attachShader(program, vertex);
	gl.attachShader(program, fragment);
	gl.bindAttribLocation(program, 0, 'a_position');
	gl.linkProgram(program);
	gl.deleteShader(fragment);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
	const at = Object.fromEntries(
		UNIFORMS.map((name) => [name, gl.getUniformLocation(program, `u_${name}`)])
	) as Program['at'];
	return { program, at };
}

function programOf(from: Shared, layers: ShaderLayer[], picture: boolean): Program | null {
	const { gl, programs } = from;
	const key = shaderKey(layers, picture);
	const program = programs.has(key) ? programs.get(key)! : createProgram(from, layers, picture);
	// What did not compile because the context was lost will once it is back.
	if (gl.isContextLost()) return null;
	programs.delete(key);
	programs.set(key, program);
	if (programs.size > MAX_PROGRAMS) {
		const [[oldest, unused]] = programs;
		programs.delete(oldest);
		if (unused) gl.deleteProgram(unused.program);
	}
	return program;
}

/** Makes room for a drawing on the shared canvas, which only grows, or it would be cleared often. */
function makeRoom(canvas: HTMLCanvasElement, width: number, height: number) {
	if (canvas.width >= width && canvas.height >= height) return;
	const [w, h] = [Math.max(canvas.width, width), Math.max(canvas.height, height)];
	// A tall one and a wide one together would need far more than either.
	const large = w * h > 2 * MAX_PIXELS;
	canvas.width = large ? width : w;
	canvas.height = large ? height : h;
}

/**
 * Paints one frame over the whole of `target`'s canvas. False where it cannot be drawn: the canvas
 * then keeps what it had.
 */
export function paintBackground(target: CanvasRenderingContext2D, frame: BackgroundFrame): boolean {
	if (shared === undefined) shared = createShared();
	if (!shared) return false;
	const { canvas, gl } = shared;
	const { picture } = frame;
	const entry = programOf(shared, frame.layers, !!picture);
	if (!entry) return false;
	const width = Math.max(1, Math.round(frame.width * frame.ratio));
	const height = Math.max(1, Math.round(frame.height * frame.ratio));
	// Each background is drawn in the bottom left corner of the shared canvas.
	makeRoom(canvas, width, height);
	gl.viewport(0, 0, width, height);
	const { program, at } = entry;
	gl.useProgram(program);
	// In its own colors a picture is one ink on the base.
	const stops = picture?.own
		? [frame.stops[0], frame.stops[1], frame.stops[0]]
		: frame.stops.slice(0, MAX_STOPS);
	gl.uniform2f(at.size, width / frame.ratio, height / frame.ratio);
	gl.uniform1f(at.ratio, frame.ratio);
	gl.uniform1f(at.time, frame.time);
	gl.uniform2f(at.seed, ...scatter(frame.seed));
	// A picture is filled, as an orb is: it stops at its last color.
	gl.uniform1i(at.shape, Math.max(0, SHAPES.indexOf(picture ? 'orb' : frame.shape)));
	gl.uniform1f(at.scale, Math.max(0.05, frame.scale));
	gl.uniform1f(at.amplitude, frame.amplitude);
	gl.uniform1f(at.breadth, Math.max(0.01, frame.breadth));
	gl.uniform1f(at.warp, frame.warp);
	gl.uniform2f(at.place, frame.x, frame.y);
	gl.uniform2f(at.turn, Math.cos(frame.angle), Math.sin(frame.angle));
	gl.uniform1f(at.softness, frame.softness);
	gl.uniform1f(at.tail, picture ? 0 : frame.tail);
	gl.uniform1i(at.count, stops.length);
	gl.uniform4fv(at.stops, stops.flat());
	const [red, green, blue, alpha] = frame.ground ?? [0, 0, 0, 0];
	gl.uniform4f(at.ground, red / 255, green / 255, blue / 255, alpha);
	const { entering } = frame;
	gl.uniform1i(at.entrance, entering ? ENTRANCES.indexOf(entering.type) + 1 : 0);
	gl.uniform1f(at.entered, entering?.progress ?? 1);
	gl.uniform1i(at.origin, entering ? ORIGINS.indexOf(entering.from) : 0);
	const { pull } = frame;
	gl.uniform4f(at.pull, pull?.x ?? 0, pull?.y ?? 0, pull?.radius ?? 1, pull?.amount ?? 0);
	gl.uniform3f(at.drag, pull?.dragX ?? 0, pull?.dragY ?? 0, LENS * (pull?.strength ?? 0));
	if (picture) {
		const { image, light, own, whole } = picture;
		bindPicture(shared, image);
		gl.uniform1i(at.picture, 0);
		gl.uniform4f(at.tones, image.darkest, image.lightest, light ? 1 : 0, own ? 1 : 0);
		gl.uniform2f(at.cut, whole ? 1 : 0, image.cut ? 1 : 0);
	}
	if (frame.layers.length)
		gl.uniform4fv(
			at.layers,
			frame.layers.flatMap(({ scale, strength, angle }) => [
				Math.max(0.05, scale),
				strength,
				Math.cos(angle),
				Math.sin(angle)
			])
		);
	gl.drawArrays(gl.TRIANGLES, 0, 3);
	if (gl.isContextLost()) return false;
	if (target.canvas.width !== width) target.canvas.width = width;
	if (target.canvas.height !== height) target.canvas.height = height;
	target.clearRect(0, 0, width, height);
	target.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height);
	return true;
}

// It drifts slowly: more frames than this would not be seen, and a background must cost little.
const FRAME_MS = 1000 / 30 - 2;
/** How long the textures take to come up over the picture the server drew. */
const RISE_MS = 1200;
/** The longest side a drawing buffer has on any device. */
const MAX_SIDE = 4096;
/** Textures drawn to the pixel; the others are soft, and one pixel per CSS pixel is enough. */
const SHARP = new Set([
	'grain',
	'dither',
	'halftone',
	'thread',
	'pixel',
	'ribbed-glass',
	'hatching',
	'chalk',
	'linocut',
	'pointillism',
	'mosaic',
	'low-poly',
	'wireframe'
]);

/** Textures that look a point up through noise, the costly part of a drawing. */
const HEAVY = new Set(['smoke', 'silk', 'liquid-metal']);
/** Those that look several points up for each one they draw. */
const MANY = new Set(['halftone', 'pointillism']);

/** How many device pixels to draw for each CSS pixel. */
function ratioOf(width: number, height: number, layers: ShaderLayer[], screen: number) {
	const has = (types: Set<string>) => layers.some(({ type }) => types.has(type));
	const heavy = has(HEAVY) && has(MANY);
	return Math.min(
		// Facets meet on a slant: drawn twice as fine, the browser smooths the steps out.
		layers.some(({ type }) => type === 'low-poly') ? Math.max(screen, 2) : screen,
		has(SHARP) ? 2 : 1.25,
		Math.sqrt((heavy ? MAX_HEAVY_PIXELS : MAX_PIXELS) / (width * height)),
		MAX_SIDE / Math.max(width, height)
	);
}

const AXES = [
	{ from: 'left', to: 'right', overflow: 'overflowX', scroll: 'scrollLeft', side: 'innerWidth' },
	{ from: 'top', to: 'bottom', overflow: 'overflowY', scroll: 'scrollTop', side: 'innerHeight' }
] as const;

/**
 * How much of a box can be seen at once, wherever the page and what it lies in are scrolled to.
 * Where that is hard to tell it is less than it could be: to come in early is better than never.
 */
function mostSeen(box: Element, screen: DOMRectReadOnly | null) {
	const { body, documentElement: page, defaultView: view } = box.ownerDocument;
	// The screen is not known to a page in the frame of another site.
	if (!view || !screen) return 0;
	const around: Array<[clip: DOMRectReadOnly, style: CSSStyleDeclaration, node: Element]> = [];
	let fixed = false;
	for (let node: Element | null = box; node && node !== body && !fixed; node = node.parentElement) {
		const style = getComputedStyle(node);
		fixed = style.position === 'fixed';
		if (node === box) continue;
		// What a path leaves is not known here.
		if (style.clipPath !== 'none') return 0;
		around.push([node.getBoundingClientRect(), style, node]);
	}
	const rect = box.getBoundingClientRect();
	const styles = [getComputedStyle(page), getComputedStyle(body)];
	const seen = AXES.map(({ from, to, overflow, scroll, side }) => {
		let [start, end, most] = [rect[from], rect[to], Infinity];
		const scrolls = (first: number) => {
			// All of it can be scrolled to, but for what lies before the start.
			most = Math.min(most, end - Math.max(start, first));
		};
		for (const [clip, style, node] of around) {
			if (/auto|scroll/.test(style[overflow])) {
				scrolls(clip[from] - node[scroll]);
				[start, end] = [clip[from], clip[to]];
			} else if (style[overflow] !== 'visible' || /paint|content|strict/.test(style.contain)) {
				[start, end] = [Math.max(start, clip[from]), Math.min(end, clip[to])];
			}
		}
		const size = Math.min(view[side], screen[side === 'innerWidth' ? 'width' : 'height']);
		// The page has the first of these that says something.
		const own = styles.find((style) => style[overflow] !== 'visible')?.[overflow];
		if (fixed || /hidden|clip/.test(own ?? ''))
			[start, end] = [Math.max(start, 0), Math.min(end, view[side])];
		else scrolls(-page[scroll]);
		return Math.max(0, Math.min(most, size, end - start));
	});
	return seen[0] * seen[1];
}

export function createBackgroundEngine(
	canvas: HTMLCanvasElement,
	read: () => BackgroundInputs
): BackgroundEngine {
	const context = canvas.getContext('2d');
	const box = canvas.parentElement ?? canvas;
	const page = canvas.ownerDocument;
	let time = 0;
	let request = 0;
	let last = 0;
	const observes = typeof IntersectionObserver !== 'undefined';
	// Drawn a little before it scrolls in; `seen` once there is enough of it to look at.
	let visible = !observes;
	let seen = !observes;
	// How long it has been coming in, in milliseconds, until it is there.
	let since = 0;
	let there = false;
	let pointer: BackgroundPointer | null = null;
	/** How far around itself a pointer pulls, in pixels, how strongly, and how far it carries. */
	const grip = () => {
		const { scale, strength: own } = read().pointer ?? { scale: 1, strength: 0 };
		const strength = Math.min(1, Math.max(0, own));
		const side = Math.min(box.clientWidth, box.clientHeight);
		const radius = Math.min(360, Math.max(90, 0.5 * side)) * Math.max(0.1, scale);
		// Farther than that the colors would fold over, the lens being there too.
		const reach = radius * Math.min(0.8 * strength, 1.1 - 0.7 * strength);
		return { radius, strength, reach };
	};

	const paint = () => {
		const inputs = read();
		const { entrance, still } = inputs;
		// Without a speed nothing moves that was not asked to come in.
		const rises = inputs.rises && inputs.speed !== 0 && inputs.layers.length > 0;
		const way = entrance ? entrance.delay + entrance.duration : rises ? RISE_MS : 0;
		// Where nothing should move it is there at once, and does not come in later.
		if (still || since >= way) there = true;
		const [width, height] = [box.clientWidth, box.clientHeight];
		if (!context || !width || !height || !inputs.stops.length) return false;
		const ratio = ratioOf(width, height, inputs.layers, page.defaultView?.devicePixelRatio ?? 1);
		const entering =
			there || !entrance
				? undefined
				: {
						...entrance,
						progress: entrance.easing(Math.max(0, since - entrance.delay) / entrance.duration)
					};
		// Next to no strength changes no pixel.
		const risen = there || !rises ? 1 : Math.max(1e-6, easingFunctions.sineInOut(since / RISE_MS));
		const layers = inputs.layers.map((layer) => ({ ...layer, strength: layer.strength * risen }));
		const pulled = pointer?.pull();
		const pull = pulled && { ...pulled, ...grip() };
		const frame = { ...inputs, layers, width, height, ratio, time, entering, pull };
		if (!paintBackground(context, frame)) return false;
		inputs.onPaint(true);
		return true;
	};

	const moving = () => {
		const { still, speed, waiting } = read();
		if (waiting) return false;
		const moves = there ? speed !== 0 || pointer?.busy() : seen;
		return visible && !still && moves && page.visibilityState !== 'hidden';
	};
	const stop = () => {
		cancelAnimationFrame(request);
		request = 0;
	};
	const loop = (now: number) => {
		request = requestAnimationFrame(loop);
		// It comes in at the pace of the screen: that is quick enough for each frame to be seen.
		// So does what follows a pointer.
		if (there && !pointer?.busy() && now - last < FRAME_MS) return;
		// After a pause it goes on from where it was, instead of jumping ahead.
		const passed = Math.min(100, Math.max(0, now - last));
		time += (passed / 1000) * read().speed;
		since += passed;
		pointer?.step(passed / 1000);
		last = now;
		// Where it can no longer be drawn, trying again each frame would not help: the picture stays
		// as it is until the context is back or something changes. One without a speed is done once
		// it is there.
		if (!paint() || !moving()) stop();
	};

	const sync = () => {
		const { pointer: follows, still } = read();
		if (!follows || still) {
			pointer?.destroy();
			pointer = null;
		} else {
			pointer ??= followPointer(
				box,
				() => grip().reach,
				() => visible && sync()
			);
		}
		const run = moving();
		// The next frame would come too late for one that has just been paused.
		if (!run) stop();
		// Until its picture is there it keeps what it has.
		if (!visible || request || read().waiting) return;
		if (!paint()) {
			// What is on the canvas is no longer what was asked for: the picture under it is.
			read().onPaint(false);
			return;
		}
		if (!run) return;
		last = performance.now();
		request = requestAnimationFrame(loop);
	};

	const resize =
		typeof ResizeObserver === 'undefined'
			? null
			: new ResizeObserver(() => {
					// Drawn in the same frame, so that it is never seen stretched.
					if (visible && request) paint();
					sync();
				});
	resize?.observe(box);
	const intersection = !observes
		? null
		: new IntersectionObserver(
				([entry]) => {
					visible = entry.isIntersecting;
					sync();
				},
				{ rootMargin: '10%' }
			);
	intersection?.observe(box);
	// A third of what can be seen of it at once.
	const view = !observes
		? null
		: new IntersectionObserver(
				([{ intersectionRatio, intersectionRect, rootBounds }]) => {
					const { width, height } = intersectionRect;
					if (!intersectionRatio || width * height < mostSeen(box, rootBounds) / 3) return;
					seen = true;
					view?.disconnect();
					sync();
				},
				// Close enough together, however large the box, for one to be between that third and all of it.
				{ threshold: Array.from({ length: 30 }, (_, step) => 0.7 ** step) }
			);
	view?.observe(box);
	page.addEventListener('visibilitychange', sync);

	const engine: BackgroundEngine = {
		sync,
		destroy() {
			stop();
			pointer?.destroy();
			resize?.disconnect();
			intersection?.disconnect();
			view?.disconnect();
			page.removeEventListener('visibilitychange', sync);
			engines.delete(engine);
			// The context is kept for the next page, not the memory of its largest drawing.
			if (!engines.size && shared) shared.canvas.width = shared.canvas.height = 1;
		}
	};
	engines.add(engine);
	return engine;
}
