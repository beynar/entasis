import { getContext } from 'svelte';
import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';
import type { Messages } from '$lib/i18n/en.js';
import { getDateTimeFormat } from '$lib/utils/intl.js';
import {
	formatCivilDate,
	parseCivilDate,
	wallMs,
	type CivilDateOnly,
	type WallTime
} from '$lib/scheduling/civilDate.js';
import { wallToInstant, zonedParts } from '$lib/scheduling/zonedTime.js';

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

const numFmts = new Map<string, Intl.NumberFormat>();
export const dateFmt = (locale: string, tz: string, options: Intl.DateTimeFormatOptions) =>
	getDateTimeFormat(locale, { ...options, timeZone: tz });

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

export const zonedDay = (instant: Date, tz: string): CivilDateOnly =>
	formatCivilDate(zonedParts(instant, tz));

export const zonedTime = (wall: WallTime, tz: string): Date =>
	new Date(wallToInstant(wallMs(wall), tz));

export const zonedMin = (day: CivilDateOnly, minute: number, tz: string): Date =>
	zonedTime({ ...parseCivilDate(day), minute }, tz);
