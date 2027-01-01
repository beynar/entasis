import { expect, test } from 'vitest';
import { createCircleCoordinates } from './map-shape-geometry.js';

test('a circle across the 180th meridian stays one ring', () => {
	const [ring] = createCircleCoordinates([179.9, 0], 100_000);
	const lngs = ring.map(([lng]) => lng);
	expect(Math.max(...lngs)).toBeGreaterThan(180);
	expect(Math.max(...lngs) - Math.min(...lngs)).toBeLessThan(3);
});
