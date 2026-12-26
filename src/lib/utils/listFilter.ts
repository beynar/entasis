export type ListFilterOptions = Omit<Intl.CollatorOptions, 'usage'> & {
	locale?: Intl.LocalesArgument;
};
/** The start and end of a piece of text. */
export type TextRange = readonly [start: number, end: number];
export type ListFilterMatch = 'contains' | 'startsWith';
export type ListFilterQueryOptions<T> = {
	text?: (item: T) => string | readonly (string | null | undefined)[];
	match?: ListFilterMatch | ((text: string, query: string) => boolean);
	limit?: number;
};
export type ListFilter = {
	readonly locale: string;
	contains: (text: string, query: string) => boolean;
	startsWith: (text: string, query: string) => boolean;
	equals: (text: string, query: string) => boolean;
	/**
	 * Where `query` is in `text`, as the start and end of the first match, or `undefined` without
	 * one. `prefix` looks at the start of the text only. Expects composed (NFC) text, whose
	 * positions it returns.
	 */
	locate: (text: string, query: string, prefix?: boolean) => TextRange | undefined;
	filter: <T>(items: Iterable<T>, query: string, options?: ListFilterQueryOptions<T>) => T[];
};

const CACHE_LIMIT = 64;
const cache = new Map<string, ListFilter>();
const ASCII_RE = /^[\x20-\x7e]*$/;
const MARK_RE = /\p{M}/u;
const MARK_CHAR_RE = /^\p{M}$/u;

const baseOffsets = (text: string) => {
	const offsets: number[] = [];
	for (let i = 0; i < text.length; i++) if (!MARK_CHAR_RE.test(text[i])) offsets.push(i);
	return offsets;
};

const buildFilter = (
	locale: Intl.LocalesArgument,
	collatorOptions: Omit<ListFilterOptions, 'locale'>
): ListFilter => {
	const collator = new Intl.Collator(locale, {
		sensitivity: 'base',
		...collatorOptions,
		usage: 'search'
	});
	const resolved = collator.resolvedOptions();
	const resolvedLocale = resolved.locale;
	const ignoresCase = resolved.sensitivity === 'base' || resolved.sensitivity === 'accent';
	const fold = (s: string) => (ignoresCase ? s.toLocaleLowerCase(resolvedLocale) : s);
	const same = (s: string, a: number, b: number, q: string) =>
		collator.compare(s.slice(a, b), q) === 0;

	const findSlice = (text: string, query: string, prefixOnly: boolean): TextRange | undefined => {
		if (!MARK_RE.test(text) && !MARK_RE.test(query)) {
			const last = prefixOnly ? 0 : text.length - query.length;
			for (let i = 0; i <= last; i++)
				if (same(text, i, i + query.length, query)) return [i, i + query.length];
			return undefined;
		}
		const count = baseOffsets(query).length;
		const bases = baseOffsets(text);
		if (!count || bases.length < count) return undefined;
		const last = prefixOnly ? 0 : bases.length - count;
		for (let f = 0; f <= last; f++) {
			const start = f === 0 ? 0 : bases[f];
			const withMarks = bases[f + count] ?? text.length;
			const withoutMarks = bases[f + count - 1] + 1;
			if (same(text, start, withMarks, query)) return [start, withMarks];
			if (withoutMarks !== withMarks && same(text, start, withoutMarks, query))
				return [start, withoutMarks];
		}
		return undefined;
	};

	const match = (text: string, query: string, prefix: boolean) => {
		if (!query || (prefix ? text.startsWith(query) : text.includes(query))) return true;
		const ft = fold(text);
		const fq = fold(query);
		if (prefix ? ft.startsWith(fq) : ft.includes(fq)) return true;
		if (!resolved.ignorePunctuation && ASCII_RE.test(text) && ASCII_RE.test(query)) return false;
		return findSlice(text.normalize('NFC'), query.normalize('NFC'), prefix) !== undefined;
	};

	const locate = (text: string, query: string, prefix = false): TextRange | undefined => {
		const composed = query.normalize('NFC');
		if (!composed) return undefined;
		const ft = fold(text);
		const fq = fold(composed);
		// Folding can change a length ("İ" becomes two units), and positions with it.
		if (ft.length === text.length && fq.length === composed.length) {
			const start = prefix ? (ft.startsWith(fq) ? 0 : -1) : ft.indexOf(fq);
			if (start >= 0) return [start, start + fq.length];
		}
		if (!resolved.ignorePunctuation && ASCII_RE.test(text) && ASCII_RE.test(composed))
			return undefined;
		return findSlice(text, composed, prefix);
	};

	const startsWith = (text: string, query: string) => match(text, query, true);
	const contains = (text: string, query: string) => match(text, query, false);
	const equals = (text: string, query: string) =>
		collator.compare(text.normalize('NFC'), query.normalize('NFC')) === 0;

	return {
		locale: resolvedLocale,
		contains,
		startsWith,
		equals,
		locate,
		filter: <T>(
			items: Iterable<T>,
			query: string,
			{ text, match: mode = 'contains', limit = Infinity }: ListFilterQueryOptions<T> = {}
		): T[] => {
			const results: T[] = [];
			if (limit <= 0) return results;
			const pred =
				typeof mode === 'function' ? mode : mode === 'startsWith' ? startsWith : contains;
			for (const item of items) {
				const texts = text ? text(item) : String(item);
				const ok =
					typeof texts === 'string'
						? pred(texts, query)
						: texts.some((c) => c != null && pred(c, query));
				if (!ok) continue;
				results.push(item);
				if (results.length >= limit) break;
			}
			return results;
		}
	};
};

export const createListFilter = (options: ListFilterOptions = {}): ListFilter => {
	const { locale, ...rest } = options;
	const collatorOptions = Object.fromEntries(
		Object.entries(rest)
			.filter(([, v]) => v !== undefined)
			.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
	) as Omit<ListFilterOptions, 'locale'>;
	const loc =
		locale === undefined
			? ''
			: Array.isArray(locale)
				? locale.map(String).join(',')
				: String(locale);
	const key = `${loc}|${JSON.stringify(collatorOptions)}`;
	const cached = cache.get(key);
	if (cached) return cached;
	const listFilter = buildFilter(locale, collatorOptions);
	if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value as string);
	cache.set(key, listFilter);
	return listFilter;
};
