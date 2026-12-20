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
	// The outer row leaves the window at half a step. Fade it to zero there
	// so recycling a row while rolling doesn't flash at the horizon.
	const fade = Math.min(1, (half + 0.5 - Math.abs(distance)) * 1.6);
	return {
		transform: `translateY(${(y - 0.5) * 100}%) rotateX(${-tilt}rad) scaleX(${0.9 + depth * 0.1})`,
		opacity: depth * fade * (1 - 0.36 * Math.min(1, Math.abs(distance)))
	};
}
