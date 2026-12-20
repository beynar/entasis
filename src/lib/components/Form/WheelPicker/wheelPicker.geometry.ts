export function wheelGeometry(visibleCount: number) {
	const half = Number.isFinite(visibleCount)
		? Math.min(5, Math.max(1, Math.floor(visibleCount / 2)))
		: 3;
	const angle = Math.PI / (2 * (half + 1.6));
	// Adjacent tangent planes meet exactly at the edges of a row of unit height.
	const radius = 0.5 / Math.tan(angle / 2);
	return { half, angle, radius, height: 2 * radius * Math.sin((half + 0.5) * angle) };
}

export function projectRow(distance: number, geometry: ReturnType<typeof wheelGeometry>) {
	const { angle, radius, half } = geometry;
	const tilt = distance * angle;
	const y = radius * Math.sin(tilt);
	const depth = Math.max(0, Math.cos(tilt));
	// Keep every resting label legible. Only fade a row out as it rolls past
	// the last stop, reaching zero where the window recycles it half a step later.
	const steps = Math.abs(distance);
	const opacity = 1 - 0.28 * Math.min(1, steps / half);
	const fade = Math.max(0, Math.min(1, (half + 0.5 - steps) * 2));
	return {
		transform: `translateY(${(y - 0.5) * 100}%) rotateX(${-tilt}rad) scaleX(${0.9 + depth * 0.1})`,
		opacity: opacity * fade
	};
}
