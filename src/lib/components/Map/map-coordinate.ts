/** Throws, naming the marker or the shape, when one of its coordinates is no place on Earth. */
export function validateCoordinate(
	value: number,
	name: string,
	min: number,
	max: number,
	kind: 'marker' | 'shape',
	id: string,
	index: number
): number {
	if (Number.isFinite(value) && value >= min && value <= max) return value;
	const expected = Number.isFinite(value)
		? `${min} to ${max}, received ${value}`
		: 'a finite number';
	throw new Error(
		`Map ${kind} "${id}" at index ${index} has invalid ${name}: expected ${expected}.`
	);
}
