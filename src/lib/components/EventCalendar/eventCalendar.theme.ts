import type { Colors, Density } from '$lib/types/theme.js';
import {
	cva,
	setComponentTheme,
	useComponentTheme,
	type InferComponentTheme
} from '$lib/utils/cva/index.js';
import type { EventCalendarOccurrence } from './eventCalendar.types.js';

type DensityClasses = Record<Density, string>;

const densityVariants: DensityClasses = {
	compact: '',
	normal: '',
	comfortable: ''
};

const COLORS = new Set('primary secondary danger success warning info neutral'.split(' '));

export const isSemanticColor = (v: string | undefined): v is Colors =>
	v !== undefined && COLORS.has(v);
export const getItemColor = <T extends object>(o: EventCalendarOccurrence<T>) => {
	const c = o.item.color;
	return !c ? 'var(--color-neutral)' : isSemanticColor(c) ? `var(--color-${c})` : c;
};
export const getIndColors = (c?: string): { color: Colors; itemColor: string } => {
	const sem = isSemanticColor(c);
	return { color: sem ? c : 'neutral', itemColor: c && !sem ? c : 'var(--color)' };
};

const eventCalendarVariants = {
	density: densityVariants,
	color: {
		primary: '',
		secondary: '',
		danger: '',
		success: '',
		warning: '',
		info: '',
		neutral: ''
	},
	view: {
		month: '',
		week: '',
		day: '',
		days: '',
		agenda: '',
		resource: ''
	},
	selected: { true: 'ring-2 ring-selected/60', false: '' },
	dragging: { true: 'cursor-grabbing opacity-70', false: '' },
	invalid: { true: 'cursor-not-allowed', false: '' },
	disabled: { true: '', false: '' },
	recurring: { true: 'border-dashed', false: '' },
	today: { true: 'bg-color-muted/30', false: '' },
	outside: { true: 'text-neutral/70', false: '' },
	offDay: { true: 'bg-surface-recessed/70', false: '' },
	display: { auto: '', background: 'pointer-events-none opacity-40' },
	isStart: { true: '', false: 'rounded-s-none' },
	isEnd: { true: '', false: 'rounded-e-none' },
	continuesBefore: { true: 'border-s-2 border-s-[var(--event-calendar-item-color)]', false: '' },
	continuesAfter: { true: 'border-e-2 border-e-[var(--event-calendar-item-color)]', false: '' }
} as const;

const defaultVariants = {
	density: 'normal',
	color: 'neutral',
	view: 'month',
	selected: false,
	dragging: false,
	invalid: false,
	disabled: false,
	recurring: false,
	today: false,
	outside: false,
	offDay: false,
	display: 'auto',
	isStart: true,
	isEnd: true,
	continuesBefore: false,
	continuesAfter: false
} as const;

// The `--event-calendar-*` properties on the root are INTERNAL geometry the grid, gutter and
// item parts read back. Density and the props drive them; they are not a consumer hook.
const root = cva({
	base: 'relative isolate flex min-w-0 flex-col rounded-lg border border-neutral-muted/80 bg-surface text-neutral motion-reduce:scroll-auto motion-reduce:[&_*]:!transition-none motion-reduce:[&_*]:!animate-none data-[interaction-kind]:[&_[data-event-calendar-part=resize-handle]]:!opacity-0 @container/event-calendar [--event-calendar-slot-height:3rem] [--event-calendar-time-gutter-width:4rem] [--event-calendar-day-min-width:8rem] [--event-calendar-month-day-min-width:4.5rem] [--event-calendar-resource-min-width:10rem] [--event-calendar-item-min-height:1.5rem] [--event-calendar-sticky-offset:0px] [--event-calendar-item-color:var(--color)]',
	variants: {
		...eventCalendarVariants,
		density: {
			compact:
				'[--event-calendar-slot-height:2.5rem] [--event-calendar-time-gutter-width:3.5rem] [--event-calendar-item-min-height:1.5rem]',
			normal: '',
			comfortable:
				'[--event-calendar-slot-height:3.5rem] [--event-calendar-time-gutter-width:4.5rem] [--event-calendar-item-min-height:1.75rem]'
		}
	},
	defaultVariants
});

const header = cva({
	base: 'flex min-w-0 flex-wrap items-center border-b border-neutral-muted bg-surface-raised @max-[32rem]/event-calendar:items-start',
	variants: {
		...eventCalendarVariants,
		density: {
			compact: 'gap-sm p-md',
			normal: 'gap-md p-lg',
			comfortable: 'gap-lg p-xl'
		}
	},
	defaultVariants
});

const navigation = cva({
	base: 'flex shrink-0 items-center',
	variants: {
		...eventCalendarVariants,
		density: {
			compact: 'gap-xs',
			normal: 'gap-sm',
			comfortable: 'gap-md'
		}
	},
	defaultVariants
});

const title = cva({
	base: 'min-w-0 flex-1 truncate font-semibold @max-[32rem]/event-calendar:order-3 @max-[32rem]/event-calendar:w-full @max-[32rem]/event-calendar:basis-full',
	variants: {
		...eventCalendarVariants,
		density: {
			compact: 'text-sm',
			normal: 'text-base',
			comfortable: 'text-lg'
		}
	},
	defaultVariants
});

const viewSwitcher = cva({
	base: 'ms-auto shrink-0',
	variants: eventCalendarVariants,
	defaultVariants
});

const actions = cva({
	base: 'flex shrink-0 items-center',
	variants: {
		...eventCalendarVariants,
		density: {
			compact: 'gap-xs',
			normal: 'gap-md',
			comfortable: 'gap-lg'
		}
	},
	defaultVariants
});

const content = cva({
	base: 'relative min-h-0 flex-1',
	variants: eventCalendarVariants,
	defaultVariants
});

const viewport = cva({
	base: 'relative h-full min-h-0 w-full',
	variants: eventCalendarVariants,
	defaultVariants
});

const loading = cva({
	base: 'absolute inset-0 z-50 grid place-items-center bg-surface/75 backdrop-blur-[1px]',
	variants: eventCalendarVariants,
	defaultVariants
});

const empty = cva({
	base: 'text-center text-neutral/70',
	variants: {
		...eventCalendarVariants,
		density: {
			compact: 'p-md text-xs',
			normal: 'p-lg text-sm',
			comfortable: 'p-xl text-base'
		}
	},
	defaultVariants
});

const month = cva({
	base: 'relative flex h-full min-w-0 flex-col overflow-x-auto',
	variants: eventCalendarVariants,
	defaultVariants
});

const monthHeader = cva({
	base: 'grid shrink-0 border-b border-neutral-muted/70 bg-surface/95',
	variants: eventCalendarVariants,
	defaultVariants
});

const dayHeader = cva({
	base: 'min-w-0 truncate px-xs py-sm text-center font-medium text-neutral/70',
	variants: {
		...eventCalendarVariants,
		density: {
			compact: 'text-xs',
			normal: 'text-xs',
			comfortable: 'py-md text-sm'
		}
	},
	defaultVariants
});

const monthGrid = cva({
	base: 'grid min-h-0 min-w-0 flex-1 auto-rows-[minmax(6rem,1fr)]',
	variants: eventCalendarVariants,
	defaultVariants
});

const weekRow = cva({
	base: 'relative grid min-h-24 min-w-0',
	variants: eventCalendarVariants,
	defaultVariants
});

const weekNumber = cva({
	base: 'grid place-items-center text-center text-neutral/70',
	variants: {
		...eventCalendarVariants,
		density: {
			compact: 'text-xs',
			normal: 'text-xs',
			comfortable: 'text-sm'
		}
	},
	defaultVariants
});

const monthCell = cva({
	base: 'relative min-w-0 cursor-default overflow-visible border-e border-b border-neutral-muted/70 outline-none',
	variants: eventCalendarVariants,
	defaultVariants
});

const dayNumber = cva({
	base: 'm-xs inline-flex min-h-6 min-w-6 items-center justify-center rounded-full text-xs font-medium text-neutral/70 tabular-nums',
	variants: eventCalendarVariants,
	defaultVariants
});

const barLayer = cva({
	base: 'pointer-events-none absolute inset-0 min-w-0',
	variants: eventCalendarVariants,
	defaultVariants
});

const timeGrid = cva({
	base: 'relative min-h-full min-w-0',
	variants: eventCalendarVariants,
	defaultVariants
});

const timeHeader = cva({
	base: 'grid bg-surface-raised',
	variants: eventCalendarVariants,
	defaultVariants
});

const timeGutter = cva({
	base: 'relative w-[var(--event-calendar-time-gutter-width)] shrink-0 border-e border-neutral-muted bg-surface',
	variants: eventCalendarVariants,
	defaultVariants
});

const timeLabel = cva({
	base: 'block whitespace-nowrap pe-md text-end text-xs text-neutral/70 tabular-nums',
	variants: eventCalendarVariants,
	defaultVariants
});

const allDayRow = cva({
	base: 'relative grid border-b border-neutral-muted bg-surface',
	variants: eventCalendarVariants,
	defaultVariants
});

const allDayCell = cva({
	base: 'relative min-w-0 border-e border-neutral-muted outline-none',
	variants: eventCalendarVariants,
	defaultVariants
});

const dayColumn = cva({
	base: 'relative min-w-[var(--event-calendar-day-min-width)] border-e border-neutral-muted',
	variants: eventCalendarVariants,
	defaultVariants
});

const timeSlot = cva({
	base: 'h-[var(--event-calendar-slot-height)] w-full bg-transparent outline-none',
	variants: eventCalendarVariants,
	defaultVariants
});

const nowIndicator = cva({
	base: 'pointer-events-none absolute z-30 h-px bg-danger',
	variants: eventCalendarVariants,
	defaultVariants
});

const item = cva({
	base: 'group/item relative min-h-[var(--event-calendar-item-min-height)] min-w-0',
	variants: eventCalendarVariants,
	defaultVariants
});

const itemControl = cva({
	base: 'state-layer block h-full min-h-6 w-full min-w-0 rounded-sm border border-[color-mix(in_oklab,var(--event-calendar-item-color)_24%,transparent)] bg-[color-mix(in_oklab,var(--event-calendar-item-color)_10%,var(--color-surface))] px-sm py-0 text-start text-neutral outline-none focus-visible:ring-2 focus-visible:ring-focus/50',
	variants: eventCalendarVariants,
	defaultVariants
});

const itemContent = cva({
	base: 'flex h-full min-w-0 items-center gap-xs overflow-hidden',
	variants: eventCalendarVariants,
	defaultVariants
});

const itemTitle = cva({
	base: 'min-w-0 truncate text-xs font-medium leading-4',
	variants: eventCalendarVariants,
	defaultVariants
});

const itemTime = cva({
	base: 'ms-auto shrink-0 truncate text-xs leading-4 text-neutral/70 tabular-nums',
	variants: eventCalendarVariants,
	defaultVariants
});

const overflow = cva({
	base: 'state-layer min-h-6 w-full truncate rounded-sm px-xs text-start text-xs font-medium text-neutral outline-none focus-visible:ring-2 focus-visible:ring-focus/50',
	variants: eventCalendarVariants,
	defaultVariants
});

const overflowPopover = cva({
	base: 'min-w-56 max-w-80 p-md',
	variants: eventCalendarVariants,
	defaultVariants
});

const dragPreview = cva({
	base: 'pointer-events-none z-50 -translate-x-1/2 translate-y-3 rounded-sm bg-surface-floating px-md py-xs text-xs text-neutral raised-3 opacity-90',
	variants: eventCalendarVariants,
	defaultVariants
});

const dropIndicator = cva({
	base: 'pointer-events-none z-40 rounded-sm border border-dashed border-[color-mix(in_oklab,var(--event-calendar-item-color)_55%,transparent)] bg-[color-mix(in_oklab,var(--event-calendar-item-color)_8%,transparent)]',
	variants: eventCalendarVariants,
	defaultVariants
});

const slotSelection = cva({
	base: 'pointer-events-none z-20 rounded-sm border border-dashed border-[color-mix(in_oklab,var(--color)_55%,transparent)] bg-[color-mix(in_oklab,var(--color)_8%,transparent)]',
	variants: eventCalendarVariants,
	defaultVariants
});

const resizeHandle = cva({
	base: 'absolute z-30 touch-none text-neutral/45 opacity-0 outline-none transition-opacity duration-fast group-hover/item:opacity-100 focus-visible:ring-2 focus-visible:ring-focus/50',
	variants: eventCalendarVariants,
	defaultVariants
});

const agenda = cva({
	base: 'relative min-w-0 bg-surface',
	variants: eventCalendarVariants,
	defaultVariants
});

const agendaDay = cva({
	base: 'border-b border-neutral-muted/70 last:border-b-0',
	variants: eventCalendarVariants,
	defaultVariants
});

const agendaItem = cva({
	base: 'min-w-0 bg-surface',
	variants: eventCalendarVariants,
	defaultVariants
});

const agendaDetails = cva({
	base: 'min-w-0 text-neutral/70',
	variants: eventCalendarVariants,
	defaultVariants
});

const resourceHeader = cva({
	base: 'min-w-[var(--event-calendar-resource-min-width)] truncate font-medium',
	variants: eventCalendarVariants,
	defaultVariants
});

export const eventCalendarTheme = {
	root,
	header,
	navigation,
	title,
	viewSwitcher,
	actions,
	content,
	viewport,
	loading,
	empty,
	month,
	monthHeader,
	dayHeader,
	monthGrid,
	weekRow,
	weekNumber,
	monthCell,
	dayNumber,
	barLayer,
	timeGrid,
	timeHeader,
	timeGutter,
	timeLabel,
	allDayRow,
	allDayCell,
	dayColumn,
	timeSlot,
	nowIndicator,
	item,
	itemControl,
	itemContent,
	itemTitle,
	itemTime,
	overflow,
	overflowPopover,
	dragPreview,
	dropIndicator,
	slotSelection,
	resizeHandle,
	agenda,
	agendaDay,
	agendaItem,
	agendaDetails,
	resourceHeader
};

export type EventCalendarTheme = typeof eventCalendarTheme;
export type EventCalendarThemeProps = InferComponentTheme<EventCalendarTheme>;
export const setEventCalendarTheme = setComponentTheme<EventCalendarTheme>('event-calendar');
export const useEventCalendarTheme = useComponentTheme<EventCalendarTheme>(
	'eventCalendar',
	eventCalendarTheme
);
export type EventCalendarClasses = ReturnType<typeof useEventCalendarTheme>;
