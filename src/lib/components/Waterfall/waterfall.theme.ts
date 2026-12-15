import {
	cva,
	setComponentTheme,
	useComponentTheme,
	type InferComponentTheme
} from '$lib/utils/cva/index.js';
const defaultRoot = cva({
	base: 'relative w-full min-w-0 text-neutral tabular-nums [container-type:inline-size]',
	variants: {
		density: {
			compact: '[--bar-width:82%]',
			normal: '[--bar-width:66%]',
			comfortable: '[--bar-width:48%]'
		},
		size: {
			small: '[--plot:8rem] [--row:2.5rem]',
			normal: '[--plot:12rem] [--row:3.25rem]',
			large: '[--plot:18rem] [--row:4rem]'
		}
	}
});
const defaultList = cva({
	base: 'm-0 flex list-none p-0',
	variants: { horizontal: { true: 'flex-col' }, showValues: { true: '' } },
	compoundVariants: [{ horizontal: false, showValues: true, class: 'pt-xl' }]
});
const defaultStep = cva({
	base: 'grid min-w-0 rounded-sm',
	variants: {
		horizontal: {
			true: 'min-h-[var(--row,3.25rem)] grid-cols-[34%_minmax(0,1fr)] items-stretch gap-x-md',
			false: 'flex-1 grid-rows-[auto_1fr] text-center'
		}
	}
});
const defaultLabel = cva({
	base: 'min-w-0 text-xs font-medium text-neutral/70 [overflow-wrap:anywhere]',
	variants: { horizontal: { true: 'self-center py-xs', false: 'px-xs pt-md' } }
});
const defaultValue = cva({
	base: 'block min-w-0 text-sm font-semibold tracking-tight text-color-readable',
	variants: {
		horizontal: {
			false:
				'absolute inset-x-0 px-xs pb-xs transition-[bottom] duration-slower ease-standard motion-reduce:transition-none [html[data-entasis-reduce-motion]_&]:transition-none'
		}
	}
});
const defaultPlot = cva({
	base: 'relative min-w-0',
	variants: {
		horizontal: {
			true: 'col-start-2 row-start-1',
			false: 'h-[var(--plot,clamp(8rem,37cqw,20rem))]'
		}
	}
});
const defaultBar = cva({
	base: 'absolute bg-color transition-[bottom,height,inset-inline-start,width] duration-slower ease-standard motion-reduce:transition-none [html[data-entasis-reduce-motion]_&]:transition-none',
	variants: {
		variant: {
			soft: 'bg-[color:color-mix(in_oklab,var(--color)_40%,var(--color-surface))]',
			striped:
				'bg-color/85 [mask-image:repeating-linear-gradient(135deg,black_0_2px,rgba(0,0,0,0.2)_2px_4px)]',
			solid: ''
		},
		shape: { soft: 'rounded-sm', rounded: 'rounded-full', flat: '' },
		horizontal: {
			true: 'top-1/2 h-(--bar-width) min-w-px -translate-y-1/2',
			false: 'inset-x-0 mx-auto min-h-px w-(--bar-width)'
		}
	}
});
const defaultConnector = cva({
	base: 'absolute border-dashed border-neutral/35 transition-[bottom,inset-inline-start] duration-slower ease-standard motion-reduce:transition-none [html[data-entasis-reduce-motion]_&]:transition-none',
	variants: {
		horizontal: {
			true: 'top-[calc(50%+var(--bar-width)/2)] h-[calc(100%-var(--bar-width))] border-s',
			false: 'start-[calc(50%+var(--bar-width)/2)] w-[calc(100%-var(--bar-width))] border-t'
		}
	}
});
const defaultBaseline = cva({
	base: 'absolute border-neutral/15 transition-[bottom,inset-inline-start] duration-slower ease-standard motion-reduce:transition-none [html[data-entasis-reduce-motion]_&]:transition-none',
	variants: { horizontal: { true: 'inset-y-0 border-s', false: 'inset-x-0 border-t' } }
});
export const waterfallTheme = {
	root: defaultRoot,
	missing: cva({ base: 'absolute inset-0 grid place-items-center text-neutral/70' }),
	missingValue: cva({ base: 'block font-semibold text-neutral' }),
	balance: cva({ base: 'mt-xs block text-xs text-neutral/70 [overflow-wrap:anywhere]' }),
	list: defaultList,
	step: defaultStep,
	label: defaultLabel,
	value: defaultValue,
	plot: defaultPlot,
	bar: defaultBar,
	connector: defaultConnector,
	baseline: defaultBaseline
};
export type WaterfallTheme = typeof waterfallTheme;
export type WaterfallThemeProps = InferComponentTheme<WaterfallTheme>;
export const setWaterfallTheme = setComponentTheme<WaterfallTheme>('waterfall');
export const useWaterfallTheme = useComponentTheme<WaterfallTheme>('waterfall', waterfallTheme);
