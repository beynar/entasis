import type { TraceItem, TraceItemPayload } from './trace.props.js';

const time = (ms: number) => (Number.isFinite(ms) ? Math.max(0, ms) : 0);

export function traceModel(items: readonly TraceItem[]) {
	const rows: { item: TraceItem; depth: number; start: number; end?: number }[] = [];
	let duration = 0;
	let running = false;
	function visit(list: readonly TraceItem[], depth: number) {
		for (const item of list) {
			const start = time(item.start);
			const end = item.end === undefined ? undefined : Math.max(start, time(item.end));
			duration = Math.max(duration, end ?? start);
			if (item.status === 'running' || (end === undefined && !item.status)) running = true;
			rows.push({ item, depth, start, end });
			if (item.children) visit(item.children, depth + 1);
		}
	}
	visit(items, 0);
	return { rows, duration, running };
}

/** One time origin for the entire tree. Parallel intervals share a scale and never add up. */
export function traceEntry(
	row: ReturnType<typeof traceModel>['rows'][number],
	elapsed?: number
): TraceItemPayload {
	const { item, depth, start } = row;
	const now = elapsed === undefined ? undefined : time(elapsed);
	let status = item.status ?? (row.end === undefined ? 'running' : 'success');
	if (now !== undefined) {
		if (now < start) status = 'pending';
		else if (status !== 'skipped' && status !== 'pending' && row.end !== undefined && now < row.end)
			status = 'running';
	}
	const end =
		status === 'pending' || status === 'skipped'
			? start
			: status === 'running'
				? Math.max(start, Math.min(row.end ?? now ?? start, now ?? Infinity))
				: (row.end ?? start);
	return { item, depth, status, start, end, duration: end - start };
}
