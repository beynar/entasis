import type { CivilDateOnly, CivilWeekday } from '$lib/scheduling/civilDate.js';
import type { ScheduleRange } from '$lib/scheduling/scheduleRange.js';
import type { ScheduleScrollMode } from '$lib/scheduling/scheduleViewport.js';
import type { Colors } from '$lib/types/theme.js';
import type { PointerDragActivation } from '$lib/utils/pointerDrag.js';

type Empty = Record<never, never>;

export type GanttColor = Colors | (string & {});
export type GanttDateOnly = CivilDateOnly;
export type GanttWeekday = CivilWeekday;
export type GanttRange = ScheduleRange;
export type GanttScrollMode = ScheduleScrollMode;

type CustomFields<F extends object, K extends PropertyKey> = F extends unknown
	? string extends keyof F
		? never
		: Extract<keyof F, K> extends never
			? F
			: never
	: never;

export type GanttLagUnit = 'minute' | 'hour' | 'day' | 'week';
export type GanttLag = Readonly<{ value: number; unit: GanttLagUnit }>;
export type GanttDuration = Readonly<{ value: number; unit: GanttLagUnit }>;

export type GanttConstraint =
	| Readonly<{ type: 'as-soon-as-possible' }>
	| Readonly<{
			type:
				| 'start-no-earlier-than'
				| 'start-no-later-than'
				| 'finish-no-earlier-than'
				| 'finish-no-later-than'
				| 'must-start-on'
				| 'must-finish-on';
			date: Date;
	  }>;

export type GanttTaskSegment = Readonly<{ start: Date; end: Date }>;
export type GanttTaskBaseline = Readonly<{ start: Date; end: Date }>;

type TaskBase = {
	id: string;
	title: string;
	parentId?: string;
	progress?: number;
	expectedProgress?: number;
	color?: GanttColor;
	readOnly?: boolean;
	draggable?: boolean;
	resizable?: boolean;
	progressEditable?: boolean;
	dependencyEditable?: boolean;
	calendarId?: string;
	resourceIds?: string[];
	priority?: number;
	notes?: string;
	baseline?: GanttTaskBaseline;
	deadline?: Date;
	constraint?: GanttConstraint;
};

type TaskShape =
	| { type?: 'task'; start: Date; end: Date; segments?: GanttTaskSegment[] }
	| { type?: 'task'; start?: never; end?: never; segments?: never }
	| { type: 'summary'; start?: never; end?: never; segments?: never }
	| { type: 'milestone'; start: Date; end: Date; segments?: never };

export type GanttTask<T extends object = Empty> = CustomFields<
	T,
	keyof TaskBase | 'type' | 'start' | 'end' | 'segments'
> &
	TaskBase &
	TaskShape;

type DepBase = {
	id: string;
	fromTaskId: string;
	toTaskId: string;
	type: 'finish-start' | 'start-start' | 'finish-finish' | 'start-finish';
	lag?: GanttLag;
	readOnly?: boolean;
};

export type GanttDependency<D extends object = Empty> = CustomFields<D, keyof DepBase> & DepBase;
export type GanttDependencyEndpoint = 'start' | 'end';

/** Owned pointer intent passed to the consumer materialization boundary. */
export type GanttDependencyCreationRequest = Readonly<{
	fromTaskId: string;
	fromEndpoint: GanttDependencyEndpoint;
	toTaskId: string;
	toEndpoint: GanttDependencyEndpoint;
	type: DepBase['type'];
}>;

type ResBase = {
	id: string;
	title: string;
	parentId?: string;
	color?: GanttColor;
	capacity?: number;
	calendarId?: string;
	readOnly?: boolean;
};

export type GanttResource<R extends object = Empty> = CustomFields<R, keyof ResBase> & ResBase;

type AssignBase = { id: string; taskId: string; resourceId: string; units: number };
export type GanttAssignment<A extends object = Empty> = CustomFields<A, keyof AssignBase> &
	AssignBase;

export type GanttWorkingInterval = Readonly<{
	/** Canonical same-day wall time, `HH:mm`. */
	start: string;
	/** Canonical same-day wall time, `HH:mm`; `24:00` is allowed only here. */
	end: string;
}>;

export type GanttCalendarException =
	| Readonly<{ date: GanttDateOnly; type: 'non-working' }>
	| Readonly<{
			date: GanttDateOnly;
			type: 'working';
			intervals: readonly [GanttWorkingInterval, ...GanttWorkingInterval[]];
	  }>;

export type GanttCalendar = Readonly<{
	id: string;
	title: string;
	timeZone: string;
	workingWeekdays: readonly GanttWeekday[];
	workingIntervals: readonly [GanttWorkingInterval, ...GanttWorkingInterval[]];
	exceptions?: readonly GanttCalendarException[];
}>;

export type GanttHoliday = Readonly<{ date: GanttDateOnly; title?: string; color?: GanttColor }>;

export type GanttConstraintViolation = Readonly<{
	taskId: string;
	constraint?: GanttConstraint;
	code:
		| 'completed-task-blocked'
		| 'dependency-conflict'
		| 'start-too-early'
		| 'start-too-late'
		| 'finish-too-early'
		| 'finish-too-late'
		| 'must-start-mismatch'
		| 'must-finish-mismatch';
	message: string;
	requiredDate?: Date;
	actualDate?: Date;
}>;

export type GanttResolvedTaskNode<T extends object = Empty> = Readonly<{
	task: GanttTask<T>;
	taskId: string;
	parentId: string | null;
	childIds: readonly string[];
	depth: number;
	wbs: string;
	type: 'task' | 'summary' | 'milestone';
	isExpanded: boolean;
	isVisible: boolean;
	visibleIndex: number | null;
	resolvedStart: Date | null;
	resolvedEnd: Date | null;
	progress: number | null;
	elapsedDurationMs: number | null;
	workingDurationMinutes: number | null;
	earliestStart: Date | null;
	earliestEnd: Date | null;
	latestStart: Date | null;
	latestEnd: Date | null;
	totalSlackMinutes: number | null;
	freeSlackMinutes: number | null;
	isCritical: boolean;
	violations: readonly GanttConstraintViolation[];
}>;

export type GanttResolvedDependency<T extends object = Empty, D extends object = Empty> = Readonly<{
	dependency: GanttDependency<D>;
	isCritical: boolean;
	fromTask: GanttResolvedTaskNode<T>;
	toTask: GanttResolvedTaskNode<T>;
}>;

export type GanttSelection =
	| Readonly<{ kind: null; taskId: null; dependencyId: null; cell: null }>
	| Readonly<{ kind: 'task'; taskId: string; dependencyId: null; cell: null }>
	| Readonly<{ kind: 'dependency'; taskId: null; dependencyId: string; cell: null }>
	| Readonly<{
			kind: 'cell';
			taskId: string;
			dependencyId: null;
			cell: Readonly<{ taskId: string; columnId: string }>;
	  }>;

export type GanttBuiltInZoomLevel = 'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year';
export type GanttZoomLevel = GanttBuiltInZoomLevel | (string & {});
export type GanttScaleUnit = 'minute' | 'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year';

export type GanttScaleCell = Readonly<{
	start: Date;
	end: Date;
	index: number;
	zoom: GanttZoomLevel;
	timeZone: string;
	locale: string;
}>;

export type GanttScaleDefinition = Readonly<{
	id: GanttZoomLevel;
	unit: GanttScaleUnit;
	step: number;
	minColumnWidth: number;
	formatUpper: (cell: GanttScaleCell) => string;
	formatLower: (cell: GanttScaleCell) => string;
}>;

export type GanttBuiltInColumnId =
	'wbs' | 'title' | 'start' | 'end' | 'duration' | 'progress' | 'resources';
export type GanttColumnId = GanttBuiltInColumnId | (string & {});
export type GanttColumnAlignment = 'start' | 'center' | 'end';
export type GanttSortDirection = 'ascending' | 'descending';

export type GanttColumnEditContext<
	T extends object = Empty,
	D extends object = Empty,
	R extends object = Empty,
	A extends object = Empty
> = Readonly<{
	node: GanttResolvedTaskNode<T>;
	dependencies: readonly GanttDependency<D>[];
	resources: readonly GanttResource<R>[];
	assignments: readonly GanttAssignment<A>[];
}>;

export type GanttColumnDefinition<
	T extends object = Empty,
	D extends object = Empty,
	R extends object = Empty,
	A extends object = Empty
> = Readonly<{
	id: GanttColumnId;
	title?: string;
	visible?: boolean;
	width?: number;
	minWidth?: number;
	maxWidth?: number;
	align?: GanttColumnAlignment;
	sortable?: boolean;
	sortDirection?: GanttSortDirection | null;
	editable?: boolean;
	value?: (context: GanttColumnEditContext<T, D, R, A>) => unknown;
	compare?: (left: GanttResolvedTaskNode<T>, right: GanttResolvedTaskNode<T>) => number;
	applyEdit?: (context: GanttColumnEditContext<T, D, R, A>, value: unknown) => GanttTask<T>;
	filter?: (context: GanttColumnEditContext<T, D, R, A>) => boolean;
}>;

export type GanttTouchActivation = PointerDragActivation;
export type GanttMutationSource =
	'pointer' | 'keyboard' | 'inline-edit' | 'clipboard' | 'history' | 'api';
export type GanttTaskMutationKind =
	| 'add'
	| 'update'
	| 'remove'
	| 'move'
	| 'resize-start'
	| 'resize-end'
	| 'progress'
	| 'reorder'
	| 'indent'
	| 'outdent'
	| 'paste';

type TaskProposalBase<T extends object> = Readonly<{
	kind: GanttTaskMutationKind;
	source: GanttMutationSource;
	propagatedTasks: readonly GanttTask<T>[];
}>;

export type GanttTaskProposal<T extends object = Empty> =
	| (TaskProposalBase<T> &
			Readonly<{ kind: 'add' | 'paste'; previousTask: null; task: GanttTask<T> }>)
	| (TaskProposalBase<T> & Readonly<{ kind: 'remove'; previousTask: GanttTask<T>; task: null }>)
	| (TaskProposalBase<T> &
			Readonly<{
				kind: Exclude<GanttTaskMutationKind, 'add' | 'remove' | 'paste'>;
				previousTask: GanttTask<T>;
				task: GanttTask<T>;
			}>);

export type GanttDependencyMutationKind = 'add' | 'update' | 'remove';
export type GanttDependencyProposal<D extends object = Empty> = Readonly<{
	kind: GanttDependencyMutationKind;
	source: GanttMutationSource;
	previousDependency: GanttDependency<D> | null;
	dependency: GanttDependency<D> | null;
}>;

export type GanttAssignmentMutationKind = 'add' | 'update' | 'remove';
export type GanttAssignmentProposal<A extends object = Empty> = Readonly<{
	kind: GanttAssignmentMutationKind;
	source: GanttMutationSource;
	previousAssignment: GanttAssignment<A> | null;
	assignment: GanttAssignment<A> | null;
}>;

export type GanttRangeProposal = Readonly<{
	source: 'pointer' | 'keyboard';
	start: Date;
	end: Date;
	parentId?: string;
}>;

export type GanttTaskUpdateResult<T extends object = Empty> = boolean | void | GanttTask<T>;
export type GanttDependencyUpdateResult<D extends object = Empty> =
	boolean | void | GanttDependency<D>;
export type GanttAssignmentUpdateResult<A extends object = Empty> =
	boolean | void | GanttAssignment<A>;

export type GanttTasksChange<T extends object = Empty> = Readonly<{
	kind: GanttTaskMutationKind | 'schedule';
	source: GanttMutationSource;
	previousTasks: readonly GanttTask<T>[];
	tasks: readonly GanttTask<T>[];
	affectedTaskIds: readonly string[];
	violations: readonly GanttConstraintViolation[];
	revert: () => void;
}>;

export type GanttDependenciesChange<D extends object = Empty> = Readonly<{
	kind: GanttDependencyMutationKind;
	source: GanttMutationSource;
	previousDependencies: readonly GanttDependency<D>[];
	dependencies: readonly GanttDependency<D>[];
	affectedDependencyIds: readonly string[];
	revert: () => void;
}>;

export type GanttAssignmentsChange<A extends object = Empty> = Readonly<{
	kind: GanttAssignmentMutationKind;
	source: GanttMutationSource;
	previousAssignments: readonly GanttAssignment<A>[];
	assignments: readonly GanttAssignment<A>[];
	affectedAssignmentIds: readonly string[];
	revert: () => void;
}>;

export type GanttInteractionBlockedInfo = Readonly<{
	reason:
		| 'disabled'
		| 'loading'
		| 'read-only'
		| 'invalid-target'
		| 'valid-range'
		| 'calendar'
		| 'constraint'
		| 'cycle'
		| 'custom-policy'
		| 'stale';
	source: GanttMutationSource | 'navigation';
	taskId?: string;
	dependencyId?: string;
	message: string;
}>;

export type GanttVisibleRangeInfo = Readonly<{
	range: GanttRange;
	projectRange: GanttRange | null;
	zoom: GanttZoomLevel;
	timeZone: string;
}>;

export type GanttScheduleAnalysis<T extends object = Empty, D extends object = Empty> = Readonly<{
	projectRange: GanttRange | null;
	tasks: readonly GanttResolvedTaskNode<T>[];
	dependencies: readonly GanttResolvedDependency<T, D>[];
	criticalTaskIds: readonly string[];
	criticalDependencyIds: readonly string[];
	violations: readonly GanttConstraintViolation[];
}>;

export type GanttTaskGeometry = Readonly<{
	left: number;
	top: number;
	width: number;
	height: number;
	visibleLeft: number;
	visibleWidth: number;
	continuesBefore: boolean;
	continuesAfter: boolean;
}>;

export type GanttDependencyGeometry = Readonly<{
	path: string;
	visible: boolean;
	fromX: number;
	fromY: number;
	toX: number;
	toY: number;
}>;

export type GanttWorkloadBucket = Readonly<{
	resourceId: string;
	start: Date;
	end: Date;
	assignedUnits: number;
	capacity: number;
	isOverAllocated: boolean;
	taskIds: readonly string[];
}>;

export type GanttPasteIdRequest = Readonly<{
	kind: 'task' | 'dependency' | 'assignment';
	sourceId: string;
	copyIndex: number;
}>;

export type GanttChartApi<
	T extends object = Empty,
	D extends object = Empty,
	R extends object = Empty,
	A extends object = Empty
> = {
	fitProject(): boolean;
	zoomIn(anchorDate?: Date): boolean;
	zoomOut(anchorDate?: Date): boolean;
	setZoom(zoom: GanttZoomLevel, anchorDate?: Date): void;
	scrollToDate(date: Date, options?: { align?: 'start' | 'center' | 'end' }): boolean;
	scrollToTask(taskId: string, options?: { align?: 'start' | 'center' | 'end' }): boolean;
	getVisibleRange(): GanttRange;
	getTask(taskId: string): GanttTask<T> | null;
	getResolvedTask(taskId: string): GanttResolvedTaskNode<T> | null;
	getVisibleTasks(): readonly GanttResolvedTaskNode<T>[];
	getDependency(dependencyId: string): GanttDependency<D> | null;
	getAssignment(assignmentId: string): GanttAssignment<A> | null;
	getResources(): readonly GanttResource<R>[];
	getScheduleAnalysis(): GanttScheduleAnalysis<T, D>;
	getWorkload(range?: GanttRange): readonly GanttWorkloadBucket[];
	expandTask(taskId: string): void;
	collapseTask(taskId: string): void;
	toggleTask(taskId: string): void;
	expandAll(): void;
	collapseAll(): void;
	select(selection: GanttSelection): void;
	clearSelection(): void;
	addTask(task: GanttTask<T>): void;
	updateTask(task: GanttTask<T>): void;
	removeTask(taskId: string): void;
	addDependency(dependency: GanttDependency<D>): void;
	updateDependency(dependency: GanttDependency<D>): void;
	removeDependency(dependencyId: string): void;
	addAssignment(assignment: GanttAssignment<A>): void;
	updateAssignment(assignment: GanttAssignment<A>): void;
	removeAssignment(assignmentId: string): void;
	copySelection(): boolean;
	paste(): boolean;
	undo(): boolean;
	redo(): boolean;
	canUndo(): boolean;
	canRedo(): boolean;
	cancelInteraction(): void;
};
