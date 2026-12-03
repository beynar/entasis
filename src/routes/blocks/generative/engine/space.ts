import { rngFor, weightedIndex, weightedSample } from './random.js';
import type { DimValue, Direction, Params, Rule, SectionTraits, SectionType } from './types.js';

/**
 * The legal space of a section type: the cartesian product of its levers, filtered by its rules.
 * Built once per type and cached — randomness only ever picks an index into this list.
 *
 * Variants are stored as mixed-radix codes (one digit per lever, first lever most significant), not
 * as objects: a catalogue of seventy types holds millions of legal variants, and a code is four
 * bytes where an object is hundreds. `variantAt` decodes one on demand. Codes ascend, so the list
 * keeps the canonical enumeration order seeds rely on.
 */
export interface LegalSpace {
	type: SectionType;
	/** Lever names in declaration order; the enumeration order of the codes. */
	order: string[];
	/** Values per lever, in `order`. */
	radices: number[];
	/** Place value of each lever's digit in a code. */
	strides: number[];
	/** Codes of every variant that passes every rule, ascending (canonical order). */
	codes: Uint32Array;
	/** Number of legal variants. */
	size: number;
	/** Size of the raw product before rules ran. */
	raw: number;
}

/** A legal space seen through a direction: what it keeps, and how strongly it prefers each. */
export interface DirectedSpace {
	space: LegalSpace;
	direction: Direction;
	/** Positions in `space.codes` the direction allows, ascending. */
	indices: Uint32Array;
	/** Pick weight per entry of `indices` (product of per-lever weights). */
	weights: Float32Array;
	/** Per lever, the values the direction narrows to (or every value when untouched). */
	allowed: Record<string, readonly DimValue[]>;
	rules: Rule[];
	/** True when the direction ruled out every variant and the type's own list stands in. */
	fallback: boolean;
}

const legalCache = new Map<string, LegalSpace>();
const directedCache = new Map<string, DirectedSpace>();

/** Lever positions merged with derived values — what rules and components read. */
export function resolveParams(type: SectionType, params: Params): Params {
	return type.derive ? { ...params, ...type.derive(params) } : params;
}

export function failingRules(type: SectionType, params: Params, extra: Rule[] = []): Rule[] {
	const resolved = resolveParams(type, params);
	return [...type.rules, ...extra].filter((rule) => !rule.test(resolved));
}

function passes(type: SectionType, params: Params): boolean {
	const resolved = type.derive ? { ...params, ...type.derive(params) } : params;
	for (const rule of type.rules) if (!rule.test(resolved)) return false;
	return true;
}

/** The lever positions a code stands for. */
export function decodeVariant(space: LegalSpace, code: number): Params {
	const params: Params = {};
	space.order.forEach((name, lever) => {
		const digit = Math.floor(code / space.strides[lever]) % space.radices[lever];
		params[name] = space.type.dims[name][digit];
	});
	return params;
}

/** The code of a full set of lever positions, or -1 when a value is not one of the lever's. */
export function encodeVariant(space: LegalSpace, params: Params): number {
	let code = 0;
	for (let lever = 0; lever < space.order.length; lever += 1) {
		const digit = space.type.dims[space.order[lever]].indexOf(params[space.order[lever]]);
		if (digit < 0) return -1;
		code += digit * space.strides[lever];
	}
	return code;
}

/** The legal variant at a position of the canonical list. */
export function variantAt(space: LegalSpace, index: number): Params {
	return decodeVariant(space, space.codes[index]);
}

/** Position of a code in an ascending list, or -1. */
function search(list: ArrayLike<number>, value: number): number {
	let low = 0;
	let high = list.length - 1;
	while (low <= high) {
		const middle = (low + high) >>> 1;
		const at = list[middle];
		if (at === value) return middle;
		if (at < value) low = middle + 1;
		else high = middle - 1;
	}
	return -1;
}

export function legalSpace(type: SectionType): LegalSpace {
	const cached = legalCache.get(type.id);
	if (cached) return cached;
	const order = Object.keys(type.dims);
	const radices = order.map((name) => type.dims[name].length);
	const strides = order.map((_, lever) =>
		radices.slice(lever + 1).reduce((product, size) => product * size, 1)
	);
	const raw = radices.reduce((product, size) => product * size, 1);
	// Walk the product with one mutable record, changing only the digits that roll over.
	const digits = new Int32Array(order.length);
	const current: Params = {};
	for (const name of order) current[name] = type.dims[name][0];
	let codes = new Uint32Array(Math.min(raw, 1024));
	let size = 0;
	for (let code = 0; code < raw; code += 1) {
		if (passes(type, current)) {
			if (size === codes.length) {
				const grown = new Uint32Array(Math.min(raw, codes.length * 2));
				grown.set(codes);
				codes = grown;
			}
			codes[size] = code;
			size += 1;
		}
		for (let lever = order.length - 1; lever >= 0; lever -= 1) {
			const name = order[lever];
			digits[lever] += 1;
			if (digits[lever] < radices[lever]) {
				current[name] = type.dims[name][digits[lever]];
				break;
			}
			digits[lever] = 0;
			current[name] = type.dims[name][0];
		}
	}
	const space: LegalSpace = {
		type,
		order,
		radices,
		strides,
		codes: codes.slice(0, size),
		size,
		raw
	};
	legalCache.set(type.id, space);
	return space;
}

/** Direction tables are keyed `'*'`, then category, then type id; later keys refine earlier ones. */
function directionKeys(type: SectionType) {
	return ['*', type.category, type.id];
}

function allowedValues(type: SectionType, direction: Direction) {
	const allowed: Record<string, readonly DimValue[]> = {};
	for (const [name, values] of Object.entries(type.dims)) {
		let kept: readonly DimValue[] = values;
		for (const key of directionKeys(type)) {
			const narrowed = direction.narrow?.[key]?.[name];
			if (!narrowed) continue;
			const next = kept.filter((value) => narrowed.includes(value));
			// A narrowing that would empty a lever is ignored for that lever rather than emptying the
			// whole section — a direction written for one section type must not break another.
			if (next.length > 0) kept = next;
		}
		allowed[name] = kept;
	}
	return allowed;
}

function leverWeight(type: SectionType, direction: Direction, name: string, value: DimValue) {
	let weight = 1;
	for (const key of directionKeys(type)) {
		const table = direction.weights?.[key]?.[name];
		const entry = table?.[String(value)];
		if (entry !== undefined) weight = entry;
	}
	return weight;
}

export function directedSpace(type: SectionType, direction: Direction): DirectedSpace {
	const key = `${direction.id}::${type.id}`;
	const cached = directedCache.get(key);
	if (cached) return cached;
	const space = legalSpace(type);
	const allowed = allowedValues(type, direction);
	const rules = directionKeys(type).flatMap((name) => direction.rules?.[name] ?? []);
	// Per lever and digit: allowed or not, and the pick weight; codes are read digit by digit.
	const keep = space.order.map((name) =>
		type.dims[name].map((value) => allowed[name].includes(value))
	);
	const weightOf = space.order.map((name) =>
		type.dims[name].map((value) => leverWeight(type, direction, name, value))
	);
	const indices = new Uint32Array(space.size);
	const weights = new Float32Array(space.size);
	let size = 0;
	for (let index = 0; index < space.size; index += 1) {
		const code = space.codes[index];
		let weight = 1;
		let kept = true;
		for (let lever = 0; lever < space.order.length; lever += 1) {
			const digit = Math.floor(code / space.strides[lever]) % space.radices[lever];
			if (!keep[lever][digit]) {
				kept = false;
				break;
			}
			weight *= weightOf[lever][digit];
		}
		if (!kept) continue;
		if (rules.length && failingRules(type, decodeVariant(space, code), rules).length) continue;
		indices[size] = index;
		weights[size] = weight;
		size += 1;
	}
	// Never hand back an empty space: a direction that rules out every variant of a type falls
	// back to the type's own legal list, and `isFallback` lets the UI say so.
	const directed: DirectedSpace =
		size > 0
			? {
					space,
					direction,
					indices: indices.slice(0, size),
					weights: weights.slice(0, size),
					allowed,
					rules,
					fallback: false
				}
			: {
					space,
					direction,
					indices: Uint32Array.from({ length: space.size }, (_, index) => index),
					weights: new Float32Array(space.size).fill(1),
					allowed: { ...type.dims },
					rules: [],
					fallback: true
				};
	directedCache.set(key, directed);
	return directed;
}

/** Pick one variant: one RNG draw over the cumulative weights of the candidates. */
export function pickVariant(
	directed: DirectedSpace,
	random: () => number,
	filter?: (params: Params) => boolean
): Params {
	let candidates: ArrayLike<number> = directed.indices;
	let weights: ArrayLike<number> = directed.weights;
	if (filter) {
		const keptIndices: number[] = [];
		const keptWeights: number[] = [];
		directed.indices.forEach((index, position) => {
			if (filter(variantAt(directed.space, index))) {
				keptIndices.push(index);
				keptWeights.push(directed.weights[position]);
			}
		});
		// A filter is a preference (avoid the neighbour's tone), never a reason to fail.
		if (keptIndices.length > 0) {
			candidates = keptIndices;
			weights = keptWeights;
		}
	}
	const position = weightedIndex(weights, random);
	return variantAt(directed.space, candidates[position]);
}

export function seededVariant(directed: DirectedSpace, ...seed: Array<string | number>): Params {
	return pickVariant(directed, rngFor(...seed));
}

/** A sample of distinct variants, biased by the direction's weights. */
export function sampleVariants(
	directed: DirectedSpace,
	count: number,
	...seed: Array<string | number>
): Params[] {
	const positions = Array.from(directed.indices, (_, position) => position);
	return weightedSample(
		positions,
		(position) => directed.weights[position],
		count,
		rngFor(...seed)
	).map((position) => variantAt(directed.space, directed.indices[position]));
}

export function sameParams(order: readonly string[], left: Params, right: Params) {
	return order.every((name) => left[name] === right[name]);
}

/** Position of `params` inside the directed list, or -1 when it is not legal there. */
export function variantIndex(directed: DirectedSpace, params: Params): number {
	const code = encodeVariant(directed.space, params);
	if (code < 0) return -1;
	const index = search(directed.space.codes, code);
	return index < 0 ? -1 : search(directed.indices, index);
}

/**
 * Hand edits snap: setting one lever keeps every other lever that can stay, and moves the fewest
 * others needed to land on a legal variant. Among equally few moves, the smallest one wins — each
 * moved lever counts by how far its value sits from the current one in the lever's list (7 → 6
 * beats 7 → 5). Remaining ties resolve in canonical order, so an edit always lands the same way.
 */
export function snapTo(
	directed: DirectedSpace,
	current: Params,
	name: string,
	value: DimValue
): { params: Params; changed: string[] } | null {
	const { order, type } = directed.space;
	const position = (lever: string, of: DimValue) => type.dims[lever].indexOf(of);
	let best: Params | null = null;
	let bestMoves = Infinity;
	let bestTravel = Infinity;
	for (const index of directed.indices) {
		const variant = variantAt(directed.space, index);
		if (variant[name] !== value) continue;
		let moves = 0;
		let travel = 0;
		for (const lever of order) {
			if (lever === name || variant[lever] === current[lever]) continue;
			moves += 1;
			const from = position(lever, current[lever]);
			travel +=
				from < 0 ? type.dims[lever].length : Math.abs(position(lever, variant[lever]) - from);
		}
		if (moves < bestMoves || (moves === bestMoves && travel < bestTravel)) {
			best = variant;
			bestMoves = moves;
			bestTravel = travel;
			if (moves === 0) break;
		}
	}
	if (!best) return null;
	const chosen = best;
	const changed = order.filter((lever) => lever !== name && chosen[lever] !== current[lever]);
	return { params: { ...chosen }, changed };
}

export type OptionState =
	| { kind: 'legal' }
	| { kind: 'adjusts'; changed: string[]; rules: Rule[] }
	| { kind: 'narrowed'; reason: string }
	| { kind: 'impossible'; rules: Rule[] };

/**
 * What choosing `value` for lever `name` would do from the current variant: land directly, snap
 * other levers (and which rules force that), or nothing — the direction or the rules exclude it.
 */
export function optionState(
	directed: DirectedSpace,
	current: Params,
	name: string,
	value: DimValue
): OptionState {
	const { type } = directed.space;
	if (!directed.allowed[name]?.includes(value)) {
		return { kind: 'narrowed', reason: `${directed.direction.label} narrows this lever` };
	}
	const candidate = { ...current, [name]: value };
	const failing = failingRules(type, candidate, directed.rules);
	if (failing.length === 0 && variantIndex(directed, candidate) >= 0) return { kind: 'legal' };
	const snapped = snapTo(directed, current, name, value);
	if (!snapped) return { kind: 'impossible', rules: failing };
	return { kind: 'adjusts', changed: snapped.changed, rules: failing };
}

export type ValidationResult = { ok: true; index: number } | { ok: false; errors: string[] };

/** Validate hand-written params: known levers and values, every rule, then the direction. */
export function validateParams(directed: DirectedSpace, params: Params): ValidationResult {
	const { type, order } = directed.space;
	const errors: string[] = [];
	for (const name of order) {
		if (!(name in params)) errors.push(`Missing lever “${name}”.`);
		else if (!type.dims[name].includes(params[name]))
			errors.push(`“${String(params[name])}” is not a value of “${name}”.`);
	}
	for (const name of Object.keys(params))
		if (!order.includes(name)) errors.push(`Unknown lever “${name}”.`);
	if (errors.length) return { ok: false, errors };
	const failing = failingRules(type, params);
	if (failing.length) return { ok: false, errors: failing.map((rule) => `Breaks: ${rule.text}`) };
	const index = variantIndex(directed, params);
	if (index < 0) {
		const outside = order.filter((name) => !directed.allowed[name].includes(params[name]));
		const directionFailing = failingRules(type, params, directed.rules).map((rule) => rule.text);
		return {
			ok: false,
			errors: [
				...outside.map(
					(name) =>
						`${directed.direction.label} narrows “${name}” away from “${String(params[name])}”.`
				),
				...directionFailing.map((text) => `${directed.direction.label}: ${text}`)
			]
		};
	}
	return { ok: true, index };
}

export function traitsOf(type: SectionType, params: Params): SectionTraits {
	const resolved = resolveParams(type, params);
	const headline = resolved.headline;
	// A side only counts when there is media on it; levers pinned for canonicalisation don't.
	const side = resolved.media === 'none' ? null : resolved.mediaSide;
	return {
		tone: String(resolved.tone ?? 'canvas'),
		density: String(resolved.density ?? 'normal'),
		headline: typeof headline === 'string' ? Number(headline.slice(1)) : null,
		mediaSide: side === 'start' || side === 'end' ? side : null
	};
}
