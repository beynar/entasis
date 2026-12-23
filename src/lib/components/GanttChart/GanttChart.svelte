<script lang="ts" module>
	/* eslint-disable svelte/prefer-svelte-reactivity -- pure module-level helpers */
	import {
		dateFmt,
		fail,
		fmtNum,
		fmtPct,
		useGanttDirection,
		useGanttI18n,
		type GanttMessages
	} from './ganttChart.intl.js';
	import type { GanttActiveInteraction } from './ganttChart.interactions.svelte.js';
	import type { GanttChartProps } from './ganttChart.props.js';
	import { calRuntime } from './ganttChart.schedule.js';
	import {
		EMPTY_GANTT_SELECTION,
		GanttChartState,
		type GanttTimelineNavigation
	} from './ganttChart.state.svelte.js';
	import { useGanttChartTheme } from './ganttChart.theme.js';
	import type {
		GanttAssignment as Assign,
		GanttColumnDefinition as Col,
		GanttDependency as Dep,
		GanttDependencyGeometry as DepGeom,
		GanttLagUnit as LagUnit,
		GanttRange as Range,
		GanttResolvedDependency as ResDep,
		GanttResolvedTaskNode as Node,
		GanttResource as Res,
		GanttSelection as Sel,
		GanttSortDirection as SortDir,
		GanttTask as Task,
		GanttTaskGeometry,
		GanttZoomLevel as Zoom
	} from './ganttChart.types.js';
	import {
		colLabel,
		colValue,
		createScale,
		fmtColValue,
		isSemColor,
		overAllocMap,
		positionDep,
		positionTask,
		pxInstant,
		resolveCols,
		resolveResView,
		resolveRows,
		resolveShades,
		scaleCells,
		scalePx,
		scrollLeftFor,
		taskColor,
		visRangeOf,
		type PositionedTask,
		type RowModel,
		type TimeScale,
		type VirtualRow
	} from './ganttChart.view.js';

	type Bounds = Readonly<{ start: number; end: number }>;
	const EMPTY_ARR: never[] = [];
	const EMPTY_SET: ReadonlySet<string> = new Set();
	const MIN_GRID_W = 64;
	const entryBoxSize = (
		entry: ResizeObserverEntry | undefined,
		node: HTMLElement
	): readonly [number, number] => {
		if (!entry) return [node.clientWidth, node.clientHeight];
		const box = Array.isArray(entry.contentBoxSize)
			? entry.contentBoxSize[0]
			: (entry.contentBoxSize as unknown as ResizeObserverSize | undefined);
		if (box) return [Math.round(box.inlineSize), Math.round(box.blockSize)];
		return [Math.round(entry.contentRect.width), Math.round(entry.contentRect.height)];
	};
	const OVERSCAN = 6;
	const HEADER_H = { compact: 40, normal: 48, comfortable: 56 } as const;
	const CELL_PAD = { compact: [4, 10], normal: [6, 12], comfortable: [8, 14] } as const;
	const ICON_BTN =
		'text-neutral/55 hover:bg-neutral-muted/50 focus-visible:ring-focus/50 grid size-6 shrink-0 place-items-center rounded outline-none focus-visible:ring-2';
	const STICKY_HDR =
		'bg-surface-raised/95 sticky top-0 z-30 h-[var(--gantt-header-height)] overflow-x-clip backdrop-blur';
	const H_SCROLL =
		'min-w-0 overflow-x-auto overflow-y-hidden outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus/50';
	const PE_INSET = 'pointer-events-none absolute inset-0';
	const HDR_SEL = '[data-gantt-chart-part="grid-header"], [data-gantt-chart-part="time-header"]';
	const DEP_INPUT =
		'border-neutral-muted bg-surface text-neutral focus-visible:ring-focus/50 h-control-sm w-full min-w-0 rounded-md border px-2 outline-none focus-visible:ring-2';
	const TIP_CLS =
		'bg-surface border-neutral-muted text-neutral lift-2 pointer-events-auto fixed w-max max-w-72 rounded-md border px-2.5 py-1.5 text-xs';
	const DEP_TYPES = [
		['finish-start', 'Finish → start'],
		['start-start', 'Start → start'],
		['finish-finish', 'Finish → finish'],
		['start-finish', 'Start → finish']
	] as const;
	const LAG_UNITS = [
		['minute', 'Minutes'],
		['hour', 'Hours'],
		['day', 'Days'],
		['week', 'Weeks']
	] as const;

	const focusEditor = (el: HTMLInputElement) => queueMicrotask(() => (el.focus(), el.select()));
	const cloneRange = (r: { start: Date; end: Date }) => ({
		start: new Date(r.start),
		end: new Date(r.end)
	});
	const boxStyle = (g: GanttTaskGeometry) =>
		`left:${g.left}px;top:${g.top}px;width:${g.width}px;height:${g.height}px`;
	const colStyle = (c: { width?: number; minWidth?: number; maxWidth?: number }) =>
		`width:${c.width}px;min-width:${c.minWidth}px;max-width:${c.maxWidth}px`;
	const clampC = (p: number, b: Bounds, h: number) =>
		b.start + h > b.end - h ? (b.start + b.end) / 2 : Math.max(b.start + h, Math.min(b.end - h, p));
	const isVis = (px: number, b: Bounds) => px >= b.start && px <= b.end;
	const placeDet = (edge: number, pref: number, b: Bounds, h: number) =>
		pref - h >= b.start && pref + h <= b.end ? pref : clampC(edge - (pref - edge), b, h);
	const mOff = (edge: number, center: number) =>
		Math.sign(edge - center) * Math.min(12, Math.abs(edge - center));

	function isFocusVisible(el: Element): boolean {
		try {
			return el.matches(':focus-visible');
		} catch {
			return true;
		}
	}

	function computeFloatingPos(
		anchor: HTMLElement,
		floating: HTMLElement,
		preferred: 'top' | 'bottom',
		offset = 8
	): { left: number; top: number; side: 'top' | 'bottom' } {
		const a = anchor.getBoundingClientRect();
		const f = floating.getBoundingClientRect();
		const vv = window.visualViewport;
		const vpLeft = vv ? vv.offsetLeft : 0;
		const vpTop = vv ? vv.offsetTop : 0;
		const vpRight = vpLeft + (vv ? vv.width : window.innerWidth);
		const vpBot = vpTop + (vv ? vv.height : window.innerHeight);
		const pad = 8;
		const spaceAbove = a.top - vpTop - pad;
		const spaceBelow = vpBot - a.bottom - pad;
		let side = preferred;
		if (preferred === 'top' && spaceAbove < f.height + offset && spaceBelow > spaceAbove) {
			side = 'bottom';
		} else if (
			preferred === 'bottom' &&
			spaceBelow < f.height + offset &&
			spaceAbove > spaceBelow
		) {
			side = 'top';
		}
		const rawTop = side === 'top' ? a.top - f.height - offset : a.bottom + offset;
		const rawLeft = a.left + a.width / 2 - f.width / 2;
		const maxLeft = Math.max(vpLeft + pad, vpRight - f.width - pad);
		const maxTop = Math.max(vpTop + pad, vpBot - f.height - pad);
		return {
			left: Math.round(Math.max(vpLeft + pad, Math.min(maxLeft, rawLeft))),
			top: Math.round(Math.max(vpTop + pad, Math.min(maxTop, rawTop))),
			side
		};
	}

	function findScroller(el: HTMLElement): HTMLElement {
		for (let cur = el.parentElement; cur; cur = cur.parentElement) {
			const oy = getComputedStyle(cur).overflowY;
			if (oy === 'auto' || oy === 'scroll' || oy === 'overlay') return cur;
		}
		return document.scrollingElement instanceof HTMLElement
			? document.scrollingElement
			: document.documentElement;
	}

	function buildBarView<T extends object, D extends object, R extends object, A extends object>(
		p: PositionedTask<T>,
		chart: GanttChartState<T, D, R, A>,
		active: GanttActiveInteraction<T> | null,
		vis: Bounds,
		dir: -1 | 1,
		m: GanttMessages,
		fmt: Intl.DateTimeFormat,
		overSet: ReadonlySet<string>
	) {
		const n = p.node;
		const { task, type, taskId, resolvedStart: rs, resolvedEnd: re } = n;
		const assigns = chart.assignmentsByTaskId.get(taskId) ?? [];
		const resources: Res<R>[] = [];
		if (task.resourceIds?.length || assigns.length) {
			const ids = new Set<string>(task.resourceIds);
			for (const a of assigns) ids.add(a.resourceId);
			for (const id of ids) {
				const r = chart.schedule.model.resourcesById.get(id);
				if (r) resources.push(r);
			}
		}
		const overRes = resources.filter((r) => overSet.has(r.id));
		const isOver = overRes.length > 0;
		const resNames = resources.map((r) => r.title).join(', ');
		const isSel = chart.selection.kind === 'task' && chart.selection.taskId === taskId;
		const semColor = isSemColor(task.color) ? task.color : chart.color;
		const btv = { ...chart.themeVariants, color: semColor };
		const taskInt = active?.kind === 'task' && active.taskId === taskId ? active : null;
		const progInt = taskInt?.operation === 'progress' ? taskInt : null;
		const progProp =
			progInt && progInt.resolution.state !== 'pending' ? progInt.resolution.proposal : null;
		const progVal = progProp?.task?.progress ?? n.progress ?? 0;
		const isCrit = chart.display.criticalPath && n.isCritical;
		const isFocus = chart.interaction.isTaskTabStop(taskId);
		const editable = !task.readOnly && !chart.disabled;
		const canMove = type !== 'summary' && editable && task.draggable !== false;
		const canResize = type === 'task' && editable && task.resizable !== false;
		const canDep =
			chart.interaction.canCreateDep(taskId) && active?.kind !== 'task' && !chart.disabled;
		const handleTop = p.geometry.top + p.geometry.height / 2;
		const mkEdge = (edge: 'start' | 'end', px: number, s: -1 | 1) => ({
			edge,
			op: (edge === 'start' ? 'resize-start' : 'resize-end') as 'resize-start' | 'resize-end',
			px,
			vis: isVis(px, vis),
			rL: clampC(px + s * 12 * dir, vis, 12),
			dL: placeDet(px, px + s * 36 * dir, vis, 12)
		});
		const edges = [mkEdge('start', p.startX, -1), mkEdge('end', p.endX, 1)];

		const [minX, maxX] = [Math.min(p.startX, p.endX), Math.max(p.startX, p.endX)];
		const [vs, ve] = [Math.max(minX, vis.start), Math.min(maxX, vis.end)];
		let marker = p.startX + (p.endX - p.startX) * progVal;
		if (p.segments.length) {
			let rem = p.segments.reduce((s, seg) => s + seg.width, 0) * progVal;
			const last = p.segments.at(-1)!;
			marker = dir < 0 ? last.left : last.left + last.width;
			for (const seg of p.segments) {
				if (rem <= seg.width) {
					marker = dir < 0 ? seg.left + seg.width - rem : seg.left + rem;
					break;
				}
				rem -= seg.width;
			}
		}
		const ctrlP = n.progress ?? 0;
		const progLeft = progProp
			? clampC(Math.max(vs, Math.min(ve, progInt?.pointerCanvasX ?? marker)), vis, 14)
			: ctrlP <= 0 || ctrlP >= 1
				? clampC(
						(!p.segments.length ? p.startX + (p.endX - p.startX) * ctrlP : marker) +
							(ctrlP <= 0 ? dir : -dir) * Math.min(18, Math.max(0, ve - vs) / 2),
						vis,
						14
					)
				: clampC(marker, { start: vs, end: ve }, 14);
		const showProg =
			type === 'task' &&
			editable &&
			task.progressEditable !== false &&
			!(active?.kind === 'task' && active.operation !== 'progress') &&
			ve >= vs &&
			(Boolean(progProp) || isVis(marker, vis));

		const range =
			rs && re
				? rs.getTime() === re.getTime()
					? fmt.format(rs)
					: fmt.formatRange(rs, re)
				: m.ganttChartUnscheduled;
		const tSlack =
			n.totalSlackMinutes === null
				? null
				: m.ganttChartTotalSlack(fmtNum(m.locale, n.totalSlackMinutes));
		const fSlack =
			n.freeSlackMinutes === null
				? null
				: m.ganttChartFreeSlack(fmtNum(m.locale, n.freeSlackMinutes));
		const constraint = !task.constraint
			? null
			: task.constraint.type === 'as-soon-as-possible'
				? `${m.ganttChartConstraint}: ${task.constraint.type}`
				: `${m.ganttChartConstraint}: ${task.constraint.type}, ${fmt.format(task.constraint.date)}`;
		const viols = n.violations.map((v) => `${m.ganttChartScheduleViolation}: ${v.message}`);
		const over = isOver ? m.ganttChartOverAllocated(overRes.map((r) => r.title).join(', ')) : null;
		const a11y = [
			m.ganttChartTaskLabel(task.title, n.wbs),
			type === 'summary'
				? m.ganttChartSummary
				: type === 'milestone'
					? m.ganttChartMilestone
					: null,
			range,
			`${Math.round(progVal * 100)}%`,
			isCrit ? m.ganttChartCritical : null,
			tSlack,
			fSlack,
			constraint,
			resNames ? `${m.ganttChartColumnResources}: ${resNames}` : null,
			over,
			...viols
		]
			.filter(Boolean)
			.join(', ');

		return {
			n,
			part: type === 'summary' ? 'summary-task' : type === 'milestone' ? 'milestone' : 'task',
			barExtraCls: [
				'pointer-events-auto relative inset-0 h-full w-full',
				!chart.disabled && (canMove ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'),
				type === 'task' && p.segments.length && 'border-0 bg-transparent shadow-none',
				taskInt && 'opacity-35'
			],
			labelStyle: `left:${dir < 0 ? minX - 6 : maxX + 6}px;top:${handleTop}px;transform:${dir < 0 ? 'translate(-100%,-50%)' : 'translateY(-50%)'}`,
			assigns,
			resources,
			resNames,
			isOver,
			isSel,
			semColor,
			btv,
			isDrag: taskInt !== null,
			isProg: Boolean(progInt),
			progOff: progProp ? 0 : marker - progLeft,
			progVal,
			isCrit,
			isFocus,
			canMove,
			canResize,
			canDep,
			handleTop,
			edges,
			progLeft,
			showProg,
			range,
			tSlack,
			fSlack,
			constraint,
			viols,
			over,
			a11y,
			taskColor: taskColor(task.color, chart.color)
		};
	}

	function buildDragPreview<T extends object, D extends object, R extends object, A extends object>(
		s: GanttActiveInteraction<T> | null,
		rm: RowModel<T, D, R, A>,
		chart: GanttChartState<T, D, R, A>,
		scale: TimeScale,
		visRange: Readonly<{ start: Date; end: Date }>,
		visPx: Bounds,
		totalH: number,
		labelW: number,
		labelH: number,
		m: GanttMessages,
		fmt: Intl.DateTimeFormat
	) {
		if (!s || (s.kind !== 'task' && s.kind !== 'range') || s.resolution.state !== 'accepted')
			return null;
		const proposal = s.resolution.proposal;
		const pTask = s.kind === 'task' ? s.resolution.proposal.task : null;
		let geom: GanttTaskGeometry | null = null;
		let range: { start: Date; end: Date } | null = null;
		if (s.kind === 'task' && pTask) {
			const idx = rm.rowIndexByTaskId.get(s.taskId);
			const node = idx === undefined ? null : rm.rows[idx];
			if (node)
				geom =
					positionTask(
						{
							...node,
							task: pTask,
							resolvedStart: pTask.start ? new Date(pTask.start) : null,
							resolvedEnd: pTask.end ? new Date(pTask.end) : null,
							progress: pTask.progress ?? 0
						},
						s.rowTop,
						chart.rowHeight,
						chart.size,
						scale,
						visRange,
						visPx
					)?.geometry ?? null;
			if (pTask.start && pTask.end) range = { start: pTask.start, end: pTask.end };
		} else if (s.kind === 'range') {
			const rp = s.resolution.proposal;
			const [a, b] = [scalePx(scale, rp.start), scalePx(scale, rp.end)];
			const [left, width] = [Math.min(a, b), Math.max(1, Math.abs(b - a))];
			const vl = Math.max(left, visPx.start);
			geom = {
				left,
				top: s.rowTop + 5,
				width,
				height: Math.max(8, chart.rowHeight - 10),
				visibleLeft: vl,
				visibleWidth: Math.max(0, Math.min(left + width, visPx.end) - vl),
				continuesBefore: rp.start < visRange.start,
				continuesAfter: rp.end > visRange.end
			};
			range = rp;
		}
		if (!geom || !range) return null;
		const minL = visPx.start + 8;
		const above = geom.top - labelH - 8;
		const side = above >= 8 ? 'top' : 'bottom';
		const clamp = (v: number, lo: number, hi: number) =>
			Math.max(lo, Math.min(Math.max(lo, hi), v));
		return {
			status: s,
			proposal,
			pTask,
			geom,
			color: pTask && isSemColor(pTask.color) ? pTask.color : chart.color,
			taskColor: taskColor(pTask?.color, chart.color),
			rangeLabel:
				range.start.getTime() === range.end.getTime()
					? fmt.format(range.start)
					: fmt.formatRange(range.start, range.end),
			durLabel: `${fmtNum(m.locale, s.workingDurationMinutes)} min`,
			isProg: s.kind === 'task' && s.operation === 'progress',
			progLabel: fmtPct(m.locale, pTask?.progress ?? 0),
			labelL: clamp(s.pointerCanvasX - labelW / 2, minL, visPx.end - labelW - 8),
			labelT: clamp(side === 'top' ? above : geom.top + geom.height + 8, 8, totalH - labelH - 8),
			side
		};
	}

	type BarView<T extends object, R extends object, A extends object> = ReturnType<
		typeof buildBarView<T, object, R, A>
	>;
</script>

<script
	lang="ts"
	generics="T extends object = Record<never, never>, D extends object = Record<never, never>, R extends object = Record<never, never>, A extends object = Record<never, never>"
>
	import { portal } from '$lib/attachments/portal.js';
	import { getThemeScope, themeScopeVariables } from '../Theme/theme.scope.js';
	import Button from '$lib/components/Button/Button.svelte';
	import { arrowLineLeftIcon } from '$lib/components/Icons/arrowLineLeft.js';
	import { arrowLineRightIcon } from '$lib/components/Icons/arrowLineRight.js';
	import { arrowsInIcon } from '$lib/components/Icons/arrowsIn.js';
	import { calendarIcon } from '$lib/components/Icons/calendar.js';
	import { caretDownIcon } from '$lib/components/Icons/caretDown.js';
	import { caretRightIcon } from '$lib/components/Icons/caretRight.js';
	import { dotsSixVerticalIcon } from '$lib/components/Icons/dotsSixVertical.js';
	import { minusIcon } from '$lib/components/Icons/minus.js';
	import { plusIcon } from '$lib/components/Icons/plus.js';
	import { useDefaultDensity, type ThemeState } from '$lib/components/Theme/theme.state.svelte.js';
	import type { Density } from '$lib/types/theme.js';
	import { LayerStack, useParentLayer } from '$lib/utils/layers.svelte.js';
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	import { useTabBridge } from '$lib/utils/useTabBridge.svelte.js';
	import { overflowTitle } from '$lib/utils/overflowTitle.js';
	import { getContext, onMount, tick, untrack, type Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import GanttWorkloadPanel from './GanttWorkloadPanel.svelte';

	const rootId = $props.id();

	let {
		tasks = $bindable<Task<T>[]>([]),
		dependencies = $bindable<Dep<D>[]>([]),
		resources = EMPTY_ARR,
		assignments = $bindable<Assign<A>[]>([]),
		calendars = EMPTY_ARR,
		expandedTaskIds = $bindable<string[]>(
			tasks.flatMap((t) => (t.type === 'summary' ? [t.id] : []))
		),
		selection = $bindable<Sel>(),
		defaultSelection = EMPTY_GANTT_SELECTION,
		zoom = $bindable<Zoom>('week'),
		timeZone,
		i18n,
		size = 'normal',
		density: densityProp,
		class: className,
		ref = $bindable<HTMLElement | null>(null),
		theme,
		loading = false,
		disabled = false,
		gridWidth = $bindable(352),
		schedule,
		timeline,
		layout,
		interactions,
		mutations,
		events,
		render,
		onkeydown: consumerKeydown,
		...rootAttributes
	}: GanttChartProps<T, D, R, A> = $props();

	const density = $derived(useDefaultDensity(densityProp));

	const m = $derived(useGanttI18n(i18n));
	const classes = $derived(useGanttChartTheme(theme));
	const contextualDir = $derived(useGanttDirection());
	const rootDir = $derived((rootAttributes as { dir?: 'ltr' | 'rtl' | 'auto' }).dir);
	const explicitDir = $derived(rootDir === 'rtl' || rootDir === 'ltr' ? rootDir : undefined);
	let ambientDir = $state<'ltr' | 'rtl' | null>(null);
	const resolvedDir = $derived(contextualDir ?? explicitDir ?? ambientDir ?? 'ltr');
	const selState = createBindableValue(
		() => selection,
		(v) => (selection = v),
		() => defaultSelection
	);

	const chart = new GanttChartState<T, D, R, A>(
		{
			get tasks() {
				return tasks;
			},
			set tasks(v) {
				tasks = v;
			},
			get dependencies() {
				return dependencies;
			},
			set dependencies(v) {
				dependencies = v;
			},
			get assignments() {
				return assignments;
			},
			set assignments(v) {
				assignments = v;
			},
			get expandedTaskIds() {
				return expandedTaskIds;
			},
			set expandedTaskIds(v) {
				expandedTaskIds = v;
			},
			get selection() {
				return selState.value;
			},
			set selection(v) {
				selState.value = v;
			},
			get zoom() {
				return zoom;
			},
			set zoom(v) {
				zoom = v;
			},
			get gridWidth() {
				return gridWidth;
			},
			set gridWidth(v) {
				gridWidth = v;
			}
		},
		{
			get resources() {
				return resources;
			},
			get calendars() {
				return calendars;
			},
			get timeZone() {
				return timeZone;
			},
			get direction() {
				return resolvedDir;
			},
			get messages() {
				return m;
			},
			get size() {
				return size;
			},
			get density() {
				return density;
			},
			get classes() {
				return classes;
			},
			rootId,
			get loading() {
				return loading;
			},
			get disabled() {
				return disabled;
			},
			get scheduleOptions() {
				return schedule;
			},
			get timelineOptions() {
				return timeline;
			},
			get layoutOptions() {
				return layout;
			},
			get interactionOptions() {
				return interactions;
			},
			get mutationPolicy() {
				return mutations;
			},
			get eventHandlers() {
				return events;
			},
			get renderers() {
				return render;
			}
		}
	);

	let containerW = $state(0);
	let containerH = $state(0);
	let measuredContainerW = 0;
	let measuredContainerH = 0;
	let scrollTop = $state(0);
	let viewportRef = $state<HTMLDivElement | null>(null);
	let hVp = $state<HTMLDivElement | null>(null);
	let hScroll = $state(0);
	let editing = $state<{ taskId: string; columnId: string } | null>(null);
	let editVal = $state('');
	let measuredHdr = $state<Readonly<{ density: Density; height: number }> | undefined>();
	let sortOverrides = $state<Record<string, SortDir | null>>({});

	let tlVpRef = $state<HTMLDivElement | null>(null);
	let tlVpW = $state(0);
	let measuredTlVpW = 0;
	let scrollLeft = $state(0);
	let now = $state<Date | null>(null);
	let pendingAnchor = $state<Readonly<{ date: Date; offset: number }> | null>(null);
	let lastScaleKey = $state('');
	let lastVpW = $state(0);
	let lastPubRange = $state<Range | null>(null);
	let labelW = $state(0);
	let labelH = $state(0);
	let editDepId = $state<string | null>(null);
	let tipDepId = $state<string | null>(null);
	let tipTaskId = $state<string | null>(null);
	let tipAnchorEl = $state<HTMLElement | null>(null);
	let tipFloatEl = $state<HTMLDivElement | null>(null);
	let tipPos = $state<{ left: number; top: number; side: 'top' | 'bottom'; ready: boolean }>({
		left: 0,
		top: 0,
		side: 'top',
		ready: false
	});
	let depAnchorEl = $state<HTMLElement | null>(null);
	let depEditorEl = $state<HTMLDivElement | null>(null);
	let depPos = $state<{ left: number; top: number; side: 'top' | 'bottom'; ready: boolean }>({
		left: 0,
		top: 0,
		side: 'bottom',
		ready: false
	});
	let splitDragging = $state(false);
	let draftType = $state<Dep['type']>('finish-start');
	let draftLagVal = $state<number | null>(null);
	let draftLagUnit = $state<LagUnit>('day');
	let visFrame: number | null = null;
	let pinchTimer: ReturnType<typeof setTimeout> | null = null;
	let splitAbort: AbortController | null = null;
	const initialGridWidth = untrack(() => gridWidth);
	const tipTimers: Record<'task' | 'dep', ReturnType<typeof setTimeout> | null> = {
		task: null,
		dep: null
	};
	let pinchLocked = false;
	let narrowFitted = false;

	const themeScope = getThemeScope();
	const tooltipId = `${rootId}-tooltip`;
	const depEditorId = `${rootId}-dep-editor`;
	const layerStack =
		(getContext('entasisTheme') as ThemeState | undefined)?.layers ?? new LayerStack();
	const parentLayer = useParentLayer();
	const tipLayer = layerStack.register({
		kind: 'tooltip',
		isOpen: () => Boolean(activeTip),
		isModal: () => false,
		dismissOnEscape: () => true,
		dismissOnOutside: () => false,
		onDismiss: () => clearAllTips(),
		parent: untrack(parentLayer)
	});
	const depEditorLayer = layerStack.register({
		kind: 'popover',
		isOpen: () => Boolean(editedDep),
		isModal: () => false,
		dismissOnEscape: () => true,
		dismissOnOutside: () => true,
		onDismiss: (req) => closeDepEditor(req.reason === 'escape-key'),
		parent: untrack(parentLayer)
	});
	useTabBridge({
		isActive: () => Boolean(editedDep),
		anchor: () => depAnchorEl,
		panel: () => depEditorEl,
		onLeave: () => closeDepEditor(false)
	});

	const ix = chart.interaction;
	const rangeDrag = ix.rangeDrag();
	const attachRowList = ix.rowList(
		`${rootId}-grid`,
		() => rowModel,
		(i) => scrollToRow(i)
	);

	const tv = $derived(chart.themeVariants);
	const snapshot = $derived(chart.snapshot);
	const dir = $derived<-1 | 1>(resolvedDir === 'rtl' ? -1 : 1);
	const active = $derived(ix.active);
	const rh = $derived(chart.rowHeight);
	const scrollMode = $derived(layout?.scrollMode ?? ('contained' as const));
	const maxGridW = $derived(Math.max(640, chart.gridWidth));
	const selRowId = $derived(
		chart.selection.kind === 'task' || chart.selection.kind === 'cell'
			? chart.selection.taskId
			: null
	);
	const zoomLabels = $derived<Record<string, string>>({
		hour: m.ganttChartHourZoom,
		day: m.ganttChartDayZoom,
		week: m.ganttChartWeekZoom,
		month: m.ganttChartMonthZoom,
		quarter: m.ganttChartQuarterZoom,
		year: m.ganttChartYearZoom
	});
	const rangeTitle = $derived(
		dateFmt(m.locale, timeZone, 'hdr:range', {
			year: 'numeric',
			month: 'short',
			day: 'numeric'
		}).formatRange(snapshot.visibleRange.start, snapshot.visibleRange.end)
	);
	const hdrHeight = $derived(
		measuredHdr?.density === density ? measuredHdr.height : HEADER_H[density]
	);
	const baseCols = $derived(
		resolveCols(layout?.grid === false ? undefined : layout?.grid?.columns)
	);
	const resolvedCols = $derived(
		!Object.keys(sortOverrides).length
			? baseCols
			: baseCols.map((col) =>
					Object.prototype.hasOwnProperty.call(sortOverrides, col.id)
						? { ...col, sortDirection: sortOverrides[col.id] }
						: col
				)
	);
	const resView = $derived(
		resolveResView(
			chart.timelineOptions?.resourceView,
			chart.schedule.model.resources,
			chart.schedule.model.resourceHierarchy
		)
	);
	const rowModel = $derived(
		resolveRows(
			chart.schedule.analysis.tasks,
			resolvedCols,
			chart.dependencies,
			chart.resources,
			chart.assignments,
			resView
		)
	);
	const rows = $derived(rowModel.rows);
	const visCols = $derived(rowModel.visibleColumns);
	const scrollCtx = $derived.by(() => {
		const vp = viewportRef;
		if (!vp) return { el: null, margin: 0 } as const;
		if (scrollMode !== 'page') return { el: vp, margin: 0 } as const;
		void [containerW, containerH, hdrHeight];
		const el = findScroller(vp);
		const hdr = vp.querySelector<HTMLElement>(HDR_SEL);
		return {
			el,
			margin:
				vp.getBoundingClientRect().top -
				el.getBoundingClientRect().top +
				el.scrollTop +
				(hdr?.getBoundingClientRect().height ?? 56)
		};
	});
	const renderedRows = $derived.by((): readonly VirtualRow[] => {
		const count = rows.length;
		if (!count) return [];
		const vpH =
			(scrollMode === 'contained' ? containerH : scrollCtx.el?.clientHeight || containerH) ||
			rh * 10;
		const bodyVpH = scrollMode === 'contained' ? Math.max(rh, vpH - hdrHeight) : vpH;
		const maxTop = Math.max(0, count * rh - bodyVpH);
		const top = Math.max(0, Math.min(scrollTop - scrollCtx.margin, maxTop));
		const s = Math.max(0, Math.floor(top / rh) - OVERSCAN);
		const e = Math.min(count - 1, Math.ceil((top + bodyVpH) / rh) + OVERSCAN);
		const out: VirtualRow[] = [];
		for (let i = s; i <= e; i++)
			out.push({ index: i, key: rows[i]?.taskId ?? i, start: i * rh, end: (i + 1) * rh, size: rh });
		return out;
	});
	const contentH = $derived(Math.max(rows.length * rh, rh * 6));
	const workloadH = $derived(
		chart.display.workload && resView.resources.length ? resView.workloadHeight : 0
	);
	const gridBounds = $derived.by(() => {
		if (containerW <= 0) return { min: MIN_GRID_W, max: maxGridW };
		const min = Math.min(containerW * 0.85, MIN_GRID_W);
		return { min, max: Math.max(min, Math.min(containerW * 0.85, maxGridW)) };
	});
	const clampedGridW = $derived(
		containerW <= 0
			? chart.gridWidth
			: Math.max(gridBounds.min, Math.min(gridBounds.max, chart.gridWidth))
	);
	const gridRows = $derived.by((): readonly VirtualRow[] => {
		const id = active?.kind === 'row' ? active.taskId : undefined;
		const i = id ? rowModel.rowIndexByTaskId.get(id) : undefined;
		if (i === undefined || renderedRows.some((r) => r.index === i)) return renderedRows;
		const s = i * rh;
		return [
			...renderedRows,
			{ key: rows[i]?.taskId ?? i, index: i, start: s, end: s + rh, size: rh }
		].sort((a, b) => a.index - b.index);
	});
	const taskRows = $derived.by((): readonly VirtualRow[] => {
		const id =
			active?.kind === 'task'
				? active.taskId
				: active?.kind === 'dependency'
					? active.sourceTaskId
					: undefined;
		const i = id ? rowModel.rowIndexByTaskId.get(id) : undefined;
		if (i === undefined || renderedRows.some((r) => r.index === i)) return renderedRows;
		const s = i * rh;
		return [
			...renderedRows,
			{ key: rows[i]?.taskId ?? i, index: i, start: s, end: s + rh, size: rh }
		].sort((a, b) => a.index - b.index);
	});
	const gridW = $derived(visCols.reduce((sum, col) => sum + (col.width ?? 160), 0));
	const canHier = $derived(!disabled && !loading && rowModel.isOrderStable);
	const pad = $derived(CELL_PAD[density]);
	const dropPrev = $derived.by(() => {
		const p = ix.rowPreview;
		const idx = p ? rowModel.rowIndexByTaskId.get(p.targetTaskId) : undefined;
		if (!p || idx === undefined) return null;
		let [off, hasTitle] = [0, false];
		for (const col of visCols) {
			if (col.id === 'title') {
				hasTitle = true;
				break;
			}
			off += col.width ?? 160;
		}
		return {
			parentId: p.parentId,
			intent: p.intent,
			top: (idx + (p.position === 'after' ? 1 : 0)) * rh,
			start: (hasTitle ? off : 0) + 8 + p.depth * 16
		};
	});

	// Timeline derived state
	const effW = $derived(tlVpW || 960);
	const fitW = $derived(Math.max(1, effW - 32));
	const projRange = $derived(chart.schedule.analysis.projectRange);
	const emptyCanvasRange = untrack(() => chart.visibleRange);
	let projCanvasRange = $state<Range | null>(
		untrack(() => (projRange ? cloneRange(projRange) : null))
	);
	let fittedRange = $state<Range | null>(null);
	const scaleBase = $derived(
		fittedRange
			? null
			: createScale({
					range: chart.validRange ?? projCanvasRange ?? emptyCanvasRange,
					zoom: chart.zoom,
					timeZone,
					locale: m.locale,
					direction: resolvedDir,
					scales: chart.scales,
					minimumWidth: 0,
					pad: chart.validRange === undefined
				})
	);
	const scale = $derived(
		scaleBase && effW <= scaleBase.totalWidth
			? scaleBase
			: createScale({
					range: chart.validRange ?? projCanvasRange ?? emptyCanvasRange,
					zoom: chart.zoom,
					timeZone,
					locale: m.locale,
					direction: resolvedDir,
					scales: chart.scales,
					minimumWidth: fittedRange ? fitW : effW,
					pad: chart.validRange === undefined,
					fitRange: fittedRange ?? undefined
				})
	);
	const visPx = $derived({
		start: Math.max(0, scrollLeft),
		end: Math.min(scale.totalWidth, scrollLeft + effW)
	});
	const visRange = $derived(visRangeOf(scale, visPx.start, effW));
	const hdrOverscan = $derived(Math.max(240, tlVpW / 2));
	const overscanPx = $derived({
		start: Math.max(0, visPx.start - hdrOverscan),
		end: Math.min(scale.totalWidth, visPx.end + hdrOverscan)
	});
	const shadeRange = $derived(
		visRangeOf(scale, overscanPx.start, Math.max(1, overscanPx.end - overscanPx.start))
	);
	const upperCells = $derived(scaleCells(scale, 'upper', visPx, hdrOverscan));
	const lowerCells = $derived(scaleCells(scale, 'lower', visPx, hdrOverscan));
	const shades = $derived(
		resolveShades(
			scale,
			shadeRange,
			calRuntime(chart.schedule.model.projectCalendar),
			timeline?.holidays ?? EMPTY_ARR,
			timeline?.weekends ?? true,
			chart.display.nonWorkingTime
		)
	);
	const isInvalid = $derived(active?.kind !== 'row' && active?.resolution.state === 'rejected');
	const depActive = $derived(active?.kind === 'dependency' ? active : null);
	const depProp = $derived(
		depActive && depActive.resolution.state === 'accepted' ? depActive.resolution.proposal : null
	);
	const depRej = $derived(
		depActive && depActive.resolution.state === 'rejected' ? depActive.resolution.proposal : null
	);
	const barFmt = $derived(
		dateFmt(m.locale, timeZone, 'bar:dt', {
			year: 'numeric',
			month: 'short',
			day: 'numeric',
			hour: 'numeric',
			minute: '2-digit'
		})
	);
	const visRows = $derived({
		start: renderedRows[0]?.start ?? 0,
		end: renderedRows.at(-1)?.end ?? Math.min(contentH, rh * 10)
	});
	const overAlloc = $derived(overAllocMap(chart.schedule.workload));
	const positionedDeps = $derived(
		chart.schedule.analysis.dependencies.flatMap((dependency) => {
			const geometry = positionDep(
				dependency,
				rowModel.rowIndexByTaskId,
				rh,
				scale,
				overscanPx,
				visRows
			);
			return geometry?.visible ? [{ dependency, geometry }] : [];
		})
	);
	const editedDep = $derived(
		!disabled && !loading && editDepId
			? (positionedDeps.find((p) => p.dependency.dependency.id === editDepId) ?? null)
			: null
	);
	const activeTip = $derived.by(() => {
		if (disabled || active) return null;
		if (tipTaskId) {
			const idx = rowModel.rowIndexByTaskId.get(tipTaskId);
			const node = idx !== undefined ? rows[idx] : undefined;
			const p = node ? positionTask(node, idx! * rh, rh, size, scale, visRange, visPx) : null;
			if (!p) return null;
			return {
				kind: 'task' as const,
				id: tipTaskId,
				v: buildBarView(
					p,
					chart,
					active,
					visPx,
					dir,
					m,
					barFmt,
					overAlloc.get(p.node.taskId) ?? EMPTY_SET
				)
			};
		}
		if (tipDepId && editDepId !== tipDepId) {
			const found = positionedDeps.find((p) => p.dependency.dependency.id === tipDepId);
			if (!found) return null;
			const resDep = found.dependency;
			const dep = resDep.dependency;
			const desc = m.ganttChartDependencyDescription(
				resDep.fromTask.task.title,
				resDep.toTask.task.title,
				dep.type
			);
			const lagLbl = dep.lag
				? `${m.ganttChartDependencyLag}: ${dep.lag.value} ${dep.lag.unit}`
				: null;
			const a11yLbl = [desc, resDep.isCritical ? m.ganttChartCritical : null, lagLbl]
				.filter(Boolean)
				.join(', ');
			return {
				kind: 'dep' as const,
				id: tipDepId,
				resDep,
				geometry: found.geometry,
				desc,
				lagLbl,
				a11yLbl
			};
		}
		return null;
	});
	const canvasSize = $derived(`width:${scale.totalWidth}px;height:${contentH}px`);
	const dragPreview = $derived(
		buildDragPreview(
			active,
			rowModel,
			chart,
			scale,
			visRange,
			visPx,
			contentH,
			labelW,
			labelH,
			m,
			barFmt
		)
	);
	const nav: GanttTimelineNavigation = {
		fitProject: fitInViewport,
		prepareZoom,
		scrollToDate: tlScrollToDate
	};

	$effect.pre(() => {
		if (
			!Number.isFinite(chart.gridWidth) ||
			chart.gridWidth < 64 ||
			!Number.isFinite(rh) ||
			rh < 24
		)
			throw new RangeError('gridWidth must be at least 64 and rowHeight must be at least 24.');
		if (narrowFitted || containerW <= 0) return;
		narrowFitted = true;
		const fs =
			typeof document === 'undefined'
				? 16
				: parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
		if (containerW >= 40 * fs) return;
		const fit = Math.max(MIN_GRID_W, Math.round(containerW * 0.45));
		if (untrack(() => chart.gridWidth) > fit) chart.gridWidth = fit;
	});
	$effect(() => {
		ix.reconcileRowOrder(rowModel);
		ix.setNavigationModel(
			rows.map((n) => n.taskId),
			visCols.map((col) => col.id),
			chart.schedule.analysis.dependencies.map((d) => d.dependency.id),
			rh
		);
	});
	$effect(() => {
		const el = scrollCtx.el;
		if (!el) return;
		const sync = () => (scrollTop = el.scrollTop);
		sync();
		const target = el === document.documentElement || el === document.body ? window : el;
		target.addEventListener('scroll', sync, { passive: true });
		return () => target.removeEventListener('scroll', sync);
	});
	$effect(() => {
		const map = rowModel.rowIndexByTaskId;
		return chart.connectRowNavigation({
			scrollToTask: (id, o) => {
				const idx = map.get(id);
				if (idx === undefined) return false;
				scrollToRow(idx, o?.align ?? 'auto');
				return true;
			}
		});
	});
	$effect(() => {
		void density;
		const h = viewportRef?.querySelector<HTMLElement>(HDR_SEL)?.getBoundingClientRect().height;
		if (h && (measuredHdr?.density !== density || measuredHdr.height !== h))
			measuredHdr = { density, height: h };
	});
	$effect(() => {
		const m = maxGridW;
		const page = scrollMode === 'page';
		const cur = untrack(() => containerW);
		if (
			measuredContainerW > 0 &&
			measuredContainerW !== cur &&
			(page || measuredContainerW * 0.85 < m || cur * 0.85 < m)
		) {
			containerW = measuredContainerW;
		}
	});
	$effect(() => {
		if (!Object.keys(sortOverrides).length) return;
		const valid = new Set(baseCols.map((col) => col.id));
		const kept = Object.entries(sortOverrides).filter(([id]) => valid.has(id));
		if (kept.length !== Object.keys(sortOverrides).length) sortOverrides = Object.fromEntries(kept);
	});
	$effect(() => {
		if (active || disabled) clearAllTips();
	});
	$effect(() => {
		if (!editDepId) return;
		const found = positionedDeps.find((p) => p.dependency.dependency.id === editDepId);
		if (disabled || loading || !found || found.dependency.dependency.readOnly) {
			closeDepEditor(false);
		}
	});
	$effect(() => {
		const anchor = tipAnchorEl;
		const floating = tipFloatEl;
		if (!activeTip || !anchor || !floating) {
			tipPos = { left: 0, top: 0, side: 'top', ready: false };
			return;
		}
		const update = () => {
			if (!anchor.isConnected) return clearAllTips();
			tipPos = { ...computeFloatingPos(anchor, floating, 'top', 8), ready: true };
		};
		update();
		const ro = new ResizeObserver(update);
		ro.observe(anchor);
		ro.observe(floating);
		window.addEventListener('scroll', update, { capture: true, passive: true });
		window.addEventListener('resize', update, { passive: true });
		window.visualViewport?.addEventListener('resize', update, { passive: true });
		window.visualViewport?.addEventListener('scroll', update, { passive: true });
		return () => {
			ro.disconnect();
			window.removeEventListener('scroll', update, true);
			window.removeEventListener('resize', update);
			window.visualViewport?.removeEventListener('resize', update);
			window.visualViewport?.removeEventListener('scroll', update);
		};
	});
	let focusedDepId: string | null = null;
	$effect(() => {
		const id = editDepId;
		const floating = depEditorEl;
		const ready = depPos.ready;
		if (!id) {
			focusedDepId = null;
			return;
		}
		if (!floating || !ready || focusedDepId === id) return;
		focusedDepId = id;
		void tick().then(() => {
			if (editDepId === id && depEditorEl === floating && floating.isConnected) {
				floating.querySelector<HTMLElement>('select,input,button')?.focus();
			}
		});
	});
	$effect(() => {
		const anchor = depAnchorEl;
		const floating = depEditorEl;
		if (!editedDep || !anchor || !floating) {
			depPos = { left: 0, top: 0, side: 'bottom', ready: false };
			return;
		}
		const update = () => {
			if (!anchor.isConnected) return closeDepEditor(false);
			depPos = { ...computeFloatingPos(anchor, floating, 'bottom', 8), ready: true };
		};
		update();
		const ro = new ResizeObserver(update);
		ro.observe(anchor);
		ro.observe(floating);
		window.addEventListener('scroll', update, { capture: true, passive: true });
		window.addEventListener('resize', update, { passive: true });
		window.visualViewport?.addEventListener('resize', update, { passive: true });
		window.visualViewport?.addEventListener('scroll', update, { passive: true });
		return () => {
			ro.disconnect();
			window.removeEventListener('scroll', update, true);
			window.removeEventListener('resize', update);
			window.visualViewport?.removeEventListener('resize', update);
			window.visualViewport?.removeEventListener('scroll', update);
		};
	});
	$effect(() => {
		if (chart.validRange || !projRange) return;
		const cur = untrack(() => projCanvasRange);
		if (!cur) return void (projCanvasRange = cloneRange(projRange));
		const [ns, ne] = [
			Math.min(cur.start.getTime(), projRange.start.getTime()),
			Math.max(cur.end.getTime(), projRange.end.getTime())
		];
		if (ns !== cur.start.getTime() || ne !== cur.end.getTime())
			projCanvasRange = { start: new Date(ns), end: new Date(ne) };
	});
	$effect(() => {
		const key = scale.key;
		if (!tlVpRef || key === lastScaleKey) return;
		const r = untrack(() => lastPubRange ?? chart.visibleRange);
		const anchor = pendingAnchor ?? {
			date: new Date((r.start.getTime() + r.end.getTime()) / 2),
			offset: effW / 2
		};
		lastScaleKey = key;
		pendingAnchor = null;
		void tick().then(() => applyAnchor(anchor));
	});
	$effect(() => ix.reconcileScale(scale));
	$effect(() => {
		const w = tlVpW;
		if (w <= 0) return;
		const prev = untrack(() => lastVpW);
		lastVpW = w;
		if (prev <= 0 || untrack(() => scale.key === lastScaleKey)) return queuePublish();
		const r = untrack(() => lastPubRange ?? chart.visibleRange);
		void tick().then(() =>
			applyAnchor({ date: new Date((r.start.getTime() + r.end.getTime()) / 2), offset: w / 2 })
		);
	});

	const applyContentSize = (nextW: number, nextH: number, initial = false) => {
		measuredContainerW = nextW;
		measuredContainerH = nextH;
		if (nextH !== containerH) containerH = nextH;
		if (
			initial ||
			containerW <= 0 ||
			scrollMode === 'page' ||
			nextW * 0.85 < maxGridW ||
			containerW * 0.85 < maxGridW
		) {
			if (nextW !== containerW) containerW = nextW;
		}
	};
	const observeContent: Attachment<HTMLDivElement> = (node) => {
		untrack(() => applyContentSize(node.clientWidth, node.clientHeight, true));
		if (typeof ResizeObserver === 'undefined') return;
		let frame = 0;
		let pw = measuredContainerW;
		let ph = measuredContainerH;
		const ro = new ResizeObserver((entries) => {
			const [nw, nh] = entryBoxSize(entries[entries.length - 1], node);
			measuredContainerW = nw;
			measuredContainerH = nh;
			if (
				nh === containerH &&
				containerW > 0 &&
				scrollMode !== 'page' &&
				nw * 0.85 >= maxGridW &&
				containerW * 0.85 >= maxGridW
			) {
				return;
			}
			pw = nw;
			ph = nh;
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => applyContentSize(pw, ph));
		});
		ro.observe(node);
		return () => {
			cancelAnimationFrame(frame);
			ro.disconnect();
		};
	};
	const applyTlVpW = (nextW: number, initial = false) => {
		measuredTlVpW = nextW;
		if (nextW !== tlVpW && (initial || nextW > 0)) tlVpW = nextW;
	};
	const syncTlVpW = () => {
		if (measuredTlVpW > 0 && measuredTlVpW !== tlVpW) tlVpW = measuredTlVpW;
	};
	const observeTimelineVp: Attachment<HTMLDivElement> = (node) => {
		untrack(() => applyTlVpW(node.clientWidth, true));
		if (typeof ResizeObserver === 'undefined') return;
		let frame = 0;
		let settleTimer: ReturnType<typeof setTimeout> | null = null;
		let pw = measuredTlVpW;
		const ro = new ResizeObserver((entries) => {
			const [nw] = entryBoxSize(entries[entries.length - 1], node);
			measuredTlVpW = nw;
			if (nw <= 0 || nw === tlVpW) return;
			pw = nw;
			const base = scaleBase;
			const stretchesScale =
				tlVpW <= 0 ||
				fittedRange !== null ||
				!base ||
				nw > base.totalWidth ||
				tlVpW > base.totalWidth;
			const exceedsOverscan = nw - tlVpW > Math.max(240, tlVpW / 2) - 32;
			if (stretchesScale || exceedsOverscan) {
				if (settleTimer !== null) {
					clearTimeout(settleTimer);
					settleTimer = null;
				}
				cancelAnimationFrame(frame);
				frame = requestAnimationFrame(() => applyTlVpW(pw));
				return;
			}
			// Scrollable timeline with fixed scale: headers, shades, and dependencies are overscanned,
			// so defer reactive viewport-width updates until continuous resize (e.g. sidebar transition) settles.
			if (settleTimer !== null) clearTimeout(settleTimer);
			settleTimer = setTimeout(() => {
				settleTimer = null;
				applyTlVpW(pw);
			}, 120);
		});
		ro.observe(node);
		return () => {
			cancelAnimationFrame(frame);
			if (settleTimer !== null) clearTimeout(settleTimer);
			ro.disconnect();
		};
	};

	function toggleSort(id: string, additive: boolean): void {
		const col = resolvedCols.find((x) => x.id === id);
		if (!col?.sortable || disabled) return;
		const cur = col.sortDirection ?? null;
		sortOverrides = {
			...(additive ? sortOverrides : {}),
			[id]: cur === null ? 'ascending' : cur === 'ascending' ? 'descending' : null
		};
	}

	function scrollToRow(i: number, align: 'start' | 'center' | 'end' | 'auto' = 'auto'): void {
		const el = scrollCtx.el;
		if (!el) return;
		const vpH = el.clientHeight || containerH || rh * 10;
		const top = scrollCtx.margin + i * rh;
		const stickyOff = scrollMode === 'contained' ? hdrHeight : 0;
		const bot = top + rh + stickyOff;
		const bodyH = Math.max(rh, vpH - stickyOff);
		if (align === 'start') el.scrollTop = top;
		else if (align === 'end') el.scrollTop = Math.max(0, bot - vpH);
		else if (align === 'center') el.scrollTop = Math.max(0, top - (bodyH - rh) / 2);
		else if (top < el.scrollTop) el.scrollTop = top;
		else if (bot > el.scrollTop + vpH) el.scrollTop = Math.max(0, bot - vpH);
		scrollTop = el.scrollTop;
	}

	const clampW = (n: number) => Math.round(Math.max(gridBounds.min, Math.min(gridBounds.max, n)));
	function onSplitDown(e: PointerEvent): void {
		const cw = measuredContainerW || containerW;
		if (disabled || cw <= 0 || e.button !== 0) return;
		e.preventDefault();
		const handle = e.currentTarget as HTMLElement;
		const pid = e.pointerId;
		const [sx, sw, d] = [e.clientX, clampedGridW, dir];
		splitAbort?.abort();
		const ac = new AbortController();
		splitAbort = ac;
		splitDragging = true;
		const finish = () => {
			splitDragging = false;
			ac.abort();
			if (splitAbort === ac) splitAbort = null;
		};
		handle.setPointerCapture?.(pid);
		window.addEventListener(
			'pointermove',
			(ev) => {
				if (ev.pointerId !== pid) return;
				const next = clampW(sw + (ev.clientX - sx) * d);
				if (next !== chart.gridWidth) chart.gridWidth = next;
			},
			{ signal: ac.signal }
		);
		window.addEventListener('pointerup', (ev) => ev.pointerId === pid && finish(), {
			signal: ac.signal
		});
		window.addEventListener('pointercancel', (ev) => ev.pointerId === pid && finish(), {
			signal: ac.signal
		});
		handle.addEventListener('lostpointercapture', (ev) => ev.pointerId === pid && finish(), {
			signal: ac.signal
		});
	}
	function onSplitKey(e: KeyboardEvent): void {
		const cw = measuredContainerW || containerW;
		if (disabled || cw <= 0) return;
		const step = Math.max(16, Math.round(cw * (e.shiftKey ? 0.2 : 0.1)));
		const next =
			e.key === 'ArrowLeft'
				? clampedGridW - step * dir
				: e.key === 'ArrowRight'
					? clampedGridW + step * dir
					: e.key === 'Home'
						? gridBounds.min
						: e.key === 'End'
							? gridBounds.max
							: null;
		if (next !== null) {
			e.preventDefault();
			chart.gridWidth = clampW(next);
		}
	}
	function onSplitDblClick(): void {
		const cw = measuredContainerW || containerW;
		if (disabled || cw <= 0) return;
		chart.gridWidth = clampW(initialGridWidth);
	}

	function findSib(i: number, d: -1 | 1, pid: string | null): number {
		for (let k = i + d; k >= 0 && k < rows.length; k += d) if (rows[k]?.parentId === pid) return k;
		return -1;
	}
	function canIndent(i: number): boolean {
		if (!canHier || !chart.interactions.indent) return false;
		const n = rows[i];
		const prev = n ? rows[findSib(i, -1, n.parentId)] : undefined;
		return Boolean(
			n &&
			prev &&
			!n.task.readOnly &&
			!prev.task.readOnly &&
			prev.type === 'summary' &&
			(n.parentId ?? null) === (prev.parentId ?? null)
		);
	}
	const canOutdent = (i: number) =>
		Boolean(canHier && chart.interactions.outdent && rows[i]?.parentId && !rows[i]?.task.readOnly);
	const blockHier = (taskId: string, source: 'keyboard' | 'pointer' = 'keyboard') =>
		chart.blockInteraction({
			reason: 'invalid-target',
			source,
			taskId,
			message: 'Hierarchy operations require a compatible sibling summary target.'
		});
	function beginEdit(n: Node<T>, col: Col<T, D, R, A>, val: unknown): void {
		if (col.editable !== true || disabled || loading || n.task.readOnly) return;
		editVal = val instanceof Date ? val.toISOString() : String(val ?? '');
		editing = { taskId: n.taskId, columnId: col.id };
	}
	function commitEdit(n: Node<T>, col: Col<T, D, R, A>): void {
		if (
			editing?.taskId === n.taskId &&
			editing.columnId === col.id &&
			chart.updateTaskFromColumn(n, col, editVal)
		)
			editing = null;
	}
	function onCellKey(
		e: KeyboardEvent,
		r: number,
		ci: number,
		node: Node<T>,
		col: Col<T, D, R, A>,
		val: unknown
	): void {
		const k = e.key;
		if (editing?.taskId === node.taskId && editing.columnId === col.id) {
			if (k === 'Enter' || k === 'Escape') {
				e.preventDefault();
				if (k === 'Enter') commitEdit(node, col);
				else editing = null;
			}
			return;
		}
		if (
			(k === 'Enter' || k === 'F2') &&
			col.editable === true &&
			!disabled &&
			!loading &&
			!node.task.readOnly
		) {
			e.preventDefault();
			beginEdit(node, col, val);
			return;
		}
		if (!chart.interactions.keyboard) return;
		const [fwd, bwd] = dir < 0 ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft'];
		if (col.id === 'title' && !e.altKey && !e.shiftKey) {
			if (k === fwd && node.type === 'summary') {
				e.preventDefault();
				if (!node.isExpanded) chart.expandTask(node.taskId);
				else if (rows[r + 1]?.parentId === node.taskId) ix.focusCell(rows[r + 1].taskId, col.id);
				return;
			}
			if (k === bwd && ((node.type === 'summary' && node.isExpanded) || node.parentId)) {
				e.preventDefault();
				if (node.type === 'summary' && node.isExpanded) chart.collapseTask(node.taskId);
				else ix.focusCell(node.parentId!, col.id);
				return;
			}
		}
		if (e.altKey && e.shiftKey) {
			if (k === 'ArrowLeft' || k === 'ArrowRight') {
				e.preventDefault();
				const ok =
					k === fwd
						? chart.indentTask(node.taskId, rows[findSib(r, -1, node.parentId)]?.taskId ?? null)
						: chart.outdentTask(node.taskId);
				if (!ok) blockHier(node.taskId);
				return;
			}
			if (k === 'ArrowUp' || k === 'ArrowDown') {
				e.preventDefault();
				const target = rows[findSib(r, k === 'ArrowUp' ? -1 : 1, node.parentId)];
				if (
					!target ||
					!chart.reorderTask(
						{
							taskId: node.taskId,
							targetTaskId: target.taskId,
							position: k === 'ArrowUp' ? 'before' : 'after'
						},
						'keyboard'
					)
				)
					blockHier(node.taskId);
				return;
			}
		}
		let [nr, nc] = [r, ci];
		if (k === 'ArrowUp' || k === 'ArrowDown') nr += k === 'ArrowUp' ? -1 : 1;
		else if (k === bwd || k === fwd) nc += k === bwd ? -1 : 1;
		else if (k === 'Home' || k === 'End') {
			nc = k === 'Home' ? 0 : visCols.length - 1;
			if (e.ctrlKey || e.metaKey) nr = k === 'Home' ? 0 : rows.length - 1;
		} else return;
		e.preventDefault();
		if (k === fwd && nc >= visCols.length && ix.focusTask(node.taskId)) return;
		const nt = rows[Math.max(0, Math.min(rows.length - 1, nr))];
		const nCol = visCols[Math.max(0, Math.min(visCols.length - 1, nc))];
		if (nt && nCol) ix.focusCell(nt.taskId, nCol.id);
	}

	function clearTipTimer(kind: 'task' | 'dep'): void {
		if (tipTimers[kind] !== null) clearTimeout(tipTimers[kind]);
		tipTimers[kind] = null;
	}
	function clearAllTips(): void {
		clearTipTimer('task');
		clearTipTimer('dep');
		tipTaskId = null;
		tipDepId = null;
		tipAnchorEl = null;
	}
	function scheduleTip(
		kind: 'task' | 'dep',
		targetId: string | null,
		delay: number,
		anchor?: HTMLElement | null
	): void {
		clearTipTimer(kind);
		if (targetId && (disabled || active || (kind === 'dep' && editDepId === targetId))) return;
		const apply = () => {
			tipTimers[kind] = null;
			if (targetId) {
				if (kind === 'task') {
					tipDepId = null;
					tipTaskId = targetId;
				} else {
					tipTaskId = null;
					tipDepId = targetId;
				}
				if (anchor) tipAnchorEl = anchor;
			} else if (kind === 'task') {
				tipTaskId = null;
				if (!tipDepId) tipAnchorEl = null;
			} else {
				tipDepId = null;
				if (!tipTaskId) tipAnchorEl = null;
			}
		};
		if (delay <= 0) apply();
		else tipTimers[kind] = setTimeout(apply, delay);
	}
	function activateTask(node: Node<T>, e: MouseEvent, dbl = false): void {
		e.stopPropagation();
		if (ix.shouldSuppressTaskActivation(node.taskId)) return e.preventDefault();
		if (disabled) return;
		if (dbl) events?.onTaskDoubleClick?.({ task: node, event: e });
		else {
			ix.setTaskTarget(node.taskId);
			events?.onTaskClick?.({ task: node, event: e });
		}
	}
	function activateDep(dependency: ResDep<T, D>, e: MouseEvent): void {
		e.stopPropagation();
		if (disabled) return;
		ix.setDependencyTarget(dependency.dependency.id);
		events?.onDependencyClick?.({ dependency, event: e });
	}
	function openDepEditor(dep: Dep<D>, anchor: HTMLElement | null): void {
		if (dep.readOnly || disabled || loading) return;
		clearTipTimer('dep');
		tipDepId = null;
		if (!tipTaskId) tipAnchorEl = null;
		draftType = dep.type;
		draftLagVal = dep.lag?.value ?? null;
		draftLagUnit = dep.lag?.unit ?? 'day';
		depAnchorEl = anchor;
		editDepId = dep.id;
	}
	function closeDepEditor(restoreFocus: boolean): void {
		const anchor = depAnchorEl;
		editDepId = null;
		depAnchorEl = null;
		if (restoreFocus && anchor?.isConnected) {
			queueMicrotask(() => {
				if (anchor.isConnected) anchor.focus({ preventScroll: true });
			});
		}
	}
	function commitDepEditor(dep: Dep<D>): void {
		if (disabled || loading) return;
		const lagNum = draftLagVal;
		if (lagNum !== null && (typeof lagNum !== 'number' || !Number.isFinite(lagNum))) return;
		if (
			dep.type === draftType &&
			(dep.lag === undefined
				? lagNum === null
				: dep.lag.value === lagNum && dep.lag.unit === draftLagUnit)
		)
			return closeDepEditor(true);
		if (
			chart.updateDependencyFromInline({
				...dep,
				type: draftType,
				lag: lagNum === null ? undefined : { value: lagNum, unit: draftLagUnit }
			})
		)
			closeDepEditor(true);
	}
	function handleWheel(e: WheelEvent): void {
		if (!tlVpRef || disabled || active) return;
		if (e.ctrlKey || e.metaKey) {
			e.preventDefault();
			if (!e.deltaY) return;
			if (pinchTimer !== null) clearTimeout(pinchTimer);
			pinchTimer = setTimeout(() => {
				pinchTimer = null;
				pinchLocked = false;
			}, 180);
			if (pinchLocked) return;
			pinchLocked = true;
			const b = tlVpRef.getBoundingClientRect();
			const offset = Math.max(0, Math.min(b.width, e.clientX - b.left));
			const anchor = pxInstant(scale, scrollLeft + offset);
			pendingAnchor = { date: anchor, offset };
			if (e.deltaY < 0) chart.zoomIn(anchor);
			else chart.zoomOut(anchor);
		} else if (e.shiftKey && !e.deltaX && e.deltaY) {
			e.preventDefault();
			tlVpRef.scrollLeft += e.deltaY;
		}
	}
	function queuePublish(): void {
		if (visFrame !== null) return;
		visFrame = requestAnimationFrame(() => {
			visFrame = null;
			const range = visRangeOf(scale, scrollLeft, effW);
			lastPubRange = range;
			chart.setVisibleRange(range);
		});
	}
	function tlScrollToDate(date: Date, o?: { align?: 'start' | 'center' | 'end' }): boolean {
		if (!tlVpRef) return false;
		syncTlVpW();
		tlVpRef.scrollLeft = scrollLeft = scrollLeftFor(scale, date, effW, o?.align);
		queuePublish();
		return true;
	}
	function prepareZoom(anchorDate: Date): void {
		syncTlVpW();
		fittedRange = null;
		if (pendingAnchor?.date.getTime() !== anchorDate.getTime())
			pendingAnchor = { date: new Date(anchorDate), offset: effW / 2 };
	}
	function fitInViewport(): boolean {
		if (!projRange) return false;
		syncTlVpW();
		const center = new Date((projRange.start.getTime() + projRange.end.getTime()) / 2);
		const dur = projRange.end.getTime() - projRange.start.getTime();
		let z: Zoom = chart.enabledZoomLevels.at(-1) ?? chart.zoom;
		for (const cz of chart.enabledZoomLevels) {
			const cs = createScale({
				range: projRange,
				zoom: cz,
				timeZone,
				locale: m.locale,
				direction: resolvedDir,
				scales: chart.scales,
				minimumWidth: 0,
				pad: false
			});
			if (dur * cs.pixelsPerMillisecond <= fitW) {
				z = cz;
				break;
			}
		}
		const changed = z !== chart.zoom;
		pendingAnchor = { date: center, offset: effW / 2 };
		if (!chart.validRange) projCanvasRange = cloneRange(projRange);
		if (changed) chart.setZoom(z, center);
		fittedRange = cloneRange(projRange);
		if (!changed) void tick().then(() => applyAnchor(pendingAnchor));
		return true;
	}
	function applyAnchor(anchor: Readonly<{ date: Date; offset: number }> | null): void {
		if (!anchor || !tlVpRef) return;
		tlVpRef.scrollLeft = scrollLeft = Math.max(
			0,
			Math.min(scale.totalWidth - effW, scalePx(scale, anchor.date) - anchor.offset)
		);
		queuePublish();
	}

	export const fitProject = chart.fitProject.bind(chart);
	export const zoomIn = chart.zoomIn.bind(chart);
	export const zoomOut = chart.zoomOut.bind(chart);
	export const setZoom = chart.setZoom.bind(chart);
	export const scrollToDate = chart.scrollToDate.bind(chart);
	export const scrollToTask = chart.scrollToTask.bind(chart);
	export const getVisibleRange = chart.getVisibleRange.bind(chart);
	export const getTask = chart.getTask.bind(chart);
	export const getResolvedTask = chart.getResolvedTask.bind(chart);
	export const getVisibleTasks = chart.getVisibleTasks.bind(chart);
	export const getDependency = chart.getDependency.bind(chart);
	export const getAssignment = chart.getAssignment.bind(chart);
	export const getResources = chart.getResources.bind(chart);
	export const getScheduleAnalysis = chart.getScheduleAnalysis.bind(chart);
	export const getWorkload = chart.getWorkload.bind(chart);
	export const expandTask = chart.expandTask.bind(chart);
	export const collapseTask = chart.collapseTask.bind(chart);
	export const toggleTask = chart.toggleTask.bind(chart);
	export const expandAll = chart.expandAll.bind(chart);
	export const collapseAll = chart.collapseAll.bind(chart);
	export const select = chart.select.bind(chart);
	export const clearSelection = chart.clearSelection.bind(chart);
	export const addTask = chart.addTask.bind(chart);
	export const updateTask = chart.updateTask.bind(chart);
	export const removeTask = chart.removeTask.bind(chart);
	export const addDependency = chart.addDependency.bind(chart);
	export const updateDependency = chart.updateDependency.bind(chart);
	export const removeDependency = chart.removeDependency.bind(chart);
	export const addAssignment = chart.addAssignment.bind(chart);
	export const updateAssignment = chart.updateAssignment.bind(chart);
	export const removeAssignment = chart.removeAssignment.bind(chart);
	export const copySelection = chart.copySelection.bind(chart);
	export const paste = chart.paste.bind(chart);
	export const undo = chart.undo.bind(chart);
	export const redo = chart.redo.bind(chart);
	export const canUndo = chart.canUndo.bind(chart);
	export const canRedo = chart.canRedo.bind(chart);
	export const cancelInteraction = chart.cancelInteraction.bind(chart);

	onMount(() => {
		if (!ref) throw new Error('GanttChart root did not mount.');
		const offA11y = ix.connectRoot(ref);
		const el = ref;
		const syncDir = () => (ambientDir = getComputedStyle(el).direction === 'rtl' ? 'rtl' : 'ltr');
		syncDir();
		const obs = new MutationObserver(syncDir);
		for (let cur: HTMLElement | null = el; cur; cur = cur.parentElement)
			obs.observe(cur, { attributes: true, attributeFilter: ['class', 'dir', 'style'] });
		now = new Date();
		lastScaleKey = scale.key;
		const vp = tlVpRef ?? fail('invalid-operation', 'Timeline mounted without viewport.');
		const offNav = chart.connectTimelineNavigation(nav);
		const offInt = ix.connectTimeline({
			get scale() {
				return scale;
			},
			viewport: vp,
			get rowHeight() {
				return chart.rowHeight;
			},
			get verticalScroller() {
				return scrollCtx.el;
			}
		});
		void tick().then(() =>
			tlScrollToDate(projRange?.start ?? chart.visibleRange.start, { align: 'start' })
		);
		return () => {
			splitAbort?.abort();
			splitAbort = null;
			offA11y();
			obs.disconnect();
			offNav();
			offInt();
			if (visFrame !== null) cancelAnimationFrame(visFrame);
			for (const t of [pinchTimer, tipTimers.task, tipTimers.dep]) if (t !== null) clearTimeout(t);
			pinchLocked = false;
		};
	});
</script>

<div
	{...rootAttributes}
	dir={contextualDir ?? rootDir}
	bind:this={ref}
	role="region"
	aria-label={typeof rootAttributes['aria-label'] === 'string'
		? rootAttributes['aria-label']
		: m.ganttChartLabel}
	aria-describedby={ix.instructionsId}
	onclickcapture={(e) => ix.handleRootClick(e)}
	onkeydowncapture={(e) => {
		if (e.key !== 'Escape') return;
		if (activeTip) {
			e.preventDefault();
			e.stopPropagation();
			clearAllTips();
			return;
		}
		if (editedDep) {
			e.preventDefault();
			e.stopPropagation();
			closeDepEditor(true);
			return;
		}
		ix.scheduleDismissFocus();
	}}
	onkeydown={(e) => {
		consumerKeydown?.(e);
		if (e.key !== 'Escape' && !e.defaultPrevented) ix.handleRootKeydown(e);
	}}
	data-gantt-chart-part="root"
	data-size={size}
	data-density={density}
	data-color={chart.color}
	data-direction={resolvedDir}
	data-zoom={chart.zoom}
	data-loading={loading || undefined}
	data-disabled={disabled || undefined}
	class={classes.root({
		...tv,
		class: [scrollMode === 'page' ? 'overflow-visible' : 'overflow-hidden', className]
	})}
>
	{#if render?.header !== false}
		<div
			data-gantt-chart-part="header"
			class={classes.header({
				...tv,
				class: scrollMode === 'page' ? 'sticky top-0 z-40' : undefined
			})}
		>
			{#if render?.header}
				{@render render.header({
					...snapshot,
					zoomOut: zoomOutPart,
					zoomIn: zoomInPart,
					fitProject: fitProjectPart,
					today: todayPart,
					zoomControl: zoomControlPart,
					actions: actionsPart
				})}
			{:else}
				<div data-gantt-chart-part="navigation" class={classes.navigation(tv)}>
					{@render todayPart()}{@render fitProjectPart()}
				</div>
				<div
					data-gantt-chart-part="title"
					class={classes.title(tv)}
					role="status"
					aria-live="polite"
				>
					{rangeTitle}
				</div>
				{@render zoomControlPart()}{@render actionsPart()}
			{/if}
		</div>
	{/if}

	<div
		{@attach observeContent}
		data-gantt-chart-part="content"
		data-scroll-mode={scrollMode}
		data-empty={!rows.length || undefined}
		data-loading={loading || undefined}
		aria-busy={loading}
		class={classes.content(tv)}
		style="--gantt-row-height:{rh}px;--gantt-min-grid-width:{MIN_GRID_W}px;--gantt-max-grid-width:{maxGridW}px"
	>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div
			bind:this={viewportRef}
			class={scrollMode === 'contained'
				? 'focus-visible:ring-focus/50 relative h-full min-h-0 overflow-x-hidden overflow-y-auto outline-none focus-visible:ring-2 focus-visible:ring-inset'
				: 'relative min-h-0 overflow-visible'}
			role={scrollMode === 'contained' ? 'region' : 'group'}
			tabindex={scrollMode === 'contained' ? 0 : undefined}
			aria-label={m.ganttChartScrollableContent}
		>
			<div
				class={classes.splitShell({ ...tv, class: 'relative h-auto min-h-full' })}
				style="width:100%;min-height:{Math.max(
					containerH,
					contentH + hdrHeight + workloadH
				)}px;contain:inline-size"
			>
				{#if layout?.grid !== false}
					<div
						id="{rootId}-grid-panel"
						data-panel="gantt-grid"
						class="min-h-full shrink-0 overflow-visible"
						style="width:{clampedGridW}px"
					>
						{@render treeGrid()}
					</div>
					<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
					<div
						role="separator"
						aria-orientation="vertical"
						aria-label={m.ganttChartResizePanels}
						aria-controls="{rootId}-grid-panel {rootId}-timeline-panel"
						aria-valuenow={Math.round(clampedGridW)}
						aria-valuemin={Math.round(gridBounds.min)}
						aria-valuemax={Math.round(gridBounds.max)}
						aria-disabled={disabled || undefined}
						tabindex={disabled ? -1 : 0}
						data-resizable-handle
						data-dragging={splitDragging ? 'true' : undefined}
						class={classes.splitter({
							...tv,
							class:
								'relative w-px shrink-0 cursor-col-resize touch-none select-none before:absolute before:inset-y-0 before:-start-3 before:content-[""]'
						})}
						onpointerdown={onSplitDown}
						onkeydown={onSplitKey}
						ondblclick={onSplitDblClick}
					></div>
				{/if}
				<div
					id="{rootId}-timeline-panel"
					data-panel="gantt-timeline"
					class="min-h-full min-w-0 flex-1 overflow-visible"
				>
					{@render timelinePane()}
				</div>
			</div>
		</div>

		{#if !rows.length}
			<div data-gantt-chart-part="empty" class={classes.empty(tv)} role="status" aria-live="polite">
				{#if render?.empty}
					{@render render.empty({
						visibleRange: chart.visibleRange,
						zoom: chart.zoom,
						defaultContent: defaultEmpty
					})}
				{:else}
					{@render defaultEmpty()}
				{/if}
			</div>
		{/if}
		{#if loading}
			<div
				data-gantt-chart-part="loading"
				class={classes.loading({ ...tv, class: 'pointer-events-none' })}
				role="status"
				aria-live="polite"
			>
				{#if render?.loadingContent}
					{@render render.loadingContent({
						visibleRange: chart.visibleRange,
						zoom: chart.zoom,
						defaultContent: defaultLoading
					})}
				{:else}
					{@render defaultLoading()}
				{/if}
			</div>
		{/if}
	</div>

	<div
		id={ix.liveRegionId}
		data-gantt-chart-part="live-region"
		class={classes.liveRegion(tv)}
		aria-live="polite"
		aria-atomic="true"
	>
		{ix.announcement}
	</div>
	<div id={ix.instructionsId} class="sr-only">{m.ganttChartKeyboardInstructions}</div>
</div>

{#if activeTip}
	<div
		bind:this={tipFloatEl}
		id={tooltipId}
		role="tooltip"
		dir={resolvedDir}
		data-side={tipPos.side}
		class={TIP_CLS}
		style="left:{tipPos.left}px;top:{tipPos.top}px;z-index:{tipLayer.zIndex};visibility:{tipPos.ready
			? 'visible'
			: 'hidden'}"
		onpointerenter={(e) => e.pointerType !== 'touch' && clearTipTimer(activeTip.kind)}
		onpointerleave={(e) => e.pointerType !== 'touch' && scheduleTip(activeTip.kind, null, 120)}
		{@attach portal()}
		{@attach themeScopeVariables(themeScope)}
		{@attach tipLayer.node}
	>
		{#if activeTip.kind === 'task'}
			{@const tvBar = activeTip.v}
			{#if render?.taskTooltip}
				{#snippet defTip()}{@render taskDefaultTooltip(tvBar)}{/snippet}
				{@render render.taskTooltip({
					node: tvBar.n,
					resources: tvBar.resources,
					assignments: tvBar.assigns,
					defaultAccessibleLabel: tvBar.a11y,
					defaultContent: defTip
				})}
			{:else}
				{@render taskDefaultTooltip(tvBar)}
			{/if}
		{:else}
			{#snippet depTip()}<div class="grid gap-0.5">
					<strong>{activeTip.desc}</strong>{#if activeTip.resDep.isCritical}<span>
							{m.ganttChartCritical}
						</span>{/if}{#if activeTip.lagLbl}<span>{activeTip.lagLbl}</span>{/if}
				</div>{/snippet}
			{#if render?.dependencyTooltip}
				{@render render.dependencyTooltip({
					dependency: activeTip.resDep,
					geometry: activeTip.geometry,
					defaultAccessibleLabel: activeTip.a11yLbl,
					defaultContent: depTip
				})}
			{:else}
				{@render depTip()}
			{/if}
		{/if}
	</div>
{/if}

{#if editedDep}
	{@const dep = editedDep.dependency.dependency}
	<div
		bind:this={depEditorEl}
		id={depEditorId}
		role="dialog"
		tabindex="-1"
		dir={resolvedDir}
		data-side={depPos.side}
		aria-label={m.ganttChartDependencyType}
		data-gantt-chart-part="dependency-editor"
		class="bg-surface border-neutral-muted text-neutral lift-3 fixed grid w-72 gap-3 rounded-lg border p-3 text-xs outline-none"
		style="left:{depPos.left}px;top:{depPos.top}px;z-index:{depEditorLayer.zIndex};visibility:{depPos.ready
			? 'visible'
			: 'hidden'}"
		{@attach (el) => {
			const onKey = (e: KeyboardEvent) => {
				if (e.key !== 'Tab') e.stopPropagation();
				if (e.key === 'Escape') {
					e.preventDefault();
					closeDepEditor(true);
				} else if (
					e.key === 'Backspace' &&
					!(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
				) {
					e.preventDefault();
				}
			};
			const onFocusOut = (e: FocusEvent) => {
				const next = e.relatedTarget;
				if (
					next instanceof globalThis.Node &&
					depEditorEl &&
					!depEditorEl.contains(next) &&
					next !== depAnchorEl
				) {
					closeDepEditor(false);
				}
			};
			el.addEventListener('keydown', onKey);
			el.addEventListener('focusout', onFocusOut);
			return () => {
				el.removeEventListener('keydown', onKey);
				el.removeEventListener('focusout', onFocusOut);
			};
		}}
		{@attach portal()}
		{@attach themeScopeVariables(themeScope)}
		{@attach depEditorLayer.node}
	>
		<label class="grid gap-1">
			<span class="text-neutral/75 font-medium">{m.ganttChartDependencyType}</span>
			<select bind:value={draftType} class={DEP_INPUT}>
				{#each DEP_TYPES as [v, l] (v)}<option value={v}>{l}</option>{/each}
			</select>
		</label>
		<div class="grid grid-cols-2 gap-2">
			<label class="grid min-w-0 gap-1">
				<span class="text-neutral/75 font-medium">{m.ganttChartDependencyLag}</span>
				<input type="number" step="any" bind:value={draftLagVal} class={DEP_INPUT} />
			</label>
			<label class="grid min-w-0 gap-1">
				<span class="text-neutral/75 font-medium">{m.ganttChartDependencyLagUnit}</span>
				<select bind:value={draftLagUnit} class={DEP_INPUT}>
					{#each LAG_UNITS as [v, l] (v)}<option value={v}>{l}</option>{/each}
				</select>
			</label>
		</div>
		<div class="flex justify-end gap-2">
			<Button
				tool={false}
				type="button"
				size="small"
				variant="ghost"
				onclick={() => closeDepEditor(true)}
			>
				{m.ganttChartCancel}
			</Button>
			<Button tool={false} type="button" size="small" onclick={() => commitDepEditor(dep)}>
				{m.ganttChartApply}
			</Button>
		</div>
	</div>
{/if}

{#snippet treeGrid()}
	<div
		data-gantt-chart-part="grid-pane"
		data-interaction-invalid={ix.isRowInvalid || undefined}
		class={classes.gridPane({
			...tv,
			invalid: ix.isRowInvalid,
			class: ix.isRowInvalid ? '[&_[data-dnd-handle]]:!cursor-not-allowed' : undefined
		})}
		role="treegrid"
		aria-label={m.ganttChartGrid}
		aria-rowcount={rows.length + 1}
		aria-colcount={visCols.length}
	>
		<div role="rowgroup" class={STICKY_HDR} dir={resolvedDir}>
			<div style="width:{gridW}px;min-width:100%;transform:translate3d({-hScroll}px,0,0)">
				<div
					data-gantt-chart-part="grid-header"
					class={classes.gridHeader(tv)}
					role="row"
					aria-rowindex="1"
				>
					{#if render?.gridHeader}
						<div class={PE_INSET} aria-hidden="true">
							{@render render.gridHeader({ columns: visCols, defaultContent: emptySnippet })}
						</div>
					{/if}
					{#each visCols as col, ci (col.id)}
						{@const lbl = col.title ?? colLabel(col.id, m)}
						<div
							data-gantt-chart-part="column-header"
							data-column-id={col.id}
							class={classes.columnHeader(tv)}
							style={colStyle(col)}
							role="columnheader"
							aria-colindex={ci + 1}
							aria-sort={col.sortDirection ?? (col.sortable ? 'none' : undefined)}
						>
							{#if col.sortable}
								<button
									type="button"
									class="flex min-w-0 flex-1 items-center gap-1 truncate text-start outline-none focus-visible:underline"
									{disabled}
									onclick={(e) => toggleSort(col.id, e.shiftKey)}
								>
									{@render colHdrLabel(col, lbl)}
									<span class="shrink-0 text-[0.625rem]" aria-hidden="true">
										{col.sortDirection === 'ascending'
											? '↑'
											: col.sortDirection === 'descending'
												? '↓'
												: '↕'}
									</span>
								</button>
							{:else}
								{@render colHdrLabel(col, lbl)}
							{/if}
						</div>
					{/each}
				</div>
			</div>
		</div>
		<div
			dir="ltr"
			data-gantt-chart-part="grid-viewport"
			class="min-w-0"
			style="min-height:{contentH}px"
		>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div
				bind:this={hVp}
				class={H_SCROLL}
				role="rowgroup"
				tabindex="0"
				aria-label={m.ganttChartGrid}
				onscroll={() => hVp && (hScroll = hVp.scrollLeft)}
			>
				<div style="width:{gridW}px;min-width:100%" dir={resolvedDir}>
					<div
						data-gantt-chart-part="rows"
						class={classes.rows(tv)}
						style="height:{contentH}px"
						{@attach attachRowList}
					>
						{#each gridRows as vRow (vRow.key)}
							{@const node = rows[vRow.index]}
							{#if node}{@render gridRow(vRow, node)}{/if}
						{/each}
						{#if dropPrev}
							<div
								data-gantt-row-drop-indicator
								data-gantt-reorder-intent={dropPrev.intent}
								class={classes.rowDropIndicator(tv)}
								style="top:{dropPrev.top}px;inset-inline-start:{dropPrev.start}px"
								aria-hidden="true"
							>
								<span
									class="border-color bg-surface absolute -start-1.5 top-1/2 size-3 -translate-y-1/2 rounded-full border-2"
								></span>
							</div>
						{/if}
					</div>
				</div>
			</div>
		</div>
	</div>
{/snippet}

{#snippet gridRow(vRow: VirtualRow, node: Node<T>)}
	{@const isSel = selRowId === node.taskId}
	{@const resG = rowModel.resourceGroupByTaskId.get(node.taskId) ?? null}
	{@const gStart = rowModel.resourceGroupStartTaskIds.has(node.taskId)}
	<div
		data-gantt-chart-part="row"
		data-task-id={node.taskId}
		data-index={vRow.index}
		data-grid-row={vRow.index}
		data-resource-group={resG?.id}
		data-resource-group-start={gStart || undefined}
		data-dnd-dragging={(active?.kind === 'row' && active.taskId === node.taskId) || undefined}
		data-gantt-reorder-parent={(dropPrev?.parentId === node.taskId &&
			dropPrev.intent !== 'reorder') ||
			undefined}
		class={classes.row({ ...tv, class: isSel ? 'bg-selected/6' : undefined })}
		style="top:{vRow.start}px"
		role="row"
		aria-rowindex={vRow.index + 2}
		aria-level={node.depth + 1}
		aria-expanded={node.type === 'summary' ? node.isExpanded : undefined}
		{@attach ix.rowItem(node)}
	>
		{#if render?.taskRow}
			<div class={PE_INSET} aria-hidden="true">
				{@render render.taskRow({
					node,
					isSelected: isSel,
					isFocused: visCols.some((col) => ix.isCellTabStop(node.taskId, col.id)),
					defaultContent: emptySnippet
				})}
			</div>
		{/if}
		{#each visCols as col, ci (col.id)}
			{@render gridCell(vRow.index, ci, node, col, isSel, resG, gStart)}
		{/each}
	</div>
{/snippet}

{#snippet gridCell(
	rowIdx: number,
	ci: number,
	node: Node<T>,
	col: Col<T, D, R, A>,
	isSel: boolean,
	resG: Res<R> | null,
	gStart: boolean
)}
	{@const isTitle = col.id === 'title'}
	{@const isFoc = ix.isCellTabStop(node.taskId, col.id)}
	{@const isEd = editing?.taskId === node.taskId && editing.columnId === col.id}
	{@const val = colValue(col, {
		node,
		dependencies: chart.dependencies,
		resources: chart.resources,
		assignments: chart.assignments
	})}
	{@const fmt = fmtColValue(col.id, val, m.locale, timeZone, m)}
	{@const lbl = col.title ?? colLabel(col.id, m)}
	<div
		data-gantt-chart-part="tree-cell"
		data-column-id={col.id}
		data-grid-row={rowIdx}
		data-grid-column={ci}
		class={classes.treeCell(tv)}
		class:justify-center={col.align === 'center'}
		class:justify-end={col.align === 'end'}
		style="{colStyle(col)}{isTitle
			? `;padding-inline-start:${pad[0] + node.depth * pad[1]}px`
			: ''}"
		role="gridcell"
		aria-colindex={ci + 1}
		aria-selected={isSel}
		aria-label="{lbl}: {fmt}"
		aria-describedby={ix.instructionsId}
		aria-keyshortcuts="Enter F2 Delete Backspace Alt+Shift+ArrowLeft Alt+Shift+ArrowRight Alt+Shift+ArrowUp Alt+Shift+ArrowDown"
		tabindex={isFoc && !disabled ? 0 : -1}
		onfocus={() => ix.setCellTarget(node.taskId, col.id)}
		ondblclick={() => beginEdit(node, col, val)}
		onkeydown={(e) => onCellKey(e, rowIdx, ci, node, col, val)}
	>
		{#if isTitle}
			{#if ix.canReorderRows && rowModel.isOrderStable}
				<button
					type="button"
					data-dnd-handle
					class="{ICON_BTN} text-neutral/45 cursor-grab touch-none active:cursor-grabbing"
					aria-label={m.ganttChartReorderAction}
					tabindex="-1"
					onclick={(e) => e.stopPropagation()}
				>
					{@render dotsSixVerticalIcon({ size: 12 })}
				</button>
			{/if}
			{#if node.type === 'summary'}
				<button
					type="button"
					class={classes.expander(tv)}
					aria-label={node.isExpanded
						? m.ganttChartCollapseTask(node.task.title)
						: m.ganttChartExpandTask(node.task.title)}
					aria-expanded={node.isExpanded}
					{disabled}
					tabindex="-1"
					onclick={(e) => {
						e.stopPropagation();
						chart.toggleTask(node.taskId);
					}}
				>
					{@render (node.isExpanded ? caretDownIcon : caretRightIcon)({ size: 12 })}
				</button>
			{:else}
				<span
					class={classes.expander({ ...tv, class: 'pointer-events-none invisible' })}
					aria-hidden="true"
				></span>
			{/if}
		{/if}
		{#if isEd}
			<input
				bind:value={editVal}
				class={`border-color/45 bg-surface focus:ring-focus/50 min-w-0 flex-1 rounded border px-1 outline-none focus:ring-2 ${size === 'small' ? 'h-5' : size === 'large' ? 'h-7' : 'h-6'}`}
				aria-label="{lbl}: {fmt}"
				onblur={() => commitEdit(node, col)}
				onkeydown={(e) => {
					e.stopPropagation();
					onCellKey(e, rowIdx, ci, node, col, val);
				}}
				use:focusEditor
			/>
		{:else}
			{#if isTitle && gStart && resG}
				<span
					data-gantt-chart-part="resource-group-label"
					data-resource-id={resG.id}
					class="bg-surface-recessed text-neutral/65 inline-flex max-w-28 shrink-0 items-center gap-1 rounded px-1.5 py-0.5 font-medium"
				>
					<span
						class="size-1.5 shrink-0 rounded-full"
						style="background-color:{taskColor(resG.color, chart.color)}"
					></span>
					<span class="truncate" {@attach overflowTitle}>{resG.title}</span>
				</span>
			{/if}
			{#if render?.treeCell}
				{#snippet defCell()}<span class="min-w-0 flex-1 truncate">{fmt}</span>{/snippet}
				{@render render.treeCell({
					node,
					column: col,
					value: val,
					isSelected: isSel,
					isFocused: isFoc,
					isEditing: isEd,
					defaultContent: defCell
				})}
			{:else}
				<span class="min-w-0 flex-1 truncate">{fmt}</span>
			{/if}
			{#if isTitle && canOutdent(rowIdx)}
				{@render hierBtn(
					m.ganttChartOutdentAction,
					dir < 0 ? arrowLineRightIcon : arrowLineLeftIcon,
					() => !chart.outdentTask(node.taskId, 'pointer') && blockHier(node.taskId, 'pointer')
				)}
			{/if}
			{#if isTitle && canIndent(rowIdx)}
				{@render hierBtn(
					m.ganttChartIndentAction,
					dir < 0 ? arrowLineLeftIcon : arrowLineRightIcon,
					() => {
						const prev = rows[findSib(rowIdx, -1, node.parentId)];
						if (!prev || !chart.indentTask(node.taskId, prev.taskId, 'pointer'))
							blockHier(node.taskId, 'pointer');
					}
				)}
			{/if}
		{/if}
	</div>
{/snippet}

{#snippet timelinePane()}
	<div
		data-gantt-chart-part="timeline-pane"
		class={classes.timelinePane(tv)}
		role="group"
		aria-label={m.ganttChartTimeline}
	>
		<div class={STICKY_HDR} dir={resolvedDir}>
			<div style="width:{scale.totalWidth}px;transform:translate3d({-scrollLeft}px,0,0)">
				{@render timeHeader()}
			</div>
		</div>

		<div
			{@attach observeTimelineVp}
			dir="ltr"
			data-gantt-chart-part="timeline-viewport"
			data-compressed={scale.isCompressed || undefined}
			data-interaction-invalid={isInvalid || undefined}
			data-visible-start={visRange.start.toISOString()}
			data-visible-end={visRange.end.toISOString()}
			class={classes.viewport({ ...tv, invalid: isInvalid, class: 'h-auto' })}
			style="min-height:{contentH + workloadH}px"
			onwheel={handleWheel}
		>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div
				bind:this={tlVpRef}
				class={H_SCROLL}
				role="region"
				tabindex="0"
				aria-label={m.ganttChartTimeline}
				onscroll={() => {
					if (tlVpRef) {
						scrollLeft = tlVpRef.scrollLeft;
						queuePublish();
					}
				}}
			>
				<div
					class="relative overflow-x-clip"
					style="width:{scale.totalWidth}px;height:{contentH + workloadH}px"
					dir={resolvedDir}
				>
					<div
						data-gantt-chart-part="timeline-rows"
						class={classes.timelineRows(tv)}
						style={canvasSize}
					>
						<div
							data-gantt-chart-part="range-surface"
							class="absolute inset-0 z-0"
							aria-hidden="true"
							{@attach rangeDrag}
						></div>
						{@render backdropLayer()}
						{@render taskLayer()}
						{@render previewLayer()}
						{@render connectorLayer()}
						<div class={PE_INSET} style={canvasSize}>
							{#each positionedDeps as p (p.dependency.dependency.id)}
								{@render depControl(p.dependency, p.geometry)}
							{/each}
						</div>
					</div>

					{#if workloadH > 0}
						<GanttWorkloadPanel
							{chart}
							resourceView={resView}
							{scale}
							visiblePixels={visPx}
							viewportWidth={tlVpW}
							height={workloadH}
						/>
					{/if}
				</div>
			</div>
		</div>
	</div>
{/snippet}

{#snippet timeHeader()}
	<div
		data-gantt-chart-part="time-header"
		class={classes.timeHeader(tv)}
		style="width:{scale.totalWidth}px"
	>
		{#each [['upper', upperCells], ['lower', lowerCells]] as const as [level, cells] (level)}
			{#each cells as p (`${level}:${p.cell.index}`)}
				<div
					data-gantt-chart-part="time-header-{level}"
					data-cell-index={p.cell.index}
					data-start={p.cell.start.toISOString()}
					data-end={p.cell.end.toISOString()}
					class={level === 'upper' ? classes.timeHeaderUpper(tv) : classes.timeHeaderLower(tv)}
					style="left:{p.left}px;width:{p.width}px"
					{@attach overflowTitle}
				>
					{#if render?.timeHeader}
						{#snippet defaultContent()}{p.label}{/snippet}
						{@render render.timeHeader({
							cell: p.cell,
							level,
							defaultLabel: p.label,
							defaultContent
						})}
					{:else}
						{p.label}
					{/if}
				</div>
			{/each}
		{/each}
	</div>
{/snippet}

{#snippet backdropLayer()}
	{#each shades as sh (`${sh.kind}:${sh.range.start.getTime()}:${sh.range.end.getTime()}`)}
		<div
			data-gantt-chart-part={sh.kind === 'holiday' ? 'holiday' : 'non-working-time'}
			data-kind={sh.kind}
			data-weekend={sh.isWeekend || undefined}
			class={sh.kind === 'holiday'
				? classes.holiday({ ...tv, nonWorking: true })
				: classes.nonWorkingTime({ ...tv, nonWorking: true })}
			style="left:{sh.left}px;width:{sh.width}px;height:{contentH}px"
			title={sh.holiday?.title}
			aria-hidden="true"
		>
			{#if render?.nonWorkingTime}
				{@render render.nonWorkingTime({
					range: sh.range,
					left: sh.left,
					width: sh.width,
					isWeekend: sh.isWeekend,
					holiday: sh.holiday,
					defaultContent: emptySnippet
				})}
			{/if}
		</div>
	{/each}
	{#each lowerCells as p (p.cell.index)}
		<div
			data-gantt-chart-part="grid-line"
			class={classes.gridLine(tv)}
			style="left:{p.left}px;height:{contentH}px"
			aria-hidden="true"
		></div>
	{/each}
	{#each renderedRows as vRow (vRow.key)}
		{@const node = rows[vRow.index]}
		{#if node}
			{@const resG = rowModel.resourceGroupByTaskId.get(node.taskId)}
			{@const gStart = rowModel.resourceGroupStartTaskIds.has(node.taskId)}
			{@const isSel = selRowId === node.taskId}
			<div
				data-gantt-chart-part="timeline-row"
				data-task-id={node.taskId}
				data-index={vRow.index}
				data-resource-group={resG?.id}
				data-resource-group-start={gStart || undefined}
				class={classes.timelineRow({
					...tv,
					class: [isSel && 'bg-selected/4', gStart && 'border-t-neutral/20 border-t']
				})}
				style="top:{vRow.start}px"
				aria-hidden="true"
			></div>
		{/if}
	{/each}
	{#each [['start', projRange ? scalePx(scale, projRange.start) : null], ['end', projRange ? scalePx(scale, projRange.end) : null]] as const as [edge, px] (edge)}
		{#if px !== null && px >= 0 && px <= scale.totalWidth}
			<div
				data-gantt-chart-part="project-line"
				data-edge={edge}
				class={classes.projectLine(tv)}
				style="left:{px}px;height:{contentH}px"
				aria-hidden="true"
			></div>
		{/if}
	{/each}
	{#if (timeline?.todayIndicator ?? true) && now}
		{@const tPx = scalePx(scale, now)}
		{#if tPx >= 0 && tPx <= scale.totalWidth}
			<div
				data-gantt-chart-part="today-indicator"
				class={classes.todayIndicator({ ...tv, today: true })}
				style="left:{tPx}px;height:{contentH}px"
				aria-hidden="true"
			></div>
		{/if}
	{/if}
{/snippet}

{#snippet taskLayer()}
	<div data-gantt-chart-part="task-layer" class={classes.taskLayer(tv)} style={canvasSize}>
		{#each taskRows as vRow (vRow.key)}
			{@const node = rows[vRow.index]}
			{@const positioned = node
				? positionTask(node, vRow.start, rh, size, scale, visRange, visPx)
				: null}
			{#if positioned}{@render taskBar(positioned, vRow.start)}{/if}
		{/each}
	</div>
{/snippet}

{#snippet taskBar(p: PositionedTask<T>, rowTop: number)}
	{@const v = buildBarView(
		p,
		chart,
		active,
		visPx,
		dir,
		m,
		barFmt,
		overAlloc.get(p.node.taskId) ?? EMPTY_SET
	)}
	{@const node = v.n}
	{@const g = p.geometry}
	<div
		class="group/gantt-task relative h-0 w-full"
		data-gantt-task-group={node.taskId}
		style="--gantt-task-color:{v.taskColor}"
	>
		{#if chart.display.baselines && p.baselineGeometry && node.task.baseline}
			{@const bg = p.baselineGeometry}
			<div
				data-gantt-chart-part="baseline"
				data-task-id={node.taskId}
				class={classes.baseline(v.btv)}
				style={boxStyle(bg)}
				aria-hidden="true"
			>
				{#if render?.baseline}
					{@render render.baseline({
						node,
						range: node.task.baseline,
						geometry: bg,
						defaultContent: emptySnippet
					})}
				{/if}
			</div>
		{/if}
		{#if chart.display.deadlines && p.deadlineLeft !== null && node.task.deadline}
			<div
				data-gantt-chart-part="deadline"
				data-task-id={node.taskId}
				class={classes.deadline(v.btv)}
				style="left:{p.deadlineLeft}px;top:{v.handleTop - 6}px"
				title={barFmt.format(node.task.deadline)}
				aria-hidden="true"
			>
				{#if render?.deadline}
					{@render render.deadline({
						node,
						deadline: node.task.deadline,
						left: p.deadlineLeft,
						defaultContent: emptySnippet
					})}
				{/if}
			</div>
		{/if}
		{#if chart.display.constraints && p.constraintLeft !== null && node.task.constraint && node.task.constraint.type !== 'as-soon-as-possible'}
			{@const hasCV = node.violations.some((x) => x.constraint !== undefined)}
			<div
				data-gantt-chart-part="constraint"
				data-task-id={node.taskId}
				data-constraint-type={node.task.constraint.type}
				data-violated={hasCV || undefined}
				class={classes.constraint({ ...v.btv, invalid: hasCV })}
				style="left:{p.constraintLeft}px;top:{v.handleTop - 6}px"
				title={v.constraint ?? undefined}
				aria-hidden="true"
			></div>
		{/if}
		<div class="pointer-events-none absolute z-30" style={boxStyle(g)}>
			{#snippet defContent()}{@render taskDefaultContent(p, v)}{/snippet}
			<button
				type="button"
				aria-label={v.a11y}
				aria-pressed={v.isSel}
				aria-current={v.isFocus ? 'true' : undefined}
				aria-describedby={activeTip?.kind === 'task' && activeTip.id === node.taskId
					? `${ix.instructionsId} ${tooltipId}`
					: ix.instructionsId}
				aria-keyshortcuts="M S E P D Shift+D R Delete Backspace"
				aria-grabbed={ix.isTaskGrabbed(node.taskId)}
				{disabled}
				tabindex={v.isFocus && !disabled ? 0 : -1}
				data-gantt-chart-part={v.part}
				data-task-id={node.taskId}
				data-task-type={node.type}
				data-selected={v.isSel || undefined}
				data-critical={v.isCrit || undefined}
				data-violated={Boolean(node.violations.length) || undefined}
				data-violation-count={node.violations.length || undefined}
				data-over-allocated={v.isOver || undefined}
				data-dragging={v.isDrag || undefined}
				data-continues-before={g.continuesBefore || undefined}
				data-continues-after={g.continuesAfter || undefined}
				data-color={v.semColor}
				class={node.type === 'summary'
					? classes.summaryTask({
							...v.btv,
							selected: v.isSel,
							critical: v.isCrit,
							overAllocated: v.isOver,
							readOnly: node.task.readOnly ?? false,
							class: v.barExtraCls
						})
					: node.type === 'milestone'
						? classes.milestone({
								...v.btv,
								selected: v.isSel,
								critical: v.isCrit,
								overAllocated: v.isOver,
								readOnly: node.task.readOnly ?? false,
								class: v.barExtraCls
							})
						: classes.task({
								...v.btv,
								selected: v.isSel,
								critical: v.isCrit,
								overAllocated: v.isOver,
								readOnly: node.task.readOnly ?? false,
								class: v.barExtraCls
							})}
				onclick={(e) => activateTask(node, e)}
				ondblclick={(e) => activateTask(node, e, true)}
				onpointerenter={(e) =>
					e.pointerType !== 'touch' && scheduleTip('task', node.taskId, 250, e.currentTarget)}
				onpointerleave={(e) => e.pointerType !== 'touch' && scheduleTip('task', null, 120)}
				onfocus={(e) => {
					ix.setTaskTarget(node.taskId);
					if (isFocusVisible(e.currentTarget))
						scheduleTip('task', node.taskId, 250, e.currentTarget);
				}}
				onblur={() => scheduleTip('task', null, 0)}
				{@attach v.canMove ? ix.taskDrag(node.taskId, 'move', rowTop) : null}
			>
				{#if render?.task}
					{@render render.task({
						node,
						geometry: g,
						assignments: v.assigns,
						isSelected: v.isSel,
						isFocused: v.isFocus,
						isDragging: v.isDrag,
						isCritical: v.isCrit,
						defaultContent: defContent
					})}
				{:else}
					{@render taskDefaultContent(p, v)}
				{/if}
			</button>
		</div>
		{#each v.edges as s (s.edge)}
			{#if v.canResize && (s.vis || (active?.kind === 'task' && active.taskId === node.taskId && active.operation === s.op))}
				<span
					aria-hidden="true"
					data-gantt-chart-part="resize-handle"
					data-edge={s.edge}
					data-task-id={node.taskId}
					class={classes.resizeHandle({
						...v.btv,
						class: active?.kind === 'task' ? '!opacity-0' : undefined
					})}
					style="left:{s.rL}px;top:{v.handleTop}px"
					{@attach ix.taskDrag(node.taskId, s.op, rowTop)}
				>
					<span
						class="h-3 w-0.5 rounded-full bg-[var(--gantt-task-color)]"
						style="transform:translateX({s.px - s.rL}px)"
					></span>
				</span>
			{/if}
			{#if v.canDep && (s.vis || (depActive?.sourceTaskId === node.taskId && depActive.sourceEndpoint === s.edge))}
				<span
					aria-hidden="true"
					data-gantt-chart-part="dependency-handle"
					data-endpoint={s.edge}
					data-task-id={node.taskId}
					data-candidate={(depActive &&
						!(depActive.sourceTaskId === node.taskId && depActive.sourceEndpoint === s.edge)) ||
						undefined}
					data-target={(depProp?.toTaskId === node.taskId && depProp.toEndpoint === s.edge) ||
						undefined}
					data-rejected={(depRej?.toTaskId === node.taskId && depRej.toEndpoint === s.edge) ||
						undefined}
					class={classes.dependencyHandle(v.btv)}
					style="left:{s.dL}px;top:{v.handleTop}px"
					{@attach ix.depHandle(node.taskId, s.edge, { x: s.dL, y: v.handleTop })}
				>
					<span
						class="bg-surface size-2 rounded-full border border-[var(--gantt-task-color)]"
						style="transform:translateX({mOff(s.px, s.dL)}px)"
					></span>
				</span>
			{/if}
		{/each}
		{#if v.showProg}
			<span
				aria-hidden="true"
				data-gantt-chart-part="progress-handle"
				data-task-id={node.taskId}
				class={classes.progressHandle({
					...v.btv,
					class: v.isProg ? '!z-[35] !opacity-100' : '!z-[35]'
				})}
				style="left:{v.progLeft}px;top:{g.top - 4}px"
				{@attach ix.taskDrag(node.taskId, 'progress', rowTop)}
			>
				<span
					class="lift-1 pointer-events-none h-3 w-1 rounded-full bg-[var(--gantt-task-color)]"
					style="transform:translateX({v.progOff}px)"
				></span>
			</span>
		{/if}
		<div
			data-gantt-chart-part="task-label"
			data-task-id={node.taskId}
			class={classes.taskLabel(v.btv)}
			style={v.labelStyle}
			aria-hidden="true"
		>
			{#if render?.taskLabel}
				{#snippet defLbl()}{node.task.title}{/snippet}
				{@render render.taskLabel({
					node,
					geometry: g,
					defaultLabel: node.task.title,
					defaultContent: defLbl
				})}
			{:else}
				{node.task.title}
			{/if}
			{#if v.resources.length || render?.resourceAssignments}
				<span
					data-gantt-chart-part="resource-assignments"
					data-task-id={node.taskId}
					data-over-allocated={v.isOver || undefined}
					class={classes.resourceAssignments({ ...tv, overAllocated: v.isOver })}
				>
					{#if render?.resourceAssignments}
						{#snippet defRes()}{@render taskDefaultRes(v.resources, v.assigns)}{/snippet}
						{@render render.resourceAssignments({
							node,
							resources: v.resources,
							assignments: v.assigns,
							isOverAllocated: v.isOver,
							defaultContent: defRes
						})}
					{:else}
						{@render taskDefaultRes(v.resources, v.assigns)}
					{/if}
					{#if v.isOver}<span
							data-gantt-chart-part="over-allocation"
							class={classes.overAllocation({ ...tv, overAllocated: true })}
							title={v.over ?? undefined}
						></span>{/if}
				</span>
			{/if}
		</div>
	</div>
{/snippet}

{#snippet taskDefaultProgress(v: BarView<T, R, A>)}
	{#if v.n.task.expectedProgress != null}<span
			data-gantt-chart-part="expected-progress"
			class={classes.expectedProgress(v.btv)}
			style="width:{v.n.task.expectedProgress * 100}%"
		></span>{/if}
	<span
		data-gantt-chart-part="progress"
		class={classes.progress(v.btv)}
		style="width:{v.progVal * 100}%"
	></span>
{/snippet}

{#snippet taskDefaultContent(p: PositionedTask<T>, v: BarView<T, R, A>)}
	{#if v.n.type === 'task'}
		{#if p.segments.length}
			{#each p.segments as seg (seg.segment.start.getTime())}
				<span
					data-gantt-chart-part="segment"
					class={classes.segment({
						...v.btv,
						class:
							'border border-[color-mix(in_oklab,var(--gantt-task-color)_40%,transparent)] bg-[color-mix(in_oklab,var(--gantt-task-color)_18%,var(--color-surface))]'
					})}
					style="left:{seg.left - p.geometry.left}px;width:{seg.width}px"
				>
					<span
						data-gantt-chart-part="expected-progress"
						class={classes.expectedProgress(v.btv)}
						style="width:{seg.expectedProgressWidth}px"
					></span>
					<span
						data-gantt-chart-part="progress"
						class={classes.progress(v.btv)}
						style="width:{seg.progressWidth}px"
					></span>
				</span>
			{/each}
		{:else if render?.progress}
			{#snippet defProg()}{@render taskDefaultProgress(v)}{/snippet}
			{@render render.progress({
				node: v.n,
				progress: v.progVal,
				expectedProgress: v.n.task.expectedProgress ?? null,
				defaultContent: defProg
			})}
		{:else}
			{@render taskDefaultProgress(v)}
		{/if}
	{:else if v.n.type === 'summary'}
		<span
			class="absolute inset-y-0 start-0 bg-[var(--gantt-task-color)] opacity-35"
			style="width:{v.progVal * 100}%"
		></span>
	{/if}
{/snippet}

{#snippet taskDefaultTooltip(v: BarView<T, R, A>)}
	<div class="grid gap-0.5">
		<strong>{v.n.task.title}</strong>
		<span>{v.range}</span>
		<span>{Math.round(v.progVal * 100)}%</span>
		{#if v.isCrit}<span>{m.ganttChartCritical}</span>{/if}
		{#if v.tSlack}<span>{v.tSlack}</span>{/if}
		{#if v.fSlack}<span>{v.fSlack}</span>{/if}
		{#if v.constraint}<span>{v.constraint}</span>{/if}
		{#each v.viols as txt, i (`${txt}-${i}`)}<span class="text-danger">{txt}</span>{/each}
		{#if v.resNames}<span>{v.resNames}</span>{/if}
		{#if v.over}<span class="text-danger">{v.over}</span>{/if}
	</div>
{/snippet}

{#snippet taskDefaultRes(resources: readonly Res<R>[], assigns: readonly Assign<A>[])}
	{#each resources as r (r.id)}
		{@const u = assigns.reduce((s, a) => (a.resourceId === r.id ? s + a.units : s), 0)}
		<span
			class="inline-flex max-w-28 items-center gap-1 truncate"
			title={u > 0 ? `${r.title}, ${fmtPct(m.locale, u)}` : undefined}
		>
			<span
				class="size-1.5 shrink-0 rounded-full"
				style="background-color:{taskColor(r.color, chart.color)}"
			></span>
			<span class="truncate" {@attach u > 0 ? undefined : overflowTitle}>{r.title}</span>
		</span>
	{/each}
{/snippet}

{#snippet previewLayer()}
	{#if dragPreview}
		{@const dp = dragPreview}
		{@const dg = dp.geom}
		<div
			data-gantt-chart-part={dp.status.kind === 'range' ? 'range-selection' : 'drag-preview'}
			data-operation={dp.status.kind === 'task' ? dp.status.operation : 'range'}
			class={dp.status.kind === 'range'
				? classes.rangeSelection({ ...tv, color: dp.color })
				: classes.dragPreview({ ...tv, color: dp.color })}
			style="--gantt-task-color:{dp.taskColor};{boxStyle(dg)}"
			aria-hidden="true"
		>
			{#if render?.dragPreview}
				{@render render.dragPreview({
					proposal: dp.proposal,
					geometry: dg,
					isValid: true,
					invalidReason: null,
					defaultContent: defaultDragContent
				})}
			{:else}
				{@render defaultDragContent()}
			{/if}
		</div>
		<div
			bind:offsetWidth={labelW}
			bind:offsetHeight={labelH}
			data-gantt-chart-part="drag-preview-label"
			data-side={dp.side}
			class="bg-surface-raised/95 text-neutral raised-4 pointer-events-none absolute z-50 grid max-w-72 gap-0.5 rounded-md px-2 py-1 text-xs backdrop-blur"
			style="left:{dp.labelL}px;top:{dp.labelT}px"
			aria-hidden="true"
		>
			{#if dp?.isProg}
				<strong class="tabular-nums">{dp.progLabel}</strong>
			{:else if dp}
				{#if dp.pTask}<strong class="truncate">{dp.pTask.title}</strong>{/if}
				<span class="whitespace-nowrap">{dp.rangeLabel}</span>
				<span class="text-neutral/70 tabular-nums">{dp.durLabel}</span>
			{/if}
		</div>
	{:else if active?.kind === 'dependency'}
		{@const midX = (active.fromX + active.toX) / 2}
		{@const ok = active.resolution.state === 'accepted'}
		{@const bad = active.resolution.state === 'rejected'}
		<svg
			data-gantt-chart-part="dependency-preview"
			data-dependency-type={active.resolution.state === 'pending'
				? undefined
				: active.resolution.proposal?.type}
			data-valid={ok || undefined}
			data-invalid={bad || undefined}
			class="pointer-events-none absolute inset-0 z-40 overflow-visible"
			width={scale.totalWidth}
			height={contentH}
			viewBox="0 0 {scale.totalWidth} {contentH}"
			aria-hidden="true"
		>
			{@render arrowMarker(`${rootId}-p`, bad ? 'fill-danger' : 'fill-[var(--color)]')}
			<path
				d={`M ${active.fromX} ${active.fromY} C ${midX} ${active.fromY}, ${midX} ${active.toY}, ${active.toX} ${active.toY}`}
				class={classes.connector({
					...tv,
					invalid: bad,
					class: bad
						? 'stroke-danger stroke-2 [stroke-dasharray:5_4]'
						: 'stroke-[color-mix(in_oklab,var(--color)_70%,transparent)] stroke-2 [stroke-dasharray:5_4]'
				})}
				marker-end="url(#{rootId}-p)"
			></path>
			{#if ok || bad}<circle
					cx={active.toX}
					cy={active.toY}
					r="5"
					class={bad
						? 'stroke-surface fill-danger stroke-2'
						: 'stroke-surface fill-[var(--color)] stroke-2'}
				></circle>{/if}
		</svg>
	{/if}
{/snippet}

{#snippet connectorLayer()}
	<svg
		data-gantt-chart-part="connector-layer"
		class={classes.connectorLayer(tv)}
		width={scale.totalWidth}
		height={contentH}
		viewBox="0 0 {scale.totalWidth} {contentH}"
		aria-hidden="true"
	>
		{@render arrowMarker(`${rootId}-m`, 'fill-neutral/55')}
		{#each positionedDeps as p (p.dependency.dependency.id)}
			{@const depId = p.dependency.dependency.id}
			{@const isSel =
				chart.selection.kind === 'dependency' && chart.selection.dependencyId === depId}
			{@const isCrit = chart.display.criticalPath && p.dependency.isCritical}
			<path
				d={p.geometry.path}
				data-gantt-chart-part="connector"
				data-dependency-id={depId}
				data-critical={isCrit || undefined}
				data-selected={isSel || undefined}
				class={classes.connector({
					...tv,
					critical: isCrit,
					class: [isCrit && 'stroke-danger', isSel && 'stroke-[2.5]']
				})}
				marker-end="url(#{rootId}-m)"
				aria-hidden="true"
			></path>
			<path
				d={p.geometry.path}
				data-gantt-chart-part="connector-hit-target"
				data-dependency-id={depId}
				class={classes.connectorHitTarget(tv)}
				pointer-events="stroke"
				aria-hidden="true"
				onclick={(e) => activateDep(p.dependency, e)}
			></path>
		{/each}
	</svg>
{/snippet}

{#snippet depControl(resDep: ResDep<T, D>, g: DepGeom)}
	{@const dep = resDep.dependency}
	{@const desc = m.ganttChartDependencyDescription(
		resDep.fromTask.task.title,
		resDep.toTask.task.title,
		dep.type
	)}
	{@const lagLbl = dep.lag
		? `${m.ganttChartDependencyLag}: ${dep.lag.value} ${dep.lag.unit}`
		: null}
	{@const a11yLbl = [desc, resDep.isCritical ? m.ganttChartCritical : null, lagLbl]
		.filter(Boolean)
		.join(', ')}
	<div
		class="pointer-events-auto absolute z-20 size-6"
		style="left:{(g.fromX + g.toX) / 2 - 12}px;top:{(g.fromY + g.toY) / 2 - 12}px"
	>
		<button
			type="button"
			aria-label={a11yLbl}
			aria-pressed={chart.selection.kind === 'dependency' &&
				chart.selection.dependencyId === dep.id}
			aria-describedby={activeTip?.kind === 'dep' && activeTip.id === dep.id
				? `${ix.instructionsId} ${tooltipId}`
				: ix.instructionsId}
			aria-keyshortcuts="Enter Delete Backspace"
			aria-haspopup={dep.readOnly ? undefined : 'dialog'}
			aria-expanded={dep.readOnly ? undefined : editDepId === dep.id}
			aria-controls={dep.readOnly ? undefined : editDepId === dep.id ? depEditorId : undefined}
			{disabled}
			tabindex={ix.isDependencyTabStop(dep.id) && !disabled ? 0 : -1}
			data-gantt-chart-part="connector-control"
			data-dependency-id={dep.id}
			class="focus-visible:ring-focus/50 relative size-full rounded-full bg-transparent opacity-0 outline-none focus-visible:opacity-100 focus-visible:ring-2"
			onclick={(e) => activateDep(resDep, e)}
			onpointerenter={(e) =>
				e.pointerType !== 'touch' && scheduleTip('dep', dep.id, 250, e.currentTarget)}
			onpointerleave={(e) => e.pointerType !== 'touch' && scheduleTip('dep', null, 120)}
			onfocus={(e) => {
				ix.setDependencyTarget(dep.id);
				if (isFocusVisible(e.currentTarget)) scheduleTip('dep', dep.id, 250, e.currentTarget);
			}}
			onblur={() => scheduleTip('dep', null, 0)}
			ondblclick={(e) => {
				e.stopPropagation();
				openDepEditor(dep, e.currentTarget);
			}}
			onkeydown={(e) => {
				if (e.key === 'Delete' || e.key === 'Backspace' || (e.key === 'Enter' && !dep.readOnly)) {
					e.preventDefault();
					e.stopPropagation();
					if (e.key === 'Enter') openDepEditor(dep, e.currentTarget);
					else if (!dep.readOnly) chart.removeDependencyFromKeyboard(dep.id);
				}
			}}
		></button>
	</div>
{/snippet}

{#snippet arrowMarker(markerId: string, fillCls: string)}
	<defs>
		<marker
			id={markerId}
			viewBox="0 0 8 8"
			refX="7"
			refY="4"
			markerWidth="6"
			markerHeight="6"
			orient="auto-start-reverse"
		>
			<path d="M 0 0 L 8 4 L 0 8 z" class={fillCls}></path>
		</marker>
	</defs>
{/snippet}
{#snippet hierBtn(label: string, icon: typeof arrowLineLeftIcon, run: () => void)}
	<button
		type="button"
		class={ICON_BTN}
		aria-label={label}
		tabindex="-1"
		onclick={(e) => {
			e.stopPropagation();
			run();
		}}
	>
		{@render icon({ size: 12 })}
	</button>
{/snippet}
{#snippet colHdrLabel(column: Col<T, D, R, A>, defaultLabel: string)}
	{#if render?.columnHeader}
		{#snippet defHdr()}<span class="truncate">{defaultLabel}</span>{/snippet}
		{@render render.columnHeader({ column, defaultLabel, defaultContent: defHdr })}
	{:else}
		<span class="truncate">{defaultLabel}</span>
	{/if}
{/snippet}
{#snippet iconBtn(prefix: Snippet, label: string, onclick: () => void)}<Button
		tool={false}
		type="button"
		squared
		{size}
		variant="ghost"
		color="neutral"
		{prefix}
		{label}
		{disabled}
		{onclick}
	/>{/snippet}
{#snippet zoomOutPart()}{@render iconBtn(minusIcon, m.ganttChartZoomOut, () =>
		chart.zoomOut()
	)}{/snippet}
{#snippet zoomInPart()}{@render iconBtn(plusIcon, m.ganttChartZoomIn, () =>
		chart.zoomIn()
	)}{/snippet}
{#snippet fitProjectPart()}{@render iconBtn(arrowsInIcon, m.ganttChartFitProject, () =>
		chart.fitProject()
	)}{/snippet}
{#snippet todayPart()}<Button
		tool={false}
		type="button"
		{size}
		variant="outline"
		color={chart.color}
		prefix={calendarIcon}
		{disabled}
		onclick={() => chart.scrollToDate(new Date())}
	>
		{m.ganttChartToday}
	</Button>{/snippet}
{#snippet zoomControlPart()}
	<div data-gantt-chart-part="zoom-control" class={classes.zoomControl(tv)}>
		<div role="group" class="inline-flex items-center">
			{@render zoomOutPart()}{@render zoomInPart()}
		</div>
		<select
			aria-label={m.ganttChartZoomLevel}
			value={snapshot.zoom}
			{disabled}
			onchange={(e) => chart.setZoom(e.currentTarget.value as Zoom)}
			class={`border-neutral-muted bg-surface text-neutral focus-visible:ring-focus/50 rounded-md border px-2 font-medium outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 ${size === 'small' ? 'h-control-sm text-xs' : size === 'large' ? 'h-control-lg text-sm' : 'h-control-md text-xs'}`}
		>
			{#each chart.enabledZoomLevels as z (z)}<option value={z}>{zoomLabels[z] ?? z}</option>{/each}
		</select>
	</div>
{/snippet}
{#snippet actionsPart()}{#if render?.actions}<div
			data-gantt-chart-part="actions"
			class={classes.actions(tv)}
		>
			{@render render.actions(snapshot)}
		</div>{/if}{/snippet}
{#snippet defaultEmpty()}<div class="text-neutral/65">{m.ganttChartEmpty}</div>{/snippet}
{#snippet defaultLoading()}<div class="text-neutral inline-flex items-center gap-2">
		<span
			class={`border-neutral-muted border-t-color animate-spin rounded-full border-2 ${size === 'small' ? 'size-3.5' : size === 'large' ? 'size-5' : 'size-4'}`}
			aria-hidden="true"
		></span><span>{m.ganttChartLoading}</span>
	</div>{/snippet}
{#snippet defaultDragContent()}<span
		class="absolute inset-0 rounded-[inherit] bg-[var(--gantt-task-color)]/10"
	></span>{/snippet}
{#snippet emptySnippet()}{/snippet}

<style>
	:global([data-gantt-chart-part='content'] [data-panel='gantt-grid']) {
		min-width: min(var(--gantt-min-grid-width), 85%);
		max-width: min(var(--gantt-max-grid-width), 85%);
	}
</style>
