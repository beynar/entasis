import {
	cva,
	setComponentTheme,
	useComponentTheme,
	type InferComponentTheme
} from '$lib/utils/cva/index.js';
const defaultRoot = cva({
	base: 'grid w-full min-w-0 max-w-full gap-sm text-xs tabular-nums text-neutral/70'
});
const defaultViewport = cva({
	base: 'relative @container min-w-0 overflow-x-auto [&_rect]:transition-[fill-opacity] [&_rect]:duration-slower [&_rect]:ease-standard motion-reduce:[&_rect]:transition-none [html[data-entasis-reduce-motion]_&_rect]:transition-none [&_th[data-highlighted]]:font-semibold [&_th[data-highlighted]]:text-neutral',
	variants: {
		density: {
			compact: '[--heat-map-gap:0.125rem]',
			normal: '[--heat-map-gap:0.25rem]',
			comfortable: '[--heat-map-gap:0.375rem]'
		}
	}
});
const defaultGrid = cva({
	base: 'mx-auto grid w-full gap-(--heat-map-gap) p-(--heat-map-gap)'
});
const defaultColumn = cva({ base: 'pb-xs text-center font-medium [overflow-wrap:anywhere]' });
const defaultRow = cva({ base: 'pe-sm text-start font-medium [overflow-wrap:anywhere]' });
const defaultMeasure = cva({
	base: 'block w-max max-w-12 min-w-6 whitespace-pre',
	variants: { size: { small: 'min-w-4', normal: 'min-w-6', large: 'min-w-8' } }
});
const defaultCell = cva({
	base: 'relative min-w-0 p-0 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-neutral/75'
});
const defaultSvg = cva({ base: 'mx-auto block aspect-square w-full' });
const defaultTile = cva({
	base: 'fill-current text-color'
});
const defaultGap = cva({ base: 'stroke-neutral/35' });
const defaultLegend = cva({
	base: 'flex min-w-0 flex-wrap items-center justify-center gap-xs [overflow-wrap:anywhere]'
});
const defaultSwatch = cva({
	base: 'size-3 bg-color',
	variants: {
		variant: {
			square: 'rounded-sm',
			circle: 'rounded-full',
			flat: 'rounded-none',
			diamond: 'rotate-45 scale-70'
		}
	}
});
export const heatMapTheme = {
	root: defaultRoot,
	ramp: cva({ base: 'inline-flex items-center gap-xs' }),
	viewport: defaultViewport,
	grid: defaultGrid,
	measure: defaultMeasure,
	column: defaultColumn,
	row: defaultRow,
	cell: defaultCell,
	svg: defaultSvg,
	tile: defaultTile,
	gap: defaultGap,
	legend: defaultLegend,
	step: cva({ base: 'inline-flex max-w-full min-w-0 items-center gap-xs mx-xs' }),
	swatch: defaultSwatch
};
export type HeatMapTheme = typeof heatMapTheme;
export type HeatMapThemeProps = InferComponentTheme<HeatMapTheme>;
export const setHeatMapTheme = setComponentTheme<HeatMapTheme>('heat-map');
export const useHeatMapTheme = useComponentTheme<HeatMapTheme>('heat-map', heatMapTheme);
