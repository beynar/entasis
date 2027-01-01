const displayNames = new Map<string, Intl.DisplayNames | null>();
const countryNameCache = new Map<string, Map<string, string>>();

/** The name of the country `code` in `locale`, or the code itself when Intl cannot name it. */
export function countryName(code: string, locale?: string): string {
	const key = locale ?? '';
	const upper = code.toUpperCase();
	let byCode = countryNameCache.get(key);
	if (!byCode) {
		byCode = new Map();
		countryNameCache.set(key, byCode);
	}
	const hit = byCode.get(upper);
	if (hit !== undefined) return hit;

	if (!displayNames.has(key)) {
		try {
			displayNames.set(
				key,
				new Intl.DisplayNames(locale ? [locale] : undefined, { type: 'region' })
			);
		} catch {
			displayNames.set(key, null);
		}
	}
	let name: string;
	try {
		name = displayNames.get(key)?.of(upper) ?? upper;
	} catch {
		name = upper;
	}
	byCode.set(upper, name);
	return name;
}
