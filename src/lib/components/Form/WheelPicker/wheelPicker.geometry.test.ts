import { expect, test } from 'vitest';
import { projectRow, wheelGeometry } from './wheelPicker.geometry.js';

test.each([3, 5, 7, 9, 11])('%i visible rows stay legible until they roll out of view', (count) => {
	const geometry = wheelGeometry(count);
	const opacity = (distance: number) => projectRow(distance, geometry).opacity;
	expect(opacity(0)).toBe(1);
	for (const direction of [-1, 1]) {
		const edge = geometry.half * direction;
		// Keep at least the kit's secondary text contrast on every resting row.
		// The docs axe sweep measures the resulting colours on a real surface.
		expect(opacity(edge)).toBeGreaterThanOrEqual(0.7);
		expect(opacity(edge + direction * 0.25)).toBeGreaterThan(0);
		expect(opacity(edge + direction * 0.25)).toBeLessThan(opacity(edge));
		expect(opacity(edge + direction * 0.5)).toBe(0);
	}
});
