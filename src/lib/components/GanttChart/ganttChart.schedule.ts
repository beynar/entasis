import {
	addCivilDateDays,
	formatCivilDate,
	getCivilDateWeekday,
	parseCivilDate,
	type CivilDateOnly
} from '$lib/scheduling/civilDate.js';
import { FlatHierarchyError, buildFlatHierarchy } from '$lib/scheduling/flatHierarchy.js';
import {
	assertScheduleInstant,
	assertScheduleRange,
	intersectScheduleRanges as isect
} from '$lib/scheduling/scheduleRange.js';
import { isIanaTimeZone } from '$lib/scheduling/zonedTime.js';
import {
	fail,
	zonedDay,
	zonedMin,
	type GanttChartErrorCode as ErrCode
} from './ganttChart.intl.js';
import type {
	GanttAssignment as Assign,
	GanttCalendar as Cal,
	GanttConstraintViolation as Viol,
	GanttDependency as Dep,
	GanttLag,
	GanttRange as Range,
	GanttResolvedDependency as ResDep,
	GanttResolvedTaskNode as Node,
	GanttResource as Res,
	GanttScheduleAnalysis as Analysis,
	GanttTask as Task,
	GanttWorkingInterval,
	GanttWorkloadBucket as Bucket
} from './ganttChart.types.js';

const MIN_MS = 60_000;
const DAY_MS = 86_400_000;
const CRIT_EPS = 1e-6;
const DEFAULT_CAL_ID = '__entasis_gantt_default_project_calendar__';
const CONSTRAINTS = new Set<string>(
	'as-soon-as-possible start-no-earlier-than start-no-later-than finish-no-earlier-than finish-no-later-than must-start-on must-finish-on'.split(
		' '
	)
);
const DEP_TYPES = new Set('finish-start start-start finish-finish start-finish'.split(' '));
const LAG_UNITS = new Set('minute hour day week'.split(' '));

type MinRange = { start: number; end: number };
type DayIvs = readonly { startMs: number; endMs: number }[];
type Metric = {
	es: Date;
	ee: Date;
	ls: Date;
	le: Date;
	dur: number;
	tSlack: number;
	fSlack: number;
	crit: boolean;
};
export type ValidatedModel<
	T extends object,
	D extends object,
	R extends object,
	A extends object
> = ReturnType<typeof validateModel<T, D, R, A>>;
export type CalRt = {
	calendar: Cal;
	workingWeekdays: ReadonlySet<number>;
	workingIntervals: readonly MinRange[];
	exceptions: ReadonlyMap<CivilDateOnly, readonly MinRange[] | null>;
	standardDayMinutes: number;
	standardWeekMinutes: number;
	isContinuous: boolean;
};
export type ResolvedSchedule<
	T extends object,
	D extends object,
	R extends object,
	A extends object
> = ReturnType<typeof resolveSchedule<T, D, R, A>>;
type AnyModel = ValidatedModel<object, object, object, object>;

const rtCache = new WeakMap<Cal, CalRt>();
const defCalCache = new Map<string, Cal>();
const dayCache = new WeakMap<CalRt, Map<CivilDateOnly, DayIvs>>();
const pfxCache = new WeakMap<CalRt, { min: number; max: number; byDay: Map<number, number> }>();

const clockMin = (v: string) => +v.slice(0, 2) * 60 + +v.slice(3, 5);
const addDay = (d: CivilDateOnly, n: number) =>
	formatCivilDate(addCivilDateDays(parseCivilDate(d), n));
const dayIdx = (d: CivilDateOnly) => {
	const c = parseCivilDate(d);
	return Math.trunc(Date.UTC(c.year, c.month - 1, c.day) / DAY_MS);
};
const finDate = (ms: number) => (Number.isFinite(ms) ? new Date(ms) : null);
const req = (ok: unknown, code: ErrCode, msg: string) => {
	if (!ok) fail(code, msg);
};
const pushMap = <V>(map: Map<string, V[]>, k: string, v: V) =>
	(map.get(k) ?? map.set(k, []).get(k)!).push(v);

export function assertInstant(v: Date, name: string, code: ErrCode = 'invalid-date') {
	try {
		assertScheduleInstant(v, name);
	} catch {
		fail(code, `${name} must be a valid Date.`);
	}
}
export function assertRange(r: Range, name: string) {
	try {
		assertScheduleRange(r, name);
	} catch {
		fail('invalid-range', `${name} must be a valid range.`);
	}
}

/* ── Validation ─────────────────────────────────────────────────────────── */

function validateModel<T extends object, D extends object, R extends object, A extends object>(o: {
	readonly tasks: readonly Task<T>[];
	readonly dependencies: readonly Dep<D>[];
	readonly resources: readonly Res<R>[];
	readonly assignments: readonly Assign<A>[];
	readonly calendars: readonly Cal[];
	readonly projectCalendarId?: string;
	readonly timeZone: string;
}) {
	const { tasks, dependencies, resources, assignments, calendars, timeZone } = o;
	for (const k of ['tasks', 'dependencies', 'resources', 'assignments', 'calendars'] as const)
		req(Array.isArray(o[k]), 'invalid-prop', `${k} must be array.`);
	assertTz(timeZone, 'invalid-time-zone');
	const tasksById = checkTasks(tasks);
	const taskHierarchy = buildHier(tasks, 'task');
	const calendarsById = indexEntities(
		calendars,
		'duplicate-calendar-id',
		'invalid-calendar',
		true,
		(c) => {
			assertTz(c.timeZone, 'invalid-calendar');
			const w = c.workingWeekdays;
			req(
				Array.isArray(w) &&
					w.length &&
					new Set(w).size === w.length &&
					w.every((d) => Number.isInteger(d) && d >= 0 && d <= 6),
				'invalid-calendar',
				'Invalid weekdays.'
			);
			validateIntervals(c.workingIntervals);
			req(
				c.exceptions === undefined || Array.isArray(c.exceptions),
				'invalid-calendar',
				'Invalid exceptions.'
			);
			const dates = new Set<string>();
			for (const ex of c.exceptions ?? []) {
				req(ex && typeof ex === 'object', 'invalid-calendar', 'Invalid exception.');
				try {
					parseCivilDate(ex.date);
				} catch {
					fail('invalid-calendar', 'Invalid exception date.');
				}
				req(!dates.has(ex.date), 'invalid-calendar', 'Duplicate exception.');
				dates.add(ex.date);
				if (ex.type === 'working') validateIntervals(ex.intervals);
				else req(ex.type === 'non-working', 'invalid-calendar', 'Invalid exception type.');
			}
		}
	);
	const projectCalendar: Cal =
		o.projectCalendarId !== undefined
			? (calendarsById.get(o.projectCalendarId) ??
				fail('invalid-project-calendar', 'Missing calendar.'))
			: calendars.length === 1
				? calendars[0]
				: (defCalCache.get(timeZone) ??
					defCalCache
						.set(timeZone, {
							id: DEFAULT_CAL_ID,
							title: 'Default project calendar',
							timeZone,
							workingWeekdays: [0, 1, 2, 3, 4, 5, 6] as const,
							workingIntervals: [{ start: '00:00', end: '24:00' }] as const
						})
						.get(timeZone)!);
	const resourcesById = indexEntities(
		resources,
		'duplicate-resource-id',
		'duplicate-resource-id',
		true,
		(r) => {
			req(
				r.capacity === undefined || (Number.isFinite(r.capacity) && r.capacity >= 0),
				'invalid-resource-capacity',
				'Invalid capacity.'
			);
			req(
				r.calendarId === undefined || calendarsById.has(r.calendarId),
				'missing-calendar',
				'Missing calendar.'
			);
		}
	);
	const resourceHierarchy = buildHier(resources, 'resource');
	for (const t of tasks) {
		req(
			t.calendarId === undefined || calendarsById.has(t.calendarId),
			'missing-calendar',
			'Missing calendar.'
		);
		if (t.resourceIds !== undefined)
			req(
				Array.isArray(t.resourceIds) &&
					new Set(t.resourceIds).size === t.resourceIds.length &&
					t.resourceIds.every((id) => resourcesById.has(id)),
				'missing-assignment-resource',
				'Invalid resourceIds.'
			);
	}
	const links = new Set<string>();
	const inDeps = new Map<string, Dep<D>[]>();
	const outDeps = new Map<string, Dep<D>[]>();
	const deg = new Map<string, number>();
	const dependenciesById = indexEntities(
		dependencies,
		'duplicate-dependency-id',
		'duplicate-dependency-id',
		false,
		(d) => {
			req(
				tasksById.has(d.fromTaskId) && tasksById.has(d.toTaskId),
				'missing-dependency-task',
				'Missing task.'
			);
			req(d.fromTaskId !== d.toTaskId, 'dependency-self-link', 'Self-link.');
			req(
				DEP_TYPES.has(d.type) &&
					(!d.lag || (Number.isFinite(d.lag.value) && LAG_UNITS.has(d.lag.unit))),
				'duplicate-dependency',
				'Invalid dependency.'
			);
			const k = `${d.fromTaskId}\0${d.toTaskId}\0${d.type}`;
			req(!links.has(k), 'duplicate-dependency', 'Duplicate link.');
			links.add(k);
			pushMap(outDeps, d.fromTaskId, d);
			pushMap(inDeps, d.toTaskId, d);
			deg.set(d.toTaskId, (deg.get(d.toTaskId) ?? 0) + 1);
		}
	);
	const q = tasks.filter((t) => !deg.get(t.id)).map((t) => t.id);
	const topo: string[] = [];
	for (let i = 0; i < q.length; i++) {
		const id = q[i];
		topo.push(id);
		for (const d of outDeps.get(id) ?? []) {
			const n = (deg.get(d.toTaskId) ?? 1) - 1;
			deg.set(d.toTaskId, n);
			if (!n) q.push(d.toTaskId);
		}
	}
	req(topo.length === tasks.length, 'dependency-cycle', 'Dependency cycle.');
	const assignmentsById = indexEntities(
		assignments,
		'duplicate-assignment-id',
		'duplicate-assignment-id',
		false,
		(a) => {
			req(tasksById.has(a.taskId), 'missing-assignment-task', 'Missing task.');
			req(resourcesById.has(a.resourceId), 'missing-assignment-resource', 'Missing resource.');
			req(
				Number.isFinite(a.units) && a.units >= 0 && a.units <= 1,
				'invalid-assignment-units',
				'Invalid units.'
			);
		}
	);
	return {
		...o,
		tasksById,
		dependenciesById,
		resourcesById,
		assignmentsById,
		calendarsById,
		taskHierarchy,
		resourceHierarchy,
		projectCalendar,
		incomingDependencies: inDeps as ReadonlyMap<string, readonly Dep<D>[]>,
		outgoingDependencies: outDeps as ReadonlyMap<string, readonly Dep<D>[]>,
		topologicalTaskIds: topo
	};
}

export function checkTasks<T extends object>(tasks: readonly Task<T>[]) {
	return indexEntities(tasks, 'duplicate-task-id', 'invalid-task-schedule', true, (t) => {
		const type = t.type ?? 'task';
		req(
			type === 'task' || type === 'summary' || type === 'milestone',
			'invalid-task-schedule',
			'Invalid type.'
		);
		if (type === 'summary')
			req(
				t.start === undefined && t.end === undefined && t.segments === undefined,
				'invalid-summary-schedule',
				'Summary owns no schedule.'
			);
		else if (type === 'milestone') {
			req(t.start && t.end, 'invalid-milestone', 'Milestone needs endpoints.');
			assertSpan(t.start!, t.end!, 'invalid-milestone', true);
		} else if (t.start === undefined && t.end === undefined)
			req(t.segments === undefined, 'invalid-segments', 'Unscheduled task has segments.');
		else {
			req(t.start && t.end, 'invalid-task-schedule', 'Task needs endpoints.');
			const [ts, te] = assertSpan(t.start!, t.end!, 'invalid-task-schedule');
			if (t.segments !== undefined) {
				req(
					Array.isArray(t.segments) && t.segments.length,
					'invalid-segments',
					'Invalid segments.'
				);
				let prev = ts;
				for (const seg of t.segments) {
					req(seg && typeof seg === 'object', 'invalid-segments', 'Invalid segment.');
					const [s, e] = assertSpan(seg.start, seg.end, 'invalid-segments');
					req(s >= ts && e <= te && s >= prev, 'invalid-segments', 'Invalid segment order.');
					prev = e;
				}
			}
		}
		for (const k of ['progress', 'expectedProgress'] as const)
			req(
				t[k] === undefined || (Number.isFinite(t[k]) && t[k] >= 0 && t[k] <= 1),
				'invalid-progress',
				'Invalid progress.'
			);
		req(
			t.priority === undefined || Number.isFinite(t.priority),
			'invalid-task-schedule',
			'Invalid priority.'
		);
		if (t.baseline) assertSpan(t.baseline.start, t.baseline.end, 'invalid-baseline');
		if (t.deadline !== undefined) assertInstant(t.deadline, 'deadline', 'invalid-task-schedule');
		if (t.constraint) {
			req(CONSTRAINTS.has(t.constraint.type), 'invalid-constraint', 'Invalid constraint.');
			if (t.constraint.type !== 'as-soon-as-possible')
				assertInstant(t.constraint.date, 'constraint.date', 'invalid-constraint');
		}
	});
}

function validateIntervals(ivs: readonly GanttWorkingInterval[]) {
	req(Array.isArray(ivs) && ivs.length, 'invalid-calendar', 'Calendar needs intervals.');
	let prev = -1;
	for (const iv of ivs) {
		const [s, e] = [parseClock(iv?.start, false), parseClock(iv?.end, true)];
		req(
			Number.isFinite(s) && Number.isFinite(e) && s < e && s >= prev,
			'invalid-calendar',
			'Invalid intervals.'
		);
		prev = e;
	}
}

function indexEntities<E extends { id: string; title?: string }>(
	items: readonly E[],
	dupCode: ErrCode,
	badCode: ErrCode,
	needTitle: boolean,
	check: (e: E) => void
): ReadonlyMap<string, E> {
	const map = new Map<string, E>();
	for (const e of items) {
		req(e && typeof e === 'object', badCode, 'Invalid record.');
		req(typeof e.id === 'string' && e.id.length, 'invalid-prop', 'Record needs id.');
		req(!map.has(e.id), dupCode, `Duplicate id ${e.id}.`);
		req(!needTitle || typeof e.title === 'string', badCode, 'Record needs title.');
		check(e);
		map.set(e.id, e);
	}
	return map;
}

function buildHier<E extends { id: string; parentId?: string }>(
	entries: readonly E[],
	kind: 'task' | 'resource'
) {
	try {
		return buildFlatHierarchy(entries);
	} catch (e) {
		if (!(e instanceof FlatHierarchyError)) throw e;
		return fail(
			e.code === 'cycle'
				? kind === 'task'
					? 'task-hierarchy-cycle'
					: 'resource-hierarchy-cycle'
				: kind === 'task'
					? 'missing-task-parent'
					: 'missing-resource-parent',
			`${kind} hierarchy invalid: ${e.message}`
		);
	}
}

function assertTz(tz: string, code: ErrCode) {
	req(isIanaTimeZone(tz), code, `Invalid timeZone ${tz}.`);
}

function assertSpan(s: Date, e: Date, code: ErrCode, eq = false): readonly [number, number] {
	assertInstant(s, 'start', code);
	assertInstant(e, 'end', code);
	const [sm, em] = [s.getTime(), e.getTime()];
	req(eq ? sm === em : sm < em, code, 'Invalid range.');
	return [sm, em];
}

function parseClock(v: string, allowEnd: boolean): number {
	const m = typeof v === 'string' ? /^(\d{2}):(\d{2})$/.exec(v) : null;
	if (!m) return NaN;
	const [h, min] = [+m[1], +m[2]];
	return min > 59 || h > (allowEnd ? 24 : 23) || (h === 24 && min !== 0) ? NaN : h * 60 + min;
}

/* ── Calendar Runtime ───────────────────────────────────────────────────── */

export function calRuntime(cal: Cal): CalRt {
	let rt = rtCache.get(cal);
	if (rt) return rt;
	const workingIntervals: readonly MinRange[] = cal.workingIntervals.map((i) => ({
		start: clockMin(i.start),
		end: clockMin(i.end)
	}));
	const exceptions: ReadonlyMap<CivilDateOnly, readonly MinRange[] | null> = new Map(
		(cal.exceptions ?? []).map((e) => [
			e.date,
			e.type === 'non-working'
				? null
				: e.intervals.map((i) => ({ start: clockMin(i.start), end: clockMin(i.end) }))
		])
	);
	const workingWeekdays: ReadonlySet<number> = new Set(cal.workingWeekdays);
	const standardDayMinutes = workingIntervals.reduce((t, i) => t + i.end - i.start, 0);
	rt = {
		calendar: cal,
		workingWeekdays,
		workingIntervals,
		exceptions,
		standardDayMinutes,
		standardWeekMinutes: standardDayMinutes * cal.workingWeekdays.length,
		isContinuous:
			workingWeekdays.size === 7 &&
			workingIntervals.length === 1 &&
			!workingIntervals[0].start &&
			workingIntervals[0].end === 1440 &&
			!exceptions.size
	};
	rtCache.set(cal, rt);
	return rt;
}

export const taskCal = (m: AnyModel, e: { calendarId?: string }) => {
	const cal = e.calendarId ? m.calendarsById.get(e.calendarId) : m.projectCalendar;
	return cal ? calRuntime(cal) : fail('missing-calendar', 'Missing calendar.');
};

export function hasWorkOnDay(day: CivilDateOnly, cal: CalRt): boolean {
	if (cal.isContinuous) return true;
	const ex = cal.exceptions.get(day);
	return ex !== undefined
		? !!ex?.length
		: cal.workingIntervals.length > 0 &&
				cal.workingWeekdays.has(getCivilDateWeekday(parseCivilDate(day)));
}

export const taskWorkMins = <T extends object>(t: Task<T>, cal: CalRt): number | null =>
	!t.start || !t.end
		? null
		: t.type === 'milestone'
			? 0
			: t.segments
				? t.segments.reduce((s, seg) => s + workMins(seg.start, seg.end, cal), 0)
				: workMins(t.start, t.end, cal);

export function workMins(start: Date, end: Date, cal: CalRt): number {
	const [s, e] = [start.getTime(), end.getTime()];
	req(Number.isFinite(s) && Number.isFinite(e), 'invalid-date', 'Invalid endpoints.');
	if (s === e) return 0;
	if (s > e) return -workMins(end, start, cal);
	if (cal.isContinuous) return (e - s) / MIN_MS;
	const tz = cal.calendar.timeZone;
	const [sd, ed] = [zonedDay(start, tz), zonedDay(end, tz)];
	if (sd === ed) return dayMins(sd, s, e, cal);
	const [si, ei] = [dayIdx(sd), dayIdx(ed)];
	return (
		dayMins(sd, s, Infinity, cal) +
		(ei > si + 1 ? getPrefix(ei, cal) - getPrefix(si + 1, cal) : 0) +
		dayMins(ed, -Infinity, e, cal)
	);
}

export function workIntervals(range: Range, cal: CalRt): readonly Range[] {
	const [rs, re] = [range.start.getTime(), range.end.getTime()];
	req(re >= rs, 'invalid-range', 'Reversed range.');
	if (rs === re) return [];
	if (cal.isContinuous) return [{ start: new Date(rs), end: new Date(re) }];
	const out: Range[] = [];
	const tz = cal.calendar.timeZone;
	const endDay = zonedDay(range.end, tz);
	for (let d = zonedDay(range.start, tz); d <= endDay; d = addDay(d, 1)) {
		for (const iv of dayIvs(d, cal)) {
			const [s, e] = [Math.max(rs, iv.startMs), Math.min(re, iv.endMs)];
			if (s < e) out.push({ start: new Date(s), end: new Date(e) });
		}
		if (d === endDay) break;
	}
	return out;
}

function scanWorking(instant: Date, minutes: number, cal: CalRt, dir: 1 | -1): Date {
	const ms = instant.getTime();
	req(
		Number.isFinite(ms) && Number.isFinite(minutes) && minutes >= 0,
		'invalid-date',
		'Invalid inputs.'
	);
	if (cal.isContinuous) return new Date(ms + dir * minutes * MIN_MS);
	const tz = cal.calendar.timeZone;
	let [rem, cur, d] = [minutes, ms, zonedDay(instant, tz)];
	const max =
		cal.exceptions.size +
		(!minutes && dir > 0 ? 14 : Math.ceil(minutes / cal.standardDayMinutes) * 7 + 14);
	for (let i = 0; i <= max; i++) {
		const ivs = dayIvs(d, cal);
		for (let j = dir > 0 ? 0 : ivs.length - 1; dir > 0 ? j < ivs.length : j >= 0; j += dir) {
			const iv = ivs[j];
			if (dir > 0 && !minutes) {
				if (cur < iv.startMs) return new Date(iv.startMs);
				if (cur < iv.endMs) return new Date(cur);
				continue;
			}
			const [lo, hi] =
				dir > 0 ? [Math.max(cur, iv.startMs), iv.endMs] : [iv.startMs, Math.min(cur, iv.endMs)];
			if (lo > hi || (lo === hi && (dir > 0 || rem > 0))) continue;
			const avail = (hi - lo) / MIN_MS;
			if (rem <= avail) return new Date(dir > 0 ? lo + rem * MIN_MS : hi - rem * MIN_MS);
			rem -= avail;
		}
		d = addDay(d, dir);
		cur = zonedMin(d, dir > 0 ? 0 : 1440, tz).getTime();
	}
	return fail('schedule-conflict', 'No working-time capacity.');
}

export const addWork = (instant: Date, minutes: number, cal: CalRt) =>
	minutes < 0 ? scanWorking(instant, -minutes, cal, -1) : scanWorking(instant, minutes, cal, 1);
export const subWork = (instant: Date, minutes: number, cal: CalRt) =>
	scanWorking(instant, minutes, cal, -1);
const shiftMins = (d: Date, mins: number, cal: CalRt) =>
	mins ? addWork(d, mins, cal) : new Date(d);
const lagMins = (lag: GanttLag | undefined, cal: CalRt) =>
	!lag
		? 0
		: lag.unit === 'minute'
			? lag.value
			: lag.unit === 'hour'
				? lag.value * 60
				: lag.value * (lag.unit === 'day' ? cal.standardDayMinutes : cal.standardWeekMinutes);
const shiftLag = (d: Date, dep: Pick<Dep, 'lag'>, cal: CalRt, neg = false, boundary = false) => {
	const lag = (neg ? -1 : 1) * lagMins(dep.lag, cal);
	return !lag && !boundary ? new Date(d) : addWork(d, lag, cal);
};

export function moveTaskToStart<T extends object>(t: Task<T>, start: Date, cal: CalRt): Task<T> {
	req(t.start && t.end, 'invalid-operation', 'Task not movable.');
	if (t.type === 'milestone') return { ...t, start: new Date(start), end: new Date(start) };
	const offs = t.segments?.map(
		(s) => [workMins(t.start!, s.start, cal), workMins(t.start!, s.end, cal)] as const
	);
	const endOff = workMins(t.start!, t.end!, cal);
	const ms = addWork(start, 0, cal);
	return {
		...t,
		start: ms,
		end: addWork(ms, endOff, cal),
		...(offs
			? {
					segments: offs.map(([a, b]) => ({ start: addWork(ms, a, cal), end: addWork(ms, b, cal) }))
				}
			: {})
	} as Task<T>;
}

function dayIvs(day: CivilDateOnly, cal: CalRt): DayIvs {
	let map = dayCache.get(cal);
	if (!map) dayCache.set(cal, (map = new Map()));
	const cached = map.get(day);
	if (cached) return cached;
	const ex = cal.exceptions.get(day);
	const mins =
		ex !== undefined
			? (ex ?? [])
			: cal.workingWeekdays.has(getCivilDateWeekday(parseCivilDate(day)))
				? cal.workingIntervals
				: [];
	const tz = cal.calendar.timeZone;
	const ivs: DayIvs = mins.map((iv) => ({
		startMs: zonedMin(day, iv.start, tz).getTime(),
		endMs: zonedMin(day, iv.end, tz).getTime()
	}));
	if (map.size >= 4096) map.clear();
	map.set(day, ivs);
	return ivs;
}

function dayMins(day: CivilDateOnly, s: number, e: number, cal: CalRt): number {
	let t = 0;
	for (const iv of dayIvs(day, cal)) {
		const [a, b] = [Math.max(s, iv.startMs), Math.min(e, iv.endMs)];
		if (a < b) t += (b - a) / MIN_MS;
	}
	return t;
}

function getPrefix(idx: number, cal: CalRt): number {
	const c = pfxCache.get(cal);
	if (!c) {
		pfxCache.set(cal, { min: idx, max: idx, byDay: new Map([[idx, 0]]) });
		return 0;
	}
	const full = (di: number) => {
		const d = new Date(di * DAY_MS);
		return dayMins(
			formatCivilDate({
				year: d.getUTCFullYear(),
				month: d.getUTCMonth() + 1,
				day: d.getUTCDate()
			}),
			-Infinity,
			Infinity,
			cal
		);
	};
	if (idx > c.max) {
		let p = c.byDay.get(c.max)!;
		for (let i = c.max; i < idx; i++) c.byDay.set(i + 1, (p += full(i)));
		c.max = idx;
	} else if (idx < c.min) {
		let p = c.byDay.get(c.min)!;
		for (let i = c.min - 1; i >= idx; i--) c.byDay.set(i, (p -= full(i)));
		c.min = idx;
	}
	return c.byDay.get(idx)!;
}

/* ── Scheduling, Critical Path, Hierarchy & Workload ────────────────────── */

export function resolveSchedule<
	T extends object,
	D extends object,
	R extends object,
	A extends object
>(o: {
	readonly tasks: readonly Task<T>[];
	readonly dependencies?: readonly Dep<D>[];
	readonly resources?: readonly Res<R>[];
	readonly assignments?: readonly Assign<A>[];
	readonly calendars?: readonly Cal[];
	readonly projectCalendarId?: string;
	readonly timeZone: string;
	readonly expandedTaskIds?: readonly string[];
	readonly autoSchedule?: boolean;
	readonly schedulingViolations?: readonly Viol[];
}) {
	const { schedulingViolations: initViols = [], ...rest } = o;
	const base = {
		...rest,
		dependencies: o.dependencies ?? [],
		resources: o.resources ?? [],
		assignments: o.assignments ?? [],
		calendars: o.calendars ?? []
	};
	const expandedIds =
		o.expandedTaskIds ?? o.tasks.flatMap((t) => (t.type === 'summary' ? [t.id] : []));
	let model = validateModel(base);
	let resolvedTasks = resolveHierarchy(model, expandedIds);
	let autoScheduledTaskIds: readonly string[] = [];
	let violations = initViols;

	if (o.autoSchedule) {
		const sched = autoSchedule(model, resolvedTasks);
		autoScheduledTaskIds = sched.changedTaskIds;
		violations = [...violations, ...sched.violations];
		if (sched.changedTaskIds.length) {
			model = validateModel({ ...base, tasks: sched.tasks });
			resolvedTasks = resolveHierarchy(model, expandedIds);
		}
	}

	const analysis = calcCriticalPath(model, resolvedTasks, violations);
	const resolvedTasksById = new Map<string, Node<T>>();
	const visibleTasks: Node<T>[] = [];
	for (const n of analysis.tasks) {
		resolvedTasksById.set(n.taskId, n);
		if (n.isVisible) visibleTasks.push(n);
	}
	const workload =
		analysis.projectRange && base.resources.length
			? calcWorkload(model, resolvedTasksById, analysis.projectRange)
			: [];
	return {
		model,
		resolvedTasksById,
		visibleTasks,
		analysis,
		workload,
		autoScheduledTaskIds
	};
}

export function moveDeps<T extends object>(
	model: ValidatedModel<T, object, object, object>,
	sourceId: string,
	deltaMs: number
) {
	req(Number.isFinite(deltaMs), 'invalid-operation', 'Delta must be finite.');
	if (!deltaMs)
		return { tasks: model.tasks, changedTaskIds: [] as string[], violations: [] as Viol[] };
	req(model.tasksById.has(sourceId), 'invalid-operation', 'Unknown source task.');
	const deps = new Set<string>();
	for (const stack = [sourceId]; stack.length;)
		for (const d of model.outgoingDependencies.get(stack.pop()!) ?? [])
			if (!deps.has(d.toTaskId)) {
				deps.add(d.toTaskId);
				stack.push(d.toTaskId);
			}
	const tasksById = new Map(model.tasks.map((t) => [t.id, t]));
	const changedTaskIds: string[] = [];
	const violations: Viol[] = [];
	for (const id of model.topologicalTaskIds) {
		if (!deps.has(id)) continue;
		const t = tasksById.get(id)!;
		if (t.type === 'summary') continue;
		if (!t.start || !t.end)
			violations.push({
				taskId: id,
				code: 'dependency-conflict',
				message: `Unscheduled task ${id}.`
			});
		else if (t.progress === 1 || t.readOnly)
			violations.push(
				blockedViol(
					t,
					new Date(t.start.getTime() + deltaMs),
					new Date(t.start),
					`Read-only task ${id}.`
				)
			);
		else {
			tasksById.set(
				id,
				moveTaskToStart(t, new Date(t.start.getTime() + deltaMs), taskCal(model, t))
			);
			changedTaskIds.push(id);
		}
	}
	return { tasks: model.tasks.map((t) => tasksById.get(t.id)!), changedTaskIds, violations };
}

const succStart = (dep: Dep, ps: Date, pe: Date, dur: number, cal: CalRt, b: boolean) => {
	const sh = shiftLag(dep.type.startsWith('finish') ? pe : ps, dep, cal, false, b);
	return dep.type.endsWith('start') ? sh : shiftMins(sh, -dur, cal);
};

function clampForward<T extends object>(
	cur: Date,
	t: Task<T>,
	dur: number,
	cal: CalRt,
	viaMove: boolean
): Date {
	const c = t.constraint;
	if (!c || c.type === 'as-soon-as-possible') return cur;
	if ((c.type === 'start-no-earlier-than' || c.type === 'must-start-on') && c.date > cur)
		return new Date(c.date);
	if (c.type === 'finish-no-earlier-than' || c.type === 'must-finish-on') {
		const cand = viaMove
			? t.type === 'milestone'
				? new Date(c.date)
				: moveTaskToStart(t, subWork(c.date, dur, cal), cal).start
			: shiftMins(c.date, -dur, cal);
		if (cand && cand > cur) return new Date(cand);
	}
	return cur;
}

const blockedViol = <T extends object>(
	t: Task<T>,
	requiredDate: Date,
	actualDate: Date,
	roMsg: string
): Viol => ({
	taskId: t.id,
	constraint: t.constraint,
	code: t.progress === 1 ? 'completed-task-blocked' : 'dependency-conflict',
	message: t.progress === 1 ? `Completed task ${t.id} remains at actual dates.` : roMsg,
	requiredDate,
	actualDate
});

function constraintViols<T extends object>(
	t: Task<T>,
	start: Date | null,
	end: Date | null
): readonly Viol[] {
	const c = t.constraint;
	if (!c || c.type === 'as-soon-as-possible' || !start || !end) return [];
	const [exp, s, e] = [c.date.getTime(), start.getTime(), end.getTime()];
	const hit = (
		{
			'start-no-earlier-than': [s < exp, 'start-too-early', start],
			'start-no-later-than': [s > exp, 'start-too-late', start],
			'finish-no-earlier-than': [e < exp, 'finish-too-early', end],
			'finish-no-later-than': [e > exp, 'finish-too-late', end],
			'must-start-on': [s !== exp, 'must-start-mismatch', start],
			'must-finish-on': [e !== exp, 'must-finish-mismatch', end]
		} as Record<string, readonly [boolean, Viol['code'], Date]>
	)[c.type];
	return hit?.[0]
		? [
				{
					taskId: t.id,
					constraint: c,
					code: hit[1],
					message: `Task ${t.id} violates ${c.type}.`,
					requiredDate: new Date(exp),
					actualDate: new Date(hit[2])
				}
			]
		: [];
}

function autoSchedule<T extends object>(
	model: ValidatedModel<T, object, object, object>,
	resolvedTasks: readonly Node<T>[]
) {
	const tasksById = new Map(model.tasks.map((t) => [t.id, t]));
	const schedById = new Map(
		resolvedTasks.map((n) => [n.taskId, { start: n.resolvedStart, end: n.resolvedEnd }])
	);
	const changedTaskIds: string[] = [];
	const violations: Viol[] = [];
	const hById = model.taskHierarchy.nodesById;
	for (const id of model.topologicalTaskIds) {
		const t = tasksById.get(id)!;
		if (t.type === 'summary' || !t.start || !t.end) continue;
		const cal = taskCal(model, t);
		const dur = workMins(t.start, t.end, cal);
		let reqDate = new Date(t.start);
		for (const dep of model.incomingDependencies.get(id) ?? []) {
			const p = schedById.get(dep.fromTaskId);
			if (p?.start && p.end) {
				const cand = succStart(dep, p.start, p.end, dur, cal, true);
				if (cand > reqDate) reqDate = cand;
			}
		}
		reqDate = clampForward(reqDate, t, dur, cal, true);
		if (reqDate > t.start) {
			if (t.progress === 1 || t.readOnly)
				violations.push(blockedViol(t, reqDate, t.start, `Read-only task ${id}.`));
			else {
				const moved = moveTaskToStart(t, reqDate, cal);
				tasksById.set(id, moved);
				changedTaskIds.push(id);
				schedById.set(id, { start: moved.start ?? null, end: moved.end ?? null });
				for (let pid = hById.get(id)?.parentId ?? null; pid;) {
					const p = hById.get(pid)!;
					let [ms, me] = [Infinity, -Infinity];
					for (const cid of p.childIds) {
						const cs = schedById.get(cid);
						if (cs?.start) ms = Math.min(ms, cs.start.getTime());
						if (cs?.end) me = Math.max(me, cs.end.getTime());
					}
					schedById.set(pid, { start: finDate(ms), end: finDate(me) });
					pid = p.parentId;
				}
			}
		}
		const cur = tasksById.get(id)!;
		violations.push(...constraintViols(cur, cur.start ?? null, cur.end ?? null));
	}
	return { tasks: model.tasks.map((t) => tasksById.get(t.id)!), changedTaskIds, violations };
}

function calcCriticalPath<T extends object, D extends object>(
	model: ValidatedModel<T, D, object, object>,
	resolvedTasks: readonly Node<T>[],
	existingViolations: readonly Viol[]
): Analysis<T, D> {
	const {
		dependencies: deps,
		tasksById,
		incomingDependencies: inDeps,
		outgoingDependencies: outDeps,
		topologicalTaskIds: topo,
		taskHierarchy
	} = model;
	const byId = new Map<string, Node<T>>();
	let [minS, maxE] = [Infinity, -Infinity];
	for (const n of resolvedTasks) {
		byId.set(n.taskId, n);
		if (n.resolvedStart && n.resolvedEnd)
			[minS, maxE] = [
				Math.min(minS, n.resolvedStart.getTime()),
				Math.max(maxE, n.resolvedEnd.getTime())
			];
	}
	const projectRange: Range | null =
		Number.isFinite(minS) && Number.isFinite(maxE)
			? { start: new Date(minS), end: new Date(maxE) }
			: null;
	const mkDeps = (
		map: ReadonlyMap<string, Node<T>>,
		crit: ReadonlySet<string>
	): readonly ResDep<T, D>[] =>
		deps.map((dependency) => ({
			dependency,
			isCritical: crit.has(dependency.id),
			fromTask: map.get(dependency.fromTaskId)!,
			toTask: map.get(dependency.toTaskId)!
		}));
	if (!projectRange)
		return {
			projectRange: null,
			tasks: resolvedTasks,
			dependencies: mkDeps(byId, new Set()),
			criticalTaskIds: [],
			criticalDependencyIds: [],
			violations: existingViolations
		};

	const metrics = new Map<string, Metric>();
	let maxFin = projectRange.end.getTime();
	for (const id of topo) {
		const n = byId.get(id);
		if (!n?.resolvedStart || !n.resolvedEnd) continue;
		const cal = taskCal(model, n.task);
		const dur = workMins(n.resolvedStart, n.resolvedEnd, cal);
		let es =
			n.task.progress === 1 || n.task.type === 'summary'
				? new Date(n.resolvedStart)
				: addWork(projectRange.start, 0, cal);
		for (const dep of inDeps.get(id) ?? []) {
			const p = metrics.get(dep.fromTaskId);
			if (p) {
				const cand = succStart(dep, p.es, p.ee, dur, cal, false);
				if (cand > es) es = cand;
			}
		}
		es = clampForward(es, n.task, dur, cal, false);
		const ee = shiftMins(es, dur, cal);
		if (ee.getTime() > maxFin) maxFin = ee.getTime();
		metrics.set(id, { es, ee, ls: es, le: ee, dur, tSlack: 0, fSlack: 0, crit: false });
	}
	const freeSlack = (dep: Dep<D>, p: Metric, s: Metric, pCal?: CalRt) => {
		const [pt, st] = [tasksById.get(dep.fromTaskId), tasksById.get(dep.toTaskId)];
		if (!pt || !st) return Infinity;
		const allowed = shiftLag(
			dep.type.endsWith('start') ? s.es : s.ee,
			dep,
			taskCal(model, st),
			true
		);
		return workMins(
			dep.type.startsWith('finish') ? p.ee : p.es,
			allowed,
			pCal ?? taskCal(model, pt)
		);
	};
	const projFin = new Date(maxFin);
	for (let i = topo.length - 1; i >= 0; i--) {
		const id = topo[i];
		const [m, n] = [metrics.get(id), byId.get(id)];
		if (!m || !n?.resolvedStart || !n.resolvedEnd) continue;
		const cal = taskCal(model, n.task);
		const dur = m.dur;
		let [ls, le] = [shiftMins(projFin, -dur, cal), new Date(projFin)];
		const out = outDeps.get(id) ?? [];
		for (const dep of out) {
			const [s, st] = [metrics.get(dep.toTaskId), tasksById.get(dep.toTaskId)];
			if (!s || !st) continue;
			const allowed = shiftLag(
				dep.type.endsWith('start') ? s.ls : s.le,
				dep,
				taskCal(model, st),
				true
			);
			const cand = dep.type.startsWith('start') ? allowed : shiftMins(allowed, -dur, cal);
			if (cand < ls) [ls, le] = [cand, shiftMins(cand, dur, cal)];
		}
		const c = n.task.constraint;
		if (c && c.type !== 'as-soon-as-possible') {
			if ((c.type === 'start-no-later-than' || c.type === 'must-start-on') && c.date < ls)
				[ls, le] = [new Date(c.date), shiftMins(c.date, dur, cal)];
			else if ((c.type === 'finish-no-later-than' || c.type === 'must-finish-on') && c.date < le)
				[ls, le] = [shiftMins(c.date, -dur, cal), new Date(c.date)];
		}
		const tSlack = workMins(m.es, ls, cal);
		let mf = Infinity;
		for (const dep of out) {
			const s = metrics.get(dep.toTaskId);
			if (s) mf = Math.min(mf, freeSlack(dep, m, s, cal));
		}
		Object.assign(m, {
			ls,
			le,
			tSlack,
			fSlack: Number.isFinite(mf) ? mf : tSlack,
			crit: tSlack <= CRIT_EPS
		});
	}

	const violByTask = new Map<string, Viol[]>();
	const seenViol = new Set<string>();
	const addViol = (v: Viol) => {
		const k = `${v.taskId}\0${v.code}\0${v.requiredDate?.getTime() ?? ''}\0${v.actualDate?.getTime() ?? ''}\0${v.message}`;
		if (!seenViol.has(k)) {
			seenViol.add(k);
			pushMap(violByTask, v.taskId, v);
		}
	};
	for (const v of existingViolations) addViol(v);
	for (const dep of deps) {
		const pb = dep.type.startsWith('finish')
			? byId.get(dep.fromTaskId)!.resolvedEnd
			: byId.get(dep.fromTaskId)!.resolvedStart;
		const sb = dep.type.endsWith('start')
			? byId.get(dep.toTaskId)!.resolvedStart
			: byId.get(dep.toTaskId)!.resolvedEnd;
		if (!pb || !sb)
			addViol({
				taskId: dep.toTaskId,
				code: 'dependency-conflict',
				message: `Dependency ${dep.id} cannot be evaluated because an endpoint is unscheduled.`
			});
		else {
			// Only a start waits for the next working time: a finish at closing time is on time.
			const reqDate = shiftLag(
				pb,
				dep,
				taskCal(model, tasksById.get(dep.toTaskId)!),
				false,
				dep.type.endsWith('start')
			);
			if (sb < reqDate) {
				const boundaryName =
					dep.type === 'finish-start' || dep.type === 'start-start' ? 'start' : 'finish';
				addViol({
					taskId: dep.toTaskId,
					code: 'dependency-conflict',
					message: `Dependency ${dep.id} requires task ${dep.toTaskId} to ${boundaryName} no earlier than ${reqDate.toISOString()}.`,
					requiredDate: reqDate,
					actualDate: new Date(sb)
				});
			}
		}
	}
	for (const n of resolvedTasks)
		if (n.task.constraint && n.task.constraint.type !== 'as-soon-as-possible')
			for (const v of constraintViols(n.task, n.resolvedStart, n.resolvedEnd)) addViol(v);

	const analyzedById = new Map<string, Node<T>>();
	const tasks: Node<T>[] = new Array(resolvedTasks.length);
	for (let i = resolvedTasks.length - 1; i >= 0; i--) {
		const n = resolvedTasks[i];
		const vs = violByTask.get(n.taskId) ?? [];
		let out: Node<T>;
		if (n.type !== 'summary') {
			const m = metrics.get(n.taskId);
			out = m
				? {
						...n,
						earliestStart: m.es,
						earliestEnd: m.ee,
						latestStart: m.ls,
						latestEnd: m.le,
						totalSlackMinutes: m.tSlack,
						freeSlackMinutes: m.fSlack,
						isCritical: m.crit,
						violations: vs
					}
				: { ...n, violations: vs };
		} else {
			let [es, ee, ls, le, ts, fs] = [Infinity, -Infinity, Infinity, -Infinity, Infinity, Infinity];
			let crit = false;
			for (const cid of taskHierarchy.nodesById.get(n.taskId)?.childIds ?? []) {
				const c = analyzedById.get(cid)!;
				if (c.earliestStart && c.latestEnd) {
					es = Math.min(es, c.earliestStart.getTime());
					if (c.earliestEnd) ee = Math.max(ee, c.earliestEnd.getTime());
					if (c.latestStart) ls = Math.min(ls, c.latestStart.getTime());
					le = Math.max(le, c.latestEnd.getTime());
				}
				if (c.totalSlackMinutes !== null && Number.isFinite(c.totalSlackMinutes))
					ts = Math.min(ts, c.totalSlackMinutes);
				if (c.freeSlackMinutes !== null && Number.isFinite(c.freeSlackMinutes))
					fs = Math.min(fs, c.freeSlackMinutes);
				crit ||= c.isCritical;
			}
			out = {
				...n,
				earliestStart: finDate(es),
				earliestEnd: finDate(ee),
				latestStart: finDate(ls),
				latestEnd: finDate(le),
				totalSlackMinutes: Number.isFinite(ts) ? ts : null,
				freeSlackMinutes: Number.isFinite(fs) ? fs : null,
				isCritical: crit,
				violations: vs
			};
		}
		analyzedById.set(n.taskId, (tasks[i] = out));
	}

	const critSet = new Set<string>();
	const violations: Viol[] = [];
	for (const n of tasks) {
		if (n.isCritical) critSet.add(n.taskId);
		violations.push(...n.violations);
	}
	const critDeps = new Set<string>();
	for (const dep of deps) {
		const [p, s] = [metrics.get(dep.fromTaskId), metrics.get(dep.toTaskId)];
		if (
			p &&
			s &&
			critSet.has(dep.fromTaskId) &&
			critSet.has(dep.toTaskId) &&
			freeSlack(dep, p, s) <= CRIT_EPS
		)
			critDeps.add(dep.id);
	}
	return {
		projectRange,
		tasks,
		dependencies: mkDeps(analyzedById, critDeps),
		criticalTaskIds: [...critSet],
		criticalDependencyIds: [...critDeps],
		violations
	};
}

function resolveHierarchy<T extends object>(
	model: ValidatedModel<T, object, object, object>,
	expandedIds: readonly string[]
): readonly Node<T>[] {
	req(
		Array.isArray(expandedIds) && new Set(expandedIds).size === expandedIds.length,
		'invalid-prop',
		'expandedTaskIds must be unique.'
	);
	const expanded = new Set<string>();
	for (const id of expandedIds) {
		req(
			model.tasksById.get(id)?.type === 'summary',
			'invalid-prop',
			'Non-summary in expandedTaskIds.'
		);
		expanded.add(id);
	}
	const accById = new Map<
		string,
		{
			task: Task<T>;
			start: Date | null;
			end: Date | null;
			progress: number | null;
			working: number | null;
			weight: number;
		}
	>();
	const { nodes: hNodes, nodesById: hById, roots } = model.taskHierarchy;
	for (let i = hNodes.length - 1; i >= 0; i--) {
		const hn = hNodes[i];
		const task = model.tasksById.get(hn.id)!;
		if ((task.type ?? 'task') !== 'summary') {
			const working = taskWorkMins(task, taskCal(model, task));
			accById.set(task.id, {
				task,
				start: task.start ? new Date(task.start) : null,
				end: task.end ? new Date(task.end) : null,
				progress: task.progress ?? 0,
				working,
				weight: Math.max(0, working ?? 0)
			});
			continue;
		}
		let [minS, maxE, wSum, wProg, sProg, sCnt, workSum] = [Infinity, -Infinity, 0, 0, 0, 0, 0];
		for (const cid of hn.childIds) {
			const c = accById.get(cid)!;
			if (c.start && c.end)
				[minS, maxE, sProg, sCnt] = [
					Math.min(minS, c.start.getTime()),
					Math.max(maxE, c.end.getTime()),
					sProg + (c.progress ?? 0),
					sCnt + 1
				];
			if (c.weight > 0) [wSum, wProg] = [wSum + c.weight, wProg + (c.progress ?? 0) * c.weight];
			workSum += c.working ?? 0;
		}
		accById.set(task.id, {
			task,
			start: finDate(minS),
			end: finDate(maxE),
			progress: wSum > 0 ? wProg / wSum : sCnt > 0 ? sProg / sCnt : null,
			working: hn.childIds.length ? workSum : null,
			weight: wSum
		});
	}
	const wbsById = new Map<string, string>();
	const vis = new Set<string>();
	const rootIdx = new Map(roots.map((n, i) => [n.id, i + 1]));
	let visIdx = 0;
	return hNodes.map((hn) => {
		const wbs =
			hn.parentId === null
				? String(rootIdx.get(hn.id))
				: `${wbsById.get(hn.parentId)!}.${hById.get(hn.parentId)!.childIds.indexOf(hn.id) + 1}`;
		wbsById.set(hn.id, wbs);
		const isVisible = hn.parentId === null || (vis.has(hn.parentId) && expanded.has(hn.parentId));
		if (isVisible) vis.add(hn.id);
		const acc = accById.get(hn.id)!;
		return {
			task: acc.task,
			taskId: acc.task.id,
			parentId: hn.parentId,
			childIds: hn.childIds,
			depth: hn.depth,
			wbs,
			type: acc.task.type ?? 'task',
			isExpanded: expanded.has(hn.id),
			isVisible,
			visibleIndex: isVisible ? visIdx++ : null,
			resolvedStart: acc.start,
			resolvedEnd: acc.end,
			progress: acc.progress,
			elapsedDurationMs: acc.start && acc.end ? acc.end.getTime() - acc.start.getTime() : null,
			workingDurationMinutes: acc.working,
			earliestStart: null,
			earliestEnd: null,
			latestStart: null,
			latestEnd: null,
			totalSlackMinutes: null,
			freeSlackMinutes: null,
			isCritical: false,
			violations: []
		};
	});
}

export function calcWorkload<T extends object>(
	model: ValidatedModel<T, object, object, object>,
	byId: ReadonlyMap<string, Node<T>>,
	range: Range
): readonly Bucket[] {
	assertScheduleRange(range, 'workloadRange');
	if (range.end.getTime() === range.start.getTime() || !model.resources.length) return [];
	const byRes = new Map<string, Assign[]>();
	for (const a of model.assignments) pushMap(byRes, a.resourceId, a);

	const buckets: Bucket[] = [];
	for (const res of model.resources) {
		const resCal = taskCal(model, res);
		const assigns = byRes.get(res.id) ?? [];
		const cap = res.capacity ?? 1;
		const tz = resCal.calendar.timeZone;
		let day = zonedDay(range.start, tz);
		const finalDay = zonedDay(range.end, tz);
		while (day <= finalDay) {
			const br = isect(range, { start: zonedMin(day, 0, tz), end: zonedMin(day, 1440, tz) });
			if (br.start < br.end) {
				let peak = 0;
				const taskIds = new Set<string>();
				if (assigns.length) {
					const evs: Array<{ t: number; d: number; id: string; s: 0 | 1 }> = [];
					const resIvs = workIntervals(br, resCal);
					for (const a of assigns) {
						const n = byId.get(a.taskId);
						if (!n?.resolvedStart || !n.resolvedEnd || n.type === 'milestone') continue;
						const acts = (n.task.segments ?? [{ start: n.resolvedStart, end: n.resolvedEnd }])
							.map((iv) => isect(iv, br))
							.filter((iv) => iv.start < iv.end);
						if (!acts.length) continue;
						const tws = workIntervals(br, taskCal(model, n.task));
						for (const act of acts)
							for (const tw of tws) {
								const ti = isect(act, tw);
								if (ti.start >= ti.end) continue;
								for (const ri of resIvs) {
									const inter = isect(ti, ri);
									if (inter.start < inter.end)
										evs.push(
											{ t: inter.start.getTime(), d: a.units, id: a.taskId, s: 1 },
											{ t: inter.end.getTime(), d: -a.units, id: a.taskId, s: 0 }
										);
								}
							}
					}
					evs.sort((l, r) => l.t - r.t || l.s - r.s || l.id.localeCompare(r.id));
					let cur = 0;
					for (const ev of evs) {
						cur += ev.d;
						if (ev.s) taskIds.add(ev.id);
						if (cur > peak) peak = cur;
					}
				}
				buckets.push({
					resourceId: res.id,
					...br,
					assignedUnits: peak,
					capacity: cap,
					isOverAllocated: peak - cap > 1e-9,
					taskIds: [...taskIds]
				});
			}
			if (day === finalDay) break;
			day = addDay(day, 1);
		}
	}
	return buckets;
}
