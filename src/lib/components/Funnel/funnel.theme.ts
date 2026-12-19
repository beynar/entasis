import {
	cva,
	setComponentTheme,
	useComponentTheme,
	type InferComponentTheme
} from '$lib/utils/cva/index.js';
const defaultRoot = cva({
	base: '@container/funnel w-full min-w-0 text-neutral tabular-nums'
});
const defaultList = cva({
	base: 'm-0 grid min-w-0 list-none p-0',
	variants: { density: { compact: 'gap-xs', normal: 'gap-sm', comfortable: 'gap-lg' } }
});
const defaultStage = cva({
	base: 'grid min-w-0 items-center gap-x-lg gap-y-xs rounded-sm',
	variants: {
		labelPosition: {
			auto: 'grid-cols-[minmax(0,1fr)_min(38%,12rem)] @max-[21rem]/funnel:grid-cols-1',
			end: 'grid-cols-[minmax(0,1fr)_min(38%,12rem)]',
			top: 'grid-cols-1'
		},
		size: {
			small: '[--stage-height:2.25rem]',
			normal: '[--stage-height:3.25rem]',
			large: '[--stage-height:4.5rem]'
		}
	}
});
const defaultPlot = cva({
	base: 'flex h-full min-h-[var(--stage-height,clamp(2rem,11cqw,5rem))] min-w-0',
	variants: { align: { center: 'justify-center', start: 'justify-start' } }
});
const defaultSegment = cva({
	base: 'block bg-color transition-[width,clip-path,opacity] duration-slower ease-standard motion-reduce:transition-none [html[data-entasis-reduce-motion]_&]:transition-none',
	variants: {
		variant: {
			soft: 'bg-[color:color-mix(in_oklab,var(--color)_40%,var(--color-surface))]',
			striped: '[mask-image:repeating-linear-gradient(135deg,black_0_2px,rgba(0,0,0,0.2)_2px_4px)]',
			solid: ''
		},
		shape: { tapered: 'w-full rtl:-scale-x-100', rounded: 'rounded-full', flat: '' }
	}
});
const defaultCaption = cva({
	base: 'flex min-w-0 flex-wrap gap-x-sm',
	variants: {
		labelPosition: {
			auto: 'flex-col items-start @max-[21rem]/funnel:row-start-1 @max-[21rem]/funnel:flex-row @max-[21rem]/funnel:items-center @max-[21rem]/funnel:justify-between',
			end: 'flex-col items-start',
			top: 'row-start-1 items-center justify-between'
		}
	}
});
const defaultLabel = cva({
	base: 'min-w-0 max-w-full text-xs font-medium text-neutral/70 [overflow-wrap:anywhere]'
});
const defaultMetrics = cva({ base: 'flex min-w-0 max-w-full items-center gap-sm' });
const defaultValue = cva({ base: 'min-w-0 text-lg font-semibold leading-tight tracking-tight' });
const defaultRate = cva({
	base: 'inline-flex min-w-0 max-w-full items-center rounded-sm bg-color/10 px-sm py-micro text-xs font-medium text-color-readable'
});
export const funnelTheme = {
	root: defaultRoot,
	delta: cva({ base: 'min-w-0 text-xs text-neutral/70 [overflow-wrap:anywhere]' }),
	list: defaultList,
	stage: defaultStage,
	plot: defaultPlot,
	segment: defaultSegment,
	caption: defaultCaption,
	label: defaultLabel,
	metrics: defaultMetrics,
	value: defaultValue,
	rate: defaultRate
};
export type FunnelTheme = typeof funnelTheme;
export type FunnelThemeProps = InferComponentTheme<FunnelTheme>;
export const setFunnelTheme = setComponentTheme<FunnelTheme>('funnel');
export const useFunnelTheme = useComponentTheme<FunnelTheme>('funnel', funnelTheme);
