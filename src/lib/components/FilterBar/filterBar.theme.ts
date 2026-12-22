import {
	cva,
	setComponentTheme,
	type InferComponentTheme,
	useComponentTheme
} from '$lib/utils/cva/index.js';
const action =
	'inline-flex items-center gap-xs disabled:opacity-50 disabled:cursor-not-allowed outline-none focus-visible:ring-2 focus-visible:ring-focus/50 state-layer rounded-md transition-colors';
const height = { small: 'h-control-sm', normal: 'h-control-md', large: 'h-control-lg' };
const gaps = { compact: 'gap-xs', normal: 'gap-sm', comfortable: 'gap-md' };
export const filterBarTheme = {
	root: cva({ base: 'flex w-full min-w-0 flex-col text-neutral', variants: { density: gaps } }),
	views: cva({ base: 'flex flex-wrap items-center', variants: { density: gaps } }),
	toolbar: cva({
		base: 'flex min-w-0 flex-wrap items-center',
		variants: { density: gaps, size: { small: 'text-xs', normal: 'text-sm', large: 'text-sm' } }
	}),
	group: cva({
		base: 'flex max-w-full flex-wrap items-center rounded-md p-xs ring-1 ring-neutral-muted',
		variants: { density: gaps }
	}),
	chip: cva({
		base: 'inline-flex min-w-0 max-w-full items-center rounded-md text-neutral',
		variants: {
			size: height,
			variant: { soft: 'bg-color-muted', outline: 'ring-1 ring-neutral-muted' },
			locked: { true: 'text-neutral/70' }
		}
	}),
	rule: cva({
		base: action + ' min-w-0 h-full px-sm',
		variants: { variant: { soft: 'text-color-muted-readable', outline: 'text-color-readable' } }
	}),
	remove: cva({ base: action + ' shrink-0 h-full px-sm text-neutral/70 hover:text-neutral' }),
	join: cva({
		base: action + ' px-xs text-xs font-medium uppercase text-neutral/70',
		variants: { size: height }
	}),
	action: cva({
		base: action + ' px-sm text-sm font-medium',
		variants: { size: height, accent: { true: 'text-color-readable' } }
	}),
	editor: cva({
		base: 'max-w-full flex flex-col gap-md p-lg',
		variants: { sheet: { true: 'w-full', false: 'w-[19rem]' } }
	}),
	actions: cva({ base: 'flex flex-wrap items-center justify-end gap-sm pt-xs' })
};
export type FilterBarTheme = typeof filterBarTheme;
export type FilterBarThemeProps = InferComponentTheme<FilterBarTheme>;
export const setFilterBarTheme = setComponentTheme<FilterBarTheme>('filter-bar');
export const useFilterBarTheme = useComponentTheme<FilterBarTheme>('filter-bar', filterBarTheme);
