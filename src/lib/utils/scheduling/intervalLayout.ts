export type SchedulingInterval = Readonly<{
	key: string;
	start: number;
	end: number;
	priority?: number;
}>;

export type SchedulingLaneInterval = SchedulingInterval &
	Readonly<{ startIndex: number; endIndex: number }>;

export type SchedulingLanePlacement = Readonly<{
	key: string;
	startIndex: number;
	endIndex: number;
	lane: number;
}>;

export type SchedulingOverlapPlacement = Readonly<{
	key: string;
	column: number;
	columnCount: number;
	span: number;
	visualStart: number;
	visualEnd: number;
	isZeroDuration: boolean;
}>;

export type SchedulingLaneLayout = Readonly<{
	placements: readonly SchedulingLanePlacement[];
	laneCount: number;
}>;

export type SchedulingOverlapLayout = Readonly<{
	placements: readonly SchedulingOverlapPlacement[];
	columnCount: number;
}>;

type MutablePlacement = {
	key: string;
	column: number;
	columnCount: number;
	span: number;
	visualStart: number;
	visualEnd: number;
	isZeroDuration: boolean;
};

const compareIntervals = (a: SchedulingInterval, b: SchedulingInterval) =>
	a.start - b.start ||
	b.end - b.start - (a.end - a.start) ||
	(b.priority ?? 0) - (a.priority ?? 0) ||
	(a.key < b.key ? -1 : a.key > b.key ? 1 : 0);

function validateIntervals(intervals: readonly SchedulingInterval[]): void {
	if (!Array.isArray(intervals)) throw new TypeError('Scheduling intervals must be an array.');
	const keys = new Set<string>();
	for (const iv of intervals) {
		if (!iv || typeof iv !== 'object' || typeof iv.key !== 'string') {
			throw new TypeError('Every scheduling interval requires a string key.');
		}
		if (keys.has(iv.key)) throw new RangeError(`Duplicate scheduling key: ${iv.key}.`);
		keys.add(iv.key);
		if (!Number.isFinite(iv.start) || !Number.isFinite(iv.end)) {
			throw new TypeError(`Scheduling interval ${iv.key} requires finite boundaries.`);
		}
		if (iv.end < iv.start)
			throw new RangeError(`Scheduling interval ${iv.key} ends before it starts.`);
		if (iv.priority !== undefined && !Number.isFinite(iv.priority)) {
			throw new TypeError(`Scheduling interval ${iv.key} priority must be finite.`);
		}
	}
}

export function packSchedulingLanes(
	intervals: readonly SchedulingLaneInterval[]
): SchedulingLaneLayout {
	validateIntervals(intervals);
	for (const iv of intervals) {
		if (!Number.isInteger(iv.startIndex) || !Number.isInteger(iv.endIndex)) {
			throw new TypeError('Scheduling lane indexes must be integers.');
		}
		if (iv.endIndex <= iv.startIndex) {
			throw new RangeError('Scheduling lane endIndex must follow startIndex.');
		}
	}
	const laneEnds: number[] = [];
	const placements: SchedulingLanePlacement[] = [];
	const ordered = [...intervals].sort(
		(a, b) => a.startIndex - b.startIndex || b.endIndex - a.endIndex || compareIntervals(a, b)
	);
	for (const iv of ordered) {
		let lane = laneEnds.findIndex((end) => end <= iv.startIndex);
		if (lane < 0) {
			lane = laneEnds.length;
			laneEnds.push(iv.endIndex);
		} else {
			laneEnds[lane] = iv.endIndex;
		}
		placements.push({ key: iv.key, startIndex: iv.startIndex, endIndex: iv.endIndex, lane });
	}
	return { placements, laneCount: laneEnds.length };
}

export function packSchedulingOverlaps(
	intervals: readonly SchedulingInterval[],
	visualMinimum: number
): SchedulingOverlapLayout {
	validateIntervals(intervals);
	if (!Number.isFinite(visualMinimum) || visualMinimum <= 0) {
		throw new RangeError('Scheduling visualMinimum must be a positive finite number.');
	}
	const ordered = intervals
		.map((iv) => ({ ...iv, visualEnd: iv.end === iv.start ? iv.start + visualMinimum : iv.end }))
		.sort((a, b) => a.start - b.start || b.visualEnd - a.visualEnd || compareIntervals(a, b));

	const placements: MutablePlacement[] = [];
	const clusters: Array<{ start: number; end: number; columns: number[][] }> = [];
	let active: Array<{ end: number; column: number }> = [];
	let freeCols: number[] = [];
	let cluster = -1;

	for (const iv of ordered) {
		active = active.filter((e) => {
			if (e.end > iv.start) return true;
			let i = 0;
			while (i < freeCols.length && freeCols[i] < e.column) i++;
			freeCols.splice(i, 0, e.column);
			return false;
		});
		if (!active.length) {
			cluster++;
			freeCols = [];
			clusters.push({ start: placements.length, end: placements.length, columns: [] });
		}
		const column = freeCols.shift() ?? active.length;
		active.push({ end: iv.visualEnd, column });
		active.sort((a, b) => a.end - b.end || a.column - b.column);
		const rec = clusters[cluster];
		(rec.columns[column] ??= []).push(placements.length);
		rec.end = placements.length + 1;
		placements.push({
			key: iv.key,
			column,
			columnCount: 0,
			span: 1,
			visualStart: iv.start,
			visualEnd: iv.visualEnd,
			isZeroDuration: iv.start === iv.end
		});
	}

	let maxCols = 0;
	for (const rec of clusters) {
		const colCount = rec.columns.length;
		if (colCount > maxCols) maxCols = colCount;
		const maxEnds = rec.columns.map((idxs) => {
			let max = -Infinity;
			return idxs.map((idx) => (max = Math.max(max, placements[idx].visualEnd)));
		});
		for (let i = rec.start; i < rec.end; i++) {
			const p = placements[i];
			p.columnCount = colCount;
			for (let col = p.column + 1; col < colCount; col++) {
				const idxs = rec.columns[col];
				let lo = 0;
				let hi = idxs.length;
				while (lo < hi) {
					const mid = (lo + hi) >> 1;
					if (placements[idxs[mid]].visualStart < p.visualEnd) lo = mid + 1;
					else hi = mid;
				}
				if (lo > 0 && maxEnds[col][lo - 1] > p.visualStart) break;
				p.span++;
			}
		}
	}

	return { placements, columnCount: maxCols };
}
