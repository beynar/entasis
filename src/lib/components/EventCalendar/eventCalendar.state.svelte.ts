/* eslint-disable @typescript-eslint/no-empty-object-type, @typescript-eslint/no-unsafe-declaration-merging -- Prototype option accessors follow the Entasis state-class pattern. */
/* eslint-disable svelte/prefer-svelte-reactivity -- Dates are immutable snapshots; Maps and Sets are non-reactive local validation indexes. */
import { attachOptions, defineOptionAccessors } from '$lib/utils/state.svelte.js';
import { useUndoStack } from '$lib/utils/useUndoStack.svelte.js';
import { untrack } from 'svelte';
import * as D from './eventCalendar.date.js';
import { sameEndpoint } from './eventCalendar.drafts.js';
import { EventCalendarError, fail } from './eventCalendar.error.js';
import {
	EventCalendarA11y,
	EventCalendarInteractionsController
} from './eventCalendar.interactions.svelte.js';
import * as It from './eventCalendar.items.js';
import type * as P from './eventCalendar.props.js';
import {
	createEventCalendarRecurrenceMutation,
	type RecMutation,
	type RecMutOpts
} from './eventCalendar.recurrenceMutation.js';
import { createEventCalendarResourceModel, setResIds } from './eventCalendar.resources.js';
import type { EventCalendarTheme } from './eventCalendar.theme.js';
import type * as C from './eventCalendar.types.js';
import { cloneRange } from '$lib/utils/cloneRange.js';

type DateOnly = C.EventCalendarDateOnly;
type Item<T extends object> = C.EventCalendarItem<T>;
type Occ<T extends object> = C.EventCalendarOccurrence<T>;
type Prop<T extends object> = C.EventCalendarProposedUpdate<T>;
type MutSource = C.EventCalendarMutationSource;
type Range = C.EventCalendarRange;
type Sel = C.EventCalendarSelection;
type Slot = C.EventCalendarSlot;
type View = C.EventCalendarView;
type Weekday = C.EventCalendarWeekday;
type Reason = C.EventCalendarInteractionBlockedInfo<object>['reason'];
type Arg = string | number;
type Sched = {
	allDay?: boolean;
	start: Date | DateOnly;
	end: Date | DateOnly;
	resourceId?: string;
	resourceIds?: string[];
};
type Pend = { v?: View; d?: Date; s?: Sel; miss?: string };
type HistEntry<T extends object> = {
	before: Item<T>[];
	after: Item<T>[];
	expected: EventCalendarModelBoundary<T>;
};
type Batch<T extends object> = {
	proposal: Prop<T>;
	items: Item<T>[];
	rec: { mut: RecMutation<T>; opts: RecMutOpts<T> } | null;
};

export const EVENT_CALENDAR_DEFAULTS = {
	locale: 'en',
	eventCalendarLabel: 'Event calendar',
	eventCalendarToday: 'Today',
	eventCalendarPrevious: 'Previous period',
	eventCalendarNext: 'Next period',
	eventCalendarChooseDate: 'Choose date',
	eventCalendarViewSwitcher: 'Calendar view',
	eventCalendarViewMenu: 'Choose calendar view',
	eventCalendarEmpty: 'No events in this range',
	eventCalendarLoading: 'Loading calendar',
	eventCalendarMonthView: 'Month',
	eventCalendarWeekView: 'Week',
	eventCalendarDayView: 'Day',
	eventCalendarDaysView: 'Days',
	eventCalendarAgendaView: 'Agenda',
	eventCalendarResourceView: 'Resources',
	eventCalendarUnassignedResource: 'Unassigned',
	eventCalendarResourceMoveAnnouncement: (r: Arg) => `Move event to ${r}`,
	eventCalendarMore: (n: Arg) => `+${n} more`,
	eventCalendarWeekNumber: (w: Arg) => `Week ${w}`,
	eventCalendarAllDay: 'All day',
	eventCalendarEventCount: (n: Arg) => `${n} ${Number(n) === 1 ? 'event' : 'events'}`,
	eventCalendarDetails: (t: Arg) => `Details for ${t}`,
	eventCalendarRangeAnnouncement: (t: Arg) => `Showing ${t}`,
	eventCalendarViewAnnouncement: (v: Arg) => `${v} view selected`,
	eventCalendarRecurringEvent: 'Recurring event',
	eventCalendarTimeZone: (tz: Arg) => `Time zone: ${tz}`,
	eventCalendarMoveGesture: 'Move event',
	eventCalendarResizeStartGesture: 'Resize event start',
	eventCalendarResizeEndGesture: 'Resize event end',
	eventCalendarSelectRangeGesture: 'Select calendar range',
	eventCalendarValidTarget: 'Valid target',
	eventCalendarInvalidTarget: 'Invalid target',
	eventCalendarMoveAction: 'Move',
	eventCalendarResizeStartAction: 'Resize start',
	eventCalendarResizeEndAction: 'Resize end',
	eventCalendarKeyboardInstructions:
		'Press M to move, S to resize the start, or E to resize the end. Use arrows to adjust, Enter to commit, and Escape to cancel.',
	eventCalendarKeyboardMode: (op: Arg, t: Arg) =>
		`${op} mode for ${t}. Use arrow keys to adjust, Enter to commit, and Escape to cancel.`,
	eventCalendarPointerMode: (op: Arg, t: Arg) =>
		`${op} mode for ${t}. Choose a calendar destination or cancel.`,
	eventCalendarProposedPlacement: (p: Arg) => `Proposed placement: ${p}`,
	eventCalendarMutationInvalid: () => 'Invalid target',
	eventCalendarMutationCommitted: (t: Arg) => `Changes committed for ${t}`,
	eventCalendarMutationCancelled: (t: Arg) => `Changes cancelled for ${t}`,
	eventCalendarMutationReverted: (t: Arg) => `Changes reverted for ${t}`,
	eventCalendarFocusRestored: (t: Arg) => `Focus restored to ${t}`
} as const;

type EventCalendarMessages = {
	-readonly [
		K in keyof typeof EVENT_CALENDAR_DEFAULTS
	]: (typeof EVENT_CALENDAR_DEFAULTS)[K] extends string
		? string
		: (typeof EVENT_CALENDAR_DEFAULTS)[K];
};

const VIEW_MSG = {
	month: 'eventCalendarMonthView',
	week: 'eventCalendarWeekView',
	day: 'eventCalendarDayView',
	days: 'eventCalendarDaysView',
	agenda: 'eventCalendarAgendaView',
	resource: 'eventCalendarResourceView'
} as const;
const VIEW_SET = new Set<View>(Object.keys(VIEW_MSG) as View[]);
const DEF_ACT: C.EventCalendarCreateActivation = Object.freeze({
	distancePx: 5,
	touchDelayMs: 300,
	touchTolerancePx: 8
});
const EMPTY_BIZ: readonly C.EventCalendarBusinessHours[] = Object.freeze([]);
const EMPTY_DAYS: ReadonlySet<Weekday> = new Set();

export const EMPTY_EVENT_CALENDAR_SELECTION: Sel = Object.freeze({
	kind: null,
	itemKey: null,
	slot: null
});

export type EventCalendarStateOptions<T extends object, R extends object> = Required<
	Pick<
		P.EventCalendarProps<T, R>,
		| 'items'
		| 'view'
		| 'views'
		| 'date'
		| 'dayCount'
		| 'selection'
		| 'resources'
		| 'timeZone'
		| 'density'
		| 'showWeekends'
		| 'weekendDays'
		| 'agendaDayCount'
		| 'disabled'
		| 'loading'
		| 'allowOverlap'
		| 'historyLimit'
		| 'scrollMode'
		| 'stickyHeader'
		| 'showDatePicker'
	>
> & {
	messages: EventCalendarMessages;
	classes: EventCalendarTheme;
	localeOption?: string;
	weekStartsOnOption?: Weekday;
	monthOptions?: P.EventCalendarMonthOptions;
	validRange?: Range;
	timeGridOptions?: P.EventCalendarTimeGridOptions;
	allDayConversionOptions?: P.EventCalendarAllDayConversionOptions;
	availabilityOptions?: P.EventCalendarAvailabilityOptions;
	direction: 'ltr' | 'rtl';
	interactionOptions?: P.EventCalendarInteractionOptions;
	canUpdateItem?: (p: Prop<T>) => boolean;
	onItemUpdate?: (p: Prop<T>) => C.EventCalendarUpdateResult;
	canSelectSlot?: (p: Slot) => boolean;
	recurrenceOptions?: P.EventCalendarRecurrenceOptions<T>;
	renderers: P.EventCalendarSnippetProps<T, R>;
	eventHandlers: P.EventCalendarCallbackProps<T>;
};

export interface EventCalendarState<
	T extends object,
	R extends object
> extends EventCalendarStateOptions<T, R> {}
export type EventCalendarModelBoundary<T extends object> = Readonly<{
	items: Item<T>[];
	resources: readonly unknown[];
}>;

type OptKey = keyof EventCalendarStateOptions<Record<never, never>, Record<never, never>>;
export const OPTION_KEYS =
	'items view views date dayCount selection resources timeZone messages density classes localeOption weekStartsOnOption monthOptions showWeekends weekendDays agendaDayCount validRange timeGridOptions allDayConversionOptions availabilityOptions disabled loading direction interactionOptions allowOverlap canUpdateItem onItemUpdate canSelectSlot recurrenceOptions historyLimit renderers eventHandlers scrollMode stickyHeader showDatePicker'.split(
		' '
	) as OptKey[];
const WRITABLE_KEYS: OptKey[] = ['items', 'view', 'date', 'dayCount', 'selection'];

export class EventCalendarState<
	T extends object = Record<never, never>,
	R extends object = Record<never, never>
> implements C.EventCalendarApi<T> {
	readonly interaction: EventCalendarInteractionsController<T, R>;
	readonly a11y: EventCalendarA11y<T, R>;
	isMounted = $state(false);
	todayInstant = $state<Date | null>(null);
	nowInstant = $state<Date | null>(null);
	private pend: Pend = {};
	private rangeSig: string | null = null;
	private navRef: { scrollToTime(d: Date | number): boolean } | null = null;
	private clip: Item<T> | null = null;
	private readonly hist = useUndoStack<HistEntry<T>>({ limit: () => this.historyLimit });

	readonly mutations = this;
	get locale() {
		return this.localeOption ?? this.messages.locale;
	}
	get weekStartsOn() {
		return this.weekStartsOnOption ?? D.localeWeekStart(this.locale);
	}
	get maxItemsPerCell() {
		return this.monthOptions?.maxItemsPerCell ?? 'auto';
	}
	get dayStartHour() {
		return this.timeGridOptions?.startHour ?? 0;
	}
	get dayEndHour() {
		return this.timeGridOptions?.endHour ?? 24;
	}
	get interval() {
		return this.timeGridOptions?.labelIntervalMinutes ?? 60;
	}
	get slotDuration() {
		return this.timeGridOptions?.slotClickDurationMinutes ?? 30;
	}
	get snapDuration() {
		return this.timeGridOptions?.snapDurationMinutes ?? 15;
	}
	get defaultTimedItemDuration() {
		return this.allDayConversionOptions?.timedDurationMinutes ?? 60;
	}
	get defaultAllDayItemDuration() {
		return this.allDayConversionOptions?.allDayDurationDays ?? 1;
	}
	get offDays() {
		return this.availabilityOptions?.offDays ?? false;
	}
	get enabledViews() {
		return enabledViewsOf(this.views, this.resourceModel.structure.leaves.length > 0);
	}
	fmt = (o?: Intl.DateTimeFormatOptions) => D.fmtDate(this.locale, this.timeZone, o);
	viewLabel = (v: View = this.view) => this.messages[VIEW_MSG[v]];

	readonly businessHours = $derived(
		D.admitBizHours(this.availabilityOptions?.businessHours ?? EMPTY_BIZ)
	);
	readonly createActivation = $derived({
		...DEF_ACT,
		...this.interactionOptions?.createActivation
	});
	readonly interactions = $derived({
		drag: this.interactionOptions?.drag ?? true,
		resize: this.interactionOptions?.resize ?? true,
		selectSlot: this.interactionOptions?.selectSlot ?? true,
		keyboard: this.interactionOptions?.keyboard ?? true,
		singlePointer: this.interactionOptions?.singlePointer ?? true,
		clipboard: this.interactionOptions?.clipboard ?? true,
		maintainDurationOnAllDayChange: this.allDayConversionOptions?.preserveDuration ?? false
	});
	readonly modelBoundary = $derived({ items: this.items, resources: this.resources });
	readonly resourceModel = $derived(createEventCalendarResourceModel(this.resources));
	readonly dateProfile = $derived.by(() => {
		const p = this.mkProfile(this.view, this.reconcileDate(this.date, this.view));
		const en = this.enabledViews;
		const v = en.includes(this.view) ? this.view : en[0];
		return v === p.view ? p : this.mkProfile(v, this.reconcileDate(this.date, v));
	});
	private readonly admitted = $derived(
		It.admitEventCalendarItems(this.items, {
			hasCustomExpander: this.recurrenceOptions?.expand !== undefined
		})
	);
	readonly itemIndex = $derived(
		It.projectOccurrences(this.admitted, {
			range: this.dateProfile.activeRange,
			displayTimeZone: this.timeZone,
			expandRecurrence: this.recurrenceOptions?.expand
		})
	);
	readonly snapshot = $derived({
		items: this.items,
		resources: this.resources,
		view: this.view,
		date: this.date,
		range: this.dateProfile,
		selection: this.selection,
		loading: this.loading,
		disabled: this.disabled,
		api: this as EventCalendarState<T, R>
	});
	private readonly model = $derived({
		dp: this.dateProfile,
		rm: this.resourceModel,
		idx: this.itemIndex
	});
	private readonly validated = $derived.by(() => {
		validateConfig(this);
		validateSelection(this.selection);
		return this.model;
	});

	constructor(
		readonly instanceId: string,
		options: EventCalendarStateOptions<T, R>
	) {
		attachOptions(this, options);
		this.interaction = new EventCalendarInteractionsController(this);
		this.a11y = new EventCalendarA11y(this);
		this.sync(false, this.validated.dp);
		$effect.pre(() => {
			const { dp } = this.validated;
			const mounted = this.isMounted;
			untrack(() => this.sync(mounted, dp));
		});
		$effect(() => {
			const p = this.dateProfile;
			const mounted = this.isMounted;
			untrack(() => {
				if (mounted) this.pubRange(p);
			});
		});
		$effect.pre(() => this.a11y.setView(this.view));
		$effect(() => {
			const ctx = `${this.view}:${this.date.getTime()}:${this.dayCount}`;
			const idx = this.itemIndex;
			untrack(() => this.a11y.reconcileFocus(ctx, idx));
		});
	}

	mount(now = new Date()) {
		D.assertValidInstant(now, 'now');
		if (this.isMounted) return;
		const p = this.pend;
		this.pend = {};
		this.todayInstant = this.nowInstant = new Date(now);
		this.isMounted = true;
		this.flushEvs(p);
		this.pubRange(this.dateProfile);
	}

	unmount() {
		this.interaction.destroy();
		this.a11y.destroy();
		this.navRef = this.todayInstant = this.nowInstant = this.rangeSig = null;
		this.isMounted = false;
	}

	activateItem(occ: Occ<T>, event: MouseEvent) {
		this.interaction.resetPtrSlot();
		this.eventHandlers.onItemClick?.({ occurrence: occ, event });
		if (!event.defaultPrevented) this.select({ kind: 'item', itemKey: occ.key, slot: null });
	}
	getCandidateOccurrences = (items: Item<T>[], range = this.dateProfile.activeRange) =>
		It.createEventCalendarItemIndex({
			items,
			range,
			displayTimeZone: this.timeZone,
			expandRecurrence: this.recurrenceOptions?.expand
		}).occurrences;

	private hasRecurringOccurrence(
		items: Item<T>[],
		key: string,
		sid: string,
		dec = It.decodeRecurringOccurrenceKey(key)
	) {
		const src = dec?.seriesId === sid ? items.find((i) => i.id === sid) : undefined;
		if (!dec || !src || src.recurrence === undefined || src.recurringItemId !== undefined)
			return false;
		if (
			items.some(
				(i) =>
					i.recurringItemId === sid &&
					i.originalStart !== undefined &&
					It.createRecurringOccurrenceKey(sid, i.originalStart) === key
			)
		)
			return true;
		const os = dec.originalStart;
		if (typeof os === 'string' && os > D.MAX_DAY) return false;
		const range =
			typeof os === 'string'
				? {
						start: D.startOfZonedDay(os, this.timeZone),
						end: D.startOfZonedDay(D.addCivilDays(os, 1), this.timeZone)
					}
				: { start: new Date(os), end: new Date(os.getTime() + 1) };
		return this.getCandidateOccurrences(items, range).some((o) => o.key === key);
	}

	cancelInteraction = () => this.interaction.cancel();
	next = () => this.nav(1);
	previous = () => this.nav(-1);
	clearSelection = () => this.select(EMPTY_EVENT_CALENDAR_SELECTION);
	getVisibleRange = () => cloneRange(this.dateProfile.renderRange);
	getActiveRange = () => cloneRange(this.dateProfile.activeRange);
	getVisibleDays = (): readonly DateOnly[] => [...this.dateProfile.visibleDays];
	getOccurrence = (k: string) => this.itemIndex.getOccurrence(k);
	scrollToTime = (d: Date | number) =>
		this.view === 'month' || this.view === 'agenda'
			? false
			: (this.navRef?.scrollToTime(d) ?? false);
	canUndo = () => this.hist.peekPast()?.expected === this.modelBoundary;
	canRedo = () => this.hist.peekFuture()?.expected === this.modelBoundary;
	undo = () => this.applyHist('undo');
	redo = () => this.applyHist('redo');

	connectContentNavigation(nav: { scrollToTime(d: Date | number): boolean }) {
		this.navRef = nav;
		return () => {
			if (this.navRef === nav) this.navRef = null;
		};
	}

	refreshNow(now = new Date()) {
		D.assertValidInstant(now, 'now');
		if (!this.isMounted) return;
		this.todayInstant = this.nowInstant = new Date(now);
	}

	today = () => {
		if (this.disabled || !this.isMounted) return;
		const now = new Date();
		this.refreshNow(now);
		this.goTo(now);
	};

	goTo(v: Date | DateOnly) {
		if (this.disabled) return;
		const t = typeof v === 'string' ? D.startOfZonedDay(v, this.timeZone) : v;
		D.assertValidInstant(t, 'date');
		this.commitDate(this.reconcileDate(t, this.view));
	}

	setView = (view: View, o?: { dayCount?: number }) => {
		if (this.disabled) return;
		assertView(view);
		if (!this.enabledViews.includes(view)) invView(`View is not enabled: ${view}.`, { view });
		if (o?.dayCount !== undefined && view !== 'days')
			invView('The setView dayCount option is valid only for the days view.', { view });
		const days = o?.dayCount ?? this.dayCount;
		assertPosInt(days, 'dayCount');
		const date = this.reconcileDate(this.date, view);
		this.mkProfile(view, date, days);
		const [dD, dV, dT] = [
			days !== this.dayCount,
			view !== this.view,
			date.getTime() !== this.date.getTime()
		];
		if (!dD && !dV && !dT) return;
		if (dD) this.dayCount = days;
		if (dV) this.view = view;
		if (dT) this.date = new Date(date);
		if (dD) this.eventHandlers.onDayCountChange?.(days);
		if (dV) this.eventHandlers.onViewChange?.(view);
		if (dT) this.eventHandlers.onDateChange?.(new Date(date));
	};

	select = (sel: Sel) => {
		if (this.disabled) return;
		validateSelection(sel);
		if (eqSel(this.selection, sel)) return;
		this.selection = sel;
		this.eventHandlers.onSelectionChange?.(sel);
	};

	getOccurrences = (range?: Range) => {
		if (!range) return this.itemIndex.occurrences;
		D.assertValidRange(range, 'occurrence query range');
		return this.getCandidateOccurrences(this.items, range);
	};

	getOccurrencesForDay = (day: DateOnly) => {
		D.assertDateOnly(day, 'day');
		let endDay: DateOnly;
		try {
			endDay = D.addCivilDays(day, 1);
		} catch (e) {
			if (!D.isDomainError(e)) throw e;
			fail(
				'invalid-prop',
				`Cannot query ${day} because its exclusive day boundary exceeds the supported civil-date domain.`,
				{ ...e.details, method: 'getOccurrencesForDay', day }
			);
		}
		return this.getOccurrences({
			start: D.startOfZonedDay(day, this.timeZone),
			end: D.startOfZonedDay(endDay, this.timeZone)
		});
	};

	addItem = (item: Item<T>) => {
		if (this.blockDis()) return;
		const b = this.modelBoundary;
		if (b.items.some((x) => x.id === item.id))
			fail('duplicate-item-id', `Duplicate item id: ${item.id}.`);
		const next = It.cloneItem(item);
		this.commitCol({
			b,
			items: [...b.items, next],
			source: 'api',
			change: (revert) => ({ kind: 'add', source: 'api', item: next, revert })
		});
	};

	updateItem = (item: Item<T>) => {
		if (this.blockDis()) return;
		const b = this.modelBoundary;
		const prev = b.items.find((x) => x.id === item.id) ?? this.missing('item', item.id);
		this.commitProposal(
			{ kind: 'update', source: 'api', previousItem: prev, item: It.cloneItem(item) },
			b
		);
	};

	updateOccurrence = (
		key: string,
		adj: C.EventCalendarUpdateAdjustment,
		opts?: { scope?: 'occurrence' | 'series' }
	) => {
		if (this.blockDis()) return false;
		const b = this.modelBoundary;
		const occ = this.getOccurrence(key) ?? this.missing('occurrence', key);
		return this.commitProposal(
			{
				kind: 'update',
				source: 'api',
				occurrence: occ,
				previousItem: occ.item,
				item: this.applyAdj(this.getOccurrencePlacementItem(occ), adj)
			},
			b,
			occ.isRecurring || occ.item.recurringItemId !== undefined ? opts?.scope : undefined
		);
	};

	removeItem = (id: string) => {
		if (this.blockDis()) return;
		const b = this.modelBoundary;
		const prev = b.items.find((x) => x.id === id) ?? this.missing('item', id);
		const rem =
			prev.recurrence === undefined
				? [prev]
				: b.items.filter((x) => x === prev || x.recurringItemId === id);
		const ids = new Set(rem.map((i) => i.id));
		this.commitCol({
			b,
			items: b.items.filter((x) => !ids.has(x.id)),
			source: 'api',
			change: (revert) => ({ kind: 'remove', source: 'api', previousItems: [...rem], revert }),
			clearSeriesId: prev.recurrence === undefined ? undefined : prev.id
		});
	};

	copySelection = () => {
		if (!this.interactions.clipboard || this.selection.kind !== 'item') return false;
		const occ = this.getOccurrence(this.selection.itemKey);
		if (!occ || occ.item.display === 'background') return false;
		const p = It.cloneItem(this.getOccurrencePlacementItem(occ));
		this.clip = It.replaceSched(p, { allDay: p.allDay === true, start: p.start, end: p.end });
		return true;
	};

	paste = () => {
		if (!this.interactions.clipboard || this.blockDis() || !this.clip) return false;
		const b = this.modelBoundary;
		const item = this.makePaste(this.clip, b.items);
		if (
			!this.commitProposal(
				{ kind: 'update', source: 'clipboard', previousItem: this.clip, item },
				b
			)
		)
			return false;
		const occ = this.itemIndex.occurrences.find((x) => x.item.id === item.id);
		if (occ) this.select({ kind: 'item', itemKey: occ.key, slot: null });
		return true;
	};

	validateProposal(p: Prop<T>, ignoredSeries?: string, skipCustom = false): Reason | null {
		if (this.disabled || this.loading) return 'disabled';
		const it = p.item;
		if (p.source === 'external-drop' && this.modelBoundary.items.some((x) => x.id === it.id))
			return 'invalid-target';
		const leafIds = this.resourceModel.resolveItemLeafIds(it);
		if (
			p.source !== 'api' &&
			(it.display === 'background' ||
				it.readOnly ||
				leafIds.some((id) => this.resourceModel.isReadOnly(id)))
		)
			return 'read-only';
		const pr = this.valPlace(it, p.occurrence ?? p.previousItem);
		if (pr) return pr;
		if (
			it.display !== 'background' &&
			this.hasConflict(
				schedRng(it, this.timeZone),
				leafIds,
				(o) =>
					o.key !== p.occurrence?.key &&
					(!ignoredSeries || It.seriesIdOf(o) !== ignoredSeries) &&
					o.item.id !== it.id,
				(o) => ({ kind: 'item', proposal: p, conflictingOccurrence: o })
			)
		)
			return 'overlap';
		return !skipCustom && this.canUpdateItem?.(p) === false ? 'custom-policy' : null;
	}

	validateSlot(slot: Slot): Reason | null {
		if (this.disabled || this.loading) return 'disabled';
		if (this.resourceModel.isReadOnly(slot.resourceId)) return 'read-only';
		const pr = this.valPlace(slot);
		if (pr) return pr;
		if (
			this.hasConflict(
				schedRng(slot, this.timeZone),
				slot.view === 'resource' ? (slot.resourceId === undefined ? [] : [slot.resourceId]) : null,
				() => true,
				(o) => ({ kind: 'slot', slot, conflictingOccurrence: o })
			)
		)
			return 'overlap';
		return this.canSelectSlot?.(slot) === false ? 'custom-policy' : null;
	}

	commitProposal(
		initial: Prop<T>,
		b: EventCalendarModelBoundary<T> = this.modelBoundary,
		scopeOverride?: 'occurrence' | 'series'
	) {
		const isRec =
			initial.source !== 'external-drop' &&
			(initial.occurrence?.isRecurring || initial.occurrence?.item.recurringItemId !== undefined);
		const scope = isRec
			? (scopeOverride ?? this.recurrenceOptions?.editScope ?? 'occurrence')
			: undefined;
		if (scope === 'disabled') return this.reject(initial, 'disabled');
		if (!this.assertCur(b, initial.source, initial)) return false;
		let batch = scope ? this.prepRec(b.items, initial, scope) : this.prepPlace(initial, b.items);
		if (!batch) return this.reject(initial, 'stale');
		void this.getCandidateOccurrences(batch.items);
		const r0 = batch.rec ? this.valRec(batch.rec.mut) : this.validateProposal(batch.proposal);
		if (r0) return this.reject(batch.proposal, r0);

		const onUpd = this.onItemUpdate;
		const res = onUpd?.(batch.proposal);
		if (!this.assertCur(b, batch.proposal.source, batch.proposal)) return false;
		if (res === false) return this.reject(batch.proposal, 'custom-policy');
		if (res && typeof res === 'object') {
			const adjIt = this.applyAdj(batch.proposal.item, res);
			const r = batch.rec;
			if (r) {
				batch = this.prepRec(
					b.items,
					r.mut.scope === 'series' ? r.opts.proposal : { ...r.mut.proposal, item: adjIt },
					r.opts.scope,
					r.mut.scope === 'series'
						? { adjustedSeriesItem: adjIt, operation: r.mut.operation }
						: { exceptionId: r.mut.exceptionId },
					adjIt.id
				);
			} else {
				const adjusted = this.prepPlace(
					{ ...batch.proposal, item: adjIt },
					b.items,
					'adjustment',
					true
				);
				if (!adjusted) return false;
				batch = adjusted;
			}
		} else if (!batch.rec) {
			const next = this.prepPlace(batch.proposal, b.items, 'resolver', onUpd !== undefined);
			if (!next) return false;
			batch = next;
		}
		if (!this.assertCur(b, batch.proposal.source, batch.proposal)) return false;
		const rec = batch.rec?.mut;
		const p = batch.proposal;
		return (
			this.commitCol({
				b,
				items: batch.items,
				source: initial.source,
				change: (revert, pub) => this.mkChange(batch, revert, pub),
				remap:
					rec?.scope === 'series'
						? { fwd: rec.remapOccurrenceKey, back: rec.restoreOccurrenceKey }
						: undefined,
				clearSeriesId:
					!batch.rec &&
					p.source !== 'external-drop' &&
					p.source !== 'clipboard' &&
					p.previousItem.recurrence !== undefined
						? p.previousItem.id
						: undefined
			}) !== null
		);
	}

	getOccurrencePlacementItem = (occ: Occ<T>) => It.occPlaceItem(occ, this.timeZone);

	getConversionDurationTimeZone(occ: Occ<T>) {
		const sid = It.seriesIdOf(occ);
		if (!sid) return this.timeZone;
		const s = this.modelBoundary.items.find((i) => i.id === sid);
		if (!s || s.recurrence === undefined || s.recurringItemId !== undefined)
			fail('invalid-recurrence', 'No recurring source.');
		if (s.allDay) return this.timeZone;
		if (typeof s.recurrenceTimeZone !== 'string')
			fail('invalid-recurrence', 'Missing recurrenceTimeZone.');
		return s.recurrenceTimeZone;
	}

	private prepPlace(
		p: Prop<T>,
		items: Item<T>[],
		phase?: 'resolver' | 'adjustment',
		valPol = false
	): Batch<T> | null {
		const next = It.cloneItem(p.item);
		const idx =
			p.source === 'external-drop' || p.source === 'clipboard'
				? -2
				: items.findIndex((i) => i.id === p.previousItem.id);
		const cand =
			idx === -2
				? [...items, next]
				: idx < 0 || items[idx] !== p.previousItem
					? null
					: items.map((it, i) => (i === idx ? next : it));
		if (!cand) {
			if (phase) this.reject(p, 'stale');
			return null;
		}
		const batch: Batch<T> = { proposal: p, items: cand, rec: null };
		if (!phase) return batch;
		try {
			void this.getCandidateOccurrences(cand);
		} catch (e) {
			throw phase === 'adjustment' ? this.invAdj(e, p.item.id) : e;
		}
		const reason = valPol ? this.validateProposal(p) : null;
		if (!reason) return batch;
		if (phase === 'adjustment')
			fail('invalid-adjustment', 'resolveItemUpdate returned an invalid adjustment.', {
				reason,
				id: p.item.id
			});
		this.reject(p, reason);
		return null;
	}

	private prepRec(
		items: Item<T>[],
		proposal: Prop<T>,
		scope: 'occurrence' | 'series',
		extra?: Partial<RecMutOpts<T>>,
		adjId?: string
	): Batch<T> {
		const opts: RecMutOpts<T> = {
			items,
			proposal,
			scope,
			displayTimeZone: this.timeZone,
			maintainDurationOnAllDayChange: this.interactions.maintainDurationOnAllDayChange,
			defaultTimedItemDuration: this.defaultTimedItemDuration,
			defaultAllDayItemDuration: this.defaultAllDayItemDuration,
			getOccurrenceExceptionId: this.recurrenceOptions?.getExceptionId,
			...extra
		};
		try {
			const mut = createEventCalendarRecurrenceMutation(opts);
			if (adjId) {
				void this.getCandidateOccurrences(mut.committedItems);
				const reason = this.valRec(mut);
				if (reason)
					fail('invalid-adjustment', 'Invalid recurring adjustment.', { reason, id: adjId });
			}
			return { proposal: mut.proposal, items: mut.committedItems, rec: { mut, opts } };
		} catch (e) {
			throw adjId ? this.invAdj(e, adjId) : e;
		}
	}

	private mkChange(batch: Batch<T>, revert: () => void, pub: Item<T>[]): C.EventCalendarChange<T> {
		const rec = batch.rec?.mut;
		const { proposal: p } = batch;
		if (rec) {
			if (rec.scope === 'series')
				return {
					kind: 'recurrence-series-update',
					source: p.source,
					operation: rec.operation,
					seriesItem: rec.seriesItem,
					previousSeriesItem: rec.previousSeriesItem,
					exceptionItems: rec.exceptionItems,
					previousExceptionItems: rec.previousExceptionItems,
					revert
				};
			const base = { source: p.source, seriesItem: rec.seriesItem, item: rec.item, revert };
			return rec.previousItem
				? { kind: 'recurrence-exception-update', ...base, previousItem: rec.previousItem }
				: { kind: 'recurrence-exception-add', ...base };
		}
		const item = pub.find((i) => i.id === p.item.id) ?? p.item;
		const kind = p.kind === 'move' || p.kind === 'update' ? p.kind : 'resize';
		return p.source === 'external-drop' || p.source === 'clipboard'
			? { kind: 'add', source: p.source, item, revert }
			: { kind, source: p.source, item, previousItem: p.previousItem, revert };
	}

	private valRec(mut: RecMutation<T>): Reason | null {
		if (mut.scope === 'occurrence') return this.validateProposal(mut.proposal);
		const sid = mut.previousSeriesItem.id;
		const r = this.validateProposal(mut.interactedProposal, sid, true);
		if (r) return r;
		const occs = this.getCandidateOccurrences(mut.committedItems);
		for (const occ of occs) {
			if (It.seriesIdOf(occ) !== sid) continue;
			const item = this.getOccurrencePlacementItem(occ);
			const pr = this.valPlace(item, mut.previousSeriesItem);
			if (pr) return pr;
			const prop: Prop<T> = { ...mut.proposal, occurrence: occ, item };
			if (
				item.display !== 'background' &&
				this.hasConflict(
					schedRng(item, this.timeZone),
					this.resourceModel.resolveItemLeafIds(item),
					(o) => o.key !== occ.key,
					(o) => ({ kind: 'item', proposal: prop, conflictingOccurrence: o }),
					occs
				)
			)
				return 'overlap';
		}
		return this.canUpdateItem?.(mut.proposal) === false ? 'custom-policy' : null;
	}

	/** An event shorter than the snap step stays as short as it was; none is made shorter. */
	private valPlace(it: Sched, was?: Sched): Reason | null {
		const min = Math.min(this.snapDuration * 60_000, was ? timedLength(was) : Infinity);
		if (
			!(it.allDay === true
				? it.start < it.end
				: Number.isFinite((it.start as Date).getTime()) && timedLength(it) >= min)
		)
			return 'invalid-target';
		if (this.validRange) {
			const r = schedRng(it, this.timeZone);
			if (r.start < this.validRange.start || r.end > this.validRange.end) return 'valid-range';
		}
		return this.availabilityOptions?.constrainMutations && !this.inBiz(it)
			? 'business-hours'
			: null;
	}

	private applyAdj(it: Item<T>, adj: C.EventCalendarUpdateAdjustment) {
		if (adj.resourceId !== undefined && adj.resourceIds !== undefined)
			fail('invalid-adjustment', 'Cannot set both resourceId and resourceIds.');
		const placed = It.replacePlace(it, {
			allDay: adj.allDay ?? it.allDay === true,
			start: adj.start ?? it.start,
			end: adj.end ?? it.end
		});
		const ids =
			adj.resourceIds !== undefined
				? (adj.resourceIds ?? [])
				: adj.resourceId === null
					? []
					: adj.resourceId !== undefined
						? [adj.resourceId]
						: undefined;
		return ids === undefined ? placed : setResIds(placed, ids);
	}

	private commitCol(m: {
		b: EventCalendarModelBoundary<T>;
		items: readonly Item<T>[];
		source: MutSource;
		change: (revert: () => void, items: Item<T>[]) => C.EventCalendarChange<T>;
		remap?: { fwd: (k: string) => string; back: (k: string) => string };
		clearSeriesId?: string;
		record?: boolean;
		onRevert?: () => void;
	}): EventCalendarModelBoundary<T> | null {
		if (!this.assertCur(m.b, m.source)) return null;
		const committed = [...m.items];
		void this.getCandidateOccurrences(committed);
		if (!this.assertCur(m.b, m.source)) return null;
		this.items = committed;
		const cb = this.modelBoundary;
		const pub = cb.items;
		let selTx = null as { prev: Sel; next: Sel } | null;
		const setSel = (next: Sel) => {
			selTx = { prev: this.selection, next: (this.selection = next) };
		};
		if (m.remap) {
			this.a11y.remapKeys(m.remap.fwd);
			if (this.selection.kind === 'item') {
				const itemKey = m.remap.fwd(this.selection.itemKey);
				if (itemKey !== this.selection.itemKey) setSel({ kind: 'item', itemKey, slot: null });
			}
		} else if (
			m.clearSeriesId &&
			this.selection.kind === 'item' &&
			It.decodeRecurringOccurrenceKey(this.selection.itemKey)?.seriesId === m.clearSeriesId &&
			!this.hasRecurringOccurrence(pub, this.selection.itemKey, m.clearSeriesId)
		)
			setSel(EMPTY_EVENT_CALENDAR_SELECTION);
		let status: { source: MutSource; item?: Item<T> } | null = null;
		let reverted = false;
		let entry: HistEntry<T> | null = null;
		const revert = () => {
			if (reverted || this.modelBoundary !== cb || (selTx && !eqSel(this.selection, selTx.next)))
				fail('stale-transaction', 'This EventCalendar transaction can no longer be reverted.');
			if (!status) fail('stale-transaction', 'Transaction not published.');
			reverted = true;
			this.items = [...m.b.items];
			if (m.remap) this.a11y.remapKeys(m.remap.back);
			if (selTx) {
				this.selection = selTx.prev;
				this.eventHandlers.onSelectionChange?.(selTx.prev);
			}
			if (entry) this.hist.remove(entry);
			m.onRevert?.();
			this.syncHist();
			this.hist.touch();
			this.a11y.onStatus({ type: 'revert', ...status });
		};
		const change = m.change(revert, pub);
		status = {
			source: change.source,
			item: 'item' in change ? change.item : 'seriesItem' in change ? change.seriesItem : undefined
		};
		this.eventHandlers.onItemsChange?.({ items: pub, change });
		if (reverted || !this.assertCur(cb, m.source)) return null;
		if (m.record !== false && this.historyLimit > 0 && m.b.items !== pub)
			this.hist.push((entry = { before: m.b.items, after: pub, expected: cb }));
		this.a11y.onStatus({ type: 'commit', ...status });
		if (selTx && eqSel(this.selection, selTx.next))
			this.eventHandlers.onSelectionChange?.(selTx.next);
		return cb;
	}

	private applyHist(dir: 'undo' | 'redo') {
		if (this.disabled) return false;
		const isU = dir === 'undo';
		const e = this.hist[isU ? 'peekPast' : 'peekFuture']();
		if (!e) return false;
		if (this.modelBoundary !== e.expected) {
			this.blocked({ reason: 'stale', source: 'history' });
			return false;
		}
		const nb = this.commitCol({
			b: e.expected,
			items: isU ? e.before : e.after,
			source: 'history',
			change: (revert) => ({ kind: 'history', source: 'history', direction: dir, revert }),
			record: false,
			onRevert: () => {
				if (this.hist[isU ? 'peekFuture' : 'peekPast']() === e) this.hist[isU ? 'redo' : 'undo']();
			}
		});
		if (!nb) return false;
		this.hist[dir]();
		this.syncHist(nb);
		this.hist.touch();
		return true;
	}

	private syncHist(b: EventCalendarModelBoundary<T> = this.modelBoundary) {
		for (const e of [this.hist.peekPast(), this.hist.peekFuture()]) if (e) e.expected = b;
	}

	private makePaste(src: Item<T>, items: readonly Item<T>[]) {
		const next = It.cloneItem(src);
		const ids = new Set(items.map((i) => i.id));
		let n = 1;
		let id = `${src.id}-copy`;
		while (ids.has(id)) id = `${src.id}-copy-${++n}`;
		next.id = id;
		const sel = this.selection;
		if (sel.kind !== 'slot' || sel.slot.allDay !== (src.allDay === true)) return next;
		const sl = sel.slot;
		const placed = It.replacePlace(
			next,
			sl.allDay
				? {
						allDay: true,
						start: sl.start,
						end: D.addCivilDays(
							sl.start,
							D.civilDayDiff(src.start as DateOnly, src.end as DateOnly)
						)
					}
				: {
						allDay: false,
						start: sl.start,
						end: new Date(
							sl.start.getTime() + (src.end as Date).getTime() - (src.start as Date).getTime()
						)
					}
		);
		return sl.view !== 'resource'
			? placed
			: setResIds(placed, sl.resourceId ? [sl.resourceId] : []);
	}

	private inBiz(s: Sched) {
		const r = schedRng(s, this.timeZone);
		const ids = this.resourceModel.resolveItemLeafIds(s);
		const chk = (bh: readonly D.AdmittedBizHours[]) =>
			rangeInBiz(r, s.allDay === true, this.timeZone, bh);
		return ids.length
			? ids.every((id) => chk(this.resourceModel.getBusinessHours(id) ?? this.businessHours))
			: chk(this.businessHours);
	}

	private hasConflict(
		r: Range,
		a: readonly string[] | null,
		keep: (o: Occ<T>) => boolean,
		mkInfo: (o: Occ<T>) => Parameters<Exclude<typeof this.allowOverlap, boolean>>[0],
		occs?: readonly Occ<T>[]
	) {
		if (this.allowOverlap === true) return false;
		// The screen holds its own period only: what is proposed beyond it is looked up there.
		const shown = this.dateProfile.activeRange;
		occs ??=
			r.start >= shown.start && r.end <= shown.end
				? this.itemIndex.occurrences
				: this.getCandidateOccurrences(this.items, r);
		for (const o of occs) {
			if (o.item.display === 'background' || !keep(o)) continue;
			if (a !== null) {
				const b = this.resourceModel.resolveItemLeafIds(o.item);
				if (a.length && b.length ? !a.some((id) => b.includes(id)) : a.length !== b.length)
					continue;
			}
			if (
				D.rangesIntersect(r, { start: o.start, end: o.end }) &&
				!(this.allowOverlap && this.allowOverlap(mkInfo(o)))
			)
				return true;
		}
		return false;
	}
	private assertCur(b: EventCalendarModelBoundary<T>, source: MutSource, proposal?: Prop<T>) {
		if (this.modelBoundary === b) return true;
		this.blocked({ reason: 'stale', source, ...(proposal ? { proposal } : {}) });
		return false;
	}
	private reject(proposal: Prop<T>, reason: Reason): false {
		this.blocked({ reason, source: proposal.source, proposal });
		return false;
	}
	private blocked(info: C.EventCalendarInteractionBlockedInfo<T>) {
		this.eventHandlers.onInteractionBlocked?.(info);
		this.a11y.onStatus({ type: 'invalid' });
	}
	private blockDis() {
		if (!this.disabled) return false;
		this.blocked({ reason: 'disabled', source: 'api' });
		return true;
	}
	private invAdj = (e: unknown, id: string) =>
		e instanceof EventCalendarError && e.code === 'invalid-adjustment'
			? e
			: new EventCalendarError('invalid-adjustment', 'Invalid adjustment.', { id });
	private missing = (kind: string, val: string) =>
		fail('missing-target', `Unknown EventCalendar ${kind}: ${val}.`);

	private mkProfile = (v: View, d: Date, n = this.dayCount) => D.createDateProfile(this, v, d, n);

	private nav(dir: -1 | 1) {
		if (this.disabled) return;
		const t = D.getNavigationDate(this, dir);
		if (!t) return;
		try {
			this.commitDate(this.reconcileDate(t, this.view));
		} catch (e) {
			if (!D.isDomainError(e)) throw e;
		}
	}

	private flushEvs(p: Pend) {
		const h = this.eventHandlers;
		if (p.v) h.onViewChange?.(p.v);
		if (p.d) h.onDateChange?.(new Date(p.d));
		if (p.s) h.onSelectionChange?.(p.s);
		if (p.miss) this.a11y.onOccRemoved(p.miss);
	}

	private sync(notify: boolean, dp: D.DateProfile) {
		const ev: Pend = {};
		if (dp.view !== this.view) this.view = ev.v = dp.view;
		if (dp.date.getTime() !== this.date.getTime()) this.date = ev.d = new Date(dp.date);
		if (this.selection.kind === 'item' && !this.hasItemSel(this.items, this.selection.itemKey)) {
			ev.miss = this.selection.itemKey;
			this.selection = ev.s = EMPTY_EVENT_CALENDAR_SELECTION;
		}
		if (ev.v || ev.d || ev.s) {
			if (notify) this.flushEvs(ev);
			else Object.assign(this.pend, ev);
		}
	}

	private hasItemSel(items: Item<T>[], key: string) {
		if (
			items.some(
				(i) => i.id === key && i.recurrence === undefined && i.recurringItemId === undefined
			)
		)
			return true;
		const rec = It.decodeRecurringOccurrenceKey(key);
		return rec ? this.hasRecurringOccurrence(items, key, rec.seriesId, rec) : false;
	}

	private reconcileDate(date: Date, view: View) {
		D.assertValidInstant(date);
		const chk = view === 'day' || view === 'days' || view === 'agenda' || view === 'resource';
		if (!chk && !this.validRange) return new Date(date);
		const cur = D.getZonedDay(date, this.timeZone);
		const day = D.reconcileAnchorDay(
			cur,
			this.timeZone,
			chk ? D.getHiddenWeekdays(this) : EMPTY_DAYS,
			this.validRange
		);
		return day === cur ? new Date(date) : D.startOfZonedDay(day, this.timeZone);
	}

	private commitDate(date: Date) {
		if (date.getTime() === this.date.getTime()) return;
		this.mkProfile(this.view, date);
		this.date = new Date(date);
		this.eventHandlers.onDateChange?.(new Date(date));
	}

	private pubRange(p: D.DateProfile) {
		const sig = `${p.view}|${p.date.getTime()}|${p.timeZone}|${p.currentRange.start.getTime()}|${p.currentRange.end.getTime()}|${p.renderRange.start.getTime()}|${p.renderRange.end.getTime()}|${p.activeRange.start.getTime()}|${p.activeRange.end.getTime()}|${p.visibleDays.join(',')}`;
		if (sig === this.rangeSig) return;
		this.rangeSig = sig;
		this.eventHandlers.onRangeChange?.({
			view: p.view,
			date: new Date(p.date),
			timeZone: p.timeZone,
			currentRange: cloneRange(p.currentRange),
			renderRange: cloneRange(p.renderRange),
			activeRange: cloneRange(p.activeRange),
			fetchRange: cloneRange(p.fetchRange),
			visibleDays: [...p.visibleDays]
		});
	}
}

defineOptionAccessors<EventCalendarStateOptions<Record<never, never>, Record<never, never>>>(
	EventCalendarState.prototype,
	OPTION_KEYS,
	WRITABLE_KEYS
);

function invProp(m: string): never {
	fail('invalid-prop', m);
}
function invView(m: string, d?: Record<string, unknown>): never {
	fail('invalid-view', m, d);
}
const assertView = (v: View) => {
	if (!VIEW_SET.has(v)) invView(`Unsupported calendar view: ${String(v)}.`, { view: v });
};
const assertPosInt = (v: number, p = 'option') =>
	ok(intIn(v, 1), `${p} must be a positive integer.`);
const intIn = (v: number, lo: number, hi = Infinity) => Number.isInteger(v) && v >= lo && v <= hi;
const ok = (c: unknown, m = 'Invalid option.') => {
	if (!c) invProp(m);
};
const timedLength = (s: Sched) =>
	s.allDay === true ? Infinity : (s.end as Date).getTime() - (s.start as Date).getTime();
const schedRng = (s: Sched, tz: string) =>
	s.allDay === true
		? {
				start: D.startOfZonedDay(s.start as DateOnly, tz),
				end: D.startOfZonedDay(s.end as DateOnly, tz)
			}
		: { start: s.start as Date, end: s.end as Date };

function rangeInBiz(r: Range, allDay: boolean, tz: string, bh: readonly D.AdmittedBizHours[]) {
	if (!bh.length) return false;
	const sDay = D.getZonedDay(r.start, tz);
	const eDay = D.getZonedDay(new Date(Math.max(r.start.getTime(), r.end.getTime() - 1)), tz);
	if (!allDay) {
		if (sDay !== eDay) return false;
		const wd = D.getCivilWeekday(sDay);
		return bh.some(
			(w) =>
				w.daysOfWeek.includes(wd) &&
				r.start >= D.resolveZonedMinutes(sDay, w.startMinutes, tz) &&
				r.end <= D.resolveZonedMinutes(sDay, w.endMinutes, tz)
		);
	}
	for (let d = sDay; ; d = D.addCivilDays(d, 1)) {
		if (!bh.some((w) => w.daysOfWeek.includes(D.getCivilWeekday(d)))) return false;
		if (d === eDay) return true;
	}
}

function validateConfig<T extends object, R extends object>(s: EventCalendarState<T, R>) {
	D.assertValidInstant(s.date);
	D.assertValidTimeZone(s.timeZone);
	D.normalizeLocale(s.locale);
	assertView(s.view);
	validateViews(s.views);
	ok(intIn(s.weekStartsOn, 0, 6));
	D.validateWeekdays(s.weekendDays, 'weekendDays');
	for (const v of [
		s.dayCount,
		s.agendaDayCount,
		s.interval,
		s.slotDuration,
		s.snapDuration,
		s.defaultTimedItemDuration,
		s.defaultAllDayItemDuration,
		s.timeGridOptions?.nowIndicatorRefreshMs ?? 30_000
	])
		assertPosInt(v);
	ok(intIn(s.historyLimit, 0));
	const [sh, eh, sc] = [s.dayStartHour, s.dayEndHour, s.timeGridOptions?.scrollToHour ?? 7];
	for (const v of [sh, eh, sc]) ok(Number.isFinite(v) && Number.isInteger(v * 60));
	ok(sh >= 0 && sh < eh && eh <= 24);
	ok(sc >= sh && sc < eh, 'timeGrid.scrollToHour must fall inside displayed hours.');
	ok(s.maxItemsPerCell === 'auto' || intIn(s.maxItemsPerCell, 0));
	const a = s.createActivation;
	ok([a.distancePx, a.touchDelayMs, a.touchTolerancePx].every((n) => Number.isFinite(n) && n! > 0));
	void s.businessHours;
	const off = s.offDays;
	if (typeof off !== 'boolean') {
		ok(off && typeof off === 'object' && !Array.isArray(off));
		if (off.weekdays !== undefined) D.validateWeekdays(off.weekdays, 'offDays.weekdays');
		ok(off.isOffDay === undefined || typeof off.isOffDay === 'function');
		if (off.dates !== undefined) {
			ok(Array.isArray(off.dates));
			for (const d of off.dates) D.assertDateOnly(d);
			ok(new Set(off.dates).size === off.dates.length);
		}
	}
	if (s.validRange) D.assertValidRange(s.validRange, 'validRange');
	ok(s.showWeekends || s.weekendDays.length < 7);
}

function validateViews(views: readonly View[]) {
	if (!Array.isArray(views) || !views.length) invView('views must be a non-empty array.');
	const seen = new Set<View>();
	for (const view of views) {
		assertView(view);
		if (seen.has(view)) invView(`views contains a duplicate: ${view}.`, { view });
		seen.add(view);
	}
}

function enabledViewsOf(views: readonly View[], hasLeaf: boolean) {
	validateViews(views);
	const en = views.filter((v) => v !== 'resource' || hasLeaf);
	if (!en.length)
		invView('No configured view is currently enabled. The resource view requires a resource leaf.');
	return en;
}

function validateSelection(s: Sel) {
	ok(s && typeof s === 'object', 'selection must be a discriminated selection.');
	if (s.kind === null && s.itemKey === null && s.slot === null) return;
	if (s.kind === 'item' && typeof s.itemKey === 'string' && s.itemKey && s.slot === null) return;
	if (s.kind === 'slot' && s.itemKey === null && s.slot) {
		const sl = s.slot;
		assertView(sl.view);
		if (sl.allDay === true) {
			D.assertDateOnly(sl.start, 'selection.slot.start');
			D.assertDateOnly(sl.end, 'selection.slot.end');
			return ok(sl.end > sl.start, 'An all-day slot must have positive length.');
		}
		ok(sl.allDay === false, 'A slot requires a boolean allDay discriminator.');
		D.assertValidInstant(sl.start, 'selection.slot.start');
		D.assertValidInstant(sl.end, 'selection.slot.end');
		return ok(sl.end.getTime() >= sl.start.getTime(), 'A timed slot cannot end before it starts.');
	}
	invProp('selection has an invalid discriminated shape.');
}

function eqSel(l: Sel, r: Sel) {
	if (l.kind !== r.kind) return false;
	if (l.kind === null) return true;
	if (l.kind === 'item') return r.kind === 'item' && l.itemKey === r.itemKey;
	const [a, b] = [l.slot, (r as Extract<Sel, { kind: 'slot' }>).slot];
	return (
		a.allDay === b.allDay &&
		a.view === b.view &&
		a.resourceId === b.resourceId &&
		sameEndpoint(a.start, b.start) &&
		sameEndpoint(a.end, b.end)
	);
}
