export type NumberLocale = Intl.LocalesArgument;

type NumberFormatOptions = Intl.NumberFormatOptions & {
	roundingIncrement?: number;
	roundingMode?: string;
	roundingPriority?: string;
};

const CACHE_LIMIT = 256;
const formatterCache = new Map<string, Intl.NumberFormat>();
const symbolsCache = new Map<string, NumberSymbols>();
const allowedCache = new Map<string, ReadonlySet<string>>();

const cacheKey = (locale?: NumberLocale, options?: Intl.NumberFormatOptions, extra = '') =>
	`${locale === undefined ? '' : Array.isArray(locale) ? locale.map(String).join(',') : String(locale)}|${options ? JSON.stringify(options) : ''}${extra}`;

const getCached = <V>(map: Map<string, V>, key: string, make: () => V): V => {
	const hit = map.get(key);
	if (hit) return hit;
	const value = make();
	if (map.size >= CACHE_LIMIT) map.delete(map.keys().next().value as string);
	map.set(key, value);
	return value;
};

export const getNumberFormatter = (
	locale?: NumberLocale,
	options?: Intl.NumberFormatOptions
): Intl.NumberFormat =>
	getCached(
		formatterCache,
		cacheKey(locale, options),
		() => new Intl.NumberFormat(locale, options)
	);

export const formatNumber = (
	value: number | bigint | null | undefined,
	locale?: NumberLocale,
	options?: Intl.NumberFormatOptions
): string => (value == null ? '' : getNumberFormatter(locale, options).format(value));

const HAN_DIGITS = '〇一二三四五六七八九';
const HAN_ZERO = '零';
const DECIMAL_DIGIT = /^\p{Nd}$/u;
const NON_ASCII_DIGIT_RE = /(?![0-9])[\p{Nd}〇一二三四五六七八九零]/gu;
const DIGIT_RE = /^[\p{Nd}〇一二三四五六七八九零]$/u;
const GROUPING_SPACE = /(?<=\p{Nd})\p{Zs}(?=\p{Nd})/gu;
const ARABIC_SCRIPT_DIGIT_RE = /[\u0660-\u0669\u06f0-\u06f9]/u;
const HAN_DIGIT_RE = new RegExp(`[${HAN_DIGITS}${HAN_ZERO}]`, 'u');

const digitValue = (ch: string) => {
	if (ch === HAN_ZERO) return '0';
	const han = HAN_DIGITS.indexOf(ch);
	if (han !== -1) return String(han);
	// Unicode decimal digits occur in ordered sets of ten. Several sets can be
	// adjacent (mathematical digits), including outside the BMP.
	const code = ch.codePointAt(0)!;
	let first = code;
	while (DECIMAL_DIGIT.test(String.fromCodePoint(first - 1))) first--;
	return String((code - first) % 10);
};

export const normalizeDigits = (text: string): string =>
	text.replace(NON_ASCII_DIGIT_RE, digitValue);
export const isDigitCharacter = (char: string): boolean => DIGIT_RE.test(char);

const FORMAT_CONTROL_RE = /\p{Cf}/gu;
const FORMAT_CONTROL_CHAR_RE = /^\p{Cf}$/u;
export const stripBidiMarks = (text: string): string => text.replace(FORMAT_CONTROL_RE, '');

export const MINUS_SIGNS = [
	'-',
	'\u2212',
	'\uff0d',
	'\u2012',
	'\u2013',
	'\u2014',
	'\ufe63'
] as const;
export const PLUS_SIGNS = ['+', '\uff0b', '\ufe62'] as const;
export const PERCENT_SIGNS = ['%', '\u066a', '\uff05', '\ufe6a'] as const;
export const PERMILLE_SIGNS = ['\u2030', '\u0609'] as const;

const COMMON_SEPARATORS = ['.', ',', '\uff0e', '\uff0c', '\u066b', '\u066c'] as const;
const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const charClass = (chars: readonly string[]) =>
	new RegExp(`[${chars.map(escapeRegExp).join('')}]`, 'gu');

const MINUS_RE = charClass(MINUS_SIGNS);
const PLUS_RE = charClass(PLUS_SIGNS);
const PERCENT_RE = charClass(PERCENT_SIGNS);
const PERMILLE_RE = charClass(PERMILLE_SIGNS);
const PERCENT_TEST_RE = new RegExp(PERCENT_RE.source, 'u');
const PERMILLE_TEST_RE = new RegExp(PERMILLE_RE.source, 'u');
const SPACE_RE = /\p{Zs}/gu;
const SPACE_CHAR_RE = /^\p{Zs}$/u;
const SPACE_SEPARATORS = [
	...' \u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u202f\u205f\u3000'
];
const APOSTROPHES = ["'", '\u2019'];

type Separators = { decimal: string; group?: string };

export type NumberSymbols = Separators & {
	plain?: Separators;
	currencies: string[];
	units: string[];
	exponentSeparator?: string;
	percentSign?: string;
	literals: string[];
	spelledValues: ReadonlyMap<string, number>;
};

const SAMPLE_VALUE = -11111.1;

// Grouping and fractions can be hidden for display. A paste still uses both separators.
// Currency can have its own punctuation, e.g. en-BE uses 1.234,56 and €1,234.56.
const separators = (locale: NumberLocale, options?: Intl.NumberFormatOptions): Separators => {
	const parts = getNumberFormatter(locale, {
		numberingSystem: options?.numberingSystem,
		style: options?.style === 'currency' ? 'currency' : 'decimal',
		currency: options?.currency,
		useGrouping: true,
		minimumFractionDigits: 1
	}).formatToParts(SAMPLE_VALUE);
	return {
		decimal: parts.find((p) => p.type === 'decimal')?.value ?? '.',
		group: parts.find((p) => p.type === 'group')?.value
	};
};
const PLURAL_SAMPLES = [0, 1, 2, 3, 5, 6, 7, 11, 21, 100, 1_000_000, 0.5, 1.5];

const addOnce = (list: string[], value: string) => {
	if (value && !list.includes(value)) list.push(value);
};
const spelledKey = (text: string) => stripBidiMarks(text).replace(SPACE_RE, ' ').trim();

export const getNumberSymbols = (
	locale?: NumberLocale,
	options?: Intl.NumberFormatOptions
): NumberSymbols =>
	getCached(symbolsCache, cacheKey(locale, options), () => {
		const spelledValues = new Map<string, number>();
		const fmt = getNumberFormatter(locale, options);
		const parts = [
			...[SAMPLE_VALUE, ...PLURAL_SAMPLES].flatMap((v) => {
				const vp = fmt.formatToParts(v);
				const text = spelledKey(vp.map((p) => p.value).join(''));
				if (!vp.some((p) => p.type === 'integer') && !spelledValues.has(text)) {
					spelledValues.set(text, v);
				}
				return vp;
			}),
			...getNumberFormatter(locale, { ...options, signDisplay: 'always' }).formatToParts(
				-SAMPLE_VALUE
			)
		];
		const symbols: NumberSymbols = {
			...separators(locale, options),
			plain:
				options?.style === 'currency'
					? separators(locale, { numberingSystem: options.numberingSystem })
					: undefined,
			currencies: [],
			units: [],
			literals: [],
			spelledValues
		};
		for (const p of parts) {
			const val = stripBidiMarks(p.value);
			if (p.type === 'currency') addOnce(symbols.currencies, val);
			else if (p.type === 'unit') addOnce(symbols.units, val);
			else if (p.type === 'exponentSeparator') symbols.exponentSeparator = p.value;
			else if (p.type === 'percentSign') symbols.percentSign = p.value;
			else if (p.type === 'literal') addOnce(symbols.literals, val);
		}
		return symbols;
	});

const shiftDecimal = (value: number, delta: number) => {
	const [coeff, exp = '0'] = String(value).split('e');
	return Number(`${coeff}e${Number(exp) + delta}`);
};

const NUMBER_BODY_RE = /^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/;

export const parseNumber = (
	text: string | null | undefined,
	locale?: NumberLocale,
	options?: Intl.NumberFormatOptions
): number | null => {
	if (text == null) return null;
	let input = stripBidiMarks(String(text)).trim();
	if (!input || /^[-+]?infinity$/i.test(input) || input.includes('∞')) return null;

	let negative = false;
	const accounting = /^\((.*)\)$/u.exec(input);
	if (accounting) {
		negative = true;
		input = accounting[1];
	}

	const loc =
		locale ??
		(ARABIC_SCRIPT_DIGIT_RE.test(input) ? 'ar' : HAN_DIGIT_RE.test(input) ? 'zh' : undefined);
	const symbols = getNumberSymbols(loc, options);
	const spelled = symbols.spelledValues.get(spelledKey(input));
	if (spelled !== undefined) return negative ? -spelled : spelled;

	const hasPercent = PERCENT_TEST_RE.test(input);
	const hasPermille = PERMILLE_TEST_RE.test(input);

	for (const label of [...symbols.currencies, ...symbols.units].sort(
		(a, b) => b.length - a.length
	)) {
		input = input.split(label).join('');
	}
	input = input.replace(PERCENT_RE, '').replace(PERMILLE_RE, '');
	for (const lit of symbols.literals) {
		if (!/^[\p{Zs}()]*$/u.test(lit)) input = input.split(lit).join('');
	}

	const { exponentSeparator } = symbols;
	const { group, decimal } =
		symbols.plain && !symbols.currencies.some((label) => text.includes(label))
			? symbols.plain
			: symbols;
	if (group && !SPACE_CHAR_RE.test(group)) {
		input = input.replace(
			group === "'" || group === '\u2019' ? /['\u2019]/g : new RegExp(escapeRegExp(group), 'g'),
			''
		);
	}
	input = input.replace(SPACE_RE, '');
	if (decimal !== '.') input = input.split(decimal).join('.');
	input = input.replace(/[\uff0e\u066b]/g, '.').replace(/[\uff0c\u066c]/g, '');
	if (exponentSeparator) input = input.split(exponentSeparator).join('e');
	input = normalizeDigits(input).replace(/E/g, 'e').replace(MINUS_RE, '-').replace(PLUS_RE, '+');

	const sign = /^([+-])|([+-])$/.exec(input);
	if (sign) {
		if ((sign[1] ?? sign[2]) === '-') negative = !negative;
		input = sign[1] ? input.slice(1) : input.slice(0, -1);
	}
	const lastDot = input.lastIndexOf('.');
	if (lastDot !== -1) {
		input = `${input.slice(0, lastDot).replace(/\./g, '')}.${input.slice(lastDot + 1)}`;
	}
	if (!NUMBER_BODY_RE.test(input)) return null;

	let value = negative ? -Number(input) : Number(input);
	const style = options?.style;
	if (hasPermille) value = shiftDecimal(value, -3);
	else if (
		!(style === 'unit' && options?.unit === 'percent') &&
		(hasPercent || style === 'percent')
	) {
		value = shiftDecimal(value, -2);
	}
	return !Number.isFinite(value) ? null : value === 0 ? 0 : value;
};

export type NumberCharacterOptions = { allowNegative?: boolean };

const SKIP_PART_TYPES = new Set(['integer', 'fraction', 'exponentInteger', 'compact', 'minusSign']);

export const getNumberCharacters = (
	locale?: NumberLocale,
	options?: Intl.NumberFormatOptions,
	{ allowNegative = true }: NumberCharacterOptions = {}
): ReadonlySet<string> =>
	getCached(allowedCache, cacheKey(locale, options, `|${allowNegative}`), () => {
		const chars = new Set<string>(COMMON_SEPARATORS);
		const fmt = getNumberFormatter(locale, options);
		const samples = [-SAMPLE_VALUE, ...PLURAL_SAMPLES, ...(allowNegative ? [SAMPLE_VALUE] : [])];
		for (const sample of samples) {
			for (const p of fmt.formatToParts(sample)) {
				if (SKIP_PART_TYPES.has(p.type)) continue;
				for (const ch of p.value) {
					chars.add(ch);
					if (SPACE_CHAR_RE.test(ch)) for (const s of SPACE_SEPARATORS) chars.add(s);
					if (APOSTROPHES.includes(ch)) for (const a of APOSTROPHES) chars.add(a);
				}
			}
		}
		const symbols = getNumberSymbols(locale, options);
		for (const { decimal, group } of symbols.plain ? [symbols, symbols.plain] : [symbols]) {
			chars.add(decimal);
			if (group) {
				chars.add(group);
				if (APOSTROPHES.includes(group)) for (const a of APOSTROPHES) chars.add(a);
			}
		}
		const style = options?.style;
		if (style === 'percent' || (style === 'unit' && options?.unit === 'percent')) {
			for (const c of PERCENT_SIGNS) chars.add(c);
		}
		if (style === 'percent' || (style === 'unit' && options?.unit === 'permille')) {
			for (const c of PERMILLE_SIGNS) chars.add(c);
		}
		for (const c of PLUS_SIGNS) chars.add(c);
		for (const c of MINUS_SIGNS) {
			if (allowNegative) chars.add(c);
			else chars.delete(c);
		}
		return chars;
	});

export const isNumberText = (
	text: string,
	locale?: NumberLocale,
	options?: Intl.NumberFormatOptions,
	characterOptions?: NumberCharacterOptions
): boolean => {
	const allowed = getNumberCharacters(locale, options, characterOptions);
	for (const ch of text.replace(GROUPING_SPACE, '')) {
		if (!isDigitCharacter(ch) && !allowed.has(ch) && !FORMAT_CONTROL_CHAR_RE.test(ch)) return false;
	}
	return true;
};

export const hasRoundingOptions = (o?: NumberFormatOptions): boolean =>
	o?.maximumFractionDigits != null ||
	o?.minimumFractionDigits != null ||
	o?.maximumSignificantDigits != null ||
	o?.minimumSignificantDigits != null ||
	o?.roundingIncrement != null ||
	o?.roundingMode != null ||
	o?.roundingPriority != null;

export const cleanFloatingPoint = (value: number): number => {
	if (!Number.isFinite(value)) return value;
	const rounded = parseFloat(value.toPrecision(15));
	const tol = Math.min(Number.EPSILON * Math.max(1, Math.abs(value)), 1e-10);
	return Math.abs(rounded - value) <= tol ? rounded : value;
};

export const roundToFormat = (value: number, options?: Intl.NumberFormatOptions): number => {
	if (!Number.isFinite(value) || !hasRoundingOptions(options)) return value;
	const fmt = getNumberFormatter('en-US', {
		...options,
		signDisplay: 'auto',
		currencySign: 'standard',
		notation: options?.notation === 'compact' ? 'standard' : options?.notation,
		numberingSystem: 'latn',
		useGrouping: false
	} as Intl.NumberFormatOptions);
	let text = '';
	for (const p of fmt.formatToParts(value)) {
		if (p.type === 'integer' || p.type === 'fraction' || p.type === 'exponentInteger')
			text += p.value;
		else if (p.type === 'decimal') text += '.';
		else if (p.type === 'minusSign' || p.type === 'exponentMinusSign') text += '-';
		else if (p.type === 'exponentSeparator') text += 'e';
	}
	let rounded = Number(text);
	if (options?.style === 'percent') rounded = shiftDecimal(rounded, -2);
	if (!text || !Number.isFinite(rounded)) return value;
	return rounded === 0 ? 0 : rounded;
};
