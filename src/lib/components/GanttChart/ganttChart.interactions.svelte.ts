/* eslint-disable svelte/prefer-svelte-reactivity -- attachment and validation caches must not invalidate rendering */
import { addCivilDateDays } from '$lib/scheduling/civilDate.js';
import { zonedParts } from '$lib/scheduling/zonedTime.js';
import {
	acceptInteraction,
	pendingInteraction,
	rejectInteraction,
	type InteractionResolution
} from '$lib/utils/interactionResolution.js';
import { edgeScroll } from '$lib/utils/edgeScroll.js';
import { createPointerDrag, type PointerDragPayload } from '$lib/utils/pointerDrag.js';
import { useLiveAnnouncer, type LiveAnnouncer } from '$lib/utils/useLiveAnnouncer.svelte.js';
import { canMoveFocus } from '$lib/utils/focus.js';
import { clampRovingKey } from '$lib/utils/useRovingRegistry.svelte.js';
import { tick, untrack } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import type { GanttModelCommit } from './ganttChart.history.svelte.js';
import { dateFmt, fail, GanttChartError, zonedTime } from './ganttChart.intl.js';
import {
	addWork,
	calRuntime,
	checkTasks,
	moveTaskToStart,
	subWork,
	taskCal,
	taskWorkMins,
	workMins,
	type CalRt
} from './ganttChart.schedule.js';
import type { GanttChartState } from './ganttChart.state.svelte.js';
import type {
	GanttDependencyCreationRequest as DepReq,
	GanttDependencyEndpoint as DepEp,
	GanttDuration,
	GanttInteractionBlockedInfo,
	GanttRangeProposal as RangeProp,
	GanttResolvedTaskNode as Node,
	GanttSelection as Sel,
	GanttTask as Task,
	GanttTaskMutationKind,
	GanttTaskProposal
} from './ganttChart.types.js';
import {
	assertDep,
	blockReason,
	changedIds,
	checkNewDep,
	depType,
	pxInstant,
	resolveDrop,
	scalePx,
	type DropProposal,
	type DropTarget,
	type TimeScale
} from './ganttChart.view.js';

const MIN_MS = 60_000;
const TOUCH = Object.freeze({ distancePx: 4, touchDelayMs: 300, touchTolerancePx: 8 });
const UNIT_MS: Record<string, number> = {
	minute: MIN_MS,
	hour: 60 * MIN_MS,
	day: 1440 * MIN_MS,
	week: 7 * 1440 * MIN_MS
};
const PART = (p: string) => `[data-gantt-chart-part="${p}"]`;
const HANDLE_SEL = ['resize-handle', 'progress-handle', 'dependency-handle'].map(PART).join(',');
const RANGE_BLOCK_SEL = [
	...['task', 'summary-task', 'milestone', 'connector-control'].map(PART),
	HANDLE_SEL
].join(',');
const CLICK_IGNORE =
	'button,a[href],input,textarea,select,[contenteditable="true"],[role="gridcell"],[data-dnd-handle],[data-gantt-chart-part$="-handle"],[data-gantt-chart-part="connector-hit-target"]';
const TASK_PARTS = new Set(['task', 'summary-task', 'milestone']);
const KEY_OP = { m: 'move', s: 'resize-start', e: 'resize-end', p: 'progress' } as const;
const DEP_REJECT = new Set(
	'dependency-cycle dependency-self-link duplicate-dependency duplicate-dependency-id missing-dependency-task read-only stale-transaction schedule-conflict constraint-violation'.split(
		' '
	)
);
const POLICY_MSG = 'Policy rejected proposal.';
const ROW_MSGS = {
	disabled: 'Disabled during row reorder.',
	loading: 'Loading during row reorder.',
	stale: 'Rows changed during reorder.',
	'invalid-target': 'Invalid reorder target.'
} as const;

type Reason = GanttInteractionBlockedInfo['reason'];
type Res<P> = InteractionResolution<P, Reason>;
type Pt = { x: number; y: number };
type Coords = { clientX: number; clientY: number };
type TaskOp = Extract<GanttTaskMutationKind, 'move' | 'resize-start' | 'resize-end' | 'progress'>;
type SchedTask<T extends object> = Task<T> & { start: Date; end: Date };
type TaskProp<T extends object> = GanttTaskProposal<T> & {
	kind: TaskOp;
	previousTask: Task<T>;
	task: Task<T>;
};
type DepSrc = { taskId: string; endpoint: DepEp };
type DepPt = DepSrc & { point: Pt };
type RowReason = keyof typeof ROW_MSGS;
type RowOrder<T extends object> = {
	rows: readonly Node<T>[];
	rowIndexByTaskId: ReadonlyMap<string, number>;
	isOrderStable: boolean;
};
type DragCfg = Omit<
	Parameters<typeof createPointerDrag<HTMLElement>>[0],
	'activation' | 'frameCoalesced' | 'stopPropagation'
>;

type TlCtx = {
	scale: TimeScale;
	viewport: HTMLElement;
	rowHeight: number;
	verticalScroller?: HTMLElement | null;
};
type FocusTarget =
	| { kind: 'cell'; taskId: string; columnId: string }
	| { kind: 'task'; taskId: string }
	| { kind: 'dependency'; dependencyId: string };
type RowStatus = {
	kind: 'row';
	transport: 'pointer';
	taskId: string;
	resolution: Res<DropProposal>;
};
type TimeActive = {
	inputMode: 'pointer' | 'keyboard';
	rowTop: number;
	pointerCanvasX: number;
	workingDurationMinutes: number;
};
export type GanttActiveInteraction<T extends object> =
	| (TimeActive & {
			kind: 'task';
			operation: TaskOp;
			taskId: string;
			resolution: Res<GanttTaskProposal<T>>;
	  })
	| (TimeActive & { kind: 'range'; keyboardTaskId: string | null; resolution: Res<RangeProp> })
	| {
			kind: 'dependency';
			transport: 'pointer' | 'keyboard';
			sourceTaskId: string;
			sourceEndpoint: DepEp;
			fromX: number;
			fromY: number;
			toX: number;
			toY: number;
			resolution: Res<DepReq>;
	  }
	| RowStatus;

type GestureBase = {
	scale: TimeScale;
	boundary: object;
	cap: { node: HTMLElement; pointerId: number } | null;
};
type TimeBase = GestureBase & TimeActive & { cal: CalRt; origin: Date; ptr: Coords; steps: number };
type Gesture<T extends object> =
	| (TimeBase & {
			kind: 'task';
			operation: TaskOp;
			initOp: TaskOp;
			taskId: string;
			task: SchedTask<T>;
			boundary: object & { tasks: Task<T>[] };
			resolution: Res<TaskProp<T>>;
	  })
	| (TimeBase & {
			kind: 'range';
			keyboardTaskId: string | null;
			parentId?: string;
			resolution: Res<RangeProp>;
	  })
	| (GestureBase & {
			kind: 'dependency';
			transport: 'pointer' | 'keyboard';
			src: DepPt;
			ptr: Coords;
			ptrPt: Pt;
			target: DepPt | null;
			resolution: Res<DepReq>;
	  });

const rej = <P>(reason: Reason, msg: string, p: P | null = null): Res<P> =>
	rejectInteraction(reason, msg, p);

export class GanttChartInteractions<
	T extends object,
	D extends object,
	R extends object,
	A extends object
> {
	activeTarget = $state.raw<FocusTarget | null>(null);
	#g = $state.raw<Gesture<T> | null>(null);
	#row = $state.raw<{
		taskId: string;
		rowModel: RowOrder<T>;
		el: HTMLElement;
		pointerId: number;
		target: DropTarget | null;
		x: number;
		y: number;
	} | null>(null);
	#rowHost = $state.raw<{ getOrder: () => RowOrder<T>; scrollToRow: (i: number) => void } | null>(
		null
	);
	#tl: TlCtx | null = null;
	#scrollFrame: number | null = null;
	#rowTargetFrame: number | null = null;
	#pendingRowPt: { x: number; y: number } | null = null;
	#lastRowScroll = 0;
	#suppressedId: string | null = null;
	#suppOff: (() => void) | null = null;
	#rowTops = new Map<string, number>();
	#atts = new Map<string, Attachment<HTMLElement>>();
	#depPts = new Map<string, Pt>();
	#depCache = new Map<string, Res<DepReq>>();

	readonly liveRegionId: string;
	readonly instructionsId: string;
	readonly #announcer: LiveAnnouncer;
	#root: HTMLElement | null = null;
	#rows: readonly string[] = [];
	#cols: readonly string[] = [];
	/** The cell Tab enters by, before any target is chosen. */
	#firstRow = $state<string>();
	#firstCol = $state<string>();
	#deps: readonly string[] = [];
	#rowH = 32;
	#lastKey = '';
	#focusFrame: number | null = null;
	#dismissTimer: ReturnType<typeof setTimeout> | null = null;

	constructor(readonly c: GanttChartState<T, D, R, A>) {
		this.#announcer = useLiveAnnouncer(c.rootId, 'live');
		this.liveRegionId = this.#announcer.regionId;
		this.instructionsId = `${c.rootId}-instructions`;
	}

	readonly #rowBlocked = $derived.by((): RowReason | null =>
		this.c.disabled
			? 'disabled'
			: this.c.loading
				? 'loading'
				: !this.c.interactions.reorderRows ||
					  (this.#rowHost && !this.#rowHost.getOrder().isOrderStable)
					? 'invalid-target'
					: null
	);
	get canReorderRows() {
		return !this.#rowBlocked;
	}
	readonly #rowStatus: RowStatus | null = $derived.by(() => {
		const s = this.#row;
		if (!s) return null;
		const p = s.target ? resolveDrop(s.target, this.c.schedule.resolvedTasksById) : null;
		const r: Res<DropProposal> =
			this.#rowHost && s.rowModel !== this.#rowHost.getOrder()
				? rej('stale', ROW_MSGS.stale)
				: this.#rowBlocked
					? rej(this.#rowBlocked, ROW_MSGS[this.#rowBlocked])
					: !s.target
						? pendingInteraction
						: p
							? acceptInteraction(p)
							: rej('invalid-target', ROW_MSGS['invalid-target']);
		return { kind: 'row', transport: 'pointer', taskId: s.taskId, resolution: r };
	});
	readonly rowPreview = $derived(
		this.#rowStatus?.resolution.state === 'accepted' ? this.#rowStatus.resolution.proposal : null
	);
	readonly isRowInvalid = $derived(this.#rowStatus?.resolution.state === 'rejected');

	readonly active: GanttActiveInteraction<T> | null = $derived.by(() => {
		const g = this.#g;
		if (!g) return this.#rowStatus;
		if (g.kind !== 'dependency') return g;
		const dst = g.target?.point ?? g.ptrPt;
		return {
			kind: 'dependency',
			transport: g.transport,
			sourceTaskId: g.src.taskId,
			sourceEndpoint: g.src.endpoint,
			fromX: g.src.point.x,
			fromY: g.src.point.y,
			toX: dst.x,
			toY: dst.y,
			resolution: g.resolution
		};
	});

	readonly keyboardMode = $derived.by(() => {
		const a = this.active;
		const title = (id: string) => this.#tasks().get(id)?.title ?? id;
		if (a?.kind === 'task' && a.inputMode === 'keyboard')
			return {
				kind: 'task' as const,
				taskId: a.taskId,
				title: title(a.taskId),
				operation: a.operation
			};
		if (a?.kind === 'range' && a.inputMode === 'keyboard' && a.keyboardTaskId)
			return { kind: 'range' as const, taskId: a.keyboardTaskId, title: title(a.keyboardTaskId) };
		if (a?.kind === 'dependency' && a.transport === 'keyboard')
			return { kind: 'dependency' as const, taskId: a.sourceTaskId, title: title(a.sourceTaskId) };
		return null;
	});

	canCreateDep = (id: string) =>
		Boolean(this.c.interactionOptions?.dependencyCreation && isDepEditable(this.#tasks().get(id)));

	depHandle(taskId: string, endpoint: DepEp, point: Pt): Attachment<HTMLElement> {
		const key = `dep:${taskId}:${endpoint}`;
		this.#depPts.set(key, point);
		return this.#drag(
			key,
			{
				disabled: () => this.#busy() || !this.canCreateDep(taskId),
				onStart: (p) => this.#startDep('pointer', { taskId, endpoint }, p),
				onMove: (p) => this.#updateDepPtr({ taskId, endpoint }, p),
				onEnd: (p) => this.#finishDepPtr({ taskId, endpoint }, p),
				onCancel: () => this.#g?.kind === 'dependency' && this.#cancelDismiss()
			},
			() => {
				this.#depPts.delete(key);
				if (
					this.#g?.kind === 'dependency' &&
					this.#g.src.taskId === taskId &&
					this.#g.src.endpoint === endpoint
				)
					this.cancel();
			}
		);
	}

	rowList =
		(
			listId: string,
			getOrder: () => RowOrder<T>,
			scrollToRow: (i: number) => void
		): Attachment<HTMLElement> =>
		(el) => {
			el.dataset.dndList = listId;
			const host = { getOrder, scrollToRow };
			this.#rowHost = host;
			return () => {
				delete el.dataset.dndList;
				if (this.#rowHost === host) {
					this.#clearRow();
					this.#rowHost = null;
				}
			};
		};

	rowItem = (node: Node<T>): Attachment<HTMLElement> =>
		this.#drag(`row:${node.taskId}`, {
			canStart: (e) => e.target instanceof Element && !!e.target.closest('[data-dnd-handle]'),
			disabled: () => !this.#canBeginRow(node.taskId),
			onStart: (p) => this.#beginRow(node.taskId, p),
			onMove: (p) => {
				if (this.#row) {
					this.#scheduleRowTarget(p.x, p.y);
					this.#autoScrollRow();
				}
			},
			onEnd: (p) => this.#finishRow(p),
			onCancel: () => {
				if (!this.#row) return;
				this.#cancelDismiss();
			}
		});

	reconcileRowOrder(rm: RowOrder<T>) {
		if (this.#row && this.#row.rowModel !== rm) {
			const id = this.#row.taskId;
			this.#clearRow();
			this.#blockRow(id, 'stale');
		}
	}

	shouldSuppressTaskActivation = (id: string) => this.#suppressedId === id;

	connectTimeline(ctx: TlCtx) {
		this.#tl = ctx;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape' && this.active) {
				e.preventDefault();
				this.#cancelDismiss();
			}
		};
		window.addEventListener('keydown', onKey, true);
		return () => {
			window.removeEventListener('keydown', onKey, true);
			if (this.#tl === ctx) {
				this.cancel();
				this.#clearSupp();
				this.#tl = null;
			}
		};
	}

	taskDrag(taskId: string, op: TaskOp, rowTop: number): Attachment<HTMLElement> {
		this.#rowTops.set(taskId, rowTop);
		return this.#drag(
			`task:${taskId}:${op}`,
			{
				canStart: (e) =>
					op !== 'move' || !(e.target instanceof Element && e.target.closest(HANDLE_SEL)),
				disabled: () => !this.#taskForGesture(taskId, op),
				onStart: (p) =>
					this.#startTask('pointer', taskId, op, this.#rowTops.get(taskId) ?? rowTop, p),
				onMove: (p) => this.#onTimeMove(p),
				onEnd: (p) => this.#endTime(p),
				onCancel: () => this.cancel(true)
			},
			() => op === 'move' && this.#rowTops.delete(taskId)
		);
	}

	rangeDrag = (): Attachment<HTMLElement> =>
		this.#drag('range', {
			disabled: () => this.#busy() || !this.c.interactions.createRange,
			onStart: (p) => {
				const tl = this.#tl;
				if (!tl || (p.startTarget instanceof Element && p.startTarget.closest(RANGE_BLOCK_SEL)))
					return false;
				const origin = pxInstant(
					tl.scale,
					canvasX({ clientX: p.startX, clientY: p.startY }, tl.viewport)
				);
				const rowTop =
					Math.max(0, Math.floor((p.startY - p.node.getBoundingClientRect().top) / tl.rowHeight)) *
					tl.rowHeight;
				return this.#startRange('pointer', origin, rowTop, p, null);
			},
			onMove: (p) => this.#onTimeMove(p),
			onEnd: (p) => this.#endTime(p),
			onCancel: () => this.cancel(true)
		});

	reconcileControlledState() {
		if (this.#g && this.#g.boundary !== this.c.modelBoundary)
			this.#abortStale(this.#g, 'Controlled collections changed.');
	}
	reconcileScale(scale: TimeScale) {
		if (this.#g && this.#g.scale.key !== scale.key)
			this.#abortStale(this.#g, 'Timeline scale changed.');
	}

	cancel(announce = false): boolean {
		const active = this.active;
		const hadRow = this.#clearRow();
		const g = this.#g;
		const cap = g?.cap;
		const hasCap = Boolean(cap?.node.hasPointerCapture(cap.pointerId));
		if (g?.kind === 'task' && g.inputMode === 'pointer' && cap)
			this.#armSupp(g.task.id, cap.pointerId, hasCap);
		this.#g = null;
		this.#depCache.clear();
		this.#stopScroll();
		if (hasCap && cap) cap.node.releasePointerCapture(cap.pointerId);
		const did = g !== null || hadRow;
		if (did && announce && active) this.announceInteractionCancelled(active);
		return did;
	}

	/* ── A11y, Focus & Keyboard ─────────────────────────────────────────── */

	connectRoot(root: HTMLElement) {
		this.#root = root;
		return () => {
			if (this.#root === root) this.#root = null;
			this.#cancelFocus();
			if (this.#dismissTimer !== null) clearTimeout(this.#dismissTimer);
			this.#dismissTimer = null;
		};
	}

	setNavigationModel(
		rows: readonly string[],
		cols: readonly string[],
		deps: readonly string[],
		rowH: number
	) {
		const prev = [this.#rows, this.#cols, this.#deps] as const;
		[this.#rows, this.#cols, this.#deps, this.#rowH] = [[...rows], [...cols], [...deps], rowH];
		[this.#firstRow, this.#firstCol] = [rows[0], cols[0]];
		this.#reconcileFocus(prev[0], prev[1], prev[2]);
	}

	setCellTarget = (taskId: string, columnId: string) =>
		this.#setTarget(
			{ kind: 'cell', taskId, columnId },
			{ kind: 'cell', taskId, dependencyId: null, cell: { taskId, columnId } }
		);
	setTaskTarget = (taskId: string) =>
		this.#setTarget(
			{ kind: 'task', taskId },
			{ kind: 'task', taskId, dependencyId: null, cell: null }
		);
	setDependencyTarget = (dependencyId: string) =>
		this.#setTarget(
			{ kind: 'dependency', dependencyId },
			{ kind: 'dependency', taskId: null, dependencyId, cell: null }
		);
	syncSelection = (sel: Sel) => {
		this.activeTarget = getSelTarget(sel, this.#rows, this.#cols, this.#deps);
	};

	isCellTabStop = (taskId: string, colId: string) => {
		const t = this.activeTarget;
		return t?.kind === 'cell'
			? t.taskId === taskId && t.columnId === colId
			: !t && this.#firstRow === taskId && this.#firstCol === colId;
	};
	isTaskTabStop = (id: string) =>
		this.activeTarget?.kind === 'task' && this.activeTarget.taskId === id;
	isDependencyTabStop = (id: string) =>
		this.activeTarget?.kind === 'dependency' && this.activeTarget.dependencyId === id;
	isTaskGrabbed = (id: string) => this.keyboardMode?.taskId === id;

	focusCell(taskId: string, colId = this.#cols[0] ?? 'title'): boolean {
		if (!this.#rows.includes(taskId) || !this.#cols.includes(colId)) return false;
		this.setCellTarget(taskId, colId);
		return this.#focus(
			taskId,
			(el) =>
				el.dataset.ganttChartPart === 'tree-cell' &&
				el.closest<HTMLElement>('[data-task-id]')?.dataset.taskId === taskId &&
				el.dataset.columnId === colId
		);
	}
	focusTask(taskId: string): boolean {
		if (!this.#rows.includes(taskId)) return false;
		this.setTaskTarget(taskId);
		return this.#focus(
			taskId,
			(el) => TASK_PARTS.has(el.dataset.ganttChartPart ?? '') && el.dataset.taskId === taskId
		);
	}
	focusDependency(depId: string): boolean {
		if (!this.#deps.includes(depId)) return false;
		this.setDependencyTarget(depId);
		return this.#focus(
			this.c.schedule.model.dependenciesById.get(depId)?.fromTaskId,
			(el) => el.dataset.ganttChartPart === 'connector-control' && el.dataset.dependencyId === depId
		);
	}

	handleRootKeydown(e: KeyboardEvent) {
		if (!this.c.interactions.keyboard || isEditable(e.target)) return;
		if (this.#handleMod(e)) return;
		if (this.keyboardMode) return this.#handleMode(e);
		if (e.key === 'Delete' || e.key === 'Backspace') return this.#handleDelete(e);
		const t = this.activeTarget;
		if (t?.kind === 'task') this.#handleTaskNav(e, t.taskId);
		else if (t?.kind === 'dependency' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
			e.preventDefault();
			const next = this.#deps[this.#deps.indexOf(t.dependencyId) + (e.key === 'ArrowUp' ? -1 : 1)];
			if (next) this.focusDependency(next);
		}
	}

	handleRootClick(e: MouseEvent) {
		if (!this.c.disabled && !(e.target instanceof Element && e.target.closest(CLICK_IGNORE)))
			this.scheduleDismissFocus();
	}

	scheduleDismissFocus() {
		const root = this.#root;
		if (!root) return;
		if (this.#dismissTimer !== null) clearTimeout(this.#dismissTimer);
		this.#dismissTimer = setTimeout(() => {
			this.#dismissTimer = null;
			if (this.#root !== root) return;
			this.cancel(true);
			this.c.clearSelection();
			this.activeTarget = null;
			this.#cancelFocus();
			queueMicrotask(() => {
				if (this.#root !== root) return;
				const a = root.ownerDocument.activeElement;
				if (a instanceof HTMLElement && root.contains(a)) a.blur();
			});
		}, 0);
	}

	syncInteractionStatus(s: GanttActiveInteraction<T> | null) {
		if (!s) return void (this.#lastKey = '');
		const key = interactionKey(s);
		if (key === this.#lastKey) return;
		this.#lastKey = key;
		if (s.resolution.state === 'pending') return;
		const m = this.c.messages;
		if (s.resolution.state === 'rejected')
			return this.announce(m.ganttChartInvalidTarget(s.resolution.reason));
		if (s.kind === 'dependency') {
			const p = s.resolution.proposal;
			const [f, t] = [this.#tasks().get(p.fromTaskId), this.#tasks().get(p.toTaskId)];
			if (f && t) this.announce(m.ganttChartDependencyDescription(f.title, t.title, p.type));
			return;
		}
		if (s.kind === 'row') return;
		const fmt = dateFmt(m.locale, this.c.timeZone, {
			year: 'numeric',
			month: 'short',
			day: 'numeric',
			hour: 'numeric',
			minute: '2-digit'
		});
		if (s.kind === 'range') {
			const p = s.resolution.proposal;
			return this.announce(
				`${m.ganttChartRangeAction}: ${fmt.format(p.start)} – ${fmt.format(p.end)}`
			);
		}
		const task = s.resolution.proposal.task;
		if (task?.start && task.end)
			this.announce(
				m.ganttChartProposedSchedule(
					task.title,
					fmt.format(task.start),
					fmt.format(task.end),
					`${Math.round((task.progress ?? 0) * 100)}%`
				)
			);
	}

	announceCommit(c: GanttModelCommit<T, D, A>) {
		const m = this.c.messages;
		this.announce(
			c.source === 'history' && c.historyDirection === 'undo'
				? m.ganttChartMutationReverted(c.title)
				: m.ganttChartMutationCommitted(c.title)
		);
		const n = changedIds(c.before.tasks, c.after.tasks).length;
		if (n > 1) this.announce(m.ganttChartSchedulePropagated(n - 1));
	}

	announceRevert = (title: string) =>
		this.announce(this.c.messages.ganttChartMutationReverted(title));
	get announcement() {
		return this.#announcer.message;
	}
	announce = (msg: string) => this.#announcer.announce(msg);

	announceInteractionCancelled(s: GanttActiveInteraction<T>) {
		const m = this.c.messages;
		const title =
			s.kind === 'dependency'
				? m.ganttChartDependencyAction
				: s.kind === 'range'
					? m.ganttChartRangeAction
					: (this.#tasks().get(s.taskId)?.title ?? s.taskId);
		this.announce(m.ganttChartMutationCancelled(title));
	}

	cancelKeyboardMode(): boolean {
		const mode = this.keyboardMode;
		if (!mode) return false;
		this.cancel();
		this.announce(this.c.messages.ganttChartMutationCancelled(mode.title));
		this.focusTask(mode.taskId);
		return true;
	}

	/* ── Internal Helpers ───────────────────────────────────────────────── */

	#tasks = () => this.c.schedule.model.tasksById;
	#busy = () => this.c.disabled || this.c.loading || !!this.active;
	#cancelDismiss() {
		this.cancel(true);
		this.scheduleDismissFocus();
	}

	#drag(key: string, cfg: DragCfg, onClean?: () => void): Attachment<HTMLElement> {
		const prev = this.#atts.get(key);
		if (prev) return prev;
		const drag = createPointerDrag({
			...cfg,
			canStart: (e) =>
				(e.pointerType !== 'touch' || this.c.interactions.touch) && (cfg.canStart?.(e) ?? true),
			activation: () => TOUCH,
			frameCoalesced: true,
			stopPropagation: true
		});
		const att: Attachment<HTMLElement> = (el) =>
			untrack(() => {
				const off = drag(el);
				return () => {
					off?.();
					if (this.#atts.get(key) === att) this.#atts.delete(key);
					onClean?.();
				};
			});
		this.#atts.set(key, att);
		return att;
	}

	#block(
		reason: Reason,
		source: 'pointer' | 'keyboard',
		message: string,
		extra?: { taskId?: string; dependencyId?: string }
	) {
		this.c.blockInteraction({ reason, source, ...extra, message });
	}
	#stopScroll() {
		if (this.#scrollFrame !== null) cancelAnimationFrame(this.#scrollFrame);
		this.#scrollFrame = null;
	}
	#runRaf(step: (now: number) => boolean) {
		if (this.#scrollFrame !== null) return;
		const loop = (now: number) => {
			this.#scrollFrame = null;
			if (step(now)) this.#scrollFrame = requestAnimationFrame(loop);
		};
		this.#scrollFrame = requestAnimationFrame(loop);
	}

	#canBeginRow = (id: string) => {
		const t = this.#tasks().get(id);
		return this.canReorderRows && !this.active && Boolean(this.#rowHost && t && !t.readOnly);
	};
	#beginRow(taskId: string, p: PointerDragPayload<HTMLElement>): boolean {
		if (!this.#canBeginRow(taskId) || !this.#rowHost) return false;
		this.#row = {
			taskId,
			rowModel: this.#rowHost.getOrder(),
			el: p.node,
			pointerId: p.pointerId,
			target: null,
			x: p.x,
			y: p.y
		};
		this.#lastRowScroll = 0;
		this.#updateRowTarget(p.x, p.y);
		this.#autoScrollRow();
		return true;
	}
	#finishRow(p: PointerDragPayload<HTMLElement>) {
		if (!this.#row) return;
		this.#cancelRowTarget();
		this.#updateRowTarget(p.x, p.y);
		const s = this.#row;
		if (!s) return;
		const reason = !s.target
			? 'invalid-target'
			: this.#rowHost && s.rowModel !== this.#rowHost.getOrder()
				? 'stale'
				: this.#rowBlocked;
		this.#clearRow();
		if (reason) return this.#blockRow(s.taskId, reason);
		if (!this.c.reorderTask(s.target!, 'pointer'))
			this.#blockRow(s.target!.taskId, 'invalid-target');
	}
	#scheduleRowTarget(x: number, y: number) {
		this.#pendingRowPt = { x, y };
		if (this.#row) this.#row = { ...this.#row, x, y };
		if (this.#rowTargetFrame !== null) return;
		this.#rowTargetFrame = requestAnimationFrame(() => {
			this.#rowTargetFrame = null;
			const pt = this.#pendingRowPt;
			this.#pendingRowPt = null;
			if (pt && this.#row) this.#updateRowTarget(pt.x, pt.y);
		});
	}
	#cancelRowTarget() {
		if (this.#rowTargetFrame !== null) cancelAnimationFrame(this.#rowTargetFrame);
		this.#rowTargetFrame = null;
		this.#pendingRowPt = null;
	}
	#updateRowTarget(x: number, y: number) {
		const s = this.#row;
		if (!s) return;
		const el = document.elementFromPoint(x, y)?.closest<HTMLElement>(PART('row'));
		const tid = el?.dataset.taskId;
		if (
			!el ||
			!tid ||
			tid === s.taskId ||
			el.closest('[data-dnd-list]') !== s.el.closest('[data-dnd-list]')
		)
			return void (this.#row = { ...s, x, y, target: null });
		const b = el.getBoundingClientRect();
		this.#row = {
			...s,
			x,
			y,
			target: {
				taskId: s.taskId,
				targetTaskId: tid,
				position: y < b.top + b.height / 2 ? 'before' : 'after'
			}
		};
	}
	#blockRow(taskId: string, reason: RowReason) {
		this.#block(reason, 'pointer', ROW_MSGS[reason], { taskId });
		this.scheduleDismissFocus();
	}
	#clearRow(): boolean {
		const s = this.#row;
		this.#cancelRowTarget();
		if (!s) return false;
		this.#row = null;
		if (s.el.hasPointerCapture(s.pointerId)) s.el.releasePointerCapture(s.pointerId);
		this.#stopScroll();
		return true;
	}
	#autoScrollRow() {
		this.#runRaf((now) => {
			const s = this.#row;
			const b = s?.el.closest<HTMLElement>(PART('content'))?.getBoundingClientRect();
			if (!s || !b || !this.#rowHost) return false;
			const topEdge = Math.max(0, b.top);
			const botEdge = Math.min(window.innerHeight, b.bottom);
			const dir = s.y < topEdge + 40 ? -1 : s.y > botEdge - 40 ? 1 : 0;
			if (!dir) return false;
			if (now - this.#lastRowScroll >= 90) {
				this.#lastRowScroll = now;
				const rm = this.#rowHost.getOrder();
				const cur = rm.rowIndexByTaskId.get(s.target?.targetTaskId ?? s.taskId);
				if (cur !== undefined) {
					const next = Math.max(0, Math.min(rm.rows.length - 1, cur + dir));
					if (next !== cur) {
						this.#rowHost.scrollToRow(next);
						this.#scheduleRowTarget(s.x, s.y);
					}
				}
			}
			return !!this.#row;
		});
	}

	#timeBase(
		tl: TlCtx,
		inputMode: 'pointer' | 'keyboard',
		cal: CalRt,
		origin: Date,
		rowTop: number,
		p?: PointerDragPayload | null
	) {
		const ptr = p ? { clientX: p.x, clientY: p.y } : { clientX: 0, clientY: 0 };
		return {
			inputMode,
			cal,
			scale: tl.scale,
			boundary: this.c.modelBoundary,
			origin,
			rowTop,
			ptr,
			pointerCanvasX: p ? canvasX(ptr, tl.viewport) : scalePx(tl.scale, origin),
			resolution: pendingInteraction,
			workingDurationMinutes: 0,
			steps: 0,
			cap: p ? { node: p.node, pointerId: p.pointerId } : null
		};
	}

	#startTask(
		inputMode: 'pointer' | 'keyboard',
		taskId: string,
		op: TaskOp,
		rowTop = this.#rowTops.get(taskId) ?? 0,
		p?: PointerDragPayload
	): boolean {
		const tl = this.#tl;
		const task = this.#taskForGesture(taskId, op);
		if (!tl || !task) return false;
		const origin = p
			? pxInstant(tl.scale, canvasX({ clientX: p.startX, clientY: p.startY }, tl.viewport))
			: op === 'resize-end'
				? task.end
				: task.start;
		this.#g = {
			kind: 'task',
			initOp: op,
			operation: op,
			task,
			taskId,
			...this.#timeBase(tl, inputMode, taskCal(this.c.schedule.model, task), origin, rowTop, p)
		};
		if (p) this.#onTimeMove(p);
		return true;
	}

	#startRange(
		inputMode: 'pointer' | 'keyboard',
		anchor: Date,
		rowTop: number,
		p: PointerDragPayload | null,
		keyboardTaskId: string | null,
		parentId?: string
	): boolean {
		const tl = this.#tl;
		if (!tl || this.#busy() || !this.c.interactions.createRange) return false;
		this.#g = {
			kind: 'range',
			keyboardTaskId,
			parentId,
			...this.#timeBase(
				tl,
				inputMode,
				calRuntime(this.c.schedule.model.projectCalendar),
				new Date(anchor),
				rowTop,
				p
			)
		};
		if (p) this.#onTimeMove(p);
		return true;
	}

	#onTimeMove(p: PointerDragPayload) {
		this.#updatePtr({ clientX: p.x, clientY: p.y });
		if (this.#g) this.#autoScroll();
	}
	#endTime(p: PointerDragPayload) {
		this.#updatePtr({ clientX: p.x, clientY: p.y });
		this.#commitTime();
	}

	#startDep(
		transport: 'pointer' | 'keyboard',
		src: DepSrc,
		p: PointerDragPayload | null,
		kbPt?: Pt
	): boolean {
		const tl = this.#tl;
		const pt = kbPt ?? this.#depPts.get(`dep:${src.taskId}:${src.endpoint}`);
		if (!tl || !pt || this.#busy() || !this.canCreateDep(src.taskId)) return false;
		this.#depCache.clear();
		this.#g = {
			kind: 'dependency',
			transport,
			src: { ...src, point: pt },
			ptr: p ? { clientX: p.x, clientY: p.y } : { clientX: 0, clientY: 0 },
			ptrPt: p ? this.#toCanvas(p.x, p.y) : pt,
			target: null,
			resolution: pendingInteraction,
			scale: tl.scale,
			boundary: this.c.modelBoundary,
			cap: p ? { node: p.node, pointerId: p.pointerId } : null
		};
		if (p) this.#updateDepPtr(src, p);
		return true;
	}

	#beginKbDep(taskId: string, endpoint: DepEp): boolean {
		const pt = this.#kbDepPt(taskId, endpoint);
		if (!pt || !this.#startDep('keyboard', { taskId, endpoint }, null, pt)) return false;
		if (this.#moveKbDep(1) || this.#moveKbDep(-1)) return true;
		this.cancel();
		return false;
	}
	#moveKbDep(step: -1 | 1): boolean {
		const g = this.#g;
		if (g?.kind !== 'dependency' || g.transport !== 'keyboard') return false;
		let idx = this.#rows.indexOf(g.target?.taskId ?? g.src.taskId);
		if (idx < 0) idx = this.#rows.indexOf(g.src.taskId);
		for (let i = idx + step; this.#rows[i]; i += step) {
			const id = this.#rows[i];
			if (id === g.src.taskId) continue;
			const ep = g.target?.endpoint ?? 'start';
			const pt = this.#kbDepPt(id, ep);
			if (pt) return this.#setKbDepTarget(id, ep, pt);
		}
		return false;
	}
	#setKbDepEp(ep: DepEp): boolean {
		const g = this.#g;
		if (g?.kind !== 'dependency' || g.transport !== 'keyboard' || !g.target) return false;
		const pt = this.#kbDepPt(g.target.taskId, ep);
		return pt ? this.#setKbDepTarget(g.target.taskId, ep, pt) : false;
	}

	#adjustKb(delta: -1 | 1): boolean {
		const g = this.#g;
		if (!g || g.kind === 'dependency' || g.inputMode !== 'keyboard') return false;
		if (g.boundary !== this.c.modelBoundary) {
			this.reconcileControlledState();
			return false;
		}
		if (g.kind === 'task') {
			const steps = g.steps + delta;
			return this.#evalTask({ ...g, steps }, () =>
				deriveTaskKb(g.task, g.initOp, steps, g.cal, this.c.snapDuration)
			);
		}
		const steps = g.steps + delta || delta;
		return this.#evalRange(
			{ ...g, steps },
			() => deriveRangeKb(g.origin, steps, g.cal, this.c.snapDuration, g.parentId),
			(p) => scalePx(g.scale, steps > 0 ? p.end : p.start)
		);
	}

	#commitKb(): boolean {
		const g = this.#g;
		if (!g) return false;
		if (g.kind === 'dependency') return g.transport === 'keyboard' && this.#commitDep();
		return g.inputMode === 'keyboard' && this.#commitTime();
	}

	#abortStale(g: Gesture<T>, message: string) {
		this.cancel();
		const taskId =
			g.kind === 'task' ? g.task.id : g.kind === 'dependency' ? g.src.taskId : undefined;
		this.#block(
			'stale',
			g.kind === 'dependency' ? g.transport : g.inputMode,
			message,
			taskId ? { taskId } : undefined
		);
	}

	#checkValidRange(start: Date | undefined, end: Date | undefined) {
		const vr = this.c.validRange;
		if (vr && start && end && (start < vr.start || end > vr.end))
			fail('invalid-range', 'Outside validRange.');
	}

	#tryEval<G extends Extract<Gesture<T>, { kind: 'task' | 'range' }>>(
		g: G,
		run: () => { next: G; ok: boolean }
	): boolean {
		try {
			const { next, ok } = run();
			this.#g = next;
			return ok;
		} catch (e) {
			if (!(e instanceof GanttChartError)) throw e;
			this.#g = {
				...g,
				resolution: rej(blockReason(e), e.message),
				workingDurationMinutes: 0
			} as Gesture<T>;
			return false;
		}
	}

	#evalTask(
		g: Extract<Gesture<T>, { kind: 'task' }>,
		derive: () => { kind: TaskOp; task: Task<T>; mins: number },
		ptrPx?: number
	): boolean {
		return this.#tryEval(g, () => {
			const ch = derive();
			checkTasks([ch.task]);
			this.#checkValidRange(ch.task.start, ch.task.end);
			const prop: TaskProp<T> = {
				kind: ch.kind,
				source: g.inputMode,
				previousTask: g.task,
				task: ch.task,
				propagatedTasks: []
			};
			const ok = this.c.mutationPolicy?.task?.validate?.(prop) !== false;
			const px =
				ptrPx ??
				(!ch.task.start || !ch.task.end
					? 0
					: scalePx(
							g.scale,
							ch.kind === 'progress'
								? new Date(
										ch.task.start.getTime() +
											(ch.task.end.getTime() - ch.task.start.getTime()) * (ch.task.progress ?? 0)
									)
								: ch.kind === 'resize-start'
									? ch.task.start
									: ch.task.end
						));
			return {
				ok,
				next: {
					...g,
					operation: ch.kind,
					pointerCanvasX: px,
					resolution: ok ? acceptInteraction(prop) : rej('custom-policy', POLICY_MSG, prop),
					workingDurationMinutes: ch.mins
				}
			};
		});
	}

	#evalRange(
		g: Extract<Gesture<T>, { kind: 'range' }>,
		derive: () => { proposal: RangeProp; mins: number },
		pxOf: (p: RangeProp) => number
	): boolean {
		return this.#tryEval(g, () => {
			const { proposal, mins } = derive();
			if (
				!Number.isFinite(proposal.start.getTime()) ||
				!Number.isFinite(proposal.end.getTime()) ||
				proposal.start >= proposal.end
			)
				fail('invalid-range', 'Range must be half-open.');
			this.#checkValidRange(proposal.start, proposal.end);
			const ok = this.c.mutationPolicy?.range?.validate?.(proposal) !== false;
			return {
				ok,
				next: {
					...g,
					pointerCanvasX: pxOf(proposal),
					resolution: ok ? acceptInteraction(proposal) : rej('custom-policy', POLICY_MSG, proposal),
					workingDurationMinutes: mins
				}
			};
		});
	}

	#updatePtr(ptr: Coords) {
		const [g, tl] = [this.#g, this.#tl];
		if (!g || !tl || g.kind === 'dependency') return;
		if (g.boundary !== this.c.modelBoundary) return this.reconcileControlledState();
		if (g.scale.key !== tl.scale.key) return this.reconcileScale(tl.scale);
		const b = tl.viewport.getBoundingClientRect();
		const px = Math.max(
			0,
			Math.min(tl.viewport.scrollWidth, ptr.clientX - b.left + tl.viewport.scrollLeft)
		);
		if (
			ptr.clientX < b.left ||
			ptr.clientX > b.right ||
			ptr.clientY < b.top ||
			ptr.clientY > b.bottom
		) {
			this.#g = {
				...g,
				ptr,
				pointerCanvasX: px,
				resolution: rej(
					'invalid-target',
					'Pointer outside viewport.',
					g.resolution.state === 'pending' ? null : g.resolution.proposal
				)
			} as Gesture<T>;
			return;
		}
		const inst = pxInstant(g.scale, px);
		if (g.kind === 'range')
			this.#evalRange(
				{ ...g, ptr, pointerCanvasX: px },
				() => deriveRangePtr(g.origin, inst, g.cal, this.c.snapDuration, g.inputMode, g.parentId),
				() => px
			);
		else
			this.#evalTask(
				{ ...g, ptr, pointerCanvasX: px },
				() =>
					g.initOp === 'progress'
						? deriveProgress(g.task, progDelta(g, px), g.cal)
						: deriveTaskPtr(g.task, g.initOp, g.origin, inst, g.cal, this.c.snapDuration),
				px
			);
	}

	#commitTime(): boolean {
		const g = this.#g;
		if (!g || g.kind === 'dependency') return false;
		if (g.resolution.state !== 'accepted') {
			this.cancel();
			this.#block(
				g.resolution.state === 'rejected' ? g.resolution.reason : 'invalid-target',
				g.inputMode,
				g.resolution.state === 'rejected'
					? g.resolution.message
					: `No valid ${g.inputMode} ${g.kind} proposal.`,
				g.kind === 'task' ? { taskId: g.task.id } : undefined
			);
			return false;
		}
		try {
			if (g.kind === 'range') {
				if (this.c.mutationPolicy?.range?.validate?.(g.resolution.proposal) === false) {
					this.#block('custom-policy', g.inputMode, POLICY_MSG);
					return false;
				}
				this.c.eventHandlers?.onSelect?.(g.resolution.proposal);
				return true;
			}
			const { kind, previousTask: prev, task: next } = g.resolution.proposal;
			const sameR = (a: { start?: Date; end?: Date }, b?: { start?: Date; end?: Date }) =>
				a.start?.getTime() === b?.start?.getTime() && a.end?.getTime() === b?.end?.getTime();
			const noop =
				kind === 'progress'
					? prev.progress === next.progress
					: sameR(prev, next) &&
						prev.segments?.length === next.segments?.length &&
						(prev.segments ?? []).every((s, i) => sameR(s, next.segments?.[i]));
			if (noop) return true;
			const did = this.c.updateTaskWithKind(next, kind, g.inputMode, g.boundary.tasks);
			if (!did) this.#block('custom-policy', g.inputMode, POLICY_MSG, { taskId: g.task.id });
			return did;
		} catch (e) {
			if (g.kind !== 'task' || !(e instanceof GanttChartError) || e.code !== 'stale-transaction')
				throw e;
			this.#block('stale', g.inputMode, e.message, { taskId: g.task.id });
			return false;
		} finally {
			this.cancel();
		}
	}

	#updateDepCoords(src: DepSrc, ptr: Coords) {
		const g = this.#g;
		if (g?.kind !== 'dependency') return;
		if (g.boundary !== this.c.modelBoundary) return this.reconcileControlledState();
		const ptrPt = this.#toCanvas(ptr.clientX, ptr.clientY);
		const el = document
			.elementFromPoint(ptr.clientX, ptr.clientY)
			?.closest<HTMLElement>(PART('dependency-handle'));
		const taskId = el && this.#tl?.viewport.contains(el) ? el.dataset.taskId : undefined;
		const ep = el?.dataset.endpoint;
		const target: DepSrc | null =
			taskId && (ep === 'start' || ep === 'end') ? { taskId, endpoint: ep } : null;
		this.#g = target
			? {
					...g,
					ptr,
					ptrPt,
					target: {
						...target,
						point: this.#depPts.get(`dep:${target.taskId}:${target.endpoint}`) ?? ptrPt
					},
					resolution: this.#valDep(src, target)
				}
			: { ...g, ptr, ptrPt, target: null, resolution: pendingInteraction };
	}

	#updateDepPtr(src: DepSrc, p: PointerDragPayload) {
		this.#updateDepCoords(src, { clientX: p.x, clientY: p.y });
		if (this.#g?.kind === 'dependency') this.#autoScroll();
	}

	#finishDepPtr(src: DepSrc, p: PointerDragPayload) {
		if (this.#g?.kind !== 'dependency' || this.#g.transport !== 'pointer') return;
		try {
			this.#updateDepPtr(src, p);
			if (this.#g?.kind !== 'dependency') return;
			if (!this.#g.target) return this.#cancelDismiss();
			this.#commitDep();
		} catch (e) {
			this.cancel();
			throw e;
		}
	}

	#commitDep(): boolean {
		const g = this.#g;
		if (g?.kind !== 'dependency') return false;
		if (g.resolution.state !== 'accepted') {
			const r = g.resolution.state === 'rejected' ? g.resolution : null;
			const hadTarget = g.target !== null;
			this.cancel();
			if (hadTarget)
				this.#block(
					r?.reason ?? 'invalid-target',
					g.transport,
					r?.message ?? 'Invalid dependency target.',
					{ taskId: g.src.taskId }
				);
			return false;
		}
		const req = g.resolution.proposal;
		try {
			const dc = this.c.interactionOptions?.dependencyCreation;
			const create =
				(dc ? dc.create : undefined) ?? fail('invalid-operation', 'createDependency required.');
			const dep = create(req);
			assertDep(req, dep);
			const ok = this.c.addDependencyInternal(dep, g.transport);
			if (!ok)
				this.#block('custom-policy', g.transport, 'Policy rejected dependency.', {
					dependencyId: dep.id
				});
			return ok;
		} catch (e) {
			if (!(e instanceof GanttChartError) || !DEP_REJECT.has(e.code)) throw e;
			this.#block(blockReason(e), g.transport, e.message, { taskId: g.src.taskId });
			return false;
		} finally {
			this.cancel();
		}
	}

	#setKbDepTarget(taskId: string, endpoint: DepEp, point: Pt): boolean {
		const g = this.#g;
		if (g?.kind !== 'dependency' || g.transport !== 'keyboard') return false;
		this.#g = {
			...g,
			ptrPt: point,
			target: { taskId, endpoint, point },
			resolution: this.#valDep(g.src, { taskId, endpoint })
		};
		return true;
	}

	#kbDepPt(taskId: string, ep: DepEp): Pt | null {
		const [scale, rh, idx, n] = [
			this.#g?.scale ?? this.#tl?.scale,
			this.#tl?.rowHeight,
			this.#rows.indexOf(taskId),
			this.c.schedule.resolvedTasksById.get(taskId)
		];
		const inst = ep === 'start' ? n?.resolvedStart : n?.resolvedEnd;
		return scale && rh && idx >= 0 && inst
			? { x: scalePx(scale, inst), y: idx * rh + rh / 2 }
			: null;
	}

	#valDep(src: DepSrc, dst: DepSrc): Res<DepReq> {
		const key = `${src.taskId}:${src.endpoint}:${dst.taskId}:${dst.endpoint}`;
		const cached = this.#depCache.get(key);
		if (cached) return cached;
		const req: DepReq = {
			fromTaskId: src.taskId,
			fromEndpoint: src.endpoint,
			toTaskId: dst.taskId,
			toEndpoint: dst.endpoint,
			type: depType(src.endpoint, dst.endpoint)
		};
		let res: Res<DepReq>;
		try {
			if (!isDepEditable(this.#tasks().get(dst.taskId)))
				fail('read-only', 'Target task read-only.');
			checkNewDep(this.c.schedule.model, req);
			res = acceptInteraction(req);
		} catch (e) {
			if (!(e instanceof GanttChartError)) throw e;
			res = rej(blockReason(e), e.message, req);
		}
		this.#depCache.set(key, res);
		return res;
	}

	#toCanvas(x: number, y: number): Pt {
		const tl = this.#tl;
		if (!tl) return { x: 0, y: 0 };
		const b = tl.viewport.getBoundingClientRect();
		return {
			x: Math.max(0, Math.min(tl.viewport.scrollWidth, x - b.left + tl.viewport.scrollLeft)),
			y: Math.max(0, Math.min(b.height, y - b.top))
		};
	}

	#taskForGesture(id: string, op: TaskOp): SchedTask<T> | null {
		if (this.#busy()) return null;
		const t = this.#tasks().get(id);
		if (!t || t.readOnly || !t.start || !t.end) return null;
		const ix = this.c.interactions;
		if (op === 'progress')
			return t.type !== 'milestone' && t.progressEditable !== false && ix.resizeProgress ? t : null;
		if (op === 'move') return ix.moveTask && t.draggable !== false ? t : null;
		return t.type !== 'milestone' &&
			t.resizable !== false &&
			(op === 'resize-start' ? ix.resizeStart : ix.resizeEnd)
			? t
			: null;
	}

	#autoScroll() {
		this.#runRaf(() => {
			const [g, tl] = [this.#g, this.#tl];
			if (
				!g ||
				!tl ||
				(g.kind === 'dependency' ? g.transport !== 'pointer' : g.inputMode !== 'pointer')
			)
				return false;
			let moved = edgeScroll(tl.viewport, g.ptr.clientX, null);
			if (g.kind === 'dependency' && tl.verticalScroller) {
				const vs = tl.verticalScroller;
				const page = vs === document.documentElement || vs === document.body;
				moved = edgeScroll(page ? null : vs, null, g.ptr.clientY) || moved;
			}
			if (!moved) return false;
			if (g.kind === 'dependency') this.#updateDepCoords(g.src, g.ptr);
			else this.#updatePtr(g.ptr);
			return Boolean(this.#g && this.#tl === tl);
		});
	}

	#armSupp(taskId: string, pointerId: number, waitUp: boolean) {
		this.#clearSupp();
		this.#suppressedId = taskId;
		const arm = () => {
			this.#suppOff?.();
			const t = setTimeout(() => this.#clearSupp(), 700);
			this.#suppOff = () => clearTimeout(t);
		};
		if (!waitUp) return arm();
		const ac = new AbortController();
		const onEnd = (e: PointerEvent) => e.pointerId === pointerId && arm();
		window.addEventListener('pointerup', onEnd, { capture: true, signal: ac.signal });
		window.addEventListener('pointercancel', onEnd, { capture: true, signal: ac.signal });
		this.#suppOff = () => ac.abort();
	}

	#clearSupp() {
		this.#suppOff?.();
		this.#suppOff = null;
		this.#suppressedId = null;
	}

	#setTarget(target: FocusTarget, sel: Sel) {
		this.activeTarget = target;
		if (!this.c.disabled) this.c.select(sel);
	}
	#focus(scrollTaskId: string | undefined, pred: (el: HTMLElement) => boolean): boolean {
		if (scrollTaskId) this.c.scrollToTask(scrollTaskId);
		this.#scheduleFocus(pred);
		return true;
	}

	#handleMod(e: KeyboardEvent): boolean {
		if (!(e.metaKey || e.ctrlKey) || e.altKey) return false;
		const k = e.key.toLowerCase();
		let ok: boolean;
		try {
			if (k === 'c' && !e.shiftKey) ok = this.c.copySelection();
			else if (k === 'v' && !e.shiftKey) ok = this.c.paste();
			else if ((k === 'z' && e.shiftKey) || (k === 'y' && !e.shiftKey)) ok = this.c.redo();
			else if (k === 'z' && !e.shiftKey) ok = this.c.undo();
			else return false;
		} catch (err) {
			this.reportKbErr(err);
			ok = true;
		}
		if (ok) e.preventDefault();
		return ok;
	}

	#handleMode(e: KeyboardEvent) {
		const mode = this.keyboardMode;
		if (!mode) return;
		if (e.key === 'Enter') {
			e.preventDefault();
			try {
				this.#commitKb();
			} finally {
				this.focusTask(mode.taskId);
			}
			return;
		}
		const dir = this.c.direction === 'rtl' ? -1 : 1;
		const step = e.key === 'ArrowLeft' ? -dir : e.key === 'ArrowRight' ? dir : 0;
		if (mode.kind !== 'dependency') {
			if (step) {
				e.preventDefault();
				this.#adjustKb(step as -1 | 1);
			}
		} else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
			e.preventDefault();
			this.#moveKbDep(e.key === 'ArrowUp' ? -1 : 1);
		} else if (step) {
			e.preventDefault();
			this.#setKbDepEp(step < 0 ? 'start' : 'end');
		}
	}

	#handleTaskNav(e: KeyboardEvent, taskId: string) {
		const k = e.key;
		if (k === 'ArrowUp' || k === 'ArrowDown') {
			e.preventDefault();
			const next = this.#rows[this.#rows.indexOf(taskId) + (k === 'ArrowUp' ? -1 : 1)];
			if (next) this.focusTask(next);
			return;
		}
		if (k === (this.c.direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft')) {
			e.preventDefault();
			this.focusCell(taskId, this.#cols.at(-1));
			return;
		}
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		const lk = k.toLowerCase();
		const m = this.c.messages;
		const task = this.#tasks().get(taskId);
		const op = KEY_OP[lk as keyof typeof KEY_OP];
		if (!op && lk !== 'd' && lk !== 'r') return;
		e.preventDefault();
		if (op)
			return this.announce(
				task && this.#startTask('keyboard', taskId, op)
					? m.ganttChartKeyboardMode(op, task.title)
					: m.ganttChartInvalidTarget(op)
			);
		if (lk === 'd')
			return this.announce(
				task && this.#beginKbDep(taskId, e.shiftKey ? 'start' : 'end')
					? m.ganttChartKeyboardMode(m.ganttChartDependencyAction, task.title)
					: m.ganttChartInvalidTarget('dependency')
			);
		if (!task) return;
		const anchor = task.end ?? task.start ?? this.c.schedule.analysis.projectRange?.start;
		if (!anchor) return this.announce(m.ganttChartInvalidTarget('unscheduled task'));
		const ok = this.#startRange(
			'keyboard',
			anchor,
			Math.max(0, this.#rows.indexOf(taskId)) * this.#rowH,
			null,
			taskId,
			task.parentId
		);
		if (ok) this.#adjustKb(1);
		this.announce(
			ok
				? m.ganttChartKeyboardMode(m.ganttChartRangeAction, task.title)
				: m.ganttChartInvalidTarget('range')
		);
	}

	#handleDelete(e: KeyboardEvent) {
		const s = this.c.selection;
		if (s.kind === null) return;
		e.preventDefault();
		const target = this.activeTarget;
		const [rows, cols, deps] = [this.#rows, this.#cols, this.#deps];
		try {
			const ok =
				s.kind === 'dependency'
					? this.c.removeDependencyFromKeyboard(s.dependencyId)
					: this.c.removeTaskFromKeyboard(s.taskId);
			if (!ok)
				return this.announce(this.c.messages.ganttChartInvalidTarget('policy rejected deletion'));
			// The selection went with it: the focus goes on from where it was.
			void tick().then(() => {
				if (this.activeTarget || this.#rows === rows) return;
				this.activeTarget = target;
				this.#reconcileFocus(rows, cols, deps);
			});
		} catch (err) {
			this.reportKbErr(err);
		}
	}

	#reconcileFocus(
		prevRows: readonly string[],
		prevCols: readonly string[],
		prevDeps: readonly string[]
	) {
		const t = this.activeTarget;
		const ctrl = getSelTarget(this.c.selection, this.#rows, this.#cols, this.#deps);
		if (ctrl && !sameTarget(t, ctrl)) return void this.#moveFocus(ctrl);
		if (!t) return void (this.activeTarget = ctrl);
		if (
			t.kind === 'dependency'
				? this.#deps.includes(t.dependencyId)
				: this.#rows.includes(t.taskId) && (t.kind !== 'cell' || this.#cols.includes(t.columnId))
		)
			return;
		const depId =
			t.kind === 'dependency' ? clampRovingKey(prevDeps, t.dependencyId, this.#deps) : null;
		if (depId) {
			if (this.#moveFocus({ kind: 'dependency', dependencyId: depId }))
				this.#announceRestored(depId);
			return;
		}
		const taskId = clampRovingKey(prevRows, t.kind === 'dependency' ? '' : t.taskId, this.#rows);
		if (!taskId) return void (this.activeTarget = null);
		const columnId =
			clampRovingKey(prevCols, t.kind === 'cell' ? t.columnId : '', this.#cols) ?? 'title';
		if (
			this.#moveFocus(
				t.kind === 'task' ? { kind: 'task', taskId } : { kind: 'cell', taskId, columnId }
			)
		)
			this.#announceRestored(taskId);
	}

	#moveFocus(target: FocusTarget): boolean {
		if (this.c.disabled || !canMoveFocus('[data-task-id], [data-dependency-id]')) {
			this.activeTarget = target;
			return false;
		}
		return target.kind === 'task'
			? this.focusTask(target.taskId)
			: target.kind === 'dependency'
				? this.focusDependency(target.dependencyId)
				: this.focusCell(target.taskId, target.columnId);
	}

	#announceRestored = (id: string) =>
		this.announce(this.c.messages.ganttChartFocusRestored(this.#tasks().get(id)?.title ?? id));

	#scheduleFocus(pred: (el: HTMLElement) => boolean) {
		const root = this.#root;
		if (!root) return;
		this.#cancelFocus();
		const find = () =>
			Array.from(root.querySelectorAll<HTMLElement>('[data-gantt-chart-part]')).find(pred);
		const now = find();
		if (now) return now.focus({ preventScroll: true });
		let n = 8;
		const tick = () => {
			this.#focusFrame = requestAnimationFrame(() => {
				this.#focusFrame = null;
				const el = this.#root === root ? find() : undefined;
				if (el) el.focus({ preventScroll: true });
				else if (this.#root === root && --n > 0) tick();
			});
		};
		tick();
	}

	#cancelFocus() {
		if (this.#focusFrame !== null) cancelAnimationFrame(this.#focusFrame);
		this.#focusFrame = null;
	}

	reportKbErr(err: unknown) {
		if (!(err instanceof GanttChartError)) throw err;
		this.announce(this.c.messages.ganttChartInvalidTarget(err.message));
		this.#block(blockReason(err), 'keyboard', err.message);
	}
}

/* ── Pure Helpers ───────────────────────────────────────────────────────── */

const isDepEditable = <T extends object>(t: Task<T> | undefined) =>
	Boolean(t && !t.readOnly && t.dependencyEditable !== false);
const canvasX = (p: Coords, vp: HTMLElement) => {
	const b = vp.getBoundingClientRect();
	return Math.max(0, Math.min(vp.scrollWidth, p.clientX - b.left + vp.scrollLeft));
};
const getSelTarget = (
	s: Sel,
	rows: readonly string[],
	cols: readonly string[],
	deps: readonly string[]
): FocusTarget | null =>
	s.kind === 'task' && rows.includes(s.taskId)
		? { kind: 'task', taskId: s.taskId }
		: s.kind === 'dependency' && deps.includes(s.dependencyId)
			? { kind: 'dependency', dependencyId: s.dependencyId }
			: s.kind === 'cell' && rows.includes(s.taskId) && cols.includes(s.cell.columnId)
				? { kind: 'cell', taskId: s.taskId, columnId: s.cell.columnId }
				: null;
const sameTarget = (a: FocusTarget | null, b: FocusTarget) =>
	!!a &&
	a.kind === b.kind &&
	(a.kind === 'dependency'
		? a.dependencyId === (b as typeof a).dependencyId
		: a.kind === 'task'
			? a.taskId === (b as typeof a).taskId
			: a.taskId === (b as typeof a).taskId && a.columnId === (b as typeof a).columnId);
const isEditable = (t: EventTarget | null) =>
	t instanceof HTMLElement &&
	(t.isContentEditable ||
		t instanceof HTMLInputElement ||
		t instanceof HTMLTextAreaElement ||
		t instanceof HTMLSelectElement);

function interactionKey<T extends object>(s: GanttActiveInteraction<T>): string {
	const src =
		s.kind === 'task'
			? `t:${s.taskId}:${s.operation}`
			: s.kind === 'row'
				? `r:${s.taskId}`
				: s.kind;
	const r = s.resolution;
	if (r.state === 'pending') return `${src}:p`;
	const st = r.state === 'rejected' ? `${src}:x:${r.reason}` : `${src}:a`;
	if (!r.proposal) return st;
	if (s.kind === 'range') {
		const p = r.proposal as RangeProp;
		return `${st}:${p.start.getTime()}:${p.end.getTime()}`;
	}
	if (s.kind === 'dependency') {
		const { fromTaskId, fromEndpoint, toTaskId, toEndpoint, type } = r.proposal as DepReq;
		return `${st}:${fromTaskId}:${fromEndpoint}:${toTaskId}:${toEndpoint}:${type}`;
	}
	if (s.kind === 'row') {
		const { targetTaskId, position, parentId, intent } = r.proposal as DropProposal;
		return `${st}:${targetTaskId}:${position}:${parentId}:${intent}`;
	}
	const t = (r.proposal as GanttTaskProposal<T>).task;
	return t?.start && t.end
		? `${st}:${t.start.getTime()}:${t.end.getTime()}:${t.progress ?? ''}`
		: `${st}:u`;
}

function progDelta<T extends object>(g: Extract<Gesture<T>, { kind: 'task' }>, px: number): number {
	const init = Math.max(0, Math.min(1, g.task.progress ?? 0));
	const [sX, eX, oX, dir] = [
		scalePx(g.scale, g.task.start),
		scalePx(g.scale, g.task.end),
		scalePx(g.scale, g.origin),
		g.scale.direction === 'rtl' ? -1 : 1
	];
	const d = (px - oX) * dir;
	if (!d) return 0;
	const span = Math.max(0, (d < 0 ? oX - sX : eX - oX) * dir);
	const frac = span ? Math.min(1, Math.abs(d) / span) : 1;
	return d < 0 ? -init * frac : (1 - init) * frac;
}

const taskRes = <T extends object>(kind: TaskOp, task: Task<T>, cal: CalRt) => ({
	kind,
	task,
	mins: taskWorkMins(task, cal) ?? 0
});

function deriveProgress<T extends object>(task: Task<T>, delta: number, cal: CalRt) {
	if (!task.start || !task.end || task.type === 'milestone' || !Number.isFinite(delta))
		fail('invalid-operation', 'Progress not editable.');
	return taskRes(
		'progress',
		{ ...task, progress: Math.max(0, Math.min(1, (task.progress ?? 0) + delta)) } as Task<T>,
		cal
	);
}

function deriveTaskKb<T extends object>(
	task: Task<T>,
	op: TaskOp,
	steps: number,
	cal: CalRt,
	snap: GanttDuration
) {
	if (!Number.isInteger(steps)) fail('invalid-operation', 'Steps must be integer.');
	if (op === 'progress') return deriveProgress(task, steps * 0.05, cal);
	if (!task.start || !task.end) fail('invalid-operation', 'Task unscheduled.');
	const delta = steps * snapMins(snap, cal);
	if (op === 'move')
		return taskRes('move', moveTaskToStart(task, addWork(task.start, delta, cal), cal), cal);
	return buildResized(
		task,
		op,
		addWork(op === 'resize-start' ? task.start : task.end, delta, cal),
		cal,
		true
	);
}

function deriveTaskPtr<T extends object>(
	task: Task<T>,
	op: Exclude<TaskOp, 'progress'>,
	orig: Date,
	ptr: Date,
	cal: CalRt,
	snap: GanttDuration
) {
	if (!task.start || !task.end) fail('invalid-operation', 'Task unscheduled.');
	const edge = op === 'resize-end' ? task.end : task.start;
	const delta = ptrSnapDelta(edge, orig, ptr, snap, cal.calendar.timeZone);
	if (!delta) return taskRes(op, task, cal);
	if (op === 'move') {
		const sh = (d: Date) => new Date(d.getTime() + delta);
		const segs =
			task.type === 'milestone'
				? undefined
				: task.segments?.map((s) => ({ start: sh(s.start), end: sh(s.end) }));
		return taskRes(
			'move',
			{
				...task,
				start: sh(task.start),
				end: sh(task.end),
				...(segs ? { segments: segs } : {})
			} as Task<T>,
			cal
		);
	}
	return buildResized(task, op, new Date(edge.getTime() + delta), cal, false);
}

function buildResized<T extends object>(
	task: Task<T>,
	op: 'resize-start' | 'resize-end',
	rawEdge: Date,
	cal: CalRt,
	working: boolean
) {
	if (task.type === 'milestone') fail('invalid-operation', 'Milestone cannot resize.');
	const isStart = op === 'resize-start' ? rawEdge < task.end! : rawEdge < task.start!;
	const edge = working && isStart ? addWork(rawEdge, 0, cal) : rawEdge;
	const fixed = op === 'resize-start' ? task.end! : task.start!;
	const [start, end] = isStart ? [edge, fixed] : [fixed, edge];
	let segments = task.segments;
	const span = (a: Date, b: Date) => (working ? workMins(a, b, cal) : b.getTime() - a.getTime());
	const [sDur, nDur] = [span(task.start!, task.end!), span(start, end)];
	if ((!working || segments) && (sDur <= 0 || nDur <= 0))
		fail(working ? 'invalid-segments' : 'invalid-range', 'No resizable span.');
	if (segments) {
		const map = (d: Date) => {
			const r = span(task.start!, d) / sDur;
			return working
				? addWork(start, r * nDur, cal)
				: new Date(Math.round(start.getTime() + r * nDur));
		};
		segments = segments.map((s) => ({ start: map(s.start), end: map(s.end) }));
	}
	return taskRes(
		isStart ? 'resize-start' : 'resize-end',
		{
			...task,
			start: new Date(start),
			end: new Date(end),
			...(segments ? { segments } : {})
		} as Task<T>,
		cal
	);
}

function deriveRangePtr(
	orig: Date,
	ptr: Date,
	cal: CalRt,
	snap: GanttDuration,
	source: RangeProp['source'],
	parentId?: string
) {
	const delta = ptrSnapDelta(orig, orig, ptr, snap, cal.calendar.timeZone);
	if (!delta) fail('invalid-operation', 'Need at least one snap step.');
	const edge = new Date(orig.getTime() + delta);
	const [start, end] = delta > 0 ? [new Date(orig), edge] : [edge, new Date(orig)];
	return {
		proposal: { source, start, end, ...(parentId !== undefined ? { parentId } : {}) },
		mins: workMins(start, end, cal)
	};
}

function deriveRangeKb(
	orig: Date,
	steps: number,
	cal: CalRt,
	snap: GanttDuration,
	parentId?: string
) {
	if (!Number.isInteger(steps) || !steps)
		fail('invalid-operation', 'Range steps must be non-zero.');
	const dur = Math.abs(steps) * snapMins(snap, cal);
	const o = addWork(orig, 0, cal);
	const [start, end] = steps > 0 ? [o, addWork(o, dur, cal)] : [subWork(o, dur, cal), o];
	return {
		proposal: {
			source: 'keyboard' as const,
			start,
			end,
			...(parentId !== undefined ? { parentId } : {})
		},
		mins: dur
	};
}

function ptrSnapDelta(src: Date, orig: Date, ptr: Date, dur: GanttDuration, tz: string): number {
	const el = ptr.getTime() - orig.getTime();
	if (!el) return 0;
	const [dir, abs] = [el < 0 ? -1 : 1, Math.abs(el)];
	const est = Math.floor(abs / nominalMs(dur));
	if (!Number.isSafeInteger(est)) fail('invalid-operation', 'Too many snap steps.');
	const step = (n: number) => stepDelta(src, n, dur, tz);
	let steps = dir * est;
	if (!steps && abs >= Math.abs(step(dir))) steps = dir;
	let snapped = step(steps);
	let corr = 0;
	const add = (s: number, d: number) => {
		const n = s + d;
		if (!Number.isSafeInteger(n) || n === s || ++corr > 1_024)
			fail('invalid-operation', 'Snap bound exceeded.');
		return n;
	};
	while (steps && Math.abs(snapped) > abs) snapped = step((steps = add(steps, -dir)));
	for (;;) {
		const ns = add(steps, dir);
		const nd = step(ns);
		if (Math.abs(nd) > abs) break;
		[steps, snapped] = [ns, nd];
	}
	return snapped;
}

function stepDelta(srcEdge: Date, steps: number, dur: GanttDuration, tz: string): number {
	if (!steps) return 0;
	if (dur.unit === 'minute' || dur.unit === 'hour') return steps * dur.value * UNIT_MS[dur.unit];
	try {
		const days = steps * dur.value * (dur.unit === 'week' ? 7 : 1);
		const whole = Math.trunc(days);
		const partial = (days - whole) * 1440 * MIN_MS;
		if (!whole) return partial;
		const p = zonedParts(srcEdge, tz);
		return (
			zonedTime({ ...p, ...addCivilDateDays(p, whole) }, tz).getTime() + partial - srcEdge.getTime()
		);
	} catch (e) {
		if (e instanceof GanttChartError) throw e;
		return fail('invalid-operation', 'snapDuration out of range.');
	}
}

function nominalMs(d: GanttDuration): number {
	const ms =
		d && Number.isFinite(d.value) && d.value > 0 ? d.value * (UNIT_MS[d.unit] || NaN) : NaN;
	if (!Number.isFinite(ms) || ms < 1 || ms > 8_640_000_000_000_000)
		fail('invalid-operation', 'Invalid snapDuration.');
	return ms;
}

function snapMins(d: GanttDuration, cal: CalRt): number {
	nominalMs(d);
	const m =
		d.unit === 'minute'
			? d.value
			: d.unit === 'hour'
				? d.value * 60
				: d.value * (d.unit === 'day' ? cal.standardDayMinutes : cal.standardWeekMinutes);
	return Number.isFinite(m) && m > 0
		? m
		: fail('schedule-conflict', 'Cannot resolve snapDuration.');
}
