/* eslint-disable svelte/prefer-svelte-reactivity -- Dates, Sets, and ranges are immutable schedule snapshots. */
import type { Density, Sizes } from '$lib/types/theme.js';
import { bind } from '$lib/utils/state.svelte.js';
import { untrack } from 'svelte';
import { useDefaultColor } from '../Theme/theme.state.svelte.js';
import {
	GanttChartHistory,
	getModelSignature,
	type GanttHistoryDirection,
	type GanttModelCommit,
	type GanttModelSnapshot
} from './ganttChart.history.svelte.js';
import { GanttChartInteractions } from './ganttChart.interactions.svelte.js';
import { fail, GanttChartError, type GanttMessages } from './ganttChart.intl.js';
import type {
	GanttDisplayOptions,
	GanttEventHandlers,
	GanttInteractionOptions,
	GanttLayoutOptions,
	GanttMutationPolicy,
	GanttRenderers,
	GanttScaleOption,
	GanttScheduleOptions,
	GanttSnapshot,
	GanttTimelineOptions
} from './ganttChart.props.js';
import {
	assertInstant,
	assertRange,
	calcWorkload,
	moveDeps,
	resolveSchedule,
	type ResolvedSchedule
} from './ganttChart.schedule.js';
import type { GanttChartClasses } from './ganttChart.theme.js';
import type {
	GanttAssignment as Assign,
	GanttAssignmentMutationKind as AssignKind,
	GanttAssignmentProposal as AssignProp,
	GanttCalendar as Cal,
	GanttChartApi,
	GanttColumnDefinition as Col,
	GanttDependency as Dep,
	GanttDependencyMutationKind as DepKind,
	GanttInteractionBlockedInfo,
	GanttMutationSource as MutSrc,
	GanttPasteIdRequest,
	GanttRange as Range,
	GanttResolvedTaskNode as Node,
	GanttResource as Res,
	GanttScaleDefinition as ScaleDef,
	GanttSelection as Sel,
	GanttTask as Task,
	GanttTaskMutationKind as TaskKind,
	GanttTaskProposal as TaskProp,
	GanttWorkloadBucket as Bucket,
	GanttZoomLevel as Zoom
} from './ganttChart.types.js';
import {
	applyColEdit,
	changedIds,
	cloneAssign,
	cloneDep,
	cloneSel,
	cloneTask,
	resolveDrop,
	sameSel,
	scaleSnap,
	subtreeIds,
	type DropTarget
} from './ganttChart.view.js';
import { cloneRange } from '$lib/utils/cloneRange.js';

export const EMPTY_GANTT_SELECTION: Sel = Object.freeze({
	kind: null,
	taskId: null,
	dependencyId: null,
	cell: null
});
export const DEFAULT_GANTT_ZOOM_LEVELS: readonly Zoom[] = Object.freeze(
	'hour day week month quarter year'.split(' ') as Zoom[]
);
const BUILT_IN_ZOOMS = new Set(DEFAULT_GANTT_ZOOM_LEVELS);
const HALF_DEF_MS = 7 * 86_400_000;
const ROW_H = { compact: 28, normal: 32, comfortable: 36 } as const;
const EMPTY: readonly never[] = Object.freeze([]);
const READ = Symbol();
const READ_KEYS =
	'rootId timeZone direction messages size density classes loading disabled scheduleOptions timelineOptions layoutOptions interactionOptions mutationPolicy eventHandlers renderers'.split(
		' '
	);

type MutBindings<T extends object, D extends object, A extends object> = {
	tasks: Task<T>[];
	dependencies: Dep<D>[];
	assignments: Assign<A>[];
	expandedTaskIds: string[];
	selection: Sel;
	zoom: Zoom;
	gridWidth: number;
};
type ReadProps<T extends object, D extends object, R extends object, A extends object> = {
	readonly resources: readonly Res<R>[];
	readonly calendars: readonly Cal[];
	readonly timeZone: string;
	readonly direction: 'ltr' | 'rtl';
	readonly messages: GanttMessages;
	readonly size: Sizes;
	readonly density: Density;
	readonly classes: GanttChartClasses;
	readonly rootId: string;
	readonly loading: boolean;
	readonly disabled: boolean;
	readonly scheduleOptions?: GanttScheduleOptions;
	readonly timelineOptions?: GanttTimelineOptions;
	readonly layoutOptions?: GanttLayoutOptions<T, D, R, A>;
	readonly interactionOptions?: GanttInteractionOptions<D>;
	readonly mutationPolicy?: GanttMutationPolicy<T, D, A>;
	readonly eventHandlers?: GanttEventHandlers<T, D>;
	readonly renderers?: GanttRenderers<T, D, R, A>;
};
type ModelBound<T extends object, D extends object, R extends object, A extends object> = {
	readonly tasks: Task<T>[];
	readonly dependencies: Dep<D>[];
	readonly resources: readonly Res<R>[];
	readonly assignments: Assign<A>[];
	readonly calendars: readonly Cal[];
};
type Bound<T extends object, D extends object, R extends object, A extends object> = ModelBound<
	T,
	D,
	R,
	A
> & {
	readonly modelBoundary: ModelBound<T, D, R, A>;
	readonly timeZone: string;
	readonly projectCalendarId?: string;
	readonly selection: Sel;
};
type ClipSnap<T extends object, D extends object, A extends object> = {
	rootTaskId: string;
	tasks: Task<T>[];
	dependencies: Dep<D>[];
	assignments: Assign<A>[];
	sig: string;
	omitted: number;
};
export type GanttTimelineNavigation = {
	fitProject: () => boolean;
	prepareZoom: (anchorDate: Date) => void;
	scrollToDate: (date: Date, options?: { align?: 'start' | 'center' | 'end' }) => boolean;
};
export type GanttRowNavigation = {
	scrollToTask: (taskId: string, options?: { align?: 'start' | 'center' | 'end' }) => boolean;
};

export class GanttChartState<
	T extends object,
	D extends object,
	R extends object,
	A extends object
> implements GanttChartApi<T, D, R, A> {
	declare tasks: Task<T>[];
	declare dependencies: Dep<D>[];
	declare assignments: Assign<A>[];
	declare expandedTaskIds: string[];
	declare selection: Sel;
	declare zoom: Zoom;
	declare gridWidth: number;
	declare readonly rootId: string;
	declare readonly timeZone: string;
	declare readonly direction: 'ltr' | 'rtl';
	declare readonly messages: GanttMessages;
	declare readonly size: Sizes;
	declare readonly density: Density;
	declare readonly classes: GanttChartClasses;
	declare readonly loading: boolean;
	declare readonly disabled: boolean;
	declare readonly scheduleOptions?: GanttScheduleOptions;
	declare readonly timelineOptions?: GanttTimelineOptions;
	declare readonly layoutOptions?: GanttLayoutOptions<T, D, R, A>;
	declare readonly interactionOptions?: GanttInteractionOptions<D>;
	declare readonly mutationPolicy?: GanttMutationPolicy<T, D, A>;
	declare readonly eventHandlers?: GanttEventHandlers<T, D>;
	declare readonly renderers?: GanttRenderers<T, D, R, A>;
	[READ]: ReadProps<T, D, R, A>;
	#visibleRange = $state<Range | null>(null);
	#timelineNav: GanttTimelineNavigation | null = null;
	#rowNav: GanttRowNavigation | null = null;
	#history: GanttChartHistory<T, D, R, A>;
	#clip: ClipSnap<T, D, A> | null = null;
	#copyIndex = 0;
	readonly interaction: GanttChartInteractions<T, D, R, A>;

	constructor(mutable: MutBindings<T, D, A>, read: ReadProps<T, D, R, A>) {
		bind(this, mutable);
		this[READ] = read;
		this.#history = new GanttChartHistory(this, (t, c, d) => this.#restoreSnapshot(t, c, d));
		this.interaction = new GanttChartInteractions(this);
		$effect(() => {
			void [this.tasks, this.dependencies, this.resources, this.assignments, this.calendars];
			untrack(() => this.interaction.reconcileControlledState());
		});
		$effect(() => this.interaction.syncInteractionStatus(this.interaction.active));
		$effect(() => this.interaction.syncSelection(this.selection));
	}

	get projectCalendarId() {
		return this.scheduleOptions?.calendarId;
	}
	get validRange() {
		return this.scheduleOptions?.validRange;
	}
	readonly scales = $derived.by(() =>
		(this.timelineOptions?.scales ?? DEFAULT_GANTT_ZOOM_LEVELS).filter(
			(s): s is ScaleDef => typeof s !== 'string'
		)
	);
	readonly snapDuration = $derived.by(
		() => this.timelineOptions?.snapDuration ?? scaleSnap(this.zoom, this.scales)
	);
	readonly color = useDefaultColor();
	readonly themeVariants = $derived.by(() => ({
		size: this.size,
		density: this.density,
		color: this.color,
		disabled: this.disabled
	}));
	get rowHeight() {
		return this.layoutOptions?.rowHeight ?? ROW_H[this.density];
	}
	get resources() {
		const r = this[READ].resources;
		return r.length ? r : (EMPTY as readonly Res<R>[]);
	}
	get calendars() {
		const c = this[READ].calendars;
		return c.length ? c : (EMPTY as readonly Cal[]);
	}
	readonly display: GanttDisplayOptions = $derived.by(() => {
		const d = this.timelineOptions?.display;
		return {
			criticalPath: d?.criticalPath ?? false,
			baselines: d?.baselines ?? true,
			deadlines: d?.deadlines ?? true,
			constraints: d?.constraints ?? true,
			nonWorkingTime: d?.nonWorkingTime ?? true,
			workload: d?.workload ?? false
		};
	});
	readonly interactions = $derived.by(() => {
		const o = this.interactionOptions;
		return {
			moveTask: o?.moveTask ?? true,
			resizeStart: o?.resizeStart ?? true,
			resizeEnd: o?.resizeEnd ?? true,
			resizeProgress: o?.resizeProgress ?? true,
			reorderRows: o?.reorderRows ?? true,
			indent: o?.indent ?? true,
			outdent: o?.outdent ?? true,
			createRange: o?.createRange ?? true,
			keyboard: o?.keyboard ?? true,
			touch: o?.touch ?? true,
			clipboard: o?.clipboard !== false,
			history: o?.history !== false
		};
	});
	readonly modelBoundary: ModelBound<T, D, R, A> = $derived.by(() => ({
		tasks: this.tasks,
		dependencies: this.dependencies,
		resources: this.resources,
		assignments: this.assignments,
		calendars: this.calendars
	}));
	readonly schedule: ResolvedSchedule<T, D, R, A> = $derived.by(() =>
		resolveSchedule({
			...this.modelBoundary,
			expandedTaskIds: this.expandedTaskIds,
			timeZone: this.timeZone,
			projectCalendarId: this.projectCalendarId,
			autoSchedule: false
		})
	);
	readonly assignmentsByTaskId = $derived.by(() => {
		const map = new Map<string, Assign<A>[]>();
		for (const a of this.assignments)
			(map.get(a.taskId) ?? map.set(a.taskId, []).get(a.taskId)!).push(a);
		return map as ReadonlyMap<string, readonly Assign<A>[]>;
	});
	readonly snapshot: GanttSnapshot<T, D, R, A> = $derived.by(() => ({
		tasks: this.tasks,
		dependencies: this.dependencies,
		resources: this.resources,
		assignments: this.assignments,
		resolvedTasks: this.schedule.analysis.tasks,
		expandedTaskIds: this.expandedTaskIds,
		selection: this.selection,
		zoom: this.zoom,
		visibleRange: this.visibleRange,
		loading: this.loading,
		disabled: this.disabled,
		api: this
	}));

	get visibleRange(): Range {
		if (this.#visibleRange) return cloneRange(this.#visibleRange);
		if (this.validRange) {
			assertRange(this.validRange, 'validRange');
			return cloneRange(this.validRange);
		}
		const pr = this.schedule.analysis.projectRange;
		if (pr) return cloneRange(pr);
		const today = Date.now();
		return { start: new Date(today - HALF_DEF_MS), end: new Date(today + HALF_DEF_MS) };
	}

	readonly enabledZoomLevels: readonly Zoom[] = $derived.by(() => {
		const raw = this.timelineOptions?.scales;
		if (!raw) {
			if (!BUILT_IN_ZOOMS.has(this.zoom)) fail('invalid-zoom-level', `Invalid zoom ${this.zoom}.`);
			return DEFAULT_GANTT_ZOOM_LEVELS;
		}
		const levels = raw.map((s: GanttScaleOption) => (typeof s === 'string' ? s : s.id));
		const custom = new Set(this.scales.map((s) => s.id));
		if (!levels.length || new Set(levels).size !== levels.length)
			fail('invalid-zoom-level', 'zoomLevels must be unique.');
		for (const z of levels)
			if (typeof z !== 'string' || !z || (!BUILT_IN_ZOOMS.has(z) && !custom.has(z)))
				fail('invalid-zoom-level', `Invalid scale ${z}.`);
		if (!levels.includes(this.zoom)) fail('invalid-zoom-level', `zoom not enabled: ${this.zoom}.`);
		return levels;
	});

	fitProject(): boolean {
		this.#assertNav();
		if (this.#timelineNav) return this.#timelineNav.fitProject();
		const pr = this.schedule.analysis.projectRange;
		if (!pr) return false;
		this.setVisibleRange(pr);
		return true;
	}
	zoomIn = (anchor?: Date) => this.#stepZoom(-1, anchor);
	zoomOut = (anchor?: Date) => this.#stepZoom(1, anchor);

	setZoom(zoom: Zoom, anchor?: Date) {
		this.#assertNav();
		if (anchor) assertInstant(anchor, 'anchorDate');
		if (!this.enabledZoomLevels.includes(zoom))
			fail('invalid-zoom-level', `Zoom ${zoom} not enabled.`);
		if (zoom === this.zoom) return;
		const r = this.visibleRange;
		this.#timelineNav?.prepareZoom(anchor ?? new Date((r.start.getTime() + r.end.getTime()) / 2));
		this.zoom = zoom;
		this.eventHandlers?.onZoomChange?.(zoom);
	}

	scrollToDate(date: Date, options?: { align?: 'start' | 'center' | 'end' }): boolean {
		this.#assertNav();
		assertInstant(date, 'date');
		if (this.#timelineNav) return this.#timelineNav.scrollToDate(date, options);
		const r = this.visibleRange;
		const dur = r.end.getTime() - r.start.getTime();
		const a = options?.align ?? 'center';
		const s = date.getTime() - (a === 'start' ? 0 : a === 'end' ? dur : dur / 2);
		this.setVisibleRange({ start: new Date(s), end: new Date(s + dur) });
		return true;
	}

	scrollToTask(taskId: string, options?: { align?: 'start' | 'center' | 'end' }): boolean {
		this.#assertNav();
		const task = this.getResolvedTask(taskId);
		if (!task) return false;
		const didRow = this.#rowNav?.scrollToTask(taskId, options) ?? false;
		if (!task.resolvedStart || !task.resolvedEnd) return didRow;
		const a = options?.align ?? 'center';
		const d =
			a === 'start'
				? task.resolvedStart
				: a === 'end'
					? task.resolvedEnd
					: new Date((task.resolvedStart.getTime() + task.resolvedEnd.getTime()) / 2);
		return this.scrollToDate(d, { align: a }) || didRow;
	}

	getVisibleRange = () => this.visibleRange;

	setVisibleRange(range: Range) {
		assertRange(range, 'visibleRange');
		const vr = this.validRange;
		let next = cloneRange(range);
		if (vr) {
			assertRange(vr, 'validRange');
			const dur = next.end.getTime() - next.start.getTime();
			if (dur >= vr.end.getTime() - vr.start.getTime()) next = cloneRange(vr);
			else if (next.start < vr.start)
				next = { start: new Date(vr.start), end: new Date(vr.start.getTime() + dur) };
			else if (next.end > vr.end)
				next = { start: new Date(vr.end.getTime() - dur), end: new Date(vr.end) };
		}
		const cur = this.visibleRange;
		if (cur.start.getTime() === next.start.getTime() && cur.end.getTime() === next.end.getTime())
			return;
		this.#visibleRange = cloneRange(next);
		const pr = this.schedule.analysis.projectRange;
		this.eventHandlers?.onVisibleRangeChange?.({
			range: cloneRange(next),
			projectRange: pr ? cloneRange(pr) : null,
			zoom: this.zoom,
			timeZone: this.timeZone
		});
	}

	connectTimelineNavigation(nav: GanttTimelineNavigation) {
		this.#timelineNav = nav;
		return () => {
			if (this.#timelineNav === nav) this.#timelineNav = null;
		};
	}
	connectRowNavigation(nav: GanttRowNavigation) {
		this.#rowNav = nav;
		return () => {
			if (this.#rowNav === nav) this.#rowNav = null;
		};
	}

	getTask = (id: string) => this.schedule.model.tasksById.get(id) ?? null;
	getResolvedTask = (id: string) => this.schedule.resolvedTasksById.get(id) ?? null;
	getVisibleTasks = () => this.schedule.visibleTasks;
	getDependency = (id: string) => this.schedule.model.dependenciesById.get(id) ?? null;
	getAssignment = (id: string) => this.schedule.model.assignmentsById.get(id) ?? null;
	getResources = () => this.resources;
	getScheduleAnalysis = () => this.schedule.analysis;
	getWorkload = (range?: Range): readonly Bucket[] => {
		if (!range) return this.schedule.workload;
		assertRange(range, 'range');
		return calcWorkload(this.schedule.model, this.schedule.resolvedTasksById, range);
	};

	expandTask = (id: string) => this.#setExpansion(id, true);
	collapseTask = (id: string) => this.#setExpansion(id, false);
	toggleTask = (id: string) => this.#setExpansion(id, !this.expandedTaskIds.includes(id));
	expandAll() {
		this.#assertNav();
		this.#pubExp(
			this.schedule.analysis.tasks.filter((n) => n.type === 'summary').map((n) => n.taskId)
		);
	}
	collapseAll() {
		this.#assertNav();
		this.#pubExp([]);
	}

	select(s: Sel) {
		this.#assertNav();
		const ok =
			s &&
			typeof s === 'object' &&
			(s.kind === null ||
				(s.kind === 'task' && !!this.getTask(s.taskId)) ||
				(s.kind === 'dependency' && !!this.getDependency(s.dependencyId)) ||
				(s.kind === 'cell' &&
					!!this.getTask(s.taskId) &&
					s.cell.taskId === s.taskId &&
					s.cell.columnId.length > 0));
		if (!ok) fail('invalid-selection', 'Unknown selection.');
		if (sameSel(s, this.selection)) return;
		this.selection = s;
		this.eventHandlers?.onSelectionChange?.(s);
	}
	clearSelection = () => this.select(EMPTY_GANTT_SELECTION);

	/* ── Public & Internal Mutations ─────────────────────────────────────── */

	addTask = (task: Task<T>) => {
		this.#assertEnabled();
		const next = cloneTask(task);
		this.#reqOk(
			this.#commit({
				mode: 'task',
				source: 'api',
				tasks: [...this.tasks, next],
				taskKind: 'add',
				focusId: next.id,
				title: next.title
			}),
			'addTask'
		);
	};
	updateTask = (task: Task<T>) =>
		this.#reqOk(this.updateTaskWithKind(task, 'update', 'api'), 'updateTask');
	removeTask = (id: string) => this.#reqOk(this.#removeTask(id, 'api'), 'removeTask');
	addDependency = (d: Dep<D>) => this.#reqOk(this.addDependencyInternal(d, 'api'), 'addDependency');
	updateDependency = (d: Dep<D>) =>
		this.#mutDep(
			'update',
			d.id,
			'api',
			() => replaceById(this.dependencies, cloneDep(d)),
			true,
			'updateDependency'
		);
	removeDependency = (id: string) =>
		this.#mutDep(
			'remove',
			id,
			'api',
			() => this.dependencies.filter((d) => d.id !== id),
			true,
			'removeDependency'
		);
	addAssignment = (a: Assign<A>) =>
		this.#mutAssign(
			'add',
			a.id,
			() => [...this.assignments, cloneAssign(a)],
			false,
			'addAssignment'
		);
	updateAssignment = (a: Assign<A>) =>
		this.#mutAssign(
			'update',
			a.id,
			() => replaceById(this.assignments, cloneAssign(a)),
			true,
			'updateAssignment'
		);
	removeAssignment = (id: string) =>
		this.#mutAssign(
			'remove',
			id,
			() => this.assignments.filter((a) => a.id !== id),
			true,
			'removeAssignment'
		);

	addDependencyInternal = (d: Dep<D>, src: MutSrc) =>
		this.#mutDep('add', d.id, src, () => [...this.dependencies, cloneDep(d)], false);
	updateDependencyFromInline = (d: Dep<D>) =>
		this.#mutDep('update', d.id, 'inline-edit', () => replaceById(this.dependencies, cloneDep(d)));

	updateTaskWithKind(
		task: Task<T>,
		kind: Exclude<TaskKind, 'add' | 'remove' | 'paste'>,
		source: MutSrc,
		expectedTasks: readonly Task<T>[] = this.tasks
	): boolean {
		this.#assertEnabled();
		if (expectedTasks !== this.tasks) fail('stale-transaction', 'Task collection changed.');
		const prev = this.#writableTask(task.id);
		const next = cloneTask(task);
		return this.#commit({
			mode: 'task',
			source,
			tasks: replaceById(expectedTasks, next),
			taskKind: kind,
			focusId: next.id,
			prevTask: prev,
			expectedTasks,
			title: next.title
		});
	}

	removeTaskFromKeyboard = (id: string) => {
		if (!this.interactions.keyboard) return false;
		const ok = this.#removeTask(id, 'keyboard');
		if (ok && this.selection.kind !== null) this.clearSelection();
		return ok;
	};
	removeDependencyFromKeyboard = (id: string) => {
		if (!this.interactions.keyboard) return false;
		const ok = this.#mutDep('remove', id, 'keyboard', () =>
			this.dependencies.filter((d) => d.id !== id)
		);
		if (ok && this.selection.kind === 'dependency') this.clearSelection();
		return ok;
	};
	updateTaskFromColumn = (node: Node<T>, col: Col<T, D, R, A>, val: unknown) =>
		this.updateTaskWithKind(
			applyColEdit(
				col,
				{
					node,
					dependencies: this.dependencies,
					resources: this.resources,
					assignments: this.assignments
				},
				val
			),
			'update',
			'inline-edit'
		);

	reorderTask(
		target: DropTarget,
		source: Extract<MutSrc, 'pointer' | 'keyboard'> = 'pointer'
	): boolean {
		if (!this.interactions.reorderRows) return false;
		this.#assertEnabled();
		const byId = this.schedule.model.tasksById;
		const prev = this.#writableTask(target.taskId);
		this.#req(byId, target.targetTaskId, 'task');
		const prop = resolveDrop(target, this.schedule.resolvedTasksById);
		if (!prop) return false;
		const task = { ...cloneTask(prev), parentId: prop.parentId ?? undefined };
		const ordered = this.schedule.model.taskHierarchy.nodes.map((n) =>
			this.#req(byId, n.id, 'task')
		);
		const movedIds = subtreeIds(target.taskId, ordered);
		const moved = ordered
			.filter((t) => movedIds.has(t.id))
			.map((t) => (t.id === task.id ? task : t));
		const rest = ordered.filter((t) => !movedIds.has(t.id));
		let idx = rest.findIndex((t) => t.id === target.targetTaskId);
		if (prop.parentId === target.targetTaskId) idx += 1;
		else if (target.position === 'after') {
			const sub = subtreeIds(target.targetTaskId, rest);
			for (idx += 1; idx < rest.length && sub.has(rest[idx].id); idx++);
		}
		rest.splice(idx, 0, ...moved);
		return this.#commit({
			mode: 'task',
			source,
			tasks: rest,
			taskKind: 'reorder',
			focusId: task.id,
			prevTask: prev,
			title: task.title
		});
	}

	indentTask(taskId: string, prevTaskId: string | null, source: MutSrc = 'keyboard'): boolean {
		if (!this.interactions.indent || !prevTaskId) return false;
		this.#assertEnabled();
		const prev = this.#writableTask(taskId);
		const parent = this.#req(this.schedule.model.tasksById, prevTaskId, 'task');
		if ((prev.parentId ?? null) !== (parent.parentId ?? null) || parent.type !== 'summary')
			return false;
		return this.#reparent(prev, parent.id, 'indent', source);
	}

	outdentTask(taskId: string, source: MutSrc = 'keyboard'): boolean {
		if (!this.interactions.outdent) return false;
		this.#assertEnabled();
		const prev = this.#writableTask(taskId);
		if (!prev.parentId) return false;
		return this.#reparent(
			prev,
			this.#req(this.schedule.model.tasksById, prev.parentId, 'task').parentId,
			'outdent',
			source
		);
	}

	blockInteraction = (info: GanttInteractionBlockedInfo) =>
		this.eventHandlers?.onInteractionBlocked?.(info);

	copySelection(): boolean {
		const sel = this.selection;
		if (
			!this.interactions.clipboard ||
			this.disabled ||
			(sel.kind !== 'task' && sel.kind !== 'cell')
		)
			return false;
		const root =
			this.schedule.model.tasksById.get(sel.taskId) ??
			fail('clipboard-invalid', 'Selected task missing.');
		const ids = subtreeIds(root.id, this.tasks);
		const tasks = this.tasks.filter((t) => ids.has(t.id)).map(cloneTask);
		const dependencies = this.dependencies
			.filter((d) => ids.has(d.fromTaskId) && ids.has(d.toTaskId))
			.map(cloneDep);
		const assignments = this.assignments.filter((a) => ids.has(a.taskId)).map(cloneAssign);
		const omitted = this.dependencies.filter(
			(d) => ids.has(d.fromTaskId) !== ids.has(d.toTaskId)
		).length;
		this.#clip = {
			rootTaskId: root.id,
			tasks,
			dependencies,
			assignments,
			sig: getModelSignature({ tasks, dependencies, assignments, selection: sel }),
			omitted
		};
		this.#copyIndex = 0;
		this.interaction.announce(this.messages.ganttChartCopiedTask(root.title, omitted));
		return true;
	}

	paste(): boolean {
		if (!this.interactions.clipboard) fail('clipboard-invalid', 'Clipboard disabled.');
		this.#assertEnabled();
		const s = this.#clip ?? fail('clipboard-invalid', 'Clipboard is empty.');
		this.#assertClipCurrent(s);
		const opt = this.interactionOptions?.clipboard;
		const getId =
			(opt === false ? undefined : opt?.getId) ??
			fail('clipboard-invalid', 'Pasting requires getPasteId.');
		const copyIndex = this.#copyIndex + 1;
		const [tMap, dMap, aMap] = [
			mapPasteIds('task', s.tasks, this.tasks, copyIndex, getId),
			mapPasteIds('dependency', s.dependencies, this.dependencies, copyIndex, getId),
			mapPasteIds('assignment', s.assignments, this.assignments, copyIndex, getId)
		];
		this.#assertClipCurrent(s);
		const rootTaskId = tMap.get(s.rootTaskId)!;
		const pTasks = s.tasks.map((t) => ({
			...cloneTask(t),
			id: tMap.get(t.id)!,
			parentId: t.id === s.rootTaskId || !t.parentId ? undefined : tMap.get(t.parentId)!
		}));
		const pDeps = s.dependencies.map((d) => ({
			...cloneDep(d),
			id: dMap.get(d.id)!,
			fromTaskId: tMap.get(d.fromTaskId)!,
			toTaskId: tMap.get(d.toTaskId)!
		}));
		const pAssigns = s.assignments.map((a) => ({
			...cloneAssign(a),
			id: aMap.get(a.id)!,
			taskId: tMap.get(a.taskId)!
		}));
		const root =
			pTasks.find((t) => t.id === rootTaskId) ??
			fail('clipboard-invalid', 'Pasted subtree lost root.');
		const ok = this.#commit({
			mode: 'model',
			source: 'clipboard',
			tasks: [...this.tasks, ...pTasks],
			dependencies: [...this.dependencies, ...pDeps],
			assignments: [...this.assignments, ...pAssigns],
			selection: { kind: 'task', taskId: rootTaskId, dependencyId: null, cell: null },
			title: root.title,
			taskKind: 'paste',
			depKind: pDeps.length ? 'add' : undefined,
			assignKind: pAssigns.length ? 'add' : undefined
		});
		if (ok) this.#copyIndex = copyIndex;
		return ok;
	}

	undo = () => this.#history.undo();
	redo = () => this.#history.redo();
	canUndo = () => this.#history.canUndo();
	canRedo = () => this.#history.canRedo();
	cancelInteraction = () => {
		if (!this.interaction.cancelKeyboardMode()) this.interaction.cancel(true);
	};

	/* ── Internal Commit & Helpers ───────────────────────────────────────── */

	#reparent(
		prev: Task<T>,
		parentId: string | undefined,
		taskKind: 'indent' | 'outdent',
		source: MutSrc
	) {
		const task = { ...cloneTask(prev), parentId };
		return this.#commit({
			mode: 'task',
			source,
			tasks: replaceById(this.tasks, task),
			taskKind,
			focusId: task.id,
			prevTask: prev,
			title: task.title
		});
	}
	#removeTask(taskId: string, source: MutSrc): boolean {
		this.#assertEnabled();
		const prev = this.#writableTask(taskId);
		const rm = subtreeIds(taskId, this.tasks);
		return this.#commit({
			mode: 'model',
			source,
			tasks: this.tasks.filter((t) => !rm.has(t.id)),
			dependencies: this.dependencies.filter((d) => !rm.has(d.fromTaskId) && !rm.has(d.toTaskId)),
			assignments: this.assignments.filter((a) => !rm.has(a.taskId)),
			selection: this.selection,
			title: prev.title,
			taskKind: 'remove',
			depKind: 'remove',
			assignKind: 'remove'
		});
	}
	#mutDep(
		depKind: DepKind,
		focusId: string,
		source: MutSrc,
		build: () => Dep<D>[],
		checkWritable = true,
		reqName?: string
	) {
		this.#assertEnabled();
		if (checkWritable)
			this.#assertWritable(
				this.#req(this.schedule.model.dependenciesById, focusId, 'dependency'),
				'dependency'
			);
		const ok = this.#commit({
			mode: 'dependency',
			source,
			dependencies: build(),
			depKind,
			focusId,
			title: focusId
		});
		if (reqName) this.#reqOk(ok, reqName);
		return ok;
	}
	#mutAssign(
		assignKind: AssignKind,
		focusId: string,
		build: () => Assign<A>[],
		check = true,
		reqName?: string
	) {
		this.#assertEnabled();
		if (check) this.#req(this.schedule.model.assignmentsById, focusId, 'assignment');
		const ok = this.#commit({
			mode: 'assignment',
			source: 'api',
			assignments: build(),
			assignKind,
			focusId,
			title: focusId
		});
		if (reqName) this.#reqOk(ok, reqName);
		return ok;
	}
	#restoreSnapshot(
		target: GanttModelSnapshot<T, D, A>,
		commit: GanttModelCommit<T, D, A>,
		direction: GanttHistoryDirection
	): boolean {
		this.#assertEnabled();
		return this.#commit({
			mode: 'model',
			source: 'history',
			tasks: [...target.tasks],
			dependencies: [...target.dependencies],
			assignments: [...target.assignments],
			selection: target.selection,
			title: commit.title,
			taskKind: direction === 'redo' && commit.taskKind === 'paste' ? 'paste' : undefined,
			depKind: commit.dependencyKind,
			assignKind: commit.assignmentKind,
			historyDirection: direction
		});
	}

	#commit(o: {
		mode: 'task' | 'dependency' | 'assignment' | 'model';
		source: MutSrc;
		tasks?: readonly Task<T>[];
		dependencies?: readonly Dep<D>[];
		assignments?: readonly Assign<A>[];
		selection?: Sel;
		title: string;
		focusId?: string;
		taskKind?: TaskKind;
		depKind?: DepKind;
		assignKind?: AssignKind;
		prevTask?: Task<T>;
		expectedTasks?: readonly Task<T>[];
		historyDirection?: GanttHistoryDirection;
	}): boolean {
		const b: Bound<T, D, R, A> = {
			...this.modelBoundary,
			modelBoundary: this.modelBoundary,
			timeZone: this.timeZone,
			projectCalendarId: this.projectCalendarId,
			selection: this.selection
		};
		if (o.expectedTasks && o.expectedTasks !== this.tasks)
			fail('stale-transaction', 'Task collection changed.');
		const isModel = o.mode === 'model';
		const propMode = this.scheduleOptions?.propagation;
		const auto = o.source !== 'history' && propMode === 'auto';
		const copyList = <V>(arr: readonly V[], fn: (v: V) => V) => (isModel ? arr.map(fn) : [...arr]);
		let tasks = copyList(o.tasks ?? b.tasks, cloneTask);
		let deps = copyList(o.dependencies ?? b.dependencies, cloneDep);
		let assigns = copyList(o.assignments ?? b.assignments, cloneAssign);

		const resolveNow = (focusTask?: Task<T> | null) => {
			if (
				o.mode === 'task' &&
				!auto &&
				propMode === 'move-successors' &&
				o.taskKind === 'move' &&
				o.prevTask?.start &&
				focusTask?.start
			) {
				const moved = moveDeps(
					this.#resolve(tasks, deps, assigns, false).model,
					focusTask.id,
					focusTask.start.getTime() - o.prevTask.start.getTime()
				);
				return {
					...this.#resolve(moved.tasks, deps, assigns, false, moved.violations),
					autoScheduledTaskIds: moved.changedTaskIds
				};
			}
			return this.#resolve(tasks, deps, assigns, auto);
		};

		let schedule: ResolvedSchedule<T, D, R, A> | null =
			o.mode === 'dependency'
				? null
				: resolveNow(o.focusId ? tasks.find((t) => t.id === o.focusId) : null);
		if (isModel) tasks = schedule!.model.tasks.map(cloneTask);

		const policy = this.mutationPolicy;
		const idsFor = <V extends { id: string }>(
			m: 'task' | 'dependency' | 'assignment',
			prev: readonly V[],
			cur: readonly V[]
		) => (o.mode === m ? [o.focusId!] : isModel ? changedIds(prev, cur) : []);

		const findId = <V extends { id: string }>(arr: readonly V[], id: string) =>
			arr.find((r) => r.id === id) ?? null;

		for (const id of idsFor('task', b.tasks, tasks)) {
			const prev = findId(b.tasks, id);
			let cur = findId(tasks, id);
			if (isModel && prev && o.source !== 'history') this.#assertWritable(prev, 'task');
			const kind = resolveKind(isModel, o.taskKind, prev, cur) as TaskKind;
			if (
				!this.#runPolicy(
					policy?.task,
					b,
					this.#taskProp(kind, o.source, prev, cur, schedule!),
					cur?.id,
					'Task',
					(dec) => {
						cur = cloneTask(dec);
						tasks = replaceById(tasks, cur);
						schedule = wrapAdj(() => resolveNow(cur));
						if (isModel) tasks = schedule.model.tasks.map(cloneTask);
						return this.#taskProp(
							kind,
							o.source,
							prev,
							isModel ? (findId(tasks, id) ?? cur) : cur,
							schedule
						);
					}
				)
			)
				return false;
		}
		for (const id of idsFor('dependency', b.dependencies, deps)) {
			const prev = findId(b.dependencies, id);
			let cur = findId(deps, id);
			if (isModel && prev && o.source !== 'history') this.#assertWritable(prev, 'dependency');
			const kind = resolveKind(isModel, o.depKind, prev, cur) as DepKind;
			if (
				!this.#runPolicy(
					policy?.dependency,
					b,
					{ kind, source: o.source, previousDependency: prev, dependency: cur },
					cur?.id,
					'Dependency',
					(dec) => {
						cur = cloneDep(dec);
						deps = replaceById(deps, cur);
						if (isModel) {
							schedule = wrapAdj(() => this.#resolve(tasks, deps, assigns, auto));
							tasks = schedule.model.tasks.map(cloneTask);
						}
						return { kind, source: o.source, previousDependency: prev, dependency: cur };
					}
				)
			)
				return false;
		}
		if (o.mode === 'dependency')
			schedule = wrapAdj(() => this.#resolve(b.tasks, deps, assigns, auto));
		for (const id of idsFor('assignment', b.assignments, assigns)) {
			const prev = findId(b.assignments, id);
			let cur = findId(assigns, id);
			const kind = resolveKind(isModel, o.assignKind, prev, cur) as AssignKind;
			const mkP = (a: Assign<A> | null): AssignProp<A> => ({
				kind,
				source: o.source,
				previousAssignment: prev,
				assignment: a
			});
			if (o.source !== 'history') this.#assertAssignWritable(mkP(cur));
			if (
				!this.#runPolicy(policy?.assignment, b, mkP(cur), cur?.id, 'Assignment', (dec) => {
					cur = cloneAssign(dec);
					assigns = replaceById(assigns, cur);
					schedule = isModel
						? wrapAdj(() => this.#resolve(tasks, deps, assigns, auto))
						: this.#resolve(b.tasks, b.dependencies, assigns);
					const p = mkP(cur);
					if (o.source !== 'history') this.#assertAssignWritable(p);
					return p;
				})
			)
				return false;
		}
		if (isModel) tasks = schedule!.model.tasks.map(cloneTask);
		this.#assertBoundary(b);

		const [hasT, hasD, hasA] = [
			o.mode !== 'assignment',
			o.mode === 'dependency' || isModel,
			o.mode === 'assignment' || isModel
		];
		const cTasks = !hasT ? b.tasks : copyList(isModel ? tasks : schedule!.model.tasks, cloneTask);
		const cDeps = !hasD ? b.dependencies : copyList(deps, cloneDep);
		const cAssigns = !hasA ? b.assignments : copyList(assigns, cloneAssign);
		const nextSel = isModel ? normalizeSel(o.selection ?? b.selection, cTasks, cDeps) : null;

		if (hasT) this.tasks = cTasks;
		if (hasD) this.dependencies = cDeps;
		if (hasA) this.assignments = cAssigns;
		if (nextSel) this.selection = nextSel;

		let [reverted, used] = [false, false];
		const revHook: { run?: () => void } = {};
		const isCurrent = () =>
			(!hasT || this.tasks === cTasks) &&
			(!hasD || this.dependencies === cDeps) &&
			(!hasA || this.assignments === cAssigns);
		const revert = () => {
			if (used) fail('revert-used', 'Revert already used.');
			if (!isCurrent()) fail('stale-transaction', 'Cannot revert.');
			used = reverted = true;
			if (hasT) this.tasks = b.tasks;
			if (hasD) this.dependencies = b.dependencies;
			if (hasA) this.assignments = b.assignments;
			if (nextSel) {
				this.selection = b.selection;
				this.eventHandlers?.onSelectionChange?.(b.selection);
			}
			revHook.run?.();
		};

		if (nextSel && !sameSel(b.selection, nextSel)) this.eventHandlers?.onSelectionChange?.(nextSel);
		const autoIds = schedule?.autoScheduledTaskIds ?? [];
		const viols = schedule?.analysis.violations ?? [];
		const tIds = isModel
			? changedIds(b.tasks, cTasks)
			: o.mode === 'task'
				? [...new Set([o.focusId!, ...(o.prevTask ? [o.prevTask.id] : []), ...autoIds])]
				: autoIds;
		const dIds = idsFor('dependency', b.dependencies, cDeps);
		const aIds = idsFor('assignment', b.assignments, cAssigns);
		const kindFor = <V extends { id: string }, K extends string>(
			m: 'dependency' | 'assignment',
			prev: readonly V[],
			cur: readonly V[],
			ids: readonly string[],
			explicit: K | undefined
		) =>
			(isModel
				? aggregateKind(prev, cur, ids, explicit)
				: o.mode === m
					? explicit!
					: null) as K | null;
		const tKind = isModel
			? aggregateKind(b.tasks, cTasks, tIds, o.taskKind)
			: o.mode === 'task'
				? o.taskKind!
				: autoIds.length
					? ('schedule' as const)
					: null;
		const dKind = kindFor('dependency', b.dependencies, cDeps, dIds, o.depKind);
		const aKind = kindFor('assignment', b.assignments, cAssigns, aIds, o.assignKind);

		if (tKind && (o.mode === 'task' || tIds.length)) {
			policy?.task?.onTasksChange?.({
				kind: tKind,
				source: o.source,
				previousTasks: b.tasks,
				tasks: cTasks,
				affectedTaskIds: isModel ? [...new Set([...tIds, ...autoIds])] : tIds,
				violations: viols,
				revert
			});
			if (reverted) return !isModel;
		}
		if (dKind && (o.mode === 'dependency' || dIds.length)) {
			policy?.dependency?.onDependenciesChange?.({
				kind: dKind,
				source: o.source,
				previousDependencies: b.dependencies,
				dependencies: cDeps,
				affectedDependencyIds: dIds,
				revert
			});
			if (reverted) return !isModel;
		}
		if (aKind && (o.mode === 'assignment' || aIds.length)) {
			policy?.assignment?.onAssignmentsChange?.({
				kind: aKind,
				source: o.source,
				previousAssignments: b.assignments,
				assignments: cAssigns,
				affectedAssignmentIds: aIds,
				revert
			});
			if (reverted) return !isModel;
		}
		if (o.mode === 'task' || o.mode === 'dependency' || (isModel && (tIds.length || dIds.length)))
			this.eventHandlers?.onScheduleViolations?.({
				violations: viols,
				source:
					o.mode === 'dependency' || (isModel && dIds.length) ? 'dependency-change' : 'task-change'
			});
		if (isCurrent()) {
			const commit: GanttModelCommit<T, D, A> = {
				before: b,
				after: {
					tasks: this.tasks,
					dependencies: this.dependencies,
					assignments: this.assignments,
					selection: cloneSel(this.selection)
				},
				source: o.source,
				title: o.title,
				...(tKind ? { taskKind: tKind } : {}),
				...(dKind ? { dependencyKind: dKind } : {}),
				...(aKind ? { assignmentKind: aKind } : {}),
				...(o.historyDirection ? { historyDirection: o.historyDirection } : {})
			};
			const forget = this.#history.record(commit);
			this.interaction.announceCommit(commit);
			revHook.run = () => {
				forget?.();
				this.interaction.announceRevert(commit.title);
			};
		}
		return true;
	}

	#runPolicy<TRec extends { id: string }, TProp>(
		policy:
			| { validate?: (p: TProp) => boolean; resolve?: (p: TProp) => boolean | TRec | void }
			| undefined,
		b: Bound<T, D, R, A>,
		prop: TProp,
		expectedId: string | undefined,
		label: 'Task' | 'Dependency' | 'Assignment',
		apply: (dec: TRec) => TProp
	): boolean {
		if (policy?.validate?.(prop) === false) return false;
		this.#assertBoundary(b);
		const dec = policy?.resolve?.(prop);
		this.#assertBoundary(b);
		if (dec === false) return false;
		if (dec && typeof dec === 'object') {
			if (!expectedId || dec.id !== expectedId)
				fail('invalid-adjustment', `${label} adjustment must preserve id.`);
			if (policy?.validate?.(apply(dec)) === false)
				fail('invalid-adjustment', `on${label}Update rejected.`);
			this.#assertBoundary(b);
		}
		return true;
	}

	#taskProp = (
		kind: TaskKind,
		source: MutSrc,
		previousTask: Task<T> | null,
		task: Task<T> | null,
		schedule: Pick<ResolvedSchedule<T, D, R, A>, 'model' | 'autoScheduledTaskIds'>
	) =>
		({
			kind,
			source,
			previousTask: kind === 'add' || kind === 'paste' ? null : previousTask!,
			task: kind === 'remove' ? null : task!,
			propagatedTasks: schedule.autoScheduledTaskIds
				.map((id) => schedule.model.tasksById.get(id))
				.filter((t): t is Task<T> => !!t)
		}) as TaskProp<T>;

	#resolve = (
		tasks: readonly Task<T>[],
		dependencies: readonly Dep<D>[],
		assignments: readonly Assign<A>[] = this.assignments,
		autoSchedule = this.scheduleOptions?.propagation === 'auto',
		schedulingViolations: ResolvedSchedule<T, D, R, A>['analysis']['violations'] = []
	) =>
		resolveSchedule({
			tasks,
			dependencies,
			resources: this.resources,
			assignments,
			calendars: this.calendars,
			projectCalendarId: this.projectCalendarId,
			timeZone: this.timeZone,
			expandedTaskIds: this.expandedTaskIds.filter((id) =>
				tasks.some((t) => t.id === id && t.type === 'summary')
			),
			autoSchedule,
			schedulingViolations
		});

	#stepZoom(dir: -1 | 1, anchor?: Date): boolean {
		if (anchor) assertInstant(anchor, 'anchorDate');
		this.#assertNav();
		const next = this.enabledZoomLevels[this.enabledZoomLevels.indexOf(this.zoom) + dir];
		if (!next) return false;
		this.setZoom(next, anchor);
		return true;
	}
	#setExpansion(id: string, expand: boolean) {
		this.#assertNav();
		if (this.getResolvedTask(id)?.type !== 'summary')
			fail('invalid-operation', `Task ${id} is not a summary.`);
		if (this.expandedTaskIds.includes(id) !== expand)
			this.#pubExp(
				expand ? [...this.expandedTaskIds, id] : this.expandedTaskIds.filter((x) => x !== id)
			);
	}
	#pubExp(ids: string[]) {
		this.expandedTaskIds = ids;
		this.eventHandlers?.onExpansionChange?.(ids);
	}
	#assertNav() {
		if (this.disabled) fail('disabled', 'GanttChart is disabled.');
	}
	#assertEnabled() {
		this.#assertNav();
		if (this.loading) fail('invalid-operation', 'GanttChart is loading.');
	}
	#assertBoundary(b: Bound<T, D, R, A>) {
		if (
			b.modelBoundary !== this.modelBoundary ||
			b.timeZone !== this.timeZone ||
			b.projectCalendarId !== this.projectCalendarId
		)
			fail('stale-transaction', 'Model changed during mutation.');
	}
	#assertClipCurrent(s: ClipSnap<T, D, A>) {
		const [tIds, dIds, aIds] = [
			new Set(s.tasks.map((t) => t.id)),
			new Set(s.dependencies.map((d) => d.id)),
			new Set(s.assignments.map((a) => a.id))
		];
		if (
			getModelSignature({
				tasks: this.tasks.filter((t) => tIds.has(t.id)),
				dependencies: this.dependencies.filter((d) => dIds.has(d.id)),
				assignments: this.assignments.filter((a) => aIds.has(a.id)),
				selection: this.selection
			}) !== s.sig
		)
			fail('stale-transaction', 'Copied subtree changed after copy.');
	}
	#reqOk(ok: boolean, method: string) {
		if (!ok) fail('rejected', `${method} rejected.`);
	}
	#req = <V>(map: ReadonlyMap<string, V>, id: string, kind: string): V =>
		map.get(id) ?? fail('invalid-operation', `Unknown ${kind} ${id}.`);
	#writableTask(id: string) {
		const t = this.#req(this.schedule.model.tasksById, id, 'task');
		this.#assertWritable(t, 'task');
		return t;
	}
	#assertWritable(rec: { id: string; readOnly?: boolean }, kind: 'task' | 'dependency') {
		if (rec.readOnly) fail('read-only', `${kind} ${rec.id} is read-only.`);
	}
	#assertAssignWritable(p: AssignProp<A>) {
		const { resourcesById, tasksById } = this.schedule.model;
		for (const a of [p.previousAssignment, p.assignment]) {
			if (!a) continue;
			if (resourcesById.get(a.resourceId)?.readOnly) fail('read-only', 'Resource is read-only.');
			if (tasksById.get(a.taskId)?.readOnly) fail('read-only', 'Task is read-only.');
		}
	}
}

for (const k of READ_KEYS)
	Object.defineProperty(GanttChartState.prototype, k, {
		get(this: Record<symbol, Record<string, unknown>>) {
			return this[READ][k];
		}
	});

const resolveKind = <K extends string>(
	isModel: boolean,
	explicit: K | undefined,
	prev: unknown,
	cur: unknown
) =>
	!isModel
		? explicit!
		: !prev && cur
			? explicit === 'paste'
				? explicit
				: 'add'
			: prev && !cur
				? 'remove'
				: 'update';
function wrapAdj<V>(fn: () => V): V {
	try {
		return fn();
	} catch (e) {
		if (!(e instanceof GanttChartError)) throw e;
		return fail('invalid-adjustment', 'Consumer adjustment invalid.');
	}
}
function aggregateKind<V extends { id: string }, K extends string>(
	before: readonly V[],
	after: readonly V[],
	ids: readonly string[],
	preferred: K | undefined
): K | 'add' | 'update' | 'remove' | null {
	if (!ids.length) return null;
	const [bIds, aIds] = [new Set(before.map((r) => r.id)), new Set(after.map((r) => r.id))];
	return (
		ids.every((id) => !bIds.has(id) && aIds.has(id))
			? preferred === 'paste'
				? preferred
				: 'add'
			: ids.every((id) => bIds.has(id) && !aIds.has(id))
				? 'remove'
				: 'update'
	) as K | 'add' | 'update' | 'remove';
}
const normalizeSel = <T extends object, D extends object>(
	s: Sel,
	tasks: readonly Task<T>[],
	deps: readonly Dep<D>[]
): Sel =>
	(s.kind === 'task' && tasks.some((t) => t.id === s.taskId)) ||
	(s.kind === 'dependency' && deps.some((d) => d.id === s.dependencyId)) ||
	(s.kind === 'cell' && tasks.some((t) => t.id === s.taskId) && s.cell.taskId === s.taskId)
		? cloneSel(s)
		: EMPTY_GANTT_SELECTION;
function replaceById<V extends { id: string }>(records: readonly V[], record: V): V[] {
	const idx = records.findIndex((r) => r.id === record.id);
	if (idx < 0) fail('invalid-operation', `Unknown record ${record.id}.`);
	const next = [...records];
	next[idx] = record;
	return next;
}
function mapPasteIds<R extends { id: string }>(
	kind: GanttPasteIdRequest['kind'],
	src: readonly R[],
	existing: readonly R[],
	copyIndex: number,
	getId: (req: GanttPasteIdRequest) => string
): ReadonlyMap<string, string> {
	const used = new Set(existing.map((r) => r.id));
	const map = new Map<string, string>();
	for (const item of src) {
		const id = getId({ kind, sourceId: item.id, copyIndex });
		if (typeof id !== 'string' || !id || used.has(id))
			fail('clipboard-invalid', 'Invalid paste ID.');
		used.add(id);
		map.set(item.id, id);
	}
	return map;
}
