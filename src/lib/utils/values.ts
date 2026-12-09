const isPlainObject = (v: unknown): v is Record<string, unknown> => {
	if (!v || typeof v !== 'object') return false;
	const proto = Object.getPrototypeOf(v);
	return proto === Object.prototype || proto === null;
};

export const isEmptyValue = (v: unknown): boolean =>
	v == null || v === '' || (Array.isArray(v) && v.every((x) => x == null));

export const deepEqual = (a: unknown, b: unknown): boolean => {
	if (Object.is(a, b)) return true;
	if (a instanceof Date || b instanceof Date) {
		return a instanceof Date && b instanceof Date && Object.is(a.getTime(), b.getTime());
	}
	if (Array.isArray(a) || Array.isArray(b)) {
		return (
			Array.isArray(a) &&
			Array.isArray(b) &&
			a.length === b.length &&
			a.every((x, i) => deepEqual(x, b[i]))
		);
	}
	if (isPlainObject(a) && isPlainObject(b)) {
		const keys = Object.keys(a);
		return (
			keys.length === Object.keys(b).length &&
			keys.every((k) => Object.hasOwn(b, k) && deepEqual(a[k], b[k]))
		);
	}
	return false;
};

export const valuesEqual = (a: unknown, b: unknown): boolean =>
	(isEmptyValue(a) && isEmptyValue(b)) || deepEqual(a, b);
