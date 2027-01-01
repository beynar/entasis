export type ScheduleRange = Readonly<{ start: Date; end: Date }>;

export class ScheduleRangeError extends RangeError {
	readonly name = 'ScheduleRangeError';

	constructor(
		message: string,
		readonly details?: Readonly<Record<string, unknown>>
	) {
		super(message);
	}
}

export function assertScheduleInstant(value: Date, name = 'date'): void {
	if (value instanceof Date && Number.isFinite(value.getTime())) return;
	throw new ScheduleRangeError(`${name} must be a valid Date instant.`, { name });
}

export function assertScheduleRange(range: ScheduleRange, name = 'range'): void {
	if (!range || typeof range !== 'object') {
		throw new ScheduleRangeError(`${name} must be a half-open date range.`, { name });
	}
	assertScheduleInstant(range.start, `${name}.start`);
	assertScheduleInstant(range.end, `${name}.end`);
	if (range.end.getTime() >= range.start.getTime()) return;
	throw new ScheduleRangeError(`${name}.end must not precede ${name}.start.`, { name });
}

export function intersectScheduleRanges(
	range: ScheduleRange,
	boundary: ScheduleRange
): ScheduleRange {
	assertScheduleRange(range, 'range');
	assertScheduleRange(boundary, 'boundary');
	const start = Math.max(range.start.getTime(), boundary.start.getTime());
	const end = Math.min(range.end.getTime(), boundary.end.getTime());
	if (start <= end) return { start: new Date(start), end: new Date(end) };
	const edge = range.end.getTime() <= boundary.start.getTime() ? boundary.start : boundary.end;
	return { start: new Date(edge), end: new Date(edge) };
}

export function snapScheduleInstant(instant: Date, anchor: Date, durationMs: number): Date {
	assertScheduleInstant(instant, 'instant');
	assertScheduleInstant(anchor, 'anchor');
	if (!Number.isFinite(durationMs) || durationMs <= 0) {
		throw new ScheduleRangeError('durationMs must be a positive finite number.', { durationMs });
	}
	const units = (instant.getTime() - anchor.getTime()) / durationMs;
	return new Date(anchor.getTime() + Math.round(units) * durationMs);
}
