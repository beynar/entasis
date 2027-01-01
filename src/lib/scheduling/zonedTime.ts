// From an instant to what the clocks of a zone read, and back, with nothing but `Intl`.

import type { WallTime } from './civilDate.js';

const DAY_MS = 86_400_000;
const MAX_INSTANT = 8.64e15;
// No zone has ever changed its clocks twice within 6 days, so a span has one change at most.
const SPAN_MS = 4 * DAY_MS;
const MAX_CACHED = 4096;

/** The offset of a zone over a few days: `before` until `change`, `after` from there on. */
type OffsetSpan = { change: number; before: number; after: number };
type Zone = { named: boolean; format: Intl.DateTimeFormat; spans: Map<number, OffsetSpan> };

const zones = new Map<string, Zone>();

function zoneOf(timeZone: string): Zone {
	let zone = zones.get(timeZone);
	if (!zone) {
		const format = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' });
		zones.set(timeZone, (zone = { named: !/^[+-]/.test(timeZone), format, spans: new Map() }));
	}
	return zone;
}

/** Whether `timeZone` names a zone. A fixed offset such as `+02:00`, which `Intl` takes, does not. */
export function isIanaTimeZone(timeZone: unknown): boolean {
	try {
		return typeof timeZone === 'string' && zoneOf(timeZone).named;
	} catch {
		return false;
	}
}

/** Reads "1/1/1900, GMT+00:09:21": only the local mean times of old have seconds. */
function readOffset({ format }: Zone, instant: number): number {
	const [, sign, hours, minutes, seconds = 0] =
		/GMT([+-])(\d+):(\d+)(?::(\d+))?$/.exec(format.format(instant)) ?? [];
	if (!sign) return 0;
	return (sign === '-' ? -1000 : 1000) * ((+hours * 60 + +minutes) * 60 + +seconds);
}

/** What the clocks of a zone add to UTC at an instant, in milliseconds. */
function offsetAt(instant: number, timeZone: string): number {
	if (timeZone === 'UTC') return 0;
	const zone = zoneOf(timeZone);
	const index = Math.floor(instant / SPAN_MS);
	let span = zone.spans.get(index);
	if (!span) {
		let low = index * SPAN_MS;
		let change = Math.min(low + SPAN_MS - 1, MAX_INSTANT);
		const [before, after] = [readOffset(zone, low), readOffset(zone, change)];
		while (before !== after && change - low > 1) {
			const middle = Math.floor((low + change) / 2);
			if (readOffset(zone, middle) === before) low = middle;
			else change = middle;
		}
		if (zone.spans.size >= MAX_CACHED) zone.spans.clear();
		zone.spans.set(index, (span = { change, before, after }));
	}
	return instant < span.change ? span.before : span.after;
}

/** What the clocks of `timeZone` read at an instant. */
export function zonedParts(instant: Date, timeZone: string): Required<WallTime> {
	const local = instant.getTime() + offsetAt(instant.getTime(), timeZone);
	const read = new Date(Math.max(-MAX_INSTANT, Math.min(MAX_INSTANT, local)));
	return {
		year: read.getUTCFullYear(),
		month: read.getUTCMonth() + 1,
		day: read.getUTCDate(),
		hour: read.getUTCHours(),
		minute: read.getUTCMinutes(),
		second: read.getUTCSeconds(),
		millisecond: read.getUTCMilliseconds()
	};
}

/**
 * The instant at which the clocks of `timeZone` read a wall time, given by `wallMs`. A repeated
 * hour is its first occurrence; a skipped one keeps the offset from before the change, which moves
 * it forward.
 */
export function wallToInstant(wall: number, timeZone: string): number {
	const before = wall - offsetAt(wall - DAY_MS, timeZone);
	const after = wall - offsetAt(wall + DAY_MS, timeZone);
	if (before === after) return before;
	const reads = (instant: number) => instant + offsetAt(instant, timeZone) === wall;
	return !reads(before) && reads(after) ? after : before;
}
