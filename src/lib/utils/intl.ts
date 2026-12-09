// Cached `Intl.DateTimeFormat` instances keyed by locale + serialized options. Constructing a
// formatter per cell in calendars, date inputs, timelines and schedulers is 10-50x slower than
// reusing one.

const formatters = new Map<string, Intl.DateTimeFormat>();
const MAX_FORMATTERS = 256;

function serializeOptions(options: Intl.DateTimeFormatOptions): string {
	const keys = Object.keys(options).sort();
	let out = '';
	for (let i = 0; i < keys.length; i++) {
		const k = keys[i];
		const v = (options as Record<string, unknown>)[k];
		if (v === undefined) continue;
		if (out) out += '\x1f';
		out += `${k}=${typeof v === 'boolean' ? (v ? '1' : '0') : String(v)}`;
	}
	return out;
}

export function getDateTimeFormat(
	locale: string | undefined,
	options: Intl.DateTimeFormatOptions,
	_key?: string
): Intl.DateTimeFormat {
	void _key;
	const cacheKey = `${locale ?? ''}\0${serializeOptions(options)}`;
	let fmt = formatters.get(cacheKey);
	if (!fmt) {
		fmt = new Intl.DateTimeFormat(locale, options);
		if (formatters.size >= MAX_FORMATTERS) {
			const oldest = formatters.keys().next().value;
			if (oldest !== undefined) formatters.delete(oldest);
		}
		formatters.set(cacheKey, fmt);
	}
	return fmt;
}

export const formatDateCached = (
	date: Date,
	locale: string | undefined,
	options: Intl.DateTimeFormatOptions,
	_key?: string
): string => {
	if (Number.isNaN(date.getTime())) return 'Invalid Date';
	return getDateTimeFormat(locale, options, _key).format(date);
};
