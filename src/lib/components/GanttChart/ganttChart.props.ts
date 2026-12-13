import type { Messages } from '$lib/i18n/en.js';
import type { WithAttachments } from '$lib/types/props.js';
import type { Density, Sizes } from '$lib/types/theme.js';
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { GanttChartThemeProps } from './ganttChart.theme.js';
import type {
	GanttAssignment,
	GanttAssignmentProposal,
	GanttAssignmentUpdateResult,
	GanttAssignmentsChange,
	GanttCalendar,
	GanttChartApi,
	GanttColumnDefinition,
	GanttConstraintViolation,
	GanttDependency,
	GanttDependencyCreationRequest,
	GanttDependencyGeometry,
	GanttDependencyProposal,
	GanttDependencyUpdateResult,
	GanttDependenciesChange,
	GanttDuration,
	GanttHoliday,
	GanttInteractionBlockedInfo,
	GanttPasteIdRequest,
	GanttRange,
	GanttRangeProposal,
	GanttResolvedDependency,
	GanttResolvedTaskNode,
	GanttResource,
	GanttScaleCell,
	GanttScaleDefinition,
	GanttScrollMode,
	GanttSelection,
	GanttTask,
	GanttTaskGeometry,
	GanttTaskProposal,
	GanttTasksChange,
	GanttTaskUpdateResult,
	GanttVisibleRangeInfo,
	GanttWorkloadBucket,
	GanttZoomLevel
} from './ganttChart.types.js';

export type { GanttChartThemeProps } from './ganttChart.theme.js';

type Empty = Record<never, never>;

export type GanttDisplayOptions = Readonly<{
	criticalPath: boolean;
	baselines: boolean;
	deadlines: boolean;
	constraints: boolean;
	nonWorkingTime: boolean;
	workload: boolean;
}>;

export type GanttResourceView = Readonly<{
	filterResourceIds?: readonly string[];
	groupByResource?: boolean;
	workloadHeight?: number;
}>;

export type GanttSchedulePropagation = 'manual' | 'move-successors' | 'auto';

export type GanttScheduleOptions = Readonly<{
	/** Calendar used when a task has no override. */
	calendarId?: string;
	/** Half-open navigation and mutation boundary. */
	validRange?: GanttRange;
	/** Successor propagation policy. Defaults to `manual`. */
	propagation?: GanttSchedulePropagation;
}>;

export type GanttScaleOption = GanttZoomLevel | GanttScaleDefinition;

export type GanttTimelineOptions = Readonly<{
	/** Ordered enabled built-in scale IDs and custom scale definitions. */
	scales?: readonly GanttScaleOption[];
	/** Shows the current-instant line. Defaults to `true`. */
	todayIndicator?: boolean;
	/** Highlights configured weekend weekdays. Defaults to `true`. */
	weekends?: boolean;
	/** Project holidays rendered independently of calendar exceptions. */
	holidays?: readonly GanttHoliday[];
	/** Fixed move, resize, and range granularity; otherwise follows the active scale. */
	snapDuration?: GanttDuration;
	/** Schedule diagnostics and project-element visibility. */
	display?: Partial<GanttDisplayOptions>;
	/** Resource filtering, grouping, and workload geometry. */
	resourceView?: GanttResourceView;
}>;

export type GanttGridOptions<
	T extends object = Empty,
	D extends object = Empty,
	R extends object = Empty,
	A extends object = Empty
> = Readonly<{
	/** Ordered built-in and custom tree columns. */
	columns?: readonly GanttColumnDefinition<T, D, R, A>[];
}>;

export type GanttLayoutOptions<
	T extends object = Empty,
	D extends object = Empty,
	R extends object = Empty,
	A extends object = Empty
> = Readonly<{
	/** Shared logical row height in pixels. Density supplies the default. */
	rowHeight?: number;
	/** Internal or page scrolling. Defaults to `contained`. */
	scrollMode?: GanttScrollMode;
	/** Tree-grid configuration; `false` renders the timeline only. */
	grid?: false | GanttGridOptions<T, D, R, A>;
}>;

export type GanttInteractionOptions<D extends object = Empty> = Readonly<{
	moveTask?: boolean;
	resizeStart?: boolean;
	resizeEnd?: boolean;
	resizeProgress?: boolean;
	reorderRows?: boolean;
	indent?: boolean;
	outdent?: boolean;
	createRange?: boolean;
	keyboard?: boolean;
	touch?: boolean;
	/** Dependency-creation capability; omitted or false hides its affordances. */
	dependencyCreation?:
		false | Readonly<{ create: (payload: GanttDependencyCreationRequest) => GanttDependency<D> }>;
	/** Clipboard capability; `getId` is required for paste. */
	clipboard?: false | Readonly<{ getId?: (payload: GanttPasteIdRequest) => string }>;
	/** Immutable undo/redo history; defaults to 50 entries. */
	history?: false | Readonly<{ limit?: number }>;
}>;

export type GanttMutationPolicy<
	T extends object = Empty,
	D extends object = Empty,
	A extends object = Empty
> = Readonly<{
	task?: Readonly<{
		validate?: (payload: GanttTaskProposal<T>) => boolean;
		resolve?: (payload: GanttTaskProposal<T>) => GanttTaskUpdateResult<T>;
		/** Called after the task collection commits with its guarded transaction. */
		onTasksChange?: (payload: GanttTasksChange<T>) => void;
	}>;
	dependency?: Readonly<{
		validate?: (payload: GanttDependencyProposal<D>) => boolean;
		resolve?: (payload: GanttDependencyProposal<D>) => GanttDependencyUpdateResult<D>;
		/** Called after the dependency collection commits with its guarded transaction. */
		onDependenciesChange?: (payload: GanttDependenciesChange<D>) => void;
	}>;
	assignment?: Readonly<{
		validate?: (payload: GanttAssignmentProposal<A>) => boolean;
		resolve?: (payload: GanttAssignmentProposal<A>) => GanttAssignmentUpdateResult<A>;
		/** Called after the assignment collection commits with its guarded transaction. */
		onAssignmentsChange?: (payload: GanttAssignmentsChange<A>) => void;
	}>;
	range?: Readonly<{ validate?: (payload: GanttRangeProposal) => boolean }>;
}>;

export type GanttSnapshot<
	T extends object,
	D extends object,
	R extends object,
	A extends object
> = Readonly<{
	tasks: readonly GanttTask<T>[];
	dependencies: readonly GanttDependency<D>[];
	resources: readonly GanttResource<R>[];
	assignments: readonly GanttAssignment<A>[];
	resolvedTasks: readonly GanttResolvedTaskNode<T>[];
	expandedTaskIds: readonly string[];
	selection: GanttSelection;
	zoom: GanttZoomLevel;
	visibleRange: GanttRange;
	loading: boolean;
	disabled: boolean;
	api: GanttChartApi<T, D, R, A>;
}>;

export type GanttHeaderPayload<
	T extends object,
	D extends object,
	R extends object,
	A extends object
> = Readonly<
	GanttSnapshot<T, D, R, A> & {
		zoomOut: Snippet;
		zoomIn: Snippet;
		fitProject: Snippet;
		today: Snippet;
		zoomControl: Snippet;
		actions: Snippet;
	}
>;

export type GanttGridHeaderPayload<
	T extends object,
	D extends object,
	R extends object,
	A extends object
> = Readonly<{ columns: readonly GanttColumnDefinition<T, D, R, A>[]; defaultContent: Snippet }>;

export type GanttColumnHeaderPayload<
	T extends object,
	D extends object,
	R extends object,
	A extends object
> = Readonly<{
	column: GanttColumnDefinition<T, D, R, A>;
	defaultLabel: string;
	defaultContent: Snippet;
}>;

export type GanttTreeCellPayload<
	T extends object,
	D extends object,
	R extends object,
	A extends object
> = Readonly<{
	node: GanttResolvedTaskNode<T>;
	column: GanttColumnDefinition<T, D, R, A>;
	value: unknown;
	isSelected: boolean;
	isFocused: boolean;
	isEditing: boolean;
	defaultContent: Snippet;
}>;

export type GanttTaskRowPayload<T extends object> = Readonly<{
	node: GanttResolvedTaskNode<T>;
	isSelected: boolean;
	isFocused: boolean;
	defaultContent: Snippet;
}>;

export type GanttTimeHeaderPayload = Readonly<{
	cell: GanttScaleCell;
	level: 'upper' | 'lower';
	defaultLabel: string;
	defaultContent: Snippet;
}>;

export type GanttTaskPayload<T extends object, A extends object> = Readonly<{
	node: GanttResolvedTaskNode<T>;
	geometry: GanttTaskGeometry;
	assignments: readonly GanttAssignment<A>[];
	isSelected: boolean;
	isFocused: boolean;
	isDragging: boolean;
	isCritical: boolean;
	defaultContent: Snippet;
}>;

export type GanttTaskLabelPayload<T extends object> = Readonly<{
	node: GanttResolvedTaskNode<T>;
	geometry: GanttTaskGeometry;
	defaultLabel: string;
	defaultContent: Snippet;
}>;

export type GanttTaskTooltipPayload<
	T extends object,
	R extends object,
	A extends object
> = Readonly<{
	node: GanttResolvedTaskNode<T>;
	resources: readonly GanttResource<R>[];
	assignments: readonly GanttAssignment<A>[];
	defaultAccessibleLabel: string;
	defaultContent: Snippet;
}>;

export type GanttDependencyTooltipPayload<T extends object, D extends object> = Readonly<{
	dependency: GanttResolvedDependency<T, D>;
	geometry: GanttDependencyGeometry;
	defaultAccessibleLabel: string;
	defaultContent: Snippet;
}>;

export type GanttProgressPayload<T extends object> = Readonly<{
	node: GanttResolvedTaskNode<T>;
	progress: number;
	expectedProgress: number | null;
	defaultContent: Snippet;
}>;

export type GanttBaselinePayload<T extends object> = Readonly<{
	node: GanttResolvedTaskNode<T>;
	range: GanttRange;
	geometry: GanttTaskGeometry;
	defaultContent: Snippet;
}>;

export type GanttDeadlinePayload<T extends object> = Readonly<{
	node: GanttResolvedTaskNode<T>;
	deadline: Date;
	left: number;
	defaultContent: Snippet;
}>;

export type GanttNonWorkingTimePayload = Readonly<{
	range: GanttRange;
	left: number;
	width: number;
	isWeekend: boolean;
	holiday: GanttHoliday | null;
	defaultContent: Snippet;
}>;

export type GanttResourceAssignmentsPayload<
	T extends object,
	R extends object,
	A extends object
> = Readonly<{
	node: GanttResolvedTaskNode<T>;
	resources: readonly GanttResource<R>[];
	assignments: readonly GanttAssignment<A>[];
	isOverAllocated: boolean;
	defaultContent: Snippet;
}>;

export type GanttWorkloadCellPayload<R extends object> = Readonly<{
	resource: GanttResource<R>;
	bucket: GanttWorkloadBucket;
	defaultContent: Snippet;
}>;

export type GanttDragPreviewPayload<T extends object> = Readonly<{
	proposal: GanttTaskProposal<T> | GanttRangeProposal;
	geometry: GanttTaskGeometry | null;
	isValid: boolean;
	invalidReason: string | null;
	defaultContent: Snippet;
}>;

export type GanttEmptyPayload = Readonly<{
	visibleRange: GanttRange;
	zoom: GanttZoomLevel;
	defaultContent: Snippet;
}>;

export type GanttLoadingPayload = Readonly<{
	visibleRange: GanttRange;
	zoom: GanttZoomLevel;
	defaultContent: Snippet;
}>;

export type GanttRenderers<
	T extends object = Empty,
	D extends object = Empty,
	R extends object = Empty,
	A extends object = Empty
> = Readonly<{
	/** Replaces the built-in header; `false` removes it. */
	header?: Snippet<[GanttHeaderPayload<T, D, R, A>]> | false;
	actions?: Snippet<[GanttSnapshot<T, D, R, A>]>;
	gridHeader?: Snippet<[GanttGridHeaderPayload<T, D, R, A>]>;
	columnHeader?: Snippet<[GanttColumnHeaderPayload<T, D, R, A>]>;
	treeCell?: Snippet<[GanttTreeCellPayload<T, D, R, A>]>;
	taskRow?: Snippet<[GanttTaskRowPayload<T>]>;
	timeHeader?: Snippet<[GanttTimeHeaderPayload]>;
	task?: Snippet<[GanttTaskPayload<T, A>]>;
	taskLabel?: Snippet<[GanttTaskLabelPayload<T>]>;
	taskTooltip?: Snippet<[GanttTaskTooltipPayload<T, R, A>]>;
	dependencyTooltip?: Snippet<[GanttDependencyTooltipPayload<T, D>]>;
	progress?: Snippet<[GanttProgressPayload<T>]>;
	baseline?: Snippet<[GanttBaselinePayload<T>]>;
	deadline?: Snippet<[GanttDeadlinePayload<T>]>;
	nonWorkingTime?: Snippet<[GanttNonWorkingTimePayload]>;
	resourceAssignments?: Snippet<[GanttResourceAssignmentsPayload<T, R, A>]>;
	workloadCell?: Snippet<[GanttWorkloadCellPayload<R>]>;
	dragPreview?: Snippet<[GanttDragPreviewPayload<T>]>;
	empty?: Snippet<[GanttEmptyPayload]>;
	loadingContent?: Snippet<[GanttLoadingPayload]>;
}>;

export type GanttEventHandlers<T extends object = Empty, D extends object = Empty> = Readonly<{
	/** Reports the new selection model after a chart-driven selection change. */
	onSelectionChange?: (payload: GanttSelection) => void;
	onExpansionChange?: (expandedTaskIds: string[]) => void;
	onZoomChange?: (zoom: GanttZoomLevel) => void;
	onVisibleRangeChange?: (payload: GanttVisibleRangeInfo) => void;
	onTaskClick?: (payload: GanttTaskClickPayload<T>) => void;
	onTaskDoubleClick?: (payload: GanttTaskClickPayload<T>) => void;
	onDependencyClick?: (payload: GanttDependencyClickPayload<T, D>) => void;
	/** Reports the range a user picked on an empty row, as a proposal for a new task. */
	onSelect?: (payload: GanttRangeProposal) => void;
	onInteractionBlocked?: (payload: GanttInteractionBlockedInfo) => void;
	onScheduleViolations?: (payload: GanttScheduleViolationsPayload) => void;
}>;

/** Task and native pointer event reported by task click callbacks. */
export type GanttTaskClickPayload<T extends object = Empty> = Readonly<{
	task: GanttResolvedTaskNode<T>;
	event: MouseEvent;
}>;

/** Dependency and native pointer event reported by dependency click callbacks. */
export type GanttDependencyClickPayload<
	T extends object = Empty,
	D extends object = Empty
> = Readonly<{ dependency: GanttResolvedDependency<T, D>; event: MouseEvent }>;

/** Constraint violations and the mutation boundary that reported them. */
export type GanttScheduleViolationsPayload = Readonly<{
	violations: readonly GanttConstraintViolation[];
	source: 'validation' | 'task-change' | 'dependency-change' | 'calendar-change';
}>;

type GanttOwnProps<T extends object, D extends object, R extends object, A extends object> = {
	/** Bindable immutable task definitions. Defaults to `[]`. */
	tasks?: GanttTask<T>[];
	/** Bindable immutable dependency definitions. Defaults to `[]`. */
	dependencies?: GanttDependency<D>[];
	/** Immutable resource definitions. Defaults to `[]`. */
	resources?: GanttResource<R>[];
	/** Bindable immutable assignment definitions. Defaults to `[]`. */
	assignments?: GanttAssignment<A>[];
	/** Immutable explicit-zone working calendars. Defaults to the built-in all-time project calendar. */
	calendars?: GanttCalendar[];
	/** Bindable ordered unique expanded summary IDs. Defaults to summary definitions with `expanded` omitted, initially expanded. */
	expandedTaskIds?: string[];
	/** Bindable task, dependency, tree-cell, or empty selection. Defaults to `defaultSelection`. */
	selection?: GanttSelection;
	/** Initial selection when `selection` is omitted. Defaults to the empty selection. */
	defaultSelection?: GanttSelection;
	/** Bindable active built-in or custom zoom level. Defaults to `week`. */
	zoom?: GanttZoomLevel;
	/** Required IANA display time zone or `UTC`. */
	timeZone: string;
	/** Per-instance Entasis message overrides. */
	i18n?: Partial<Messages>;
	/** Typography, controls, and task geometry scale. Defaults to `normal`. */
	size?: Sizes;
	/** Row, header, padding, gap, and indentation density. Defaults to `Theme.defaultDensity`. */
	density?: Density;
	/** Root classes; contained scrolling requires an explicit height. */
	class?: string;
	/** Bindable root element reference. */
	ref?: HTMLElement | null;
	/** Per-instance stable-part theme overrides. */
	theme?: GanttChartThemeProps;
	/** Blocks content mutation while preserving safe navigation. */
	loading?: boolean;
	/** Disables navigation, selection, and mutation. */
	disabled?: boolean;
	/** Bindable initial/current grid width in pixels. */
	gridWidth?: number;
	/** Project scheduling and successor propagation policy. */
	schedule?: GanttScheduleOptions;
	/** Time-axis scales, snapping, decoration, and resource analysis. */
	timeline?: GanttTimelineOptions;
	/** Split-shell and tree-grid layout. */
	layout?: GanttLayoutOptions<T, D, R, A>;
	/** Fine-grained interaction capabilities and materialization hooks. */
	interactions?: GanttInteractionOptions<D>;
	/** Proposal validation, adjustment, and immutable change notifications. */
	mutations?: GanttMutationPolicy<T, D, A>;
	/** View and activation notifications. */
	events?: GanttEventHandlers<T, D>;
	/** Semantic content customization inside component-owned behavior. */
	render?: GanttRenderers<T, D, R, A>;
};

export type GanttChartProps<
	T extends object = Empty,
	D extends object = Empty,
	R extends object = Empty,
	A extends object = Empty
> = WithAttachments<
	Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'dir'> & GanttOwnProps<T, D, R, A>
>;
