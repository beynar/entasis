import { smoothstep, type ShapeGeometry } from './glimm.shapes.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const MAP_STEP = 3;
const MAP_MAX = 160;
const ABERRATION = 0.12;
const EDGE_CALM = 14;
const MARGIN = 24;

let count = 0;

export type Distortion = {
	rule: (scope: string) => string;
	update: (progress: number) => void;
	destroy: () => void;
};

const CHANNELS: ReadonlyArray<readonly [string, string, number]> = [
	['red', '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0', 1 + ABERRATION],
	['green', '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0', 1],
	['blue', '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0', 1 - ABERRATION]
];

export function createDistortion(
	geometry: ShapeGeometry,
	width: number,
	height: number,
	amount: number
): Distortion | null {
	const outerW = width + MARGIN * 2;
	const outerH = height + MARGIN * 2;
	const cols = Math.max(8, Math.min(MAP_MAX, Math.round(outerW / MAP_STEP)));
	const rows = Math.max(8, Math.min(MAP_MAX, Math.round(outerH / MAP_STEP)));
	const canvas = document.createElement('canvas');
	canvas.width = cols;
	canvas.height = rows;
	const ctx = canvas.getContext('2d');
	if (!ctx) return null;
	const image = ctx.createImageData(cols, rows);

	const id = `glimm-lens-${++count}`;
	const svg = document.createElementNS(SVG_NS, 'svg');
	svg.setAttribute('aria-hidden', 'true');
	svg.setAttribute('width', '0');
	svg.setAttribute('height', '0');
	svg.style.position = 'absolute';

	const node = (name: string, attrs: Record<string, string>, parent: Element) => {
		const el = document.createElementNS(SVG_NS, name);
		for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
		parent.append(el);
		return el;
	};
	const bounds = {
		x: String(-MARGIN),
		y: String(-MARGIN),
		width: String(outerW),
		height: String(outerH)
	};
	const filter = node(
		'filter',
		{
			id,
			...bounds,
			filterUnits: 'userSpaceOnUse',
			'color-interpolation-filters': 'sRGB',
			primitiveUnits: 'userSpaceOnUse'
		},
		svg
	);
	const feImage = node(
		'feImage',
		{ ...bounds, preserveAspectRatio: 'none', result: 'map' },
		filter
	);
	const scale = amount * 2;
	for (const [name, values, factor] of CHANNELS) {
		node(
			'feDisplacementMap',
			{
				in: 'SourceGraphic',
				in2: 'map',
				scale: (scale * factor).toFixed(2),
				xChannelSelector: 'R',
				yChannelSelector: 'G',
				result: `${name}-moved`
			},
			filter
		);
		node('feColorMatrix', { in: `${name}-moved`, type: 'matrix', values, result: name }, filter);
	}
	node('feBlend', { in: 'red', in2: 'green', mode: 'screen', result: 'red-green' }, filter);
	node('feBlend', { in: 'red-green', in2: 'blue', mode: 'screen' }, filter);
	document.body.append(svg);

	const ahead = Math.max(0.02, geometry.reach.ahead * 0.9);
	const behind = Math.max(0.03, geometry.reach.behind * 1.1);
	const started = performance.now();
	const arcStart = geometry.arc?.start ?? 0;
	const field = new Float32Array(cols * rows);
	const cellX = outerW / cols;
	const cellY = outerH / rows;

	const update = (progress: number) => {
		const pos = geometry.position(progress);
		const energy = smoothstep(0, 0.06, progress) * (1 - smoothstep(0.55, 0.97, progress));
		const time = (performance.now() - started) / 1000;
		for (let r = 0; r < rows; r++) {
			const y = (r + 0.5) * cellY - MARGIN;
			for (let c = 0; c < cols; c++) {
				field[r * cols + c] = geometry.field((c + 0.5) * cellX - MARGIN, y, pos);
			}
		}
		const data = image.data;
		for (let r = 0; r < rows; r++) {
			const y = (r + 0.5) * cellY - MARGIN;
			const rOff = r * cols;
			const upOff = Math.max(0, r - 1) * cols;
			const dnOff = Math.min(rows - 1, r + 1) * cols;
			for (let c = 0; c < cols; c++) {
				const idx = rOff + c;
				const f = field[idx];
				let nx =
					(field[rOff + Math.min(cols - 1, c + 1)] - field[rOff + Math.max(0, c - 1)]) / cellX;
				let ny = (field[dnOff + c] - field[upOff + c]) / cellY;
				const len = Math.hypot(nx, ny) || 1;
				nx /= len;
				ny /= len;
				const d = f - pos;
				const u = d / (d > 0 ? ahead : behind);
				const x = (c + 0.5) * cellX - MARGIN;
				let calm = smoothstep(0, EDGE_CALM, Math.min(x, y, width - x, height - y));
				if (arcStart > 0) calm *= smoothstep(arcStart, arcStart * 2.2, f);
				const lift =
					Math.exp(-u * u) *
					energy *
					(0.8 + 0.2 * Math.sin(Math.atan2(ny, nx) * 3 + time * 1.6)) *
					calm;
				const p = idx * 4;
				data[p] = Math.round(128 - nx * lift * 127);
				data[p + 1] = Math.round(128 - ny * lift * 127);
				data[p + 2] = 128;
				data[p + 3] = 255;
			}
		}
		ctx.putImageData(image, 0, 0);
		feImage.setAttribute('href', canvas.toDataURL());
	};
	update(0);

	return {
		rule: (scope) =>
			`${scope}::view-transition-old(root), ${scope}::view-transition-new(root) { filter: url(#${id}); }`,
		update,
		destroy: () => svg.remove()
	};
}
