import type { CommentPinItem } from './commentPin.props.js';
export const coordinate = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0);

/** Screen-space bins bound each search to the neighbouring cells. Markers stay at an actual
 * pin, so the first pin retains its trigger when a neighbour enters or leaves the cluster. */
export function clusterPins<Item extends CommentPinItem>(
	items: readonly Item[],
	radius: number,
	width: number,
	height: number
) {
	if (!Number.isFinite(radius) || radius <= 0 || width <= 0 || height <= 0) return;
	// Never divide by a sub-pixel radius when computing the cell index.
	const cellSize = Math.max(1, radius);
	type Anchor = { x: number; y: number; members: Item[] };
	const cells = new Map<string, Anchor[]>();
	const groups = new Map<string, Item[]>();
	for (const item of items) {
		if (item.disabled) continue;
		const x = (coordinate(item.x) * width) / 100,
			y = (coordinate(item.y) * height) / 100;
		const col = Math.floor(x / cellSize),
			row = Math.floor(y / cellSize);
		let match: Anchor | undefined;
		for (let i = col - 1; !match && i <= col + 1; i++) {
			for (let j = row - 1; !match && j <= row + 1; j++) {
				match = cells.get(i + ',' + j)?.find((a) => (a.x - x) ** 2 + (a.y - y) ** 2 <= radius ** 2);
			}
		}
		if (match) {
			match.members.push(item);
			groups.set(match.members[0].id, match.members);
			groups.set(item.id, match.members);
		} else {
			const key = col + ',' + row;
			const bucket = cells.get(key) ?? [];
			bucket.push({ x, y, members: [item] });
			cells.set(key, bucket);
		}
	}
	return groups;
}
