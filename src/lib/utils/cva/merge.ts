/**
 * The class-join + conflict-resolution step behind `cx`/`cva`: the last class wins, as in
 * `tailwind-merge`, for Tailwind's utilities and for the library's own:
 *   - `raised-*`      elevation (bordered) and `lift-*` (shadow only)
 *   - `h-control-*`   control heights
 *   - `h-row-*` / `min-h-row-*` row densities, `min-h-control-*` control-height floors
 *   - `size-icon-*`   icon sizes
 *   - `min-size-hit-*` minimum hit areas
 *   - `ps-indent-*`  nesting indents
 *   - `h-window` / `w-window` viewport sizes (join the core `h` / `w` groups)
 *   - `scroll-fade*` masks (axis forms and `none` exclude each other and clear
 *     earlier edge forms; edge forms combine; `static` is a modifier)
 *   - `shimmer*` (`shimmer` / `shimmer-none` exclude each other; `once` and
 *     `reverse` are modifiers; `shimmer-color|duration|spread|angle-*` are scales)
 *   - `state-layer` / `state-layer-none` exclude each other
 *   - `rounded-<step>-concentric` / `rounded-t|b-<step>-concentric` (join the core corner groups), the container side
 *   - `px|py-<step>-concentric` (join the core `px` / `py` groups)
 *     needing nothing here — a `rounded-<step>` publishes its radius to its children by itself
 *   - `duration-*` / `ease-*` motion tokens
 *   - the semantic spacing scale (`p-md`, `gap-layout-lg`, ...) registered on
 *     the `spacing` theme scale so it conflicts with Tailwind's numeric one.
 *
 * One text holds the groups (`merge.tables.ts`, written by `npm run generate:class-merge` from
 * `tooling/class-merge/merge.config.ts` and Tailwind's own groups). A class is looked up once and
 * remembered; merging a list then only reads what each of its classes sets, from the last to the
 * first.
 */

import { GROUPS, ORDERED, SCALES, type ClassGroup } from './merge.tables.js';
import type { ClassValue } from './types.js';

/** Additional literal utilities in Tailwind or Entasis class groups, scoped to a Theme. */
export type ThemeClassGroups = Partial<Record<ClassGroup, readonly string[]>>;

const isNumber = (value: string) => value !== '' && !Number.isNaN(Number(value));

// What a value in brackets is once it says so (`[length:…]`), or by its look: length, number,
// weight, family name, position, size, image and shadow, in the order of `CHECKS` in the generator.
const LABELS = [
	'length',
	'number',
	'number weight',
	'family-name',
	'position percentage',
	'length size bg-size',
	'image url',
	'shadow'
];
const LOOKS: ((value: string) => boolean)[] = [
	(value) =>
		/\d+(%|px|r?em|[sdl]?v([hwib]|min|max)|pt|pc|in|cm|mm|cap|ch|ex|r?lh|cq(w|h|i|b|min|max))|\b(calc|min|max|clamp)\(.+\)|^0$/.test(
			value
		) && !/^(rgba?|hsla?|hwb|(ok)?(lab|lch)|color-mix)\(.+\)$/.test(value),
	isNumber,
	() => true,
	() => false,
	() => false,
	() => false,
	(value) =>
		/^(url|image|image-set|cross-fade|element|(repeating-)?(linear|radial|conic)-gradient)\(.+\)$/.test(
			value
		),
	(value) => /^(inset_)?-?((\d+)?\.?(\d+)[a-z]+|0)_-?((\d+)?\.?(\d+)[a-z]+|0)/.test(value)
];

/** Whether the end of a class passes check `$a`, `$b`… of the generator. */
function passes(check: number, value: string) {
	const [, bracket, label, inner] =
		/^([[(])(?:(\w[\w-]*):(?=.))?(.+)[\])]$/.exec(value) ?? ([] as undefined[]);
	const kind = bracket === '[' && value.endsWith(']') ? 1 : bracket && value.endsWith(')') ? 2 : 0;
	switch (check) {
		case 0:
			return true;
		case 1:
			return !kind;
		case 2:
			return kind === 1;
		case 3:
			return kind === 2;
		case 4:
			return /^\d+(\.\d+)?\/\d+(\.\d+)?$/.test(value);
		case 5:
			return isNumber(value);
		case 6:
			return isNumber(value) && Number.isInteger(Number(value));
		case 7:
			return value.endsWith('%') && isNumber(value.slice(0, -1));
		case 8:
			return /^(\d+(\.\d+)?)?(xs|sm|md|lg|xl)$/.test(value);
	}
	const index = (check - 9) % 8;
	if (kind !== (check < 17 ? 1 : 2)) return false;
	if (label) return LABELS[index].split(' ').includes(label);
	// A variable shows nothing of what it holds: only weights and shadows take it as theirs.
	return kind === 1 ? LOOKS[index](inner!) : index === 2 || index === 7;
}

/** The last merge that met a group under given variants. */
type Mark = { at: number };
type Tails = { words: Set<string>; checks: number[] };

/** Whole classes, then the tails each prefix takes, in the order of the text. */
const literals = new Map<string, string>();
const prefixes = new Map<string, [tails: Tails, group: string][]>();
const clears = new Map<string, string[]>();
const ordered = new Set(ORDERED.split(' '));

{
	const scales = SCALES.split('\n');
	const known = new Map<string, Tails>();
	const read = (list: string): Tails => {
		let tails = known.get(list);
		if (tails) return tails;
		known.set(list, (tails = { words: new Set(), checks: [] }));
		for (const word of list.split(' '))
			if (word[0] === '$') tails.checks.push(word.charCodeAt(1) - 97);
			else if (word[0] === '@') {
				const scale = read(scales[+word.slice(1)]);
				for (const other of scale.words) tails.words.add(other);
				tails.checks.push(...scale.checks);
			} else tails.words.add(word);
		return tails;
	};
	for (const line of GROUPS.split('\n')) {
		const [head, ...lists] = line.split('|');
		const [names, ...others] = head.split(' ');
		for (const name of names.split(',')) {
			const full = (text: string) => (text[0] === '-' ? name + text : text);
			if (others.length) clears.set(name, others.map(full));
			for (const list of lists) {
				const space = list.indexOf(' ');
				const prefix = full(list.slice(0, space)) || name;
				const tails = read(list.slice(space + 1));
				if (tails.words.has('=')) literals.set(prefix, name);
				if (prefix === '.') {
					for (const word of tails.words) literals.set(word, name);
					continue;
				}
				const taken = prefixes.get(prefix);
				if (taken) taken.push([tails, name]);
				else prefixes.set(prefix, [[tails, name]]);
			}
		}
	}
}

/** The group of a class without its variants. */
function groupOf(name: string): string | undefined {
	const whole = literals.get(name);
	if (whole) return whole;
	// A known word wins over a check, then the longest prefix.
	for (const words of [true, false])
		for (let dash = name.lastIndexOf('-'); dash > 0; dash = name.lastIndexOf('-', dash - 1)) {
			const tail = name.slice(dash + 1);
			let found: string | undefined;
			for (const [tails, group] of prefixes.get(name.slice(0, dash)) ?? [])
				if (words) {
					if (tails.words.has(tail)) found = group;
				} else if (tails.checks.some((check) => passes(check, tail))) return group;
			if (found) return found;
		}
}

function createMerge(added?: ReadonlyMap<string, string>) {
	const find = (name: string) => added?.get(name) ?? groupOf(name);
	/** What each class sets: its own group first, then those it clears. */
	let classes = new Map<string, Mark[] | null>();
	let marks = new Map<string, Mark>();
	let merged = new Map<string, string>();
	let round = 0;

	const mark = (key: string) => {
		let found = marks.get(key);
		if (!found) marks.set(key, (found = { at: 0 }));
		return found;
	};

	function read(name: string): Mark[] | null {
		const variants: string[] = [];
		let start = 0;
		let end = name.length;
		let slash = 0;
		for (let index = 0, depth = 0; index < end; index++) {
			const char = name[index];
			if (char === '[' || char === '(') depth++;
			else if (char === ']' || char === ')') depth--;
			else if (depth) continue;
			else if (char === '/') slash = index;
			else if (char === ':') {
				variants.push(name.slice(start, index));
				start = index + 1;
			}
		}
		const important = name[end - 1] === '!' ? !!end-- : name[start] === '!' && !!++start;
		let group: string | undefined;
		let line = false;
		if (name[start] === '[' && name[end - 1] === ']') {
			// `[color:red]` conflicts with itself alone.
			const colon = name.indexOf(':', start);
			if (colon > start + 1 && colon < end) group = name.slice(start, colon);
		} else {
			if (name[start] === '-' && end - start > 1) start++;
			const base = name.slice(start, end);
			if (/^@container(-size|-normal)?\/./.test(base)) group = 'container-named';
			else {
				if (slash > start) group = find(name.slice(start, slash));
				line = !!group;
				group ??= find(base);
			}
		}
		if (!group) return null;
		// The order of variants says nothing, except around those that change what is selected.
		let from = 0;
		const sorted: string[] = [];
		variants.forEach((variant, index) => {
			if (variant[0] !== '[' && !ordered.has(variant)) return;
			sorted.push(...variants.slice(from, index).sort(), variant);
			from = index + 1;
		});
		const when = [...sorted, ...variants.slice(from).sort(), important ? '!' : ''].join(':');
		const result = [mark(when + group)];
		for (const other of clears.get(group) ?? [])
			if (other[0] !== '/') result.push(mark(when + other));
			else if (line) result.push(mark(when + other.slice(1)));
		return result;
	}

	return (...inputs: ClassValue[]): string => {
		const list = join(inputs);
		let result = merged.get(list);
		if (result !== undefined) return result;
		// Classes with a computed value never end: start again rather than keep them all.
		if (merged.size > 8000 || classes.size > 8000) {
			merged = new Map();
			classes = new Map();
			marks = new Map();
		}
		round++;
		result = '';
		const names = list.split(/\s+/);
		for (let index = names.length - 1; index >= 0; index--) {
			const name = names[index];
			if (!name) continue;
			let sets = classes.get(name);
			if (sets === undefined) classes.set(name, (sets = read(name)));
			if (sets) {
				if (sets[0].at === round) continue;
				for (const set of sets) set.at = round;
			}
			result = result ? `${name} ${result}` : name;
		}
		merged.set(list, result);
		return result;
	};
}

function join(value: ClassValue): string {
	if (typeof value === 'string') return value;
	if (!value || value === true) return '';
	if (typeof value !== 'object') return String(value);
	let list = '';
	const add = (name: string) => {
		if (name) list += list ? ` ${name}` : name;
	};
	if (Array.isArray(value)) for (const item of value) add(join(item));
	else for (const name of Object.keys(value)) if (value[name]) add(name);
	return list;
}

export const cn = createMerge();

/** The merge with a few more literal classes, each in the group it is given. */
export const createThemeMerge = (groups: ThemeClassGroups) =>
	createMerge(
		new Map(
			Object.entries(groups).flatMap(([group, names]) =>
				(names ?? []).map((name) => [name, group] as const)
			)
		)
	);
