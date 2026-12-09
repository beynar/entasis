export type ListFilterOptions = Omit<Intl.CollatorOptions, 'usage'> & {
	locale?: Intl.LocalesArgument;
};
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

	const matchesSlice = (text: string, query: string, prefixOnly: boolean) => {
		if (!MARK_RE.test(text) && !MARK_RE.test(query)) {
			const last = prefixOnly ? 0 : text.length - query.length;
			for (let i = 0; i <= last; i++) if (same(text, i, i + query.length, query)) return true;
			return false;
		}
		const count = baseOffsets(query).length;
		const bases = baseOffsets(text);
		if (!count || bases.length < count) return false;
		const last = prefixOnly ? 0 : bases.length - count;
		for (let f = 0; f <= last; f++) {
			const start = f === 0 ? 0 : bases[f];
			const withMarks = bases[f + count] ?? text.length;
			const withoutMarks = bases[f + count - 1] + 1;
			if (same(text, start, withMarks, query)) return true;
			if (withoutMarks !== withMarks && same(text, start, withoutMarks, query)) return true;
		}
		return false;
	};

	const match = (text: string, query: string, prefix: boolean) => {
		if (!query || (prefix ? text.startsWith(query) : text.includes(query))) return true;
		const ft = fold(text);
		const fq = fold(query);
		if (prefix ? ft.startsWith(fq) : ft.includes(fq)) return true;
		if (!resolved.ignorePunctuation && ASCII_RE.test(text) && ASCII_RE.test(query)) return false;
		return matchesSlice(text.normalize('NFC'), query.normalize('NFC'), prefix);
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
