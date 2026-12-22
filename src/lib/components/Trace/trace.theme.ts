import {
	cva,
	setComponentTheme,
	type InferComponentTheme,
	useComponentTheme
} from '$lib/utils/cva/index.js';
import { foreground } from '$lib/utils/cva/colorVariants.js';
import { selectedSoft } from '../Theme/theme.recipes.js';
export const traceTheme = {
	root: cva({
		base: '@container/trace min-w-0 w-full text-neutral',
		variants: { size: { small: 'text-xs', normal: 'text-sm', large: 'text-base' } },
		defaultVariants: { size: 'normal' }
	}),
	list: cva({
		base: 'flex flex-col',
		variants: { density: { compact: 'gap-0', normal: 'gap-xs', comfortable: 'gap-sm' } },
		defaultVariants: { density: 'normal' }
	}),
	row: cva({
		base: 'relative w-full min-w-0 rounded-md text-start outline-none transition-colors focus-visible:ring-2 focus-visible:ring-focus/50 state-layer disabled:opacity-50',
		variants: {
			view: {
				steps: 'flex items-center',
				timeline:
					'grid grid-cols-[minmax(0,1.15fr)_minmax(0,2fr)_5.5em] items-center @max-[22rem]/trace:grid-cols-[minmax(0,1fr)_5.5em]'
			},
			density: {
				compact: 'min-h-control-sm px-sm py-xs gap-sm',
				normal: 'min-h-row-sm px-md py-sm gap-md',
				comfortable: 'min-h-row-md px-lg py-md gap-lg'
			},
			selected: { true: selectedSoft }
		},
		defaultVariants: { density: 'normal' }
	}),
	label: cva({
		base: 'flex min-w-0 items-center font-medium',
		variants: { density: { compact: 'gap-xs', normal: 'gap-sm', comfortable: 'gap-md' } },
		defaultVariants: { density: 'normal' }
	}),
	marker: cva({ base: 'inline-flex shrink-0', variants: { color: foreground } }),
	duration: cva({
		base: 'ms-auto inline-flex items-center gap-xs whitespace-nowrap text-xs text-neutral/70 tabular-nums'
	}),
	track: cva({
		base: 'relative flex items-center overflow-hidden rounded-sm bg-neutral-muted/50 @max-[22rem]/trace:col-span-2 @max-[22rem]/trace:row-start-2',
		variants: { size: { small: 'h-3', normal: 'h-4', large: 'h-5' } },
		defaultVariants: { size: 'normal' }
	}),
	bar: cva({
		base: 'absolute rounded-sm bg-current opacity-80 start-[var(--trace-start)] w-[var(--trace-width)]',
		variants: {
			color: foreground,
			size: { small: 'h-1.5', normal: 'h-2', large: 'h-2.5' }
		},
		defaultVariants: { size: 'normal' }
	}),
	axis: cva({ base: 'flex justify-between gap-xs text-xs text-neutral/70 tabular-nums' }),
	detail: cva({
		base: 'min-w-0 text-neutral/70 break-words',
		variants: {
			size: { small: 'text-xs', normal: 'text-sm', large: 'text-base' },
			density: {
				compact: 'px-sm pb-sm pt-xs',
				normal: 'px-md pb-md pt-xs',
				comfortable: 'px-lg pb-lg pt-sm'
			}
		},
		defaultVariants: { size: 'normal', density: 'normal' }
	})
};
export type TraceTheme = typeof traceTheme;
export type TraceThemeProps = InferComponentTheme<TraceTheme>;
export const setTraceTheme = setComponentTheme<TraceTheme>('trace');
export const useTraceTheme = useComponentTheme<TraceTheme>('trace', traceTheme);
