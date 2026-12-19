import {
	cva,
	setComponentTheme,
	useComponentTheme,
	type InferComponentTheme
} from '$lib/utils/cva/index.js';
const defaultRoot = cva({
	base: '@container/bullet-chart grid min-w-0 w-full gap-sm text-neutral tabular-nums'
});
const defaultHeader = cva({
	base: 'flex flex-wrap items-baseline justify-between gap-x-md gap-y-xs overflow-x-clip'
});
const defaultLabel = cva({
	base: 'min-w-0 max-w-full [overflow-wrap:anywhere] text-sm font-medium'
});
const defaultValue = cva({
	base: 'ms-auto min-w-0 max-w-full font-semibold tracking-tight',
	variants: { size: { small: 'text-lg', normal: 'text-xl', large: 'text-2xl' } }
});
const defaultTrack = cva({
	base: 'relative mx-xs',
	variants: {
		size: { small: 'h-4', normal: 'h-6', large: 'h-control-md' },
		marker: { true: 'mx-sm mt-sm' }
	},
	compoundVariants: [
		{ marker: true, size: 'small', class: 'h-3' },
		{ marker: true, size: 'normal', class: 'h-3.5' },
		{ marker: true, size: 'large', class: 'h-4' }
	]
});
const corners = { rounded: 'rounded-full', soft: 'rounded-sm', flat: 'rounded-none' };
const defaultScale = cva({
	base: 'relative size-full overflow-hidden',
	variants: { trackVariant: corners }
});
const defaultSvg = cva({
	base: 'block size-full overflow-hidden',
	variants: {
		trackVariant: corners,
		trackStyle: {
			soft: 'bg-neutral/5',
			striped: '[mask-image:repeating-linear-gradient(135deg,black_0_1px,transparent_1px_4px)]',
			solid: ''
		}
	}
});
const defaultBand = cva({
	base: 'fill-current text-color',
	variants: { trackStyle: { soft: 'opacity-5', striped: 'opacity-30', solid: 'opacity-20' } }
});
const defaultThreshold = cva({ base: 'stroke-neutral/20' });
const defaultBar = cva({
	variants: {
		variant: { marker: 'h-full opacity-20', bands: 'h-1/3', fill: 'h-full' },
		indicatorStyle: {
			soft: 'bg-[color:color-mix(in_oklab,var(--color)_40%,var(--color-surface))]',
			striped: '[mask-image:repeating-linear-gradient(135deg,black_0_2px,transparent_2px_4px)]',
			solid: ''
		},
		trackVariant: corners
	},
	compoundVariants: [
		{ variant: 'marker', indicatorStyle: 'soft', class: 'opacity-50' },
		{ variant: 'bands', indicatorStyle: 'soft', class: 'h-1/4' },
		{ variant: 'bands', trackVariant: 'soft', class: 'rounded-xs' }
	],
	base: 'absolute left-0 top-1/2 -translate-y-1/2 bg-color transition-[width] duration-slower ease-standard motion-reduce:transition-none [html[data-entasis-reduce-motion]_&]:transition-none'
});
const defaultMarker = cva({
	base: 'absolute bottom-full mb-xs w-3 -translate-x-1/2 fill-current text-color transition-[left] duration-slower ease-standard motion-reduce:transition-none [html[data-entasis-reduce-motion]_&]:transition-none'
});
const defaultTarget = cva({
	base: 'absolute -translate-x-1/2 bg-color ring-2 ring-surface transition-[left] duration-slower ease-standard motion-reduce:transition-none [html[data-entasis-reduce-motion]_&]:transition-none',
	variants: {
		marker: { true: '' },
		pointerType: {
			line: '-inset-y-micro w-0.5 rounded-full',
			ring: 'top-1/2 -translate-y-1/2 size-3.5 rounded-full after:absolute after:inset-1 after:rounded-full after:bg-surface',
			diamond: 'top-1/2 -translate-y-1/2 size-3 rotate-45'
		}
	},
	compoundVariants: [
		{ marker: true, pointerType: 'line', class: 'top-0 -bottom-1' },
		{ marker: true, pointerType: 'ring', class: 'size-2.5 after:inset-micro' },
		{ marker: true, pointerType: 'diamond', class: 'size-2' }
	]
});
const defaultFooter = cva({
	base: 'grid gap-x-sm gap-y-xs items-baseline text-xs text-neutral/70 [&>:first-child:not(:only-child)]:justify-self-start [&>:last-child:not(:only-child)]:justify-self-end [&>:last-child:not(:only-child)]:row-start-1 [&>:last-child:not(:only-child)]:-col-end-1',
	variants: {
		stacked: {
			true: 'grid-cols-2',
			false:
				'grid-cols-[minmax(0,1fr)_minmax(0,3fr)_minmax(0,1fr)] @max-[20rem]/bullet-chart:grid-cols-2'
		}
	}
});
const defaultGoal = cva({
	base: 'text-center font-medium text-neutral [overflow-wrap:anywhere] only:col-span-full only:row-start-1',
	variants: {
		stacked: {
			true: 'col-span-full row-start-2',
			false:
				'col-start-2 @max-[20rem]/bullet-chart:col-span-full @max-[20rem]/bullet-chart:row-start-2'
		}
	}
});
export const bulletChartTheme = {
	root: defaultRoot,
	status: cva({ base: 'text-end text-xs text-neutral/70 [overflow-wrap:anywhere]' }),
	header: defaultHeader,
	label: defaultLabel,
	value: defaultValue,
	track: defaultTrack,
	scale: defaultScale,
	svg: defaultSvg,
	band: defaultBand,
	threshold: defaultThreshold,
	bar: defaultBar,
	marker: defaultMarker,
	target: defaultTarget,
	footer: defaultFooter,
	goal: defaultGoal
};
export type BulletChartTheme = typeof bulletChartTheme;
export type BulletChartThemeProps = InferComponentTheme<BulletChartTheme>;
export const setBulletChartTheme = setComponentTheme<BulletChartTheme>('bullet-chart');
export const useBulletChartTheme = useComponentTheme<BulletChartTheme>(
	'bullet-chart',
	bulletChartTheme
);
