import { createListFilter, type ListFilterOptions, type TextRange } from './listFilter.js';
import { createItemMatcher, type MatchableItem } from './match.js';

export type ItemMatch = {
	/** How well the item answers the query: the lower the better. */
	rank: number;
	/** The parts of the item's label that answered, in order. */
	ranges: readonly TextRange[];
};

type Unit = { fold: string; start: number; end: number };
type Word = { start: number; units: Unit[] };
type WordMatch = { cost: number; ranges: TextRange[] };

const WORD_RE = /[\p{L}\p{N}\p{M}]+/gu;
const WORD_REST_RE = /^[\p{L}\p{N}\p{M}]*/u;
const ASCII_RE = /^[\x20-\x7e]*$/;
// Wide enough that the kind of match always outweighs what is left of a word.
const KIND = 1000;
const NO_RANGES: readonly TextRange[] = [];

// Data comes with holes: an empty keyword is skipped, as the matcher does.
const keywordsOf = (item: MatchableItem) =>
	(item.keywords ?? []).filter(Boolean).map((keyword) => keyword.normalize('NFC'));

/** How many slips a word of this length may hold. A short word is too close to too many others. */
const allowedSlips = (length: number) => (length < 5 ? 0 : length < 9 ? 1 : 2);

/**
 * Tells how well items answer a query. `literal` finds what the default matcher finds and says
 * how good it is: the label itself, its start, the start of one of its words, a keyword, then a
 * match in the middle of a word. `near` is for when nothing matches: words in another order, an
 * abbreviation ("btn" for "Button") or a slip ("setings" for "Settings").
 */
export const createItemRanker = (options: ListFilterOptions = {}) => {
	const filter = createListFilter(options);
	const matches = createItemMatcher(options);
	const fold = (text: string) => text.toLocaleLowerCase(filter.locale);

	const wordsOf = (text: string): Word[] =>
		Array.from(text.matchAll(WORD_RE), ({ 0: word, index }) => {
			const units: Unit[] = [];
			let start = index;
			for (const char of word) {
				units.push({ fold: fold(char), start, end: start + char.length });
				start += char.length;
			}
			return { start: index, units };
		});

	const locateWord = (text: string, query: string): TextRange | undefined => {
		for (const { index } of text.matchAll(WORD_RE)) {
			const found = filter.locate(text.slice(index), query, true);
			if (found) return [found[0] + index, found[1] + index];
		}
		return undefined;
	};

	const literal = (item: MatchableItem, query: string): ItemMatch | undefined => {
		if (!matches(item, query)) return undefined;
		const label = (item.textValue ?? item.label ?? '').normalize('NFC');
		const keywords = keywordsOf(item);
		const word = locateWord(label, query);
		const start = word?.[0] === 0 ? word : filter.locate(label, query, true);
		const found = start ?? word ?? filter.locate(label, query);
		const ranges = found ? [found] : NO_RANGES;
		// Of two words that start alike, the one with less left to type comes first. Beyond that
		// the order given stands: how long the rest of a label is says nothing about the search.
		const rank = (kind: number) => {
			const left = word ? (WORD_REST_RE.exec(label.slice(word[1]))?.[0].length ?? 0) : 0;
			return kind * KIND + Math.min(left, KIND - 1);
		};
		if (start) return { rank: rank(filter.equals(label, query) ? 0 : 1), ranges };
		if (word) return { rank: rank(2), ranges };
		if (keywords.some((keyword) => filter.equals(keyword, query))) return { rank: rank(3), ranges };
		if (keywords.some((keyword) => locateWord(keyword, query))) return { rank: rank(4), ranges };
		return { rank: rank(found ? 5 : 6), ranges };
	};

	const sameLetter = (a: Unit, b: Unit) =>
		a.fold === b.fold ||
		(!(ASCII_RE.test(a.fold) && ASCII_RE.test(b.fold)) && filter.equals(a.fold, b.fold));

	/** Every letter of `query` in the order of `word`, both starting alike. */
	const abbreviates = (query: Unit[], word: Unit[]): WordMatch | undefined => {
		if (query.length < 3 || word.length <= query.length) return undefined;
		const ranges: TextRange[] = [];
		let at = 0;
		for (const letter of query) {
			while (at < word.length && !sameLetter(letter, word[at])) at += 1;
			if (at === word.length) return undefined;
			const { start, end } = word[at];
			const last = ranges.at(-1);
			if (last?.[1] === start) ranges[ranges.length - 1] = [last[0], end];
			else ranges.push([start, end]);
			at += 1;
		}
		const skipped = at - query.length;
		return skipped > query.length * 2 ? undefined : { cost: 2 + skipped / 10, ranges };
	};

	/**
	 * `query` with a letter missing, added, wrong or swapped with the next one, against the start
	 * of `word`: a word still being typed counts too.
	 */
	const misspells = (query: Unit[], word: Unit[]): WordMatch | undefined => {
		const allowed = allowedSlips(query.length);
		if (!allowed || word.length < query.length - allowed) return undefined;
		const width = Math.min(word.length, query.length + allowed);
		let before: number[] = [];
		let above = Array.from({ length: width + 1 }, (_, j) => j);
		for (let i = 1; i <= query.length; i++) {
			const row = [i];
			for (let j = 1; j <= width; j++) {
				const same = sameLetter(query[i - 1], word[j - 1]);
				row[j] = Math.min(above[j] + 1, row[j - 1] + 1, above[j - 1] + (same ? 0 : 1));
				if (
					i > 1 &&
					j > 1 &&
					sameLetter(query[i - 1], word[j - 2]) &&
					sameLetter(query[i - 2], word[j - 1])
				)
					row[j] = Math.min(row[j], before[j - 2] + 1);
			}
			if (Math.min(...row) > allowed) return undefined;
			before = above;
			above = row;
		}
		let end = width;
		for (let j = width - 1; j > 0; j--) if (above[j] < above[end]) end = j;
		if (above[end] > allowed) return undefined;
		return { cost: 4 + above[end], ranges: [[word[0].start, word[end - 1].end]] };
	};

	const nearWord = (query: Word, text: string, words: Word[]): WordMatch | undefined => {
		const typed = query.units.map((unit) => unit.fold).join('');
		const start = locateWord(text, typed);
		if (start) return { cost: 0, ranges: [start] };
		const inside = filter.locate(text, typed);
		if (inside) return { cost: 1, ranges: [inside] };
		let best: WordMatch | undefined;
		for (const { units } of words) {
			// The first letter is almost always right, and asking for it keeps far words out.
			if (!sameLetter(query.units[0], units[0])) continue;
			const found = abbreviates(query.units, units) ?? misspells(query.units, units);
			if (found && (!best || found.cost < best.cost)) best = found;
		}
		return best;
	};

	const near = (query: string): ((item: MatchableItem) => ItemMatch | undefined) => {
		const asked = wordsOf(query.normalize('NFC'));
		return (item) => {
			if (!asked.length) return undefined;
			const label = (item.textValue ?? item.label ?? '').normalize('NFC');
			const labelWords = wordsOf(label);
			const keywords = keywordsOf(item).map((text) => ({ text, words: wordsOf(text) }));
			let cost = 0;
			const ranges: TextRange[] = [];
			for (const word of asked) {
				const inLabel = nearWord(word, label, labelWords);
				if (inLabel) {
					cost += inLabel.cost;
					ranges.push(...inLabel.ranges);
					continue;
				}
				let best: number | undefined;
				for (const { text, words } of keywords) {
					const found = nearWord(word, text, words);
					if (found) best = Math.min(best ?? Infinity, found.cost);
				}
				if (best === undefined) return undefined;
				cost += best + 6;
			}
			return {
				// Then the label with the fewest other words: "btn" is Button before Toggle button.
				rank: Math.round(cost * 10) * KIND + Math.min(labelWords.length, KIND - 1),
				ranges: joinRanges(ranges)
			};
		};
	};

	return { literal, near };
};

export type ItemRanker = ReturnType<typeof createItemRanker>;

const joinRanges = (ranges: TextRange[]): TextRange[] => {
	const joined: TextRange[] = [];
	for (const [start, end] of ranges.sort((a, b) => a[0] - b[0])) {
		const last = joined.at(-1);
		if (last && start <= last[1]) joined[joined.length - 1] = [last[0], Math.max(last[1], end)];
		else joined.push([start, end]);
	}
	return joined;
};

/** `text` cut where `ranges` start and end. Its positions are those of the composed (NFC) text. */
export const splitByRanges = (text: string, ranges: readonly TextRange[]) => {
	const composed = text.normalize('NFC');
	const parts: { text: string; match: boolean }[] = [];
	let at = 0;
	for (const [start, end] of ranges) {
		if (start > at) parts.push({ text: composed.slice(at, start), match: false });
		parts.push({ text: composed.slice(start, end), match: true });
		at = end;
	}
	if (at < composed.length) parts.push({ text: composed.slice(at), match: false });
	return parts;
};
