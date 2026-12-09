import {
	addCivilDateDays,
	addCivilDateMonths,
	formatCivilDate,
	getCivilDateDifference,
	getCivilDateWeekday,
	parseCivilDate,
	startOfCivilDateWeek
} from '$lib/scheduling/civilDate.js';
import type { FlatHierarchy } from '$lib/scheduling/flatHierarchy.js';
import { assertScheduleRange, intersectScheduleRanges } from '$lib/scheduling/scheduleRange.js';
import type { Colors, Sizes } from '$lib/types/theme.js';
import {
	civilDate,
	dateFmt,
	dayStartMs,
	fail,
	fmtPct,
	zonedDay,
	zonedParts,
	type GanttChartError,
	type GanttChartErrorCode,
	type GanttMessages
} from './ganttChart.intl.js';
import type { GanttResourceView } from './ganttChart.props.js';
import {
	hasWorkOnDay,
	workIntervals,
	type CalRt,
	type ValidatedModel
} from './ganttChart.schedule.js';
import type {
	GanttAssignment as Assign,
	GanttBuiltInColumnId,
	GanttBuiltInZoomLevel,
	GanttColor,
	GanttColumnDefinition as Col,
	GanttColumnEditContext as ColCtx,
	GanttDependency as Dep,
	GanttDependencyCreationRequest as DepReq,
	GanttDependencyEndpoint as DepEp,
	GanttDependencyGeometry as DepGeom,
	GanttDuration,
	GanttHoliday,
	GanttInteractionBlockedInfo,
	GanttRange as Range,
	GanttResolvedDependency as ResDep,
	GanttResolvedTaskNode as Node,
	GanttResource as Res,
	GanttScaleCell,
	GanttScaleDefinition as ScaleDef,
	GanttScaleUnit,
	GanttSelection as Sel,
	GanttTask as Task,
	GanttTaskGeometry as TaskGeom,
	GanttWorkloadBucket as Bucket,
	GanttZoomLevel
} from './ganttChart.types.js';

const MIN_MS = 60_000;
const DAY_MS = 86_400_000;
const MAX_W = 16_000_000;
const EPOCH = { year: 1970, month: 1, day: 1 } as const;
const EPOCH_WK = startOfCivilDateWeek(EPOCH, 1);

const BUILT_IN: Record<
	GanttBuiltInZoomLevel,
	readonly [GanttScaleUnit, number, GanttScaleUnit, number, GanttDuration['unit']]
> = {
	hour: ['hour', 64, 'day', 1, 'minute'],
	day: ['day', 72, 'month', 15, 'minute'],
	week: ['day', 42, 'month', 1, 'hour'],
	month: ['week', 80, 'month', 4, 'hour'],
	quarter: ['month', 88, 'quarter', 1, 'day'],
	year: ['quarter', 104, 'year', 3, 'day']
};
const NEXT_UNIT: Record<GanttScaleUnit, GanttScaleUnit> = {
	minute: 'hour',
	hour: 'day',
	day: 'week',
	week: 'month',
	month: 'quarter',
	quarter: 'year',
	year: 'year'
};
const NOMINAL_MS: Record<GanttScaleUnit, number> = {
	minute: MIN_MS,
	hour: 60 * MIN_MS,
	day: DAY_MS,
	week: DAY_MS * 7,
	month: 30.4375 * DAY_MS,
	quarter: 91.3125 * DAY_MS,
	year: 365.25 * DAY_MS
};
const MY: readonly [string, Intl.DateTimeFormatOptions] = [
	'u:my',
	{ month: 'long', year: 'numeric' }
];
const WD: readonly [string, Intl.DateTimeFormatOptions] = [
	'l:wd',
	{ weekday: 'short', day: 'numeric' }
];
const UPPER_FMT: Record<string, readonly [string, Intl.DateTimeFormatOptions]> = {
	hour: ['u:hr', { weekday: 'short', month: 'short', day: 'numeric' }],
	day: MY,
	week: MY,
	month: MY,
	year: ['u:yr', { year: 'numeric' }]
};
const LOWER_FMT: Record<string, readonly [string, Intl.DateTimeFormatOptions]> = {
	hour: ['l:hr', { hour: 'numeric', minute: '2-digit' }],
	day: WD,
	week: WD,
	month: ['l:md', { month: 'short', day: 'numeric' }],
	quarter: ['l:mo', { month: 'short' }]
};
const METRICS: Record<Sizes, readonly [number, number, number, number]> = {
	small: [16, 6, 14, 3],
	normal: [20, 8, 16, 4],
	large: [24, 10, 20, 5]
};
const COL_SPEC: Record<
	GanttBuiltInColumnId,
	readonly [number, number, number, 'start' | 'end', boolean]
> = {
	wbs: [56, 48, 120, 'start', false],
	title: [192, 112, 520, 'start', true],
	start: [148, 116, 240, 'start', true],
	end: [148, 116, 240, 'start', true],
	duration: [104, 84, 180, 'end', false],
	progress: [96, 80, 160, 'end', true],
	resources: [168, 120, 320, 'start', false]
};
const DEFAULT_COLS = Object.entries(COL_SPEC).map(([id, s]) => ({
	id,
	visible: true,
	width: s[0],
	minWidth: s[1],
	maxWidth: s[2],
	align: s[3],
	sortable: true,
	editable: s[4],
	sortDirection: null
}));
const SEMANTIC = new Set('primary secondary danger success warning info neutral'.split(' '));
const REASON_BY_CODE: Partial<Record<GanttChartErrorCode, GanttInteractionBlockedInfo['reason']>> =
	{
		disabled: 'disabled',
		'read-only': 'read-only',
		'stale-transaction': 'stale',
		'dependency-cycle': 'cycle',
		'invalid-range': 'valid-range',
		'invalid-constraint': 'constraint',
		'constraint-violation': 'constraint',
		'missing-calendar': 'calendar',
		'invalid-calendar': 'calendar',
		'schedule-conflict': 'calendar'
	};

export type TimeScale = ReturnType<typeof createScale>;
export type ScaleCell = ReturnType<typeof scaleCells>[number];
export type PositionedTask<T extends object> = NonNullable<ReturnType<typeof positionTask<T>>>;
export type ResourceView<R extends object> = ReturnType<typeof resolveResView<R>>;
export type RowModel<
	T extends object,
	D extends object,
	R extends object,
	A extends object
> = ReturnType<typeof resolveRows<T, D, R, A>>;
export type VirtualRow = {
	key: string | number | bigint;
	index: number;
	start: number;
	end: number;
	size: number;
};
export type DropTarget = { taskId: string; targetTaskId: string; position: 'before' | 'after' };
export type DropProposal = NonNullable<ReturnType<typeof resolveDrop>>;

const mod = (v: number, d: number) => ((v % d) + d) % d;
const r1 = (v: number) => Math.round(v * 10) / 10;
const monthMult = (u: GanttScaleUnit) => (u === 'month' ? 1 : u === 'quarter' ? 3 : 12);

/* ── Shared Helpers ─────────────────────────────────────────────────────── */

export const isSemColor = (v: GanttColor | undefined): v is Colors =>
	v !== undefined && SEMANTIC.has(v);
export const taskColor = (v: GanttColor | undefined, fb: Colors): string =>
	!v ? `var(--color-${fb})` : SEMANTIC.has(v) ? `var(--color-${v})` : v;
export const blockReason = (e: GanttChartError): GanttInteractionBlockedInfo['reason'] =>
	REASON_BY_CODE[e.code] ?? 'invalid-target';
export const depType = (f: DepEp, t: DepEp): Dep['type'] =>
	f === 'end'
		? t === 'start'
			? 'finish-start'
			: 'finish-finish'
		: t === 'start'
			? 'start-start'
			: 'start-finish';

export const cloneTask = <T extends object>(t: Task<T>): Task<T> =>
	Object.assign({}, t, {
		...(t.start && t.end
			? { start: new Date(t.start), end: new Date(t.end) }
			: { start: undefined, end: undefined }),
		resourceIds: t.resourceIds ? [...t.resourceIds] : undefined,
		baseline: t.baseline
			? { start: new Date(t.baseline.start), end: new Date(t.baseline.end) }
			: undefined,
		deadline: t.deadline ? new Date(t.deadline) : undefined,
		constraint: !t.constraint
			? undefined
			: t.constraint.type === 'as-soon-as-possible'
				? { type: 'as-soon-as-possible' as const }
				: { type: t.constraint.type, date: new Date(t.constraint.date) },
		segments: t.segments?.map((s) => ({ start: new Date(s.start), end: new Date(s.end) }))
	}) as Task<T>;

export const cloneDep = <T extends object>(d: Dep<T>): Dep<T> => ({
	...d,
	lag: d.lag ? { ...d.lag } : undefined
});
export const cloneAssign = <T extends object>(a: Assign<T>): Assign<T> => ({ ...a });
export const cloneSel = (s: Sel): Sel =>
	s.kind !== 'cell' ? { ...s } : { ...s, cell: { ...s.cell } };
export const sameSel = (a: Sel, b: Sel): boolean =>
	a.kind === b.kind &&
	(a.kind === null ||
		(a.kind === 'task' && b.kind === 'task' && a.taskId === b.taskId) ||
		(a.kind === 'dependency' && b.kind === 'dependency' && a.dependencyId === b.dependencyId) ||
		(a.kind === 'cell' &&
			b.kind === 'cell' &&
			a.taskId === b.taskId &&
			a.cell.columnId === b.cell.columnId));

export function valSig(value: unknown): string {
	const seen = new Map<object, number>();
	const visit = (v: unknown): string => {
		if (v === null) return 'null';
		if (v instanceof Date) return `date:${v.toISOString()}`;
		const t = typeof v;
		if (t === 'string') return `string:${JSON.stringify(v)}`;
		if (t === 'number') return `number:${Object.is(v, -0) ? '-0' : v}`;
		if (t !== 'object') return t === 'undefined' ? 'undefined' : `${t}:${String(v)}`;
		const o = v as object;
		const idx = seen.get(o);
		if (idx !== undefined) return `ref:${idx}`;
		seen.set(o, seen.size);
		if (Array.isArray(o)) return `[${o.map(visit).join(',')}]`;
		if (o instanceof Map)
			return `m[${Array.from(o, ([k, e]) => `${visit(k)}=>${visit(e)}`).join(',')}]`;
		if (o instanceof Set) return `s[${Array.from(o, visit).join(',')}]`;
		const r = o as Record<string, unknown>;
		return `{${Object.keys(r)
			.filter((k) => r[k] !== undefined)
			.sort()
			.map((k) => `${JSON.stringify(k)}:${visit(r[k])}`)
			.join(',')}}`;
	};
	return visit(value);
}

export function changedIds<V extends { id: string }>(
	before: readonly V[],
	after: readonly V[]
): string[] {
	const [bMap, aMap] = [
		new Map(before.map((r) => [r.id, r])),
		new Map(after.map((r) => [r.id, r]))
	];
	const ids = after.map((r) => r.id);
	for (const r of before) if (!aMap.has(r.id)) ids.push(r.id);
	return ids.filter((id) => {
		const [p, n] = [bMap.get(id), aMap.get(id)];
		return !p || !n || valSig(p) !== valSig(n);
	});
}

export function subtreeIds<T extends object>(
	rootId: string,
	tasks: readonly Task<T>[]
): ReadonlySet<string> {
	const kids = new Map<string, string[]>();
	for (const t of tasks)
		if (t.parentId) (kids.get(t.parentId) ?? kids.set(t.parentId, []).get(t.parentId)!).push(t.id);
	const ids = new Set<string>();
	for (const stack = [rootId]; stack.length;) {
		const id = stack.pop()!;
		if (!ids.has(id)) {
			ids.add(id);
			for (const c of kids.get(id) ?? []) stack.push(c);
		}
	}
	return ids;
}

export function resolveDrop<T extends object>(
	target: DropTarget,
	byId: ReadonlyMap<string, Node<T>>
) {
	if (target.taskId === target.targetTaskId) return null;
	const [src, dst] = [byId.get(target.taskId), byId.get(target.targetTaskId)];
	if (!src || !dst || src.task.readOnly) return null;
	for (
		let cur: typeof dst | undefined = dst;
		cur;
		cur = cur.parentId ? byId.get(cur.parentId) : undefined
	)
		if (cur.taskId === src.taskId) return null;
	const parentId =
		dst.type === 'summary' && target.position === 'after' ? dst.taskId : dst.parentId;
	const parent = parentId ? byId.get(parentId) : null;
	if (parentId && (!parent || parent.task.readOnly)) return null;
	const depth = parent ? parent.depth + 1 : 0;
	const intent: 'reorder' | 'nest' | 'outdent' | 'reparent' =
		src.parentId === parentId
			? 'reorder'
			: depth > src.depth
				? 'nest'
				: depth < src.depth
					? 'outdent'
					: 'reparent';
	return { ...target, parentId, depth, intent };
}

export function checkNewDep(model: ValidatedModel<object, object, object, object>, req: DepReq) {
	if (!model.tasksById.has(req.fromTaskId) || !model.tasksById.has(req.toTaskId))
		fail('missing-dependency-task', 'Target missing.');
	if (req.fromTaskId === req.toTaskId) fail('dependency-self-link', 'Self-link.');
	if (
		model.dependencies.some(
			(d) => d.fromTaskId === req.fromTaskId && d.toTaskId === req.toTaskId && d.type === req.type
		)
	)
		fail('duplicate-dependency', 'Already exists.');
	const seen = new Set<string>();
	for (const stack = [req.toTaskId]; stack.length;) {
		const id = stack.pop()!;
		if (seen.has(id)) continue;
		if (id === req.fromTaskId) fail('dependency-cycle', 'Dependency cycle.');
		seen.add(id);
		for (const d of model.outgoingDependencies.get(id) ?? []) stack.push(d.toTaskId);
	}
}

export function assertDep<D extends object>(req: DepReq, dep: Dep<D>) {
	if (!dep || typeof dep !== 'object' || Array.isArray(dep))
		fail('invalid-adjustment', 'createDependency must return object.');
	if (dep.fromTaskId !== req.fromTaskId || dep.toTaskId !== req.toTaskId || dep.type !== req.type)
		fail('invalid-adjustment', 'createDependency must preserve endpoints.');
}

/* ── Scale, Layout & Time Shades ────────────────────────────────────────── */

export function createScale(o: {
	range: Range;
	zoom: GanttZoomLevel;
	timeZone: string;
	locale: string;
	direction: 'ltr' | 'rtl';
	scales: readonly ScaleDef[];
	minimumWidth: number;
	pad?: boolean;
	fitRange?: Range;
}) {
	assertScheduleRange(o.range, 'timelineRange');
	if (o.fitRange) {
		assertScheduleRange(o.fitRange, 'timelineFitRange');
		if (o.fitRange.start < o.range.start || o.fitRange.end > o.range.end)
			fail('invalid-range', 'Fit range out of bounds.');
	}
	if (!Number.isFinite(o.minimumWidth) || o.minimumWidth < 0)
		fail('invalid-zoom-level', 'Invalid minimumWidth.');
	const { definition, upperUnit, upperStep } = resolveScaleDef(o.zoom, o.scales);
	const { unit, step, minColumnWidth } = definition;
	const pad = o.pad === false ? 0 : step * 2;
	const first = scaleSlot(o.range.start, unit, step, o.timeZone).start;
	let start = addUnits(first, unit, -pad, o.timeZone);
	let end = first;
	while (end < o.range.end) end = addUnits(end, unit, step, o.timeZone);
	end = addUnits(end, unit, pad, o.timeZone);
	if (end <= start)
		[start, end] = [
			new Date(o.range.start),
			addUnits(new Date(o.range.start), unit, step, o.timeZone)
		];
	const dur = end.getTime() - start.getTime();
	const minPpm = minColumnWidth / (NOMINAL_MS[unit] * step);
	const fillDur = o.fitRange ? o.fitRange.end.getTime() - o.fitRange.start.getTime() : dur;
	const fillPpm = o.minimumWidth > 0 ? o.minimumWidth / fillDur : 0;
	const reqPpm = o.fitRange ? fillPpm || minPpm : Math.max(minPpm, fillPpm);
	const reqW = dur * reqPpm;
	const totalWidth = Math.min(MAX_W, reqW);
	const ppm = totalWidth / dur;
	return {
		zoom: o.zoom,
		timeZone: o.timeZone,
		locale: o.locale,
		direction: o.direction,
		definition,
		upperUnit,
		upperStep,
		canvasRange: { start, end } as Range,
		pixelsPerMillisecond: ppm,
		totalWidth,
		isCompressed: reqW > MAX_W || reqPpm < minPpm,
		key: `${o.zoom}:${o.timeZone}:${o.direction}:${definition.id}:${unit}:${step}:${minColumnWidth}:${start.getTime()}:${end.getTime()}:${ppm}:${totalWidth}`
	};
}

export function scaleSnap(zoom: GanttZoomLevel, scales: readonly ScaleDef[]): GanttDuration {
	validateCustomScales(scales);
	const custom = scales.find((s) => s.id === zoom);
	if (custom) {
		const { unit, step } = custom;
		if (unit === 'minute' || unit === 'hour' || unit === 'day') return { value: step, unit };
		return {
			value: unit === 'week' || unit === 'month' ? step : step * (unit === 'quarter' ? 4 : 13),
			unit: unit === 'week' ? 'day' : 'week'
		};
	}
	const cfg =
		BUILT_IN[zoom as GanttBuiltInZoomLevel] ?? fail('invalid-zoom-level', `Unknown zoom ${zoom}.`);
	return { value: cfg[3], unit: cfg[4] };
}

export function scaleCells(
	scale: TimeScale,
	level: 'upper' | 'lower',
	visPx: { start: number; end: number },
	overscan: number
) {
	const [a, b] = [
		pxInstant(scale, Math.max(0, visPx.start - overscan)).getTime(),
		pxInstant(scale, Math.min(scale.totalWidth, visPx.end + overscan)).getTime()
	];
	const [winStart, winEnd] = [new Date(Math.min(a, b)), Math.max(a, b)];
	const [unit, step, fmt] =
		level === 'upper'
			? [scale.upperUnit, scale.upperStep, scale.definition.formatUpper]
			: [scale.definition.unit, scale.definition.step, scale.definition.formatLower];
	const first = scaleSlot(winStart, unit, step, scale.timeZone);
	let cur = first.start;
	const cells: Array<{ cell: GanttScaleCell; left: number; width: number; label: string }> = [];
	const [cStart, ppm, rtl] = [
		scale.canvasRange.start.getTime(),
		scale.pixelsPerMillisecond,
		scale.direction === 'rtl'
	];
	for (let guard = 0; cur.getTime() < winEnd; guard++) {
		if (guard >= 20_000) fail('invalid-zoom-level', 'Scale cell limit exceeded.');
		const end = addUnits(cur, unit, step, scale.timeZone);
		const [cm, em] = [cur.getTime(), end.getTime()];
		if (em <= cm) fail('invalid-zoom-level', 'Scale cells must advance.');
		const sp = rtl ? scale.totalWidth - (cm - cStart) * ppm : (cm - cStart) * ppm;
		const ep = rtl ? scale.totalWidth - (em - cStart) * ppm : (em - cStart) * ppm;
		const cell: GanttScaleCell = {
			start: cur,
			end,
			index: first.index + guard,
			zoom: scale.zoom,
			timeZone: scale.timeZone,
			locale: scale.locale
		};
		cells.push({
			cell,
			left: Math.min(sp, ep),
			width: Math.max(1, Math.abs(ep - sp)),
			label: fmt(cell)
		});
		cur = end;
	}
	return cells;
}

export const scalePx = (s: TimeScale, d: Date): number => {
	const l = (d.getTime() - s.canvasRange.start.getTime()) * s.pixelsPerMillisecond;
	return s.direction === 'rtl' ? s.totalWidth - l : l;
};
export const pxInstant = (s: TimeScale, px: number): Date => {
	const b = Math.min(s.totalWidth, Math.max(0, px));
	return new Date(
		s.canvasRange.start.getTime() +
			(s.direction === 'rtl' ? s.totalWidth - b : b) / s.pixelsPerMillisecond
	);
};
export const visRangeOf = (s: TimeScale, left: number, w: number): Range => {
	const [a, b] = [pxInstant(s, left), pxInstant(s, left + w)];
	return a <= b ? { start: a, end: b } : { start: b, end: a };
};
export const scrollLeftFor = (
	s: TimeScale,
	d: Date,
	w: number,
	align: 'start' | 'center' | 'end' = 'center'
) =>
	Math.max(
		0,
		Math.min(
			s.totalWidth - w,
			scalePx(s, d) - (align === 'start' ? 0 : align === 'end' ? w : w / 2)
		)
	);

function addUnits(instant: Date, unit: GanttScaleUnit, amount: number, tz: string): Date {
	if (unit === 'minute' || unit === 'hour' || (tz === 'UTC' && (unit === 'day' || unit === 'week')))
		return new Date(instant.getTime() + amount * NOMINAL_MS[unit]);
	const day = parseCivilDate(zonedDay(instant, tz));
	return unit === 'day' || unit === 'week'
		? civilDate(addCivilDateDays(day, unit === 'week' ? amount * 7 : amount), tz)
		: civilDate(addCivilDateMonths(day, amount * monthMult(unit)), tz);
}

function resolveScaleDef(zoom: GanttZoomLevel, scales: readonly ScaleDef[]) {
	validateCustomScales(scales);
	const custom = scales.find((s) => s.id === zoom);
	if (custom) return { definition: custom, upperUnit: NEXT_UNIT[custom.unit], upperStep: 1 };
	const cfg =
		BUILT_IN[zoom as GanttBuiltInZoomLevel] ?? fail('invalid-zoom-level', `Unknown zoom ${zoom}.`);
	return {
		definition: {
			id: zoom,
			unit: cfg[0],
			step: 1,
			minColumnWidth: cfg[1],
			formatUpper,
			formatLower
		},
		upperUnit: cfg[2],
		upperStep: 1
	};
}

function scaleSlot(instant: Date, unit: GanttScaleUnit, step: number, tz: string) {
	if (unit === 'minute' || unit === 'hour') {
		const dur = NOMINAL_MS[unit] * step;
		const index = Math.floor(instant.getTime() / dur);
		return { start: new Date(index * dur), index };
	}
	const c = zonedParts(instant, tz);
	if (unit === 'day') {
		const diff = getCivilDateDifference(EPOCH, c);
		return {
			start: civilDate(addCivilDateDays(c, -mod(diff, step)), tz),
			index: Math.floor(diff / step)
		};
	}
	if (unit === 'week') {
		const ws = startOfCivilDateWeek(c, 1);
		const wks = Math.floor(getCivilDateDifference(EPOCH_WK, ws) / 7);
		return {
			start: civilDate(addCivilDateDays(ws, -mod(wks, step) * 7), tz),
			index: Math.floor(wks / step)
		};
	}
	const [mi, span] = [c.year * 12 + c.month - 1, step * monthMult(unit)];
	const a = mi - mod(mi, span);
	return {
		start: civilDate({ year: Math.floor(a / 12), month: mod(a, 12) + 1, day: 1 }, tz),
		index: Math.floor(mi / span)
	};
}

function validateCustomScales(scales: readonly ScaleDef[]) {
	if (!scales.length) return;
	const ids = new Set<string>();
	for (const s of scales) {
		if (
			typeof s.id !== 'string' ||
			!s.id ||
			ids.has(s.id) ||
			!Number.isInteger(s.step) ||
			s.step <= 0 ||
			!Number.isFinite(s.minColumnWidth) ||
			s.minColumnWidth <= 0 ||
			typeof s.formatUpper !== 'function' ||
			typeof s.formatLower !== 'function'
		)
			fail('invalid-zoom-level', 'Invalid custom scale.');
		ids.add(s.id);
	}
}

const qtr = (c: GanttScaleCell, withYear: boolean) => {
	const p = zonedParts(c.start, c.timeZone);
	return `Q${Math.floor((p.month - 1) / 3) + 1}${withYear ? ` ${p.year}` : ''}`;
};
const formatUpper = (c: GanttScaleCell) =>
	UPPER_FMT[c.zoom]
		? dateFmt(c.locale, c.timeZone, UPPER_FMT[c.zoom][0], UPPER_FMT[c.zoom][1]).format(c.start)
		: qtr(c, true);
const formatLower = (c: GanttScaleCell) => {
	const spec = LOWER_FMT[c.zoom];
	if (!spec) return qtr(c, false);
	const fmt = dateFmt(c.locale, c.timeZone, spec[0], spec[1]);
	return c.zoom === 'month'
		? fmt.formatRange(c.start, new Date(c.end.getTime() - 1))
		: fmt.format(c.start);
};

export function positionTask<T extends object>(
	node: Node<T>,
	rowTop: number,
	rowHeight: number,
	size: Sizes,
	scale: TimeScale,
	visRange: Range,
	visPx: { start: number; end: number }
) {
	const { task, resolvedStart: rs, resolvedEnd: re } = node;
	if (!rs || !re) return null;
	const [th, sh, ms, bh] = METRICS[size];
	const h = node.type === 'milestone' ? ms : node.type === 'summary' ? sh : th;
	const [startX, endX] = [scalePx(scale, rs), scalePx(scale, re)];
	const geometry = mkGeom(
		rs,
		re,
		startX,
		endX,
		rowTop + (rowHeight - h) / 2,
		h,
		node.type === 'milestone',
		visRange,
		visPx
	);
	const segments =
		node.type === 'task' && task.segments
			? (() => {
					const pos = task.segments.map((segment) => {
						const [s, e] = [scalePx(scale, segment.start), scalePx(scale, segment.end)];
						return { segment, left: Math.min(s, e), width: Math.max(1, Math.abs(e - s)) };
					});
					const tot = pos.reduce((sum, s) => sum + s.width, 0);
					let [pRem, eRem] = [tot * (node.progress ?? 0), tot * (task.expectedProgress ?? 0)];
					return pos.map((seg) => {
						const out = {
							...seg,
							progressWidth: Math.min(seg.width, Math.max(0, pRem)),
							expectedProgressWidth: Math.min(seg.width, Math.max(0, eRem))
						};
						pRem -= seg.width;
						eRem -= seg.width;
						return out;
					});
				})()
			: [];
	const bl = task.baseline;
	return {
		node,
		geometry,
		segments,
		baselineGeometry: bl
			? mkGeom(
					bl.start,
					bl.end,
					scalePx(scale, bl.start),
					scalePx(scale, bl.end),
					rowTop + rowHeight - bh - 2,
					bh,
					false,
					visRange,
					visPx
				)
			: null,
		deadlineLeft: task.deadline ? scalePx(scale, task.deadline) : null,
		constraintLeft:
			task.constraint && task.constraint.type !== 'as-soon-as-possible'
				? scalePx(scale, task.constraint.date)
				: null,
		startX,
		endX
	};
}

export function positionDep<T extends object, D extends object>(
	dep: ResDep<T, D>,
	rowIdx: ReadonlyMap<string, number>,
	rowH: number,
	scale: TimeScale,
	visPx: { start: number; end: number },
	visRows: { start: number; end: number }
): DepGeom | null {
	const [fi, ti] = [rowIdx.get(dep.fromTask.taskId), rowIdx.get(dep.toTask.taskId)];
	if (fi === undefined || ti === undefined) return null;
	const [srcFin, dstFin] = [
		dep.dependency.type.startsWith('finish'),
		dep.dependency.type.endsWith('finish')
	];
	const [fd, td] = [
		srcFin ? dep.fromTask.resolvedEnd : dep.fromTask.resolvedStart,
		dstFin ? dep.toTask.resolvedEnd : dep.toTask.resolvedStart
	];
	if (!fd || !td) return null;
	const [fromX, toX] = [scalePx(scale, fd), scalePx(scale, td)];
	const [fromY, toY] = [fi * rowH + rowH / 2, ti * rowH + rowH / 2];
	const dir = scale.direction === 'rtl' ? -1 : 1;
	const [exitX, entryX] = [fromX + (srcFin ? dir : -dir) * 14, toX - (dstFin ? -dir : dir) * 14];
	let [minX, maxX] = (srcFin ? dir : -dir) > 0 ? [exitX, Infinity] : [-Infinity, exitX];
	if ((dstFin ? -dir : dir) > 0) maxX = Math.min(maxX, entryX);
	else minX = Math.max(minX, entryX);
	const midX =
		minX > maxX
			? null
			: !Number.isFinite(minX)
				? maxX
				: !Number.isFinite(maxX)
					? minX
					: (minX + maxX) / 2;
	const xs =
		fromY === toY ? [fromX, toX] : midX !== null ? [fromX, toX, midX] : [fromX, toX, exitX, entryX];
	const path =
		fromY === toY
			? `M ${r1(fromX)} ${r1(fromY)} H ${r1(toX)}`
			: midX !== null
				? `M ${r1(fromX)} ${r1(fromY)} H ${r1(midX)} V ${r1(toY)} H ${r1(toX)}`
				: `M ${r1(fromX)} ${r1(fromY)} H ${r1(exitX)} V ${r1(toY - Math.sign(toY - fromY) * (rowH / 2))} H ${r1(entryX)} V ${r1(toY)} H ${r1(toX)}`;
	return {
		path,
		visible:
			Math.max(...xs) >= visPx.start &&
			Math.min(...xs) <= visPx.end &&
			Math.max(fromY, toY) >= visRows.start &&
			Math.min(fromY, toY) <= visRows.end,
		fromX,
		fromY,
		toX,
		toY
	};
}

export function resolveShades(
	scale: TimeScale,
	visRange: Range,
	cal: CalRt,
	holidays: readonly GanttHoliday[],
	showWeekends: boolean,
	showNwt: boolean
) {
	if (!showNwt && !showWeekends && !holidays.length) return [];
	const range = intersectScheduleRanges(visRange, scale.canvasRange);
	const [sMs, eMs] = [range.start.getTime(), range.end.getTime()];
	if (sMs === eMs) return [];

	type Kind = 'calendar' | 'weekend' | 'holiday';
	type Shade = { range: Range; isWeekend: boolean; holiday: GanttHoliday | null; kind: Kind };
	const byRange = new Map<string, Shade>();
	const prio = (k: Kind) => (k === 'holiday' ? 3 : k === 'weekend' ? 2 : 1);
	const add = (
		s: number,
		e: number,
		isWeekend: boolean,
		holiday: GanttHoliday | null,
		kind: Kind
	) => {
		const k = `${s}:${e}`;
		const prev = byRange.get(k);
		if (!prev || prio(kind) > prio(prev.kind))
			byRange.set(k, { range: { start: new Date(s), end: new Date(e) }, isWeekend, holiday, kind });
	};
	const tz = scale.timeZone;
	const showsHrs = scale.definition.unit === 'minute' || scale.definition.unit === 'hour';
	const addGap = (s: number, e: number) => {
		const wd = getCivilDateWeekday(parseCivilDate(zonedDay(new Date(s), tz)));
		add(s, e, wd === 0 || wd === 6, null, 'calendar');
	};
	if (showNwt && showsHrs && !cal.isContinuous) {
		let cur = sMs;
		for (const iv of workIntervals(range, cal)) {
			const [s, e] = [Math.max(sMs, iv.start.getTime()), Math.min(eMs, iv.end.getTime())];
			if (s > cur) addGap(cur, s);
			cur = Math.max(cur, e);
		}
		if (cur < eMs) addGap(cur, eMs);
	}
	const checkDayCal = showNwt && !showsHrs && !cal.isContinuous;
	const sameCalTz = cal.calendar.timeZone === tz;
	if (showWeekends || holidays.length || checkDayCal) {
		const holByDate = holidays.length ? new Map(holidays.map((h) => [h.date, h])) : null;
		let day = parseCivilDate(zonedDay(range.start, tz));
		const finalDate = zonedDay(range.end, tz);
		let date = formatCivilDate(day);
		let dayMs = dayStartMs(date, tz);
		for (let n = 0; date <= finalDate; n++) {
			if (n >= 20_000) fail('invalid-operation', 'Non-working-time window exceeded 20,000 days.');
			const nd = addCivilDateDays(day, 1);
			const nDate = formatCivilDate(nd);
			const nMs = dayStartMs(nDate, tz);
			const [s, e] = [Math.max(dayMs, sMs), Math.min(nMs, eMs)];
			if (s < e) {
				const wd = getCivilDateWeekday(day);
				const isWeekend = wd === 0 || wd === 6;
				const holiday = holByDate?.get(date) ?? null;
				if (
					checkDayCal &&
					(sameCalTz
						? !hasWorkOnDay(date, cal)
						: workIntervals({ start: new Date(dayMs), end: new Date(nMs) }, cal).length === 0)
				)
					add(s, e, isWeekend, null, 'calendar');
				if (showWeekends && isWeekend) add(s, e, true, holiday, 'weekend');
				if (holiday) add(s, e, isWeekend, holiday, 'holiday');
			}
			[day, date, dayMs] = [nd, nDate, nMs];
		}
	}
	return [...byRange.values()]
		.sort((a, b) => a.range.start.getTime() - b.range.start.getTime())
		.map((c) => {
			const [s, e] = [scalePx(scale, c.range.start), scalePx(scale, c.range.end)];
			return { ...c, left: Math.min(s, e), width: Math.max(1, Math.abs(e - s)) };
		});
}

function mkGeom(
	start: Date,
	end: Date,
	startX: number,
	endX: number,
	top: number,
	height: number,
	isMs: boolean,
	visRange: Range,
	visPx: { start: number; end: number }
): TaskGeom {
	const left = isMs ? startX - height / 2 : Math.min(startX, endX);
	const width = isMs ? height : Math.max(1, Math.abs(endX - startX));
	const visibleLeft = Math.max(left, visPx.start);
	return {
		left,
		top,
		width,
		height,
		visibleLeft,
		visibleWidth: Math.max(0, Math.min(left + width, visPx.end) - visibleLeft),
		continuesBefore: start < visRange.start,
		continuesAfter: end > visRange.end
	};
}

/* ── Resource View, Columns & Row Model ─────────────────────────────────── */

export function resolveResView<R extends object>(
	input: GanttResourceView | undefined,
	resources: readonly Res<R>[],
	hierarchy: FlatHierarchy
) {
	const filterIds = input?.filterResourceIds ?? [];
	if (
		!Array.isArray(filterIds) ||
		filterIds.some((id) => typeof id !== 'string' || !id) ||
		new Set(filterIds).size !== filterIds.length
	)
		fail('invalid-prop', 'Invalid filterResourceIds.');
	if (input?.groupByResource !== undefined && typeof input.groupByResource !== 'boolean')
		fail('invalid-prop', 'groupByResource must be boolean.');
	const workloadHeight = input?.workloadHeight ?? 176;
	if (!Number.isFinite(workloadHeight) || workloadHeight < 72)
		fail('invalid-prop', 'workloadHeight must be >= 72.');
	const byId = new Map(resources.map((r) => [r.id, r]));
	for (const id of filterIds) if (!byId.has(id)) fail('invalid-prop', `Unknown resource ${id}.`);
	const resourceIds = new Set<string>();
	const sel = new Set(filterIds);
	for (const n of hierarchy.nodes) {
		if (!filterIds.length) resourceIds.add(n.id);
		else
			for (
				let cur: typeof n | undefined = n;
				cur;
				cur = cur.parentId ? hierarchy.nodesById.get(cur.parentId) : undefined
			)
				if (sel.has(cur.id)) {
					resourceIds.add(n.id);
					break;
				}
	}
	const group = input?.groupByResource ?? false;
	const ordered = (group ? hierarchy.nodes : resources)
		.filter((e) => resourceIds.has(e.id))
		.map((e) => byId.get(e.id)!);
	return {
		filterResourceIds: [...filterIds],
		resourceIds,
		resources: ordered,
		depthByResourceId: new Map(hierarchy.nodes.map((n) => [n.id, group ? n.depth : 0])),
		orderByResourceId: new Map(ordered.map((r, i) => [r.id, i])),
		isFiltered: filterIds.length > 0,
		groupByResource: group,
		workloadHeight
	};
}

export function overAllocMap(buckets: readonly Bucket[]): ReadonlyMap<string, ReadonlySet<string>> {
	const map = new Map<string, Set<string>>();
	for (const b of buckets) {
		if (!b.isOverAllocated) continue;
		for (const tid of b.taskIds)
			(map.get(tid) ?? map.set(tid, new Set()).get(tid)!).add(b.resourceId);
	}
	return map;
}

export function resolveCols<T extends object, D extends object, R extends object, A extends object>(
	columns: readonly Col<T, D, R, A>[] | undefined
): readonly Col<T, D, R, A>[] {
	if (!columns) return DEFAULT_COLS;
	if (!columns.length) fail('invalid-column', 'Need at least one column.');
	const seen = new Set<string>();
	const resolved = columns.map((c) => {
		if (!c || typeof c.id !== 'string' || !c.id || seen.has(c.id))
			fail('invalid-column', 'Invalid column id.');
		seen.add(c.id);
		for (const k of ['width', 'minWidth', 'maxWidth'] as const) {
			const v = c[k];
			if (v !== undefined && (!Number.isFinite(v) || v <= 0))
				fail('invalid-column', `Invalid ${k}.`);
		}
		if (c.sortDirection && c.sortable === false) fail('invalid-column', 'Column not sortable.');
		const s = COL_SPEC[c.id as GanttBuiltInColumnId];
		return {
			...c,
			visible: c.visible ?? true,
			width: c.width ?? s?.[0] ?? 160,
			minWidth: c.minWidth ?? s?.[1] ?? 80,
			maxWidth: c.maxWidth ?? s?.[2] ?? 480,
			align: c.align ?? s?.[3] ?? 'start',
			sortable: c.sortable ?? Boolean(s),
			editable: c.editable ?? s?.[4] ?? false,
			sortDirection: c.sortDirection ?? null
		};
	});
	if (!resolved.some((c) => c.visible)) fail('invalid-column', 'Need at least one visible column.');
	return resolved;
}

export const colLabel = (id: string, m: GanttMessages): string =>
	({
		wbs: m.ganttChartColumnWbs,
		title: m.ganttChartColumnTitle,
		start: m.ganttChartColumnStart,
		end: m.ganttChartColumnEnd,
		duration: m.ganttChartColumnDuration,
		progress: m.ganttChartColumnProgress,
		resources: m.ganttChartColumnResources
	})[id] ?? id;

export function colValue<T extends object, D extends object, R extends object, A extends object>(
	col: Col<T, D, R, A>,
	ctx: ColCtx<T, D, R, A>
): unknown {
	if (col.value) return col.value(ctx);
	const { node } = ctx;
	if (col.id === 'wbs') return node.wbs;
	if (col.id === 'title') return node.task.title;
	if (col.id === 'start') return node.resolvedStart;
	if (col.id === 'end') return node.resolvedEnd;
	if (col.id === 'duration') return node.workingDurationMinutes;
	if (col.id === 'progress') return node.progress;
	if (col.id === 'resources') {
		const ids = new Set(node.task.resourceIds ?? []);
		for (const a of ctx.assignments) if (a.taskId === node.task.id) ids.add(a.resourceId);
		if (!ids.size) return [];
		const byId = new Map(ctx.resources.map((r) => [r.id, r.title]));
		return [...ids].map((id) => byId.get(id) ?? id);
	}
	return Reflect.get(node.task, col.id);
}

export function fmtColValue(
	colId: string,
	val: unknown,
	locale: string,
	tz: string,
	m: GanttMessages
): string {
	if (val == null) return m.ganttChartUnscheduled;
	if (colId === 'start' || colId === 'end') {
		if (!(val instanceof Date) || Number.isNaN(val.getTime()))
			fail('invalid-date', `Invalid ${colId} Date.`);
		return dateFmt(locale, tz, 'col:dt', { dateStyle: 'medium', timeStyle: 'short' }).format(val);
	}
	if (colId === 'duration') {
		if (typeof val !== 'number' || !Number.isFinite(val))
			fail('invalid-task-schedule', 'Invalid duration.');
		const mins = Math.max(0, Math.round(val));
		const [d, h, r] = [Math.floor(mins / 1440), Math.floor((mins % 1440) / 60), mins % 60];
		return [d ? `${d}d` : '', h ? `${h}h` : '', r || (!d && !h) ? `${r}m` : '']
			.filter(Boolean)
			.join(' ');
	}
	if (colId === 'progress') {
		if (typeof val !== 'number' || !Number.isFinite(val))
			fail('invalid-progress', 'Invalid progress.');
		return fmtPct(locale, val);
	}
	return Array.isArray(val) ? val.map(String).join(', ') : String(val);
}

export function applyColEdit<
	T extends object,
	D extends object,
	R extends object,
	A extends object
>(col: Col<T, D, R, A>, ctx: ColCtx<T, D, R, A>, value: unknown): Task<T> {
	if (col.editable !== true) fail('invalid-column', `Column ${col.id} not editable.`);
	if (col.applyEdit) return { ...col.applyEdit(ctx, value) };
	const t = ctx.node.task;
	if (col.id === 'title') {
		if (typeof value !== 'string') fail('invalid-adjustment', 'Title must be string.');
		return { ...t, title: value };
	}
	if (col.id === 'start' || col.id === 'end') {
		const inst =
			value instanceof Date && !Number.isNaN(value.getTime())
				? new Date(value)
				: typeof value === 'string' &&
					  /(?:Z|[+-]\d{2}:\d{2})$/u.test(value.trim()) &&
					  !Number.isNaN(Date.parse(value))
					? new Date(value)
					: fail('invalid-date', `${col.id} needs ISO instant.`);
		if ((t.type ?? 'task') === 'summary')
			fail('invalid-summary-schedule', 'Summary dates are derived.');
		if (t.type === 'milestone') return { ...t, start: inst, end: new Date(inst) };
		if (!t.start || !t.end) fail('invalid-task-schedule', 'Cannot edit unscheduled task.');
		return (
			col.id === 'start'
				? { ...t, start: inst, end: new Date(t.end) }
				: { ...t, start: new Date(t.start), end: inst }
		) as Task<T>;
	}
	if (col.id === 'progress') {
		const p = typeof value === 'number' ? value : Number(value);
		if (!Number.isFinite(p) || p < 0 || p > 1) fail('invalid-progress', 'Progress must be 0..1.');
		return { ...t, progress: p };
	}
	return fail('invalid-column', `Column ${col.id} needs applyEdit.`);
}

export function resolveRows<T extends object, D extends object, R extends object, A extends object>(
	nodes: readonly Node<T>[],
	columns: readonly Col<T, D, R, A>[],
	dependencies: readonly Dep<D>[],
	resources: readonly Res<R>[],
	assignments: readonly Assign<A>[],
	rv: ResourceView<R>
) {
	const visibleColumns = columns.filter((c) => c.visible !== false);
	const filterCols = visibleColumns.filter((c) => c.filter);
	const sortCols = visibleColumns.filter((c) => c.sortable !== false && c.sortDirection);
	const isOrderStable =
		!filterCols.length && !rv.isFiltered && !sortCols.length && !rv.groupByResource;

	if (isOrderStable && !resources.length) {
		const rows: Node<T>[] = [];
		const rowIndexByTaskId = new Map<string, number>();
		for (const n of nodes) {
			if (!n.isVisible) continue;
			const i = rows.length;
			rows.push(n.visibleIndex === i ? n : { ...n, isVisible: true, visibleIndex: i });
			rowIndexByTaskId.set(n.taskId, i);
		}
		return {
			rows,
			rowIndexByTaskId,
			visibleColumns,
			resourceGroupByTaskId: new Map<string, Res<R>>(),
			resourceGroupStartTaskIds: new Set<string>(),
			isOrderStable: true
		};
	}

	const ctxOf = (node: Node<T>): ColCtx<T, D, R, A> => ({
		node,
		dependencies,
		resources,
		assignments
	});
	const kidsByParent = new Map<string | null, Node<T>[]>();
	const orderById = new Map<string, number>();
	nodes.forEach((n, i) => {
		orderById.set(n.taskId, i);
		(kidsByParent.get(n.parentId) ?? kidsByParent.set(n.parentId, []).get(n.parentId)!).push(n);
	});
	const resByTask = new Map<string, Set<string>>(
		nodes.map((n) => [n.taskId, new Set(n.task.resourceIds ?? [])])
	);
	for (const a of assignments) resByTask.get(a.taskId)?.add(a.resourceId);
	for (let i = nodes.length - 1; i >= 0; i--) {
		const ps = nodes[i].parentId ? resByTask.get(nodes[i].parentId!) : undefined;
		if (ps) for (const rid of resByTask.get(nodes[i].taskId) ?? []) ps.add(rid);
	}
	const grpByTask = new Map<string, string | null>();
	for (const n of nodes) {
		let best: string | null = null;
		let bestOrd = Infinity;
		for (const rid of resByTask.get(n.taskId) ?? []) {
			const ord = rv.orderByResourceId.get(rid);
			if (ord !== undefined && ord < bestOrd) [bestOrd, best] = [ord, rid];
		}
		grpByTask.set(n.taskId, best);
	}

	const included = new Set<string>();
	if (!filterCols.length && !rv.isFiltered) for (const n of nodes) included.add(n.taskId);
	else {
		for (const n of nodes) {
			if (rv.isFiltered && ![...(resByTask.get(n.taskId) ?? [])].some((r) => rv.resourceIds.has(r)))
				continue;
			const ctx = ctxOf(n);
			if (filterCols.every((c) => c.filter?.(ctx) ?? true)) included.add(n.taskId);
		}
		for (let i = nodes.length - 1; i >= 0; i--)
			if (included.has(nodes[i].taskId) && nodes[i].parentId) included.add(nodes[i].parentId!);
	}

	const getKids = (pid: string | null) => {
		const list = kidsByParent.get(pid) ?? [];
		if (sortCols.length || rv.groupByResource) {
			list.sort((l, r) => {
				if (rv.groupByResource) {
					const d =
						(rv.orderByResourceId.get(grpByTask.get(l.taskId) ?? '') ?? Infinity) -
						(rv.orderByResourceId.get(grpByTask.get(r.taskId) ?? '') ?? Infinity);
					if (d) return d;
				}
				for (const col of sortCols) {
					const cmp = col.compare
						? col.compare(l, r)
						: cmpVal(colValue(col, ctxOf(l)), colValue(col, ctxOf(r)));
					if (cmp) return col.sortDirection === 'descending' ? -cmp : cmp;
				}
				return (orderById.get(l.taskId) ?? 0) - (orderById.get(r.taskId) ?? 0);
			});
		}
		return list;
	};

	const raw: Node<T>[] = [];
	for (const stack = [...getKids(null)].reverse(); stack.length;) {
		const n = stack.pop()!;
		if (!included.has(n.taskId)) continue;
		raw.push(n);
		if (!filterCols.length && !rv.isFiltered && !n.isExpanded) continue;
		const kids = getKids(n.taskId);
		for (let i = kids.length - 1; i >= 0; i--) stack.push(kids[i]);
	}
	const rows = raw.map((n, visibleIndex) => ({ ...n, isVisible: true, visibleIndex }));
	const resById = new Map(resources.map((r) => [r.id, r]));
	const grpMap = new Map<string, Res<R>>();
	for (const [tid, rid] of grpByTask)
		if (rid && resById.has(rid)) grpMap.set(tid, resById.get(rid)!);
	const grpStarts = new Set<string>();
	if (rv.groupByResource) {
		const lastByParent = new Map<string | null, string | null>();
		for (const n of rows) {
			const g = grpByTask.get(n.taskId) ?? null;
			if (g && lastByParent.get(n.parentId) !== g) grpStarts.add(n.taskId);
			lastByParent.set(n.parentId, g);
		}
	}
	return {
		rows,
		rowIndexByTaskId: new Map(rows.map((n, i) => [n.taskId, i])),
		visibleColumns,
		resourceGroupByTaskId: grpMap,
		resourceGroupStartTaskIds: grpStarts,
		isOrderStable
	};
}

const cmpVal = (l: unknown, r: unknown): number =>
	l === r
		? 0
		: l == null
			? 1
			: r == null
				? -1
				: l instanceof Date && r instanceof Date
					? l.getTime() - r.getTime()
					: typeof l === 'number' && typeof r === 'number'
						? l - r
						: String(l).localeCompare(String(r));
