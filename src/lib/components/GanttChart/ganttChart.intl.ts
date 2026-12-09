import { getContext } from 'svelte';
import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';
import type { Messages } from '$lib/i18n/en.js';
import { getDateTimeFormat } from '$lib/utils/intl.js';
import {
	addCivilDateDays,
	formatCivilDate,
	parseCivilDate,
	type CivilDate,
	type CivilDateOnly
} from '$lib/scheduling/civilDate.js';
import {
	assertIanaTimeZone,
	getInstantZonedParts,
	resolveZonedMinuteOnDay,
	resolveZonedWallTime,
	startOfZonedCivilDay,
	type ZonedWallTime
} from '$lib/scheduling/zonedTime.js';

export type GanttChartErrorCode =
	| 'invalid-prop'
	| 'invalid-date'
	| 'invalid-range'
	| 'invalid-time-zone'
	| 'duplicate-task-id'
	| 'missing-task-parent'
	| 'task-hierarchy-cycle'
	| 'invalid-task-schedule'
	| 'invalid-summary-schedule'
	| 'invalid-milestone'
	| 'invalid-progress'
	| 'invalid-baseline'
	| 'invalid-segments'
	| 'invalid-constraint'
	| 'duplicate-dependency-id'
	| 'missing-dependency-task'
	| 'dependency-self-link'
	| 'duplicate-dependency'
	| 'dependency-cycle'
	| 'duplicate-resource-id'
	| 'missing-resource-parent'
	| 'resource-hierarchy-cycle'
	| 'invalid-resource-capacity'
	| 'duplicate-assignment-id'
	| 'missing-assignment-task'
	| 'missing-assignment-resource'
	| 'invalid-assignment-units'
	| 'duplicate-calendar-id'
	| 'missing-calendar'
	| 'invalid-calendar'
	| 'invalid-project-calendar'
	| 'invalid-zoom-level'
	| 'invalid-column'
	| 'invalid-selection'
	| 'invalid-adjustment'
	| 'invalid-operation'
	| 'read-only'
	| 'disabled'
	| 'rejected'
	| 'schedule-conflict'
	| 'constraint-violation'
	| 'clipboard-invalid'
	| 'stale-transaction'
	| 'revert-used';

/** A validation, scheduling, or controlled-state error owned by GanttChart. */
export class GanttChartError extends Error {
	readonly name = 'GanttChartError';
	constructor(
		readonly code: GanttChartErrorCode,
		message: string,
		readonly details?: Readonly<Record<string, unknown>>
	) {
		super(message);
	}
}

export function fail(
	code: GanttChartErrorCode,
	message: string,
	details?: Readonly<Record<string, unknown>>
): never {
	throw new GanttChartError(code, message, details);
}

type Arg = string | number;
export const GANTT_I18N_DEFAULTS = {
	locale: 'en',
	ganttChartLabel: 'Gantt chart',
	ganttChartToday: 'Today',
	ganttChartFitProject: 'Fit project',
	ganttChartZoomIn: 'Zoom in',
	ganttChartZoomOut: 'Zoom out',
	ganttChartZoomLevel: 'Zoom level',
	ganttChartHourZoom: 'Hour',
	ganttChartDayZoom: 'Day',
	ganttChartWeekZoom: 'Week',
	ganttChartMonthZoom: 'Month',
	ganttChartQuarterZoom: 'Quarter',
	ganttChartYearZoom: 'Year',
	ganttChartGrid: 'Task grid',
	ganttChartTimeline: 'Project timeline',
	ganttChartResizePanels: 'Resize task grid and project timeline',
	ganttChartScrollableContent: 'Scrollable Gantt chart content',
	ganttChartEmpty: 'No tasks in this project',
	ganttChartLoading: 'Loading project schedule',
	ganttChartColumnWbs: 'WBS',
	ganttChartColumnTitle: 'Task',
	ganttChartColumnStart: 'Start',
	ganttChartColumnEnd: 'End',
	ganttChartColumnDuration: 'Duration',
	ganttChartColumnProgress: 'Progress',
	ganttChartColumnResources: 'Resources',
	ganttChartExpandTask: (t: Arg) => `Expand ${t}`,
	ganttChartCollapseTask: (t: Arg) => `Collapse ${t}`,
	ganttChartTaskLabel: (t: Arg, w: Arg) => `${w}, ${t}`,
	ganttChartUnscheduled: 'Unscheduled',
	ganttChartSummary: 'Summary task',
	ganttChartMilestone: 'Milestone',
	ganttChartCritical: 'Critical',
	ganttChartConstraint: 'Constraint',
	ganttChartScheduleViolation: 'Schedule violation',
	ganttChartTotalSlack: (m: Arg) => `Total slack: ${m} minutes`,
	ganttChartFreeSlack: (m: Arg) => `Free slack: ${m} minutes`,
	ganttChartOverAllocated: (r: Arg) => `${r} is over allocated`,
	ganttChartWorkload: 'Resource workload',
	ganttChartAssignedUnits: (u: Arg) => `Assigned units: ${u}`,
	ganttChartCapacity: (c: Arg) => `Capacity: ${c}`,
	ganttChartMoveAction: 'Move task',
	ganttChartResizeStartAction: 'Resize task start',
	ganttChartResizeEndAction: 'Resize task end',
	ganttChartProgressAction: 'Change task progress',
	ganttChartDependencyAction: 'Create dependency',
	ganttChartDependencyType: 'Dependency type',
	ganttChartDependencyLag: 'Lag',
	ganttChartDependencyLagUnit: 'Lag unit',
	ganttChartApply: 'Apply',
	ganttChartCancel: 'Cancel',
	ganttChartRangeAction: 'Select project range',
	ganttChartReorderAction: 'Reorder task',
	ganttChartIndentAction: 'Indent task',
	ganttChartOutdentAction: 'Outdent task',
	ganttChartDeleteAction: 'Delete selection',
	ganttChartValidTarget: 'Valid target',
	ganttChartInvalidTarget: (r: Arg) => `Invalid target: ${r}`,
	ganttChartKeyboardInstructions:
		'Use arrows to navigate. Enter commits an operation and Escape cancels it.',
	ganttChartKeyboardMode: (op: Arg, t: Arg) =>
		`${op} mode for ${t}. Use arrows to adjust, Enter to commit, and Escape to cancel.`,
	ganttChartProposedSchedule: (t: Arg, s: Arg, e: Arg, p: Arg) =>
		`${t}: ${s} to ${e}, ${p} progress`,
	ganttChartMutationCommitted: (t: Arg) => `Changes committed for ${t}`,
	ganttChartCopiedTask: (t: Arg, o: Arg) =>
		Number(o) > 0 ? `Copied ${t}. ${o} external dependencies were omitted.` : `Copied ${t}.`,
	ganttChartMutationCancelled: (t: Arg) => `Changes cancelled for ${t}`,
	ganttChartMutationReverted: (t: Arg) => `Changes reverted for ${t}`,
	ganttChartFocusRestored: (t: Arg) => `Focus restored to ${t}`,
	ganttChartSchedulePropagated: (c: Arg) => `Schedule propagated to ${c} dependent tasks`,
	ganttChartDependencyDescription: (f: Arg, t: Arg, ty: Arg) => `${ty} dependency from ${f} to ${t}`
};

export type GanttMessages = typeof GANTT_I18N_DEFAULTS;
export const useGanttI18n = (local?: Partial<Messages>): GanttMessages =>
	useScopedI18n(GANTT_I18N_DEFAULTS, local);
export const useGanttDirection = (): 'ltr' | 'rtl' | undefined =>
	getContext<(() => 'ltr' | 'rtl') | undefined>('entasisI18nDirection')?.();

const MIN_MS = 60_000;
const DAY_MS = 86_400_000;
const HALF_HR_MS = 1_800_000;
const numFmts = new Map<string, Intl.NumberFormat>();
const dayStartCache = new Map<string, number>();
const offsetCache = new Map<string, number | null>();

function utcMs(
	year: number,
	month: number,
	day: number,
	hour = 0,
	minute = 0,
	second = 0,
	millisecond = 0
): number {
	if (year >= 0 && year < 100) {
		const d = new Date(0);
		d.setUTCFullYear(year, month - 1, day);
		d.setUTCHours(hour, minute, second, millisecond);
		return d.getTime();
	}
	return Date.UTC(year, month - 1, day, hour, minute, second, millisecond);
}

export const dateFmt = (
	locale: string,
	tz: string,
	key: string,
	options: Intl.DateTimeFormatOptions
) => getDateTimeFormat(locale, { ...options, timeZone: tz }, `${key}\0${tz}`);

function formatNum(locale: string, v: number, pct: boolean): string {
	const k = `${pct ? 'p' : 'n'}\0${locale}`;
	let f = numFmts.get(k);
	if (!f) {
		if (numFmts.size >= 128) numFmts.clear();
		f = new Intl.NumberFormat(
			locale,
			pct ? { style: 'percent', maximumFractionDigits: 0 } : { maximumFractionDigits: 2 }
		);
		numFmts.set(k, f);
	}
	return f.format(v);
}

export const fmtNum = (locale: string, v: number) => formatNum(locale, v, false);
export const fmtPct = (locale: string, v: number) => formatNum(locale, v, true);

const utcParts = (d: Date): Required<ZonedWallTime> => ({
	year: d.getUTCFullYear(),
	month: d.getUTCMonth() + 1,
	day: d.getUTCDate(),
	hour: d.getUTCHours(),
	minute: d.getUTCMinutes(),
	second: d.getUTCSeconds(),
	millisecond: d.getUTCMilliseconds()
});

export function zonedParts(instant: Date, tz: string): Required<ZonedWallTime> {
	if (tz === 'UTC') return utcParts(instant);
	const ms = instant.getTime();
	const bucket = Math.floor(ms / HALF_HR_MS);
	const key = `${tz}\0${bucket}`;
	let off = offsetCache.get(key);
	if (off === undefined) {
		const probe = bucket * HALF_HR_MS;
		const offAt = (t: number) => {
			const p = getInstantZonedParts(new Date(t), tz);
			return utcMs(p.year, p.month, p.day, p.hour, p.minute, p.second, p.millisecond) - t;
		};
		const startOff = offAt(probe);
		const endOff = offAt(probe + HALF_HR_MS - 1);
		off = startOff === endOff ? startOff : null;
		if (offsetCache.size >= 4096) offsetCache.clear();
		offsetCache.set(key, off);
	}
	if (off === null) return getInstantZonedParts(instant, tz);
	return utcParts(new Date(ms + off));
}

export const zonedDay = (instant: Date, tz: string): CivilDateOnly =>
	formatCivilDate(zonedParts(instant, tz));

export function dayStartMs(day: CivilDateOnly, tz: string): number {
	if (tz === 'UTC') return utcMs(+day.slice(0, 4), +day.slice(5, 7), +day.slice(8, 10));
	const key = `${tz}\0${day}`;
	let ms = dayStartCache.get(key);
	if (ms === undefined) {
		ms = startOfZonedCivilDay(day, tz).getTime();
		if (dayStartCache.size >= 4096) dayStartCache.clear();
		dayStartCache.set(key, ms);
	}
	return ms;
}

export function zonedMin(day: CivilDateOnly, mins: number, tz: string): Date {
	if (tz === 'UTC') return new Date(dayStartMs(day, 'UTC') + mins * MIN_MS);
	const s = dayStartMs(day, tz);
	const e = dayStartMs(formatCivilDate(addCivilDateDays(parseCivilDate(day), 1)), tz);
	return e - s === DAY_MS ? new Date(s + mins * MIN_MS) : resolveZonedMinuteOnDay(day, mins, tz);
}

export function zonedTime(w: ZonedWallTime, tz: string): Date {
	const [h, m, s, ms] = [w.hour ?? 0, w.minute ?? 0, w.second ?? 0, w.millisecond ?? 0];
	if (tz === 'UTC') return new Date(utcMs(w.year, w.month, w.day, h, m, s, ms));
	if (!s && !ms && h >= 0 && h <= 24 && m >= 0 && m <= 59 && h * 60 + m <= 1440)
		return zonedMin(formatCivilDate(w), h * 60 + m, tz);
	return resolveZonedWallTime(w, tz);
}

export const civilDate = (c: CivilDate, tz: string): Date =>
	tz === 'UTC'
		? new Date(utcMs(c.year, c.month, c.day))
		: new Date(dayStartMs(formatCivilDate(c), tz));

export { assertIanaTimeZone };
